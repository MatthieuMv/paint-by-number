import { MusicManager } from "../audio/musicManager";
import type { SoundEffects } from "../audio/soundEffects";
import { CAMERA, POSES } from "../config/cameraConfig";
import { interfaceInsets } from "../config/interfaceConfig";
import { TAP } from "../config/paintingConfig";
import { TIMING } from "../config/timingConfig";
import { Celebrations } from "../juice/celebrations";
import { haptics } from "../juice/haptics";
import { CUTS, type Cut, type Level } from "../levels/level";
import type { Stage } from "../scene/stage";
import { CompletionCard } from "../ui/completionCard";
import type { CornerButtons } from "../ui/cornerButtons";
import type { FrameCounter } from "../ui/frameCounter";
import { PaletteBar } from "../ui/paletteBar";
import type { TitleScreen } from "../ui/titleScreen";
import type { PlayerSettings } from "./comfort";
import { GameState } from "./gameState";
import { Gestures } from "./gestures";
import { Guide } from "./guide";
import { LeanInput } from "./leanInput";
import { saveNameOf, type SaveSystem } from "./saveSystem";

type Moment = "title" | "painting" | "finishing" | "finished";

/** Time starts late enough for paint saved at time zero to be long dry. */
const START_TIME = 100;
const WHOLE_BUTTON_ZOOM = 1.18;
const TITLE_LIGHT = 0.5;
/** Seconds for the canvas to dim, then light up again, around a change of cut. */
const CUT_FADE = 0.22;

interface GameSurroundings {
  title: TitleScreen;
  saves: SaveSystem;
  sounds: SoundEffects;
  corners: CornerButtons;
  frameCounter: FrameCounter;
  canvas: HTMLCanvasElement;
  /** For the interface that belongs to this painting: its pots and its last words. */
  container: HTMLElement;
  onTitle(isAtTitle: boolean): void;
}

/** One painting, from its title to its finished scene. Connects the rules, the stage, the sounds and the interface. */
export class Game {
  private state!: GameState;
  private readonly title: TitleScreen;
  private readonly saves: SaveSystem;
  private readonly sounds: SoundEffects;
  private readonly corners: CornerButtons;
  private readonly frameCounter: FrameCounter;
  /** Ends every listener when the painting goes away. */
  private readonly ending = new AbortController();
  private readonly music: MusicManager;
  private readonly celebrations: Celebrations;
  private readonly guide: Guide;
  private readonly lean: LeanInput;
  private readonly palette: PaletteBar;
  private readonly card: CompletionCard;
  private paintingArea = 1;
  private cut: Cut;
  private wantedCut: Cut;
  private moment: Moment = "title";
  private finishTimers: number[] = [];
  private dragged = { x: 0, y: 0 };
  private frameRequest = 0;

  constructor(
    private readonly level: Level,
    private readonly stage: Stage,
    private readonly surroundings: GameSurroundings,
  ) {
    const { title, saves, sounds, corners, frameCounter, canvas, container } = surroundings;
    this.title = title;
    this.saves = saves;
    this.sounds = sounds;
    this.corners = corners;
    this.frameCounter = frameCounter;
    this.cut = this.wantedCut = saves.loadSettings().cut;
    this.music = new MusicManager(level);
    this.celebrations = new Celebrations(stage, this.sounds, level.look);
    this.guide = new Guide(stage, () => this.state, {
      onAttract: (x, y) => this.moment === "painting" && this.celebrations.attract(x, y),
      onMove: () => this.sounds.whoosh(),
      onNoColor: () => this.palette.nudge(0),
    });
    this.lean = new LeanInput(stage.rig, this.ending.signal);
    this.palette = new PaletteBar((color) => this.chooseColor(color), this.ending.signal);
    this.card = new CompletionCard(level, () => this.card.setVisible(false), this.ending.signal);
    container.append(this.palette.element, this.card.element);

    title.onPose = (pose) => {
      if (this.moment === "title") Object.assign(stage.rig.pose, pose);
    };

    this.openBoard();
    this.listen(canvas);
  }

