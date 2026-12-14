import { Group, RepeatWrapping, Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneBuilder, SceneModule, SceneMoment, SceneTools } from "../../scene/sceneModule";
import { loadDrawing, type Drawing } from "./drawing";
import { ELEMENT_ORDER } from "./elements";
import type { InkUniforms } from "./inkLine";
import { PenHead } from "./penHead";
import { PenSound } from "./penSound";
import { RedBalloon } from "./redBalloon";
import { Sheet } from "./sheet";
import { applyFit, createFitUniforms, fitOf, fitPlace, unfold, type Fit, type LayoutName } from "./sheetPlaces";
import { Sway } from "./sway";
import { Walk } from "./walk";

/** Just under the canvas. Everything here is flat: only the order of drawing counts. */
const SHEET_DEPTH = 0.02;
const ORDER = { sheet: -10, smudges: -9, line: -8, disc: -7, floatingLine: -6, pen: -5 };
/** Half of the width of the line, in painting units. */
const LINE_WIDTH: Record<LayoutName, number> = { phone: 0.024, short: 0.016, wide: 0.028 };
/** A hand at its usual speed, for the sound. */
const USUAL_SPEED = 4;
/** Seconds. The stage makes every longer frame this short, see `Stage.render`. */
const CLIPPED_FRAME = 0.099;
/** Seconds. After a hidden page, the hand goes on from where it was. At the end, what was missed has simply happened. */
const LONGEST_FRAME = { painting: 1, ending: 10 };

/** A sheet of chalked gauze, where one line goes for a walk around the canvas. */
class KleeSheet implements SceneModule {
  readonly objects: Object3D[];
  readonly elements;
  readonly balloon: RedBalloon;
  private readonly walk = new Walk();
  private readonly ink: InkUniforms;
  private readonly sheet: Sheet;
  private readonly sway = new Sway();
  private readonly pen = new PenHead();
  private readonly sound = new PenSound();
  private readonly paper = new Group();
  private readonly drawings = new Map<LayoutName, Promise<Drawing>>();
  private shown: { drawing: Drawing; home: HomeView; resting: Fit; fit: Fit } | null = null;
  /** How far the finished town has taken the room of the pots. */
  private unfolded = 0;
  private lastTime: number | null = null;
  private lastClock = 0;
  private lastPlace: [number, number] = [0, 0];

  constructor(
    private readonly tools: SceneTools,
    gauze: Texture,
  ) {
    gauze.wrapS = gauze.wrapT = RepeatWrapping;
    this.ink = {
      ...createFitUniforms(),
      uPen: { value: 0 },
      uTime: { value: 0 },
      uGauze: { value: gauze },
      uSway: { value: this.sway.values },
      uPivots: { value: this.sway.pivots },
      uBoil: { value: this.sway.boil },
      uWidth: { value: LINE_WIDTH.phone },
    };
    this.sheet = new Sheet(tools.noise, this.ink);
    this.balloon = new RedBalloon(this.ink);
    this.paper.position.z = -SHEET_DEPTH;
    this.lay(this.sheet.mesh, ORDER.sheet);
    this.lay(this.balloon.disc, ORDER.disc);
    this.lay(this.pen.mesh, ORDER.pen);
    this.objects = [this.paper];
    this.elements = ELEMENT_ORDER.map((_, figure) => ({
      entrance: this.walk.entrances[figure]!,
      destination: () => {
        const [x, y] = this.shown ? fitPlace(this.shown.fit, this.shown.drawing.data.middles[figure]!) : [0, 0];
        return new Vector3(x, y, 0);
      },
    }));
  }

  private lay(object: Object3D, order: number): void {
    object.renderOrder = order;
    this.paper.add(object);
  }

