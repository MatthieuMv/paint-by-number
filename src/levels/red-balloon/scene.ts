import { RepeatWrapping, Vector3, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneBuilder, SceneModule, SceneMoment, SceneTools } from "../../scene/sceneModule";
import { ELEMENT_ORDER } from "./elements";
import { createLineMesh, createSmudgeMesh, type InkUniforms } from "./inkLine";
import { PenHead } from "./penHead";
import { PenSound } from "./penSound";
import { RedBalloon } from "./redBalloon";
import { Sheet, type LayoutPictures } from "./sheet";
import { applyFit, createFitUniforms, fitOf, fitPlace, LAYOUTS, type Fit, type LayoutName } from "./sheetPlaces";
import { Sway } from "./sway";
import { Walk } from "./walk";
import { piecesOf, type WalkData } from "./walkData";

const LAYOUT_NAMES = Object.keys(LAYOUTS) as LayoutName[];
/** Just under the canvas. Everything here is flat: only the order of drawing counts. */
const SHEET_DEPTH = 0.02;
const ORDER = { sheet: -10, smudges: -9, line: -8, disc: -7, floatingLine: -6, pen: -5 };
/** Half of the width of the line, in painting units. */
const LINE_WIDTH: Record<LayoutName, number> = { phone: 0.03, wide: 0.032 };
/** A hand at its usual speed, for the sound. */
const USUAL_SPEED = 4;
const LONGEST_FRAME = 0.1;

/** A sheet of chalked gauze, where one line goes for a walk around the canvas. */
class KleeSheet implements SceneModule {
  readonly objects;
  readonly elements;
  readonly balloon: RedBalloon;
  private readonly walk = new Walk();
  private readonly ink: InkUniforms;
  private readonly sheet: Sheet;
  private readonly drawings;
  private readonly sway: Sway;
  private readonly pen = new PenHead();
  private readonly sound = new PenSound();
  private fit: Fit = { layout: LAYOUTS.phone, sides: [1, 1], across: 1 };
  private lastTime: number | null = null;
  private lastPlace: [number, number] = [0, 0];

  constructor(
    private readonly walks: Record<LayoutName, WalkData>,
    pictures: Record<LayoutName, LayoutPictures>,
    gauze: Texture,
    noise: Texture,
  ) {
    gauze.wrapS = gauze.wrapT = RepeatWrapping;
    this.sway = new Sway();
    this.ink = { ...createFitUniforms(), uPen: { value: 0 }, uTime: { value: 0 }, uGauze: { value: gauze }, uSway: { value: this.sway.values }, uPivots: { value: this.sway.pivots }, uBoil: { value: this.sway.boil }, uWidth: { value: 0.03 } };
    this.sheet = new Sheet(pictures, noise, this.ink);
    this.drawings = LAYOUT_NAMES.map((name) => {
      const data = walks[name];
      return { name, line: createLineMesh(piecesOf(data, 0, data.floatsFrom), this.ink), smudges: createSmudgeMesh(data.smudges, this.ink) };
    });
    this.balloon = new RedBalloon(LAYOUT_NAMES.map((name) => walks[name]), this.ink);
    this.sheet.mesh.renderOrder = ORDER.sheet;
    for (const { line, smudges } of this.drawings) [line.renderOrder, smudges.renderOrder] = [ORDER.line, ORDER.smudges];
    this.balloon.objects.forEach((object, index) => (object.renderOrder = index === 0 ? ORDER.disc : ORDER.floatingLine));
    this.pen.mesh.renderOrder = ORDER.pen;
    this.objects = [this.sheet.mesh, ...this.drawings.flatMap(({ line, smudges }) => [line, smudges]), ...this.balloon.objects, this.pen.mesh];
    for (const object of this.objects) object.position.z = -SHEET_DEPTH;
    this.elements = ELEMENT_ORDER.map((_, figure) => ({
      entrance: this.walk.entrances[figure]!,
      destination: () => {
        const [x, y] = fitPlace(this.fit, this.data.middles[figure]!);
        return new Vector3(x, y, 0);
      },
    }));
  }

  private get data(): WalkData {
    return this.walks[this.fit.layout.name];
  }

  layout(home: HomeView): void {
    this.fit = fitOf(home);
    const { name } = this.fit.layout;
    applyFit(this.ink, this.fit);
    this.ink.uWidth.value = LINE_WIDTH[name];
    for (const drawing of this.drawings) drawing.line.visible = drawing.smudges.visible = drawing.name === name;
    this.walk.setEnds(this.data.ends);
    this.sway.setPivots(this.data.pivots);
    this.sheet.layout(
      home,
      this.fit.layout,
      this.data.middles.map((middle) => fitPlace(this.fit, middle)),
    );
    this.balloon.layout(this.data, this.fit);
  }

  update({ time }: SceneMoment): void {
    const elapsed = Math.min(Math.max(time - (this.lastTime ?? time), 0), LONGEST_FRAME);
    this.lastTime = time;
    this.walk.update(elapsed);
    const afterWalk = this.balloon.update(elapsed, time, this.walk.isComplete);
    this.ink.uTime.value = time;
    this.ink.uPen.value = this.walk.moment + afterWalk;
    this.sway.update(time, this.walk, this.balloon.joy);
    this.sheet.update(this.walk.washes, this.balloon.joy);
    // Once the balloon has gone, the line is finished: there is no pen any more.
    this.pen.mesh.visible = this.balloon.joy === 0;
    const isDrawing = this.walk.speed > 0 || (afterWalk > 0 && !this.balloon.isLineClosed);
    const place = this.pen.update(this.data, this.fit, this.walk.moment, afterWalk, time, isDrawing ? 1 : 0);
    const travelled = Math.hypot(place[0] - this.lastPlace[0], place[1] - this.lastPlace[1]);
    this.lastPlace = place;
    if (elapsed > 0) this.sound.update(isDrawing ? travelled / elapsed : 0, USUAL_SPEED, elapsed);
  }
}

export async function loadKleeSheet(tools: SceneTools): Promise<SceneBuilder> {
  const load = async (name: LayoutName): Promise<{ walk: WalkData; pictures: LayoutPictures }> => {
    const [walk, sheet, washes, times] = await Promise.all([
      tools.loadData<WalkData>(`line-${name}.json`),
      tools.loadTexture(`sheet-${name}.webp`),
      tools.loadTexture(`washes-${name}.webp`),
      tools.loadTexture(`washes-${name}-times.webp`),
    ]);
    return { walk, pictures: { sheet, washes, times } };
  };
  const [gauze, phone, wide] = await Promise.all([tools.loadTexture("gauze.webp"), load("phone"), load("wide")]);
  return () => {
    const sheet = new KleeSheet({ phone: phone.walk, wide: wide.walk }, { phone: phone.pictures, wide: wide.pictures }, gauze, tools.noise);
    return { modules: [sheet], elements: sheet.elements, finale: [sheet.balloon] };
  };
}