  /** Each cut keeps its own progress. */
  private get saveName(): string {
    return saveNameOf(this.level.identifier, this.cut);
  }

  /** Rules, pots and saved progress for the painting on stage. */
  private openBoard(): void {
    const { regionMap, palette } = this.stage.data;
    const { layout } = regionMap;
    this.paintingArea = layout.width * layout.height;
    this.state = new GameState(layout.regions, palette.length);
    this.palette.setColors(palette);
    const save = this.saves.loadPainting(this.saveName, layout.version);
    if (save) this.state.restore(save.filledRegions, save.selectedColor);
    this.showWholeState();
    // Gives older saves the progress that the wall shows.
    if (save && save.progress === undefined) this.save();
  }

  /** Makes everything on screen match the rules, without celebrations. */
  private showWholeState(): void {
    const colors = this.stage.data.palette.map((_, color) => color);
    this.stage.surface.restore(this.state.filledRegions());
    this.celebrations.cancelRewards();
    this.music.setFinishedColors(this.state.finishedColorCount, this.state.colorCount);
    this.stage.unfolding.restore(this.state.finishedColorCount, colors.length);
    this.palette.reset(colors.map((color) => this.state.colorProgress(color)));
    this.corners.setProgress(this.state.progress);
    this.celebrations.wakeScene(this.state.progress);
    this.celebrations.setAlive(this.state.isFinished ? 1 : 0, 0.8);
  }

  get isAtTitle(): boolean {
    return this.moment === "title";
  }

  applyComfort(settings: PlayerSettings): void {
    this.music.setEnabled(settings.sound);
    this.stage.setComfort(settings);
    this.lean.setFollowsTilt(!settings.reducedMotion);
    this.corners.setWholeColorVisible(settings.developerMode && this.moment === "painting");
  }

  /** While the settings are open, the canvas shows a color to paint, so their effect is visible. */
  setPreview(isShown: boolean): void {
    if (this.moment === "title") this.stage.surface.selectColor(isShown ? (this.state.selectedColor ?? 0) : null);
  }

  private listen(canvas: HTMLCanvasElement): void {
    const { rig } = this.stage;
    const isPainting = (): boolean => this.moment === "painting";
    new Gestures(canvas, {
      onTouch: () => {
        rig.stopFling();
        this.guide.touched();
      },
      onTap: (x, y) => this.tap(x, y),
      onPan: (deltaX, deltaY) => {
        this.guide.touched();
        if (isPainting() && rig.zoom > 1.02) rig.pan(deltaX, deltaY);
        else this.dragScene(deltaX, deltaY);
      },
      onPanEnd: (velocityX, velocityY) => {
        this.dragged = { x: 0, y: 0 };
        this.lean.release();
        if (isPainting()) rig.startFling(velocityX, velocityY);
      },
      onPinch: (focusX, focusY, scale, deltaX, deltaY) => {
        if (!isPainting()) return;
        this.guide.touched();
        rig.pan(deltaX, deltaY);
        rig.zoomAt(focusX, focusY, scale, true);
      },
      onWheel: (focusX, focusY, delta) => {
        if (!isPainting()) return;
        this.guide.touched();
        rig.zoomAt(focusX, focusY, Math.exp(-delta * CAMERA.wheelZoomSpeed), false);
      },
      onBrushStart: (x, y) => isPainting() && this.brush(x, y),
      onBrush: (x, y) => void (isPainting() && this.brush(x, y)),
      onHover: (x, y) => this.lean.pointAt(x, y),
    });
    const { signal } = this.ending;
    window.addEventListener("resize", () => {
      void this.resize().catch((error) => {
        if (!signal.aborted) console.error(error);
      });
    }, { signal });
    window.addEventListener("keydown", (event) => event.key === "0" && this.moment === "painting" && rig.showWhole(), { signal });
  }