  private drawingFor(name: LayoutName): Promise<Drawing> {
    let drawing = this.drawings.get(name);
    if (!drawing) {
      drawing = loadDrawing(this.tools, name, this.ink).then((loaded) => {
        this.lay(loaded.smudges, ORDER.smudges);
        this.lay(loaded.line, ORDER.line);
        this.lay(this.balloon.lineOf(loaded), ORDER.floatingLine);
        for (const object of this.linesOf(loaded)) object.visible = false;
        return loaded;
      });
      // Forgets a failed download, so the next attempt starts again.
      drawing.catch(() => this.drawings.delete(name));
      this.drawings.set(name, drawing);
    }
    return drawing;
  }

  private linesOf(drawing: Drawing): Object3D[] {
    return [drawing.line, drawing.smudges, this.balloon.lineOf(drawing)];
  }

  async layout(home: HomeView): Promise<void> {
    const fit = fitOf(home);
    const { name } = fit.layout;
    const drawing = await this.drawingFor(name);
    if (this.shown) for (const object of this.linesOf(this.shown.drawing)) object.visible = false;
    for (const object of this.linesOf(drawing)) object.visible = true;
    this.shown = { drawing, home, resting: fit, fit };
    this.ink.uWidth.value = LINE_WIDTH[name];
    this.walk.setEnds(drawing.data.ends);
    this.sway.setPivots(drawing.data.pivots);
    this.adapt();
  }

  /** Everything that depends on the room around the canvas. */
  private adapt(): void {
    const { shown } = this;
    if (!shown) return;
    shown.fit = unfold(shown.resting, this.unfolded);
    const { drawing, home, fit } = shown;
    applyFit(this.ink, fit);
    this.sheet.layout(
      home,
      fit.layout,
      drawing.pictures,
      drawing.data.middles.map((middle) => fitPlace(fit, middle)),
    );
    this.balloon.layout(drawing, fit);
  }

  /**
   * Seconds of the scene since the last frame. On a slow machine the stage clips its frames, but the end of the painting does not
   * wait: a clipped frame counts for the time that it really took. A scene at rest stays at rest.
   */
  private elapsedAt(time: number): number {
    const clock = performance.now() / 1000;
    const real = clock - this.lastClock;
    const elapsed = Math.max(time - (this.lastTime ?? time), 0);
    this.lastTime = time;
    this.lastClock = clock;
    return Math.min(elapsed < CLIPPED_FRAME ? elapsed : Math.max(elapsed, real), LONGEST_FRAME[this.balloon.isAsked ? "ending" : "painting"]);
  }

  update({ time }: SceneMoment): void {
    if (!this.shown) return;
    const elapsed = this.elapsedAt(time);
    this.walk.update(elapsed, this.balloon.isAsked);
    if (this.unfolded !== this.balloon.joy) {
      this.unfolded = this.balloon.joy;
      this.adapt();
    }
    const { drawing, fit } = this.shown;
    const afterWalk = this.balloon.update(elapsed, time, this.walk.isComplete);
    this.ink.uTime.value = time;
    this.ink.uPen.value = this.walk.moment + afterWalk;
    this.sway.update(time, this.walk, this.balloon.joy);
    this.sheet.update(this.walk.washes, this.balloon.joy);
    // Once the balloon has gone, the line is finished: there is no pen any more.
    this.pen.mesh.visible = this.balloon.joy === 0;
    const isDrawing = this.walk.speed > 0 || (afterWalk > 0 && !this.balloon.isLineClosed);
    const place = this.pen.update(drawing.data, fit, this.walk.moment, afterWalk, time, isDrawing ? 1 : 0);
    const travelled = Math.hypot(place[0] - this.lastPlace[0], place[1] - this.lastPlace[1]);
    this.lastPlace = place;
    if (elapsed > 0) this.sound.update(isDrawing ? travelled / elapsed : 0, USUAL_SPEED, elapsed);
  }
}

export async function loadKleeSheet(tools: SceneTools): Promise<SceneBuilder> {
  const gauze = await tools.loadTexture("gauze.webp");
  return () => {
    const sheet = new KleeSheet(tools, gauze);
    return { modules: [sheet], elements: sheet.elements, finale: [sheet.balloon] };
  };
}
