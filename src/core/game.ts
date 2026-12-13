import { pauseWhenHidden, setMuted } from "../audio/audioSwitch";
import { MusicManager } from "../audio/musicManager";
import { SoundEffects } from "../audio/soundEffects";
import { CAMERA, POSES, type CameraPose } from "../config/cameraConfig";
import { BOTTOM_INSET, TOP_INSET } from "../config/interfaceConfig";
import { TAP } from "../config/paintingConfig";
import { TIMING } from "../config/timingConfig";
import { Celebrations } from "../juice/celebrations";
import { haptics } from "../juice/haptics";
import { CUTS, type Cut, type Level } from "../levels/level";
import { landscapeShare } from "../scene/placement";
import type { Stage } from "../scene/stage";
import { CompletionCard } from "../ui/completionCard";
import { CornerButtons } from "../ui/cornerButtons";
import { focusWhenShown } from "../ui/elements";
import { FrameCounter } from "../ui/frameCounter";
import { PaletteBar } from "../ui/paletteBar";
import { SettingsPanel } from "../ui/settingsPanel";
import type { TitleScreen } from "../ui/titleScreen";
import { deviceReducesMotion, type PlayerSettings } from "./comfort";
import { GameState } from "./gameState";
import { Gestures } from "./gestures";
import { Guide } from "./guide";
import { LeanInput } from "./leanInput";
import { saveNameOf, type SaveSystem } from "./saveSystem";

type Moment = "title" | "painting" | "finishing" | "finished";

const SHORT_SCREEN = 480;
/** Time starts late enough for paint saved at time zero to be long dry. */
const START_TIME = 100;
const WHOLE_BUTTON_ZOOM = 1.18;
const TITLE_LIGHT = 0.5;
/** Seconds for the canvas to dim, then light up again, around a change of cut. */
const CUT_FADE = 0.22;

/** Connects the rules, the stage, the sounds and the interface. */
export class Game {
  private state!: GameState;
  private readonly sounds: SoundEffects;
  private readonly music: MusicManager;
  private readonly celebrations: Celebrations;
  private readonly guide: Guide;
  private readonly lean: LeanInput;
  private readonly palette: PaletteBar;
  private readonly corners: CornerButtons;
  private readonly card: CompletionCard;
  private readonly settingsPanel: SettingsPanel;
  private readonly frameCounter = new FrameCounter();
  private paintingArea = 1;
  private cut: Cut;
  private wantedCut: Cut;
  private moment: Moment = "title";
  private isMuted: boolean;
  private finishTimers: number[] = [];
  private dragged = { x: 0, y: 0 };