  /** With the whole painting in view there is nothing to pan: the finger looks around instead. */
  private dragScene(deltaX: number, deltaY: number): void {
    this.dragged.x += deltaX;
    this.dragged.y += deltaY;
    this.lean.drag(this.dragged.x, this.dragged.y);
  }

  showWhole(): void {
    this.sounds.whoosh();
    this.stage.rig.showWhole();
    this.guide.touched();
  }

  async resize(): Promise<void> {
    const { innerWidth: width, innerHeight: height } = window;
    const { top, bottom } = interfaceInsets(height);
    await this.stage.resize(width, height, top, bottom);
    if (this.moment === "title") Object.assign(this.stage.rig.pose, this.title.pose);
  }

  /** The scene is on screen for the first time. */
  open(): void {
    this.resume();
    this.music.preload(this.state.isFinished ? "completion" : "painting");
    this.title.setReady(this.state.progress);
  }

  resume(): void {
    this.music.play("menu");
    this.run();
  }

  silence(): void {
    this.music.silence();
  }

  /** Draws nothing more until `resume`. The canvas keeps its last picture. */
  pause(): void {
    cancelAnimationFrame(this.frameRequest);
  }

  /** Frees the painting for good. */
  dispose(): void {
    this.ending.abort();
    this.title.onPose = null;
    this.pause();
    this.clearFinishTimers();
    this.music.dispose();
    this.celebrations.dispose();
    this.palette.element.remove();
    this.card.element.remove();
    this.stage.dispose();
  }

  private run(): void {
    this.pause();
    let previous = performance.now();
    const frame = (now: number): void => {
      this.frameRequest = requestAnimationFrame(frame);
      const elapsed = now - previous;
      previous = now;
      const isPainting = this.moment === "painting";
      if (isPainting) this.guide.update(Math.min(elapsed / 1000, 0.1));
      this.corners.setWholeVisible(isPainting && this.stage.rig.zoom > WHOLE_BUTTON_ZOOM);
      this.music.update();
      this.stage.render(START_TIME + now / 1000, elapsed);
      this.frameCounter.addFrame(elapsed, this.stage.pixelRatio);
    };
    this.frameRequest = requestAnimationFrame(frame);
  }

  private clearFinishTimers(): void {
    this.finishTimers.forEach((timer) => window.clearTimeout(timer));
  }

  start(): void {
    if (this.moment !== "title") return;
    void this.lean.enableGyroscope();
    this.title.setVisible(false);
    this.surroundings.onTitle(false);
    if (this.state.isFinished) {
      this.admire();
      return;
    }
    this.moment = "painting";
    this.sounds.whoosh();
    this.music.play("painting");
    this.celebrations.movePose(POSES.painting, TIMING.introDuration);
    this.celebrations.setLight(1, TIMING.introDuration);
    this.corners.setWholeColorVisible(this.saves.loadSettings().developerMode);
    this.palette.setVisible(true);
    this.showSelectedColor();
    this.guide.touched();
  }

  /** Swaps the painting for a coarser or finer cut, from the title screen only. */
  async chooseCut(cut: Cut): Promise<void> {
    if (this.moment !== "title" || cut === this.wantedCut) return;
    this.wantedCut = cut;
    this.title.showCut(cut);
    this.title.setLoading();
    this.sounds.select(CUTS.indexOf(cut), CUTS.length);
    haptics.select();
    this.celebrations.setLight(0, CUT_FADE);
    try {
      const [board] = await Promise.all([this.stage.loadBoard(cut), new Promise((resolve) => window.setTimeout(resolve, CUT_FADE * 1000))]);
      // The player may have changed their mind, or left, while the files were loading.
      if (this.wantedCut !== cut || this.ending.signal.aborted) return;
      if (cut !== this.cut) {
        this.cut = cut;
        this.stage.showBoard(board);
        this.openBoard();
      }
      this.saves.saveSettings({ cut });
    } catch (error) {
      if (this.wantedCut !== cut || this.ending.signal.aborted) return;
      console.error(error);
      this.wantedCut = this.cut;
      this.title.showCut(this.cut);
      this.sounds.wrong();
    }
    this.celebrations.setLight(TITLE_LIGHT, CUT_FADE * 2);
    this.title.setReady(this.state.progress);
  }

  restart(): void {
    this.state.reset();
    this.save();
    this.showWholeState();
    this.title.setProgress(0);
    this.start();
  }

  showTitle(): void {
    this.clearFinishTimers();
    this.moment = "title";
    this.music.play("menu");
    this.sounds.whoosh();
    this.stage.rig.showWhole();
    this.stage.surface.selectColor(null);
    this.celebrations.movePose(this.title.pose, TIMING.returnDuration);
    this.celebrations.setLight(TITLE_LIGHT, TIMING.returnDuration);
    this.corners.setWholeColorVisible(false);
    this.palette.setVisible(false);
    this.card.setVisible(false);
    this.corners.setBackVisible(true);
    this.title.setProgress(this.state.progress);
    this.title.setVisible(true);
    this.surroundings.onTitle(true);
  }

  private showSelectedColor(): void {
    this.palette.select(this.state.selectedColor);
    this.stage.surface.selectColor(this.state.selectedColor);
  }

  private chooseColor(color: number): void {
    if (this.moment !== "painting") return;
    this.guide.touched();
    if (color === this.state.selectedColor) {
      // A second tap on the same pot means "where is it?".
      this.guide.showNextRegion();
      return;
    }
    if (!this.state.selectColor(color)) return;
    this.sounds.select(color, this.state.colorCount);
    haptics.select();
    this.showSelectedColor();
    this.save();
  }

  private tap(x: number, y: number): void {
    const world = this.stage.rig.screenToCanvas(x, y);
    if (this.moment === "finished") this.celebrations.paintTouched(world.x, world.y);
    if (this.moment !== "painting") return;

    const { regionMap } = this.stage.data;
    const point = this.stage.surface.toMapPoint(world.x, world.y);
    const exact = regionMap.regionAt(point.x, point.y);
    if (this.state.selectedColor === null) {
      // Not a mistake: the player has no color in hand yet, so the right pot introduces itself.
      if (exact !== null) this.palette.nudge(this.state.colorOf(exact));
      return;
    }
    const radiusPixels = exact === null ? 0 : this.radiusOnScreen(exact);
    // A clear tap inside a large region is a choice: only help out when the aim was difficult.
    const tolerance = exact !== null && !this.state.isFilled(exact) && radiusPixels > TAP.tolerancePixels ? TAP.tolerancePixels / 3 : TAP.tolerancePixels;
    const target = regionMap.nearestRegion(point.x, point.y, this.toMapLength(tolerance), (region) => this.state.isWanted(region));
    if (target !== null) this.paint(target, point.x, point.y);
    else if (exact === null) return;
    else if (this.state.isFilled(exact)) this.celebrations.paintTouched(world.x, world.y);
    else if (radiusPixels < TAP.tinyRadiusPixels) this.zoomOn(exact, world.x, world.y);
    else this.refuse(exact);
  }

  private brush(x: number, y: number): boolean {
    this.guide.touched();
    const world = this.stage.rig.screenToCanvas(x, y);
    const point = this.stage.surface.toMapPoint(world.x, world.y);
    const region = this.stage.data.regionMap.regionAt(point.x, point.y);
    if (region === null || !this.state.isWanted(region)) return false;
    this.paint(region, point.x, point.y);
    return true;
  }

  private radiusOnScreen(region: number): number {
    const { surface, rig, data } = this.stage;
    return surface.toWorldLength(data.regionMap.layout.regions[region]!.radius) * rig.pixelsPerUnit;
  }

  private toMapLength(pixels: number): number {
    return pixels / this.stage.rig.pixelsPerUnit / this.stage.surface.toWorldLength(1);
  }