  constructor(
    private readonly level: Level,
    private readonly stage: Stage,
    private readonly title: TitleScreen,
    private readonly saves: SaveSystem,
    canvas: HTMLCanvasElement,
    container: HTMLElement,
  ) {
    const settings = saves.loadSettings();
    this.cut = this.wantedCut = settings.cut;
    this.sounds = new SoundEffects(level.chimes);
    this.music = new MusicManager(level);
    this.celebrations = new Celebrations(stage, this.sounds, level.look);
    this.guide = new Guide(stage, () => this.state, {
      onAttract: (x, y) => this.moment === "painting" && this.celebrations.attract(x, y),
      onMove: () => this.sounds.whoosh(),
      onNoColor: () => this.palette.nudge(0),
    });
    this.lean = new LeanInput(stage.rig);
    this.palette = new PaletteBar((color) => this.chooseColor(color));
    this.corners = new CornerButtons({
      onHome: () => this.showTitle(),
      onSound: () => this.toggleSound(),
      onWhole: () => {
        this.sounds.whoosh();
        stage.rig.showWhole();
        this.guide.touched();
      },
      onSettings: () => this.setSettingsOpen(true),
      onWholeColor: () => this.paintWholeColor(),
    });
    this.settingsPanel = new SettingsPanel({ onChange: (changes) => this.changeSettings(changes), onClose: () => this.setSettingsOpen(false) });
    this.card = new CompletionCard(level, () => this.card.setVisible(false));
    container.append(this.palette.element, this.card.element, this.corners.whole, this.corners.home, this.corners.settings, this.corners.wholeColor, this.settingsPanel.element, this.corners.sound, this.frameCounter.element);

    this.isMuted = settings.muted;
    setMuted(this.isMuted);
    this.corners.setMuted(this.isMuted);
    pauseWhenHidden();
    this.applyComfort();
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => this.applyComfort());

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
    // Gives older saves the progress that the gallery shows.
    if (save && save.progress === undefined) this.save();
  }

  /** Makes everything on screen match the rules, without celebrations. */
  private showWholeState(): void {
    const colors = this.stage.data.palette.map((_, color) => color);
    this.stage.surface.restore(this.state.filledRegions());
    this.celebrations.cancelRewards();
    this.stage.unfolding.restore(this.state.finishedColorCount, colors.length);
    this.palette.reset(colors.map((color) => this.state.colorProgress(color)));
    this.corners.setProgress(this.state.progress);
    this.celebrations.wakeScene(this.state.progress);
    this.celebrations.setAlive(this.state.isFinished ? 1 : 0, 0.8);
  }

  private applyComfort(): void {
    const { colorblind, numberSize, reducedMotion, developerMode } = this.saves.loadSettings();
    const settings: PlayerSettings = { colorblind, numberSize, reducedMotion: reducedMotion ?? deviceReducesMotion(), developerMode };
    this.stage.setComfort(settings);
    this.lean.setFollowsTilt(!settings.reducedMotion);
    this.settingsPanel.show(settings);
    this.frameCounter.setVisible(settings.developerMode);
  }

  private changeSettings(changes: Partial<PlayerSettings>): void {
    this.saves.saveSettings(changes);
    this.applyComfort();
    this.sounds.select(0, 1);
    haptics.select();
  }

  /** While the settings are open, the canvas shows a color to paint, so their effect is visible. */
  private setSettingsOpen(isOpen: boolean): void {
    if (this.moment !== "title") return;
    this.title.setAside(isOpen);
    this.corners.setSettingsVisible(!isOpen);
    this.stage.surface.selectColor(isOpen ? (this.state.selectedColor ?? 0) : null);
    if (isOpen) this.settingsPanel.open();
    else focusWhenShown(this.corners.settings);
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
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (event) => this.pressKey(event));
  }

  /** With the whole painting in view there is nothing to pan: the finger looks around instead. */
  private dragScene(deltaX: number, deltaY: number): void {
    this.dragged.x += deltaX;
    this.dragged.y += deltaY;
    this.lean.drag(this.dragged.x, this.dragged.y);
  }

  private pressKey(event: KeyboardEvent): void {
    if (event.key === "m") this.toggleSound();
    else if (this.moment === "painting" && event.key === "Escape") this.showTitle();
    else if (this.moment === "painting" && event.key === "0") this.stage.rig.showWhole();
  }

  /** On a wide screen the title needs room above the canvas. */
  private get titlePose(): CameraPose {
    return landscapeShare(this.stage.rig.home) > 0.5 ? POSES.wideTitle : POSES.title;
  }

  async resize(): Promise<void> {
    const height = window.innerHeight;
    const compact = height < SHORT_SCREEN ? 0.75 : 1;
    await this.stage.resize(window.innerWidth, height, TOP_INSET * compact, BOTTOM_INSET * compact);
    if (this.moment === "title") Object.assign(this.stage.rig.pose, this.titlePose);
  }

  run(): void {
    let previous = performance.now();
    const frame = (now: number): void => {
      requestAnimationFrame(frame);
      const elapsed = now - previous;
      previous = now;
      const isPainting = this.moment === "painting";
      if (isPainting) this.guide.update(Math.min(elapsed / 1000, 0.1));
      this.corners.setWholeVisible(isPainting && this.stage.rig.zoom > WHOLE_BUTTON_ZOOM);
      this.music.update();
      this.stage.render(START_TIME + now / 1000, elapsed);
      this.frameCounter.addFrame(elapsed, this.stage.pixelRatio);
    };
    requestAnimationFrame(frame);
    this.title.setReady(this.state.progress);
    this.music.preload(this.state.isFinished ? "completion" : "painting");
  }

  start(): void {
    if (this.moment !== "title") return;
    void this.lean.enableGyroscope();
    this.title.setVisible(false);
    this.corners.setSettingsVisible(false);
    if (this.state.isFinished) {
      this.admire();
      return;
    }
    this.moment = "painting";
    this.sounds.whoosh();
    this.music.play("painting");
    this.celebrations.movePose(POSES.painting, TIMING.introDuration);
    this.celebrations.setLight(1, TIMING.introDuration);
    this.corners.setHomeVisible(true);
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
      // The player may have changed their mind while the files were loading.
      if (this.wantedCut !== cut) return;
      if (cut !== this.cut) {
        this.cut = cut;
        this.stage.showBoard(board);
        this.openBoard();
      }
      this.saves.saveSettings({ cut });
    } catch (error) {
      console.error(error);
      if (this.wantedCut !== cut) return;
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

  private showTitle(): void {
    this.finishTimers.forEach((timer) => window.clearTimeout(timer));
    this.moment = "title";
    this.music.play("menu");
    this.sounds.whoosh();
    this.stage.rig.showWhole();
    this.stage.surface.selectColor(null);
    this.celebrations.movePose(this.titlePose, TIMING.returnDuration);
    this.celebrations.setLight(TITLE_LIGHT, TIMING.returnDuration);
    this.corners.setWholeColorVisible(false);
    this.palette.setVisible(false);
    this.card.setVisible(false);
    this.corners.setHomeVisible(false);
    this.title.setProgress(this.state.progress);
    this.title.setVisible(true);
    this.corners.setSettingsVisible(true);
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
      const pot = this.palette.finish(result.color);
      this.celebrations.colorFinished(result.color, this.state.finishedColorCount, pot.x, pot.y);
      if (!result.paintingFinished) this.presentNextColor();
    } else {
      this.palette.bump(result.color);
    }
    if (result.paintingFinished) this.finish();
  }

  /** Developer mode: finishes the color in hand, or the first one left, with the same reward as by hand. */
  private paintWholeColor(): void {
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
    this.corners.setHomeVisible(false);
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
    this.corners.setHomeVisible(true);
    this.celebrations.setLight(1, TIMING.returnDuration);
    this.celebrations.movePose(POSES.admire, TIMING.awakenDuration, "sine.inOut");
  }

  private toggleSound(): void {
    this.isMuted = !this.isMuted;
    setMuted(this.isMuted);
    this.corners.setMuted(this.isMuted);
    this.saves.saveSettings({ muted: this.isMuted });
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