  /** Tapping where the regions are tiny zooms in, so the game can be played with one hand, without pinching. */
  private zoomOn(region: number, worldX: number, worldY: number): void {
    const { rig } = this.stage;
    this.sounds.whoosh();
    const scale = TAP.comfortableRadiusPixels / this.radiusOnScreen(region);
    rig.flyTo(worldX, worldY, rig.zoom * scale);
  }

  private refuse(region: number): void {
    this.stage.surface.showWrong(region);
    this.sounds.wrong();
    haptics.wrong();
    this.palette.nudge(this.state.colorOf(region));
  }

  private paint(region: number, mapX: number, mapY: number): void {
    const result = this.state.fill(region);
    if (!result) return;
    const { surface, data } = this.stage;
    const world = surface.toWorldPoint(mapX, mapY);
    const areaShare = data.regionMap.layout.regions[region]!.area / this.paintingArea;

    surface.paint(region, mapX, mapY);
    this.sounds.fill(areaShare);
    this.celebrations.regionPainted(world.x, world.y, data.palette[result.color]!, areaShare);
    this.celebrations.wakeScene(this.state.progress);
    this.palette.setProgress(result.color, this.state.colorProgress(result.color));
    this.corners.setProgress(this.state.progress);
    this.save();

    if (result.colorFinished) {
      this.music.setFinishedColors(this.state.finishedColorCount, this.state.colorCount);
      const pot = this.palette.finish(result.color);
      this.celebrations.colorFinished(result.color, this.state.finishedColorCount, pot.x, pot.y);
      if (!result.paintingFinished) this.presentNextColor();
    } else {
      this.palette.bump(result.color);
    }
    if (result.paintingFinished) this.finish();
  }

  /** Developer mode: finishes the color in hand, or the first one left, with the same reward as by hand. */
  paintWholeColor(): void {
    if (this.moment !== "painting") return;
    this.guide.touched();
    if (this.state.selectedColor === null) {
      this.state.selectColor(this.stage.data.palette.findIndex((_, color) => !this.state.isColorFinished(color)));
      this.showSelectedColor();
    }
    const { surface, data } = this.stage;
    const regions = this.state.wantedRegions();
    const last = regions.pop();
    if (last === undefined) return;
    const labelOf = (region: number): readonly [number, number] => data.regionMap.layout.regions[region]!.label;
    // Only the last region makes a sound and saves: hundreds at once would be noise.
    for (const region of regions) {
      this.state.fill(region);
      surface.paint(region, ...labelOf(region));
    }
    this.paint(last, ...labelOf(last));
  }

  /** Hands over the next color. The camera stays where the player is working. */
  private presentNextColor(): void {
    window.setTimeout(() => this.moment === "painting" && this.showSelectedColor(), TIMING.nextColorDelay * 1000);
  }

  private finish(): void {
    this.moment = "finishing";
    this.stage.surface.selectColor(null);
    this.corners.setWholeColorVisible(false);
    this.palette.setVisible(false);
    this.corners.setBackVisible(false);
    const later = (seconds: number, action: () => void): void => void this.finishTimers.push(window.setTimeout(action, seconds * 1000));
    later(TIMING.finishPause, () => {
      this.music.play("completion");
      this.celebrations.paintingFinished();
    });
    later(TIMING.finishPause + TIMING.cardDelay, () => {
      this.card.setVisible(true);
      this.admire();
    });
  }

  /** The finished painting in its living scene, free to look around. */
  private admire(): void {
    this.moment = "finished";
    this.music.play("completion");
    this.corners.setBackVisible(true);
    this.celebrations.setLight(1, TIMING.returnDuration);
    this.celebrations.movePose(POSES.admire, TIMING.awakenDuration, "sine.inOut");
  }

  private save(): void {
    this.saves.savePainting(this.saveName, {
      version: this.stage.data.regionMap.layout.version,
      filledRegions: this.state.filledRegions(),
      selectedColor: this.state.selectedColor,
      progress: this.state.progress,
    });
  }
}
