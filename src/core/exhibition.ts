import gsap from "gsap";
import { pauseWhenHidden, setMuted } from "../audio/audioSwitch";
import { SoundEffects } from "../audio/soundEffects";
import { WALL_COLOR } from "../config/interfaceConfig";
import { setLanguage } from "../i18n/language";
import { haptics } from "../juice/haptics";
import { MOVEMENTS, movementOf, paintingToOpen, type CatalogEntry, type Movement } from "../levels/catalog";
import { CUTS, type Cut } from "../levels/level";
import { loadStage } from "../scene/loadStage";
import { CornerButtons } from "../ui/cornerButtons";
import { createElement, focusWhenShown } from "../ui/elements";
import { FrameCounter } from "../ui/frameCounter";
import { MovementWall } from "../ui/movementWall";
import { PageTurner } from "../ui/pageTurner";
import { PaintingPage } from "../ui/paintingPage";
import { SettingsPanel } from "../ui/settingsPanel";
import type { Sheet } from "../ui/sheet";
import { StorySheet } from "../ui/storySheet";
import { TitleScreen } from "../ui/titleScreen";
import { deviceReducesMotion, type PlayerSettings } from "./comfort";
import { ExhibitionRouter } from "./exhibitionRouter";
import type { Game } from "./game";
import type { SaveSystem } from "./saveSystem";
import { listenToSystemBack } from "./systemBack";

/**
 * Where the player is: in front of the wall of movements, or at one of its paintings.
 * Only one painting is alive at a time. It stays so while the player looks at the wall, and is freed when another one takes its place.
 */
export class Exhibition {
  private readonly router = new ExhibitionRouter(() => this.followRoute());
  private readonly sounds = new SoundEffects();
  private readonly rooms = createElement("div", "rooms");
  private readonly wall: MovementWall;
  private readonly turner: PageTurner;
  private readonly corners: CornerButtons;
  private readonly settingsPanel: SettingsPanel;
  private readonly storySheet: StorySheet;
  private readonly frameCounter = new FrameCounter();
  private readonly pages = new Map<CatalogEntry, PaintingPage>();
  /** Null in front of the wall. */
  private movement: Movement | null = null;
  private sheet: Sheet | null = null;
  private focusedBeforeSheet: Element | null = null;
  private game: { player: Game; page: PaintingPage } | null = null;
  /** Its scene is loading. */
  private awaited: PaintingPage | null = null;
  private visit: AbortController | null = null;
  private flight: Promise<void> | null = null;
  private isBetweenRooms = false;

  constructor(
    container: HTMLElement,
    private readonly saves: SaveSystem,
  ) {
    this.wall = new MovementWall(MOVEMENTS, {
      progressOf: (painting) => saves.bestProgress(painting),
      onOpen: (movement) => {
        if (this.isBetweenRooms || this.movement || this.sheet) return;
        const entry = paintingToOpen(movement, saves.loadSettings().painting, (painting) => saves.bestProgress(painting));
        this.router.showTitle(entry);
      },
    });
    this.turner = new PageTurner({
      canTurn: () => this.movement !== null && !this.isBetweenRooms && !this.sheet && !this.router.current.canvas,
      onTurnStart: () => {
        this.sounds.whoosh();
        this.prepareTitles();
      },
      onTurnTo: (page) => this.router.showTitle(page.entry),
      onTurned: (page) => this.arriveAt(page),
    });
    this.corners = new CornerButtons({
      onBack: () => this.goBack(),
      onSettings: () => {
        if (!this.isBetweenRooms) this.router.showPanel("settings");
      },
      onWhole: () => this.game?.player.showWhole(),
      onWholeColor: () => this.game?.player.paintWholeColor(),
    });
    this.settingsPanel = new SettingsPanel({
      onChange: (changes) => this.changeSettings(changes),
      onLanguage: (language) => {
        saves.saveSettings({ language });
        setLanguage(language);
        this.answerTouch();
      },
      onClose: () => this.goBack(),
    });
    this.storySheet = new StorySheet(() => this.goBack());
    this.rooms.append(this.wall.element, this.turner.element);
    const { back, settings, whole, wholeColor } = this.corners;
    container.append(this.rooms, whole, back, settings, wholeColor, this.settingsPanel.element, this.storySheet.element, this.frameCounter.element);

    pauseWhenHidden();
    this.applySettings();
    this.dressRoom(null);
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => this.applySettings());
    window.addEventListener("keydown", (event) => this.pressKey(event));
    listenToSystemBack(() => this.goBack());
    const linked = this.router.current.painting;
    this.wall.setVisible(!linked);
    if (linked) this.openPainting(linked);
    this.followRoute();
  }

  private async enter(movement: Movement, entry: CatalogEntry): Promise<void> {
    const frame = this.wall.frameOf(movement);
    this.isBetweenRooms = true;
    this.sounds.whoosh();
    haptics.select();
    const page = this.showMovement(movement, entry);
    this.flight = page.openFrom(frame);
    if (this.game?.page !== page) void this.bringToLife(page);
    if (entry === movement.paintings[0]) this.wall.takeDown(movement);
    await this.flight;
    this.flight = null;
    this.wall.setVisible(false);
    this.isBetweenRooms = false;
    this.arriveAt(page, true);
    this.followRoute();
  }

  /** Straight to a painting, without the wall. */
  private openPainting(entry: CatalogEntry): void {
    const movement = movementOf(entry.card.identifier)!;
    const page = this.showMovement(movement, entry);
    this.arriveAt(page);
  }

  private showMovement(movement: Movement, entry: CatalogEntry): PaintingPage {
    this.movement = movement;
    const pages = movement.paintings.map((painting) => this.pageOf(painting));
    const page = this.pageOf(entry);
    this.turner.show(pages, page);
    this.prepareTitles();
    this.dressRoom(entry);
    this.corners.setBackVisible(true);
    return page;
  }

  private pageOf(entry: CatalogEntry): PaintingPage {
    const known = this.pages.get(entry);
    if (known) return known;
    const title = new TitleScreen(entry.card, this.saves.loadSettings().cut, {
      onStart: () => {
        if (this.game?.page === page && this.turner.current === page) this.router.showCanvas();
      },
      onRestart: () => {
        if (this.game?.page !== page || this.turner.current !== page) return;
        this.game.player.reset();
        this.router.showCanvas();
      },
      onCut: (cut) => this.chooseCut(cut),
      onStory: () => {
        if (!this.isBetweenRooms) this.router.showPanel("story");
      },
      onRetry: () => void this.bringToLife(page),
    });
    const page: PaintingPage = new PaintingPage(entry, title);
    this.pages.set(entry, page);
    return page;
  }

  /** The titles around the painting that is alive show where each painting was left. */
  private prepareTitles(): void {
    const { cut } = this.saves.loadSettings();
    for (const entry of this.movement?.paintings ?? []) {
      const page = this.pageOf(entry);
      if (page === this.game?.page || page === this.awaited) continue;
      page.title.setLoading();
      page.title.showCut(cut);
      page.title.setProgress(this.saves.progressOf(entry.card.identifier, cut));
    }
  }

  private arriveAt(page: PaintingPage, startedDuringFlight = false): void {
    this.dressRoom(page.entry);
    this.saves.saveSettings({ painting: page.entry.card.identifier });
    this.turner.setArrowsVisible(true);
    if (this.game?.page === page) {
      this.game.player.resume();
      page.revealScene();
    } else if (!startedDuringFlight && this.awaited !== page) void this.bringToLife(page);
  }

  private async bringToLife(page: PaintingPage): Promise<void> {
    this.freePainting();
    const start = performance.now();
    const visit = new AbortController();
    this.visit = visit;
    const { signal } = visit;
    const { cut } = this.saves.loadSettings();
    let player: Game | undefined;
    this.awaited = page;
    page.title.setLoading();
    try {
      const canvas = page.createCanvas();
      const [{ level, stage }, { Game }] = await Promise.all([loadStage(canvas, page.entry, cut, signal), import("./game")]);
      if (signal.aborted) return stage.dispose();
      this.sounds.useChimes(level.chimes);
      player = new Game(level, stage, {
        title: page.title,
        saves: this.saves,
        sounds: this.sounds,
        corners: this.corners,
        frameCounter: this.frameCounter,
        canvas,
        container: this.rooms,
        onTitle: (isAtTitle) => {
          this.corners.setLeadsToTitle(!isAtTitle);
          this.turner.setArrowsVisible(isAtTitle);
        },
      });
      await Promise.all([player.resize(), this.flight]);
      if (signal.aborted) return player.dispose();
      this.game = { player, page };
      this.awaited = null;
      player.applyComfort(this.playerSettings());
      player.open();
      // Forward or a reload can request the canvas before its scene is ready.
      if (this.router.current.canvas) this.followRoute();
      else if (this.sheet === this.settingsPanel) player.setPreview(true);
      requestAnimationFrame(() => {
        if (!signal.aborted) performance.measure("painting-first-frame", { start });
      });
      page.revealScene();
      // Lets automated play sessions find regions. Removed from production builds.
      if (import.meta.env.DEV) Object.assign(window, { paintedAtmospheres: { game: player, stage, gsap } });
    } catch (error) {
      player?.dispose();
      if (signal.aborted) return;
      visit.abort();
      console.error(error);
      this.awaited = null;
      page.removeCanvas();
      page.title.showError();
    }
  }

  private freePainting(): void {
    this.visit?.abort();
    this.visit = null;
    this.awaited?.removeCanvas();
    this.awaited = null;
    if (!this.game) return;
    const { player, page } = this.game;
    this.game = null;
    page.hideScene();
    player.dispose();
    page.removeCanvas();
  }

  private goBack(): boolean {
    return this.isBetweenRooms || this.router.back();
  }

  /** Back, Forward and direct links can cross several menus. Recheck after each flight in case the destination changed. */
  private followRoute(): void {
    if (this.isBetweenRooms) return;
    const { painting, canvas, panel } = this.router.current;
    const sheet = panel === "settings" ? this.settingsPanel : panel === "story" ? this.storySheet : null;
    if (this.sheet && this.sheet !== sheet) this.closeSheet();
    const game = this.game;
    if (game && !game.player.isAtTitle && (!canvas || game.page.entry !== painting)) game.player.showTitle();
    if (this.movement && this.turner.current?.entry !== painting) return void this.returnToWall(this.movement);
    if (!this.movement && painting) return void this.enter(movementOf(painting.card.identifier)!, painting);
    if (canvas && game && game.page.entry === painting && game.player.isAtTitle) game.player.start();
    if (sheet && !this.sheet) this.openSheet(sheet);
  }

  private async returnToWall(movement: Movement): Promise<void> {
    const page = this.turner.current!;
    this.isBetweenRooms = true;
    // A swipe may still be ending on this page, or its scene still loading.
    if (this.game?.page !== page) this.freePainting();
    this.turner.rest();
    this.sounds.whoosh();
    haptics.select();
    this.turner.setArrowsVisible(false);
    this.corners.setBackVisible(false);
    this.wall.updateProgress();
    this.wall.setVisible(true);
    this.game?.player.silence();
    await page.closeTo(this.wall.frameOf(movement));
    this.game?.player.pause();
    this.turner.clear();
    this.movement = null;
    this.dressRoom(null);
    this.isBetweenRooms = false;
    if (this.wall.returnTo(movement)) {
      this.sounds.awakening();
      haptics.colorFinished();
    }
    this.followRoute();
  }

  /** The interface takes the colors of the painting in front of the player. */
  private dressRoom(entry: CatalogEntry | null): void {
    const { dataset } = document.documentElement;
    if (entry) dataset.painting = entry.card.identifier;
    else delete dataset.painting;
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = entry?.card.background ?? WALL_COLOR;
  }

  private chooseCut(cut: Cut): void {
    if (this.game) return void this.game.player.chooseCut(cut);
    if (cut === this.saves.loadSettings().cut) return;
    this.sounds.select(CUTS.indexOf(cut), CUTS.length);
    haptics.select();
    this.saves.saveSettings({ cut });
    this.freePainting();
    this.prepareTitles();
    void this.bringToLife(this.turner.current!);
  }

  private openSheet(sheet: Sheet): void {
    if (sheet === this.storySheet) this.storySheet.tell(this.turner.current!.entry.card);
    this.sheet = sheet;
    this.focusedBeforeSheet = document.activeElement;
    this.rooms.inert = true;
    this.turner.current?.title.setAside(true);
    this.turner.element.classList.add("is-aside");
    if (sheet === this.settingsPanel) this.game?.player.setPreview(true);
    sheet.setOpen(true);
    this.answerTouch();
  }

  private closeSheet(): void {
    if (!this.sheet) return;
    this.sheet.setOpen(false);
    this.sheet = null;
    this.rooms.inert = false;
    this.turner.current?.title.setAside(false);
    this.turner.element.classList.remove("is-aside");
    this.game?.player.setPreview(false);
    if (this.focusedBeforeSheet instanceof HTMLElement) focusWhenShown(this.focusedBeforeSheet);
  }

  private playerSettings(): PlayerSettings {
    const { muted, colorblind, numberSize, reducedMotion, developerMode } = this.saves.loadSettings();
    return { sound: !muted, colorblind, numberSize, reducedMotion: reducedMotion ?? deviceReducesMotion(), developerMode };
  }

  private changeSettings({ sound, ...changes }: Partial<PlayerSettings>): void {
    this.saves.saveSettings({ ...changes, ...(sound === undefined ? {} : { muted: !sound }) });
    this.applySettings();
    this.answerTouch();
  }

  private applySettings(): void {
    const settings = this.playerSettings();
    setMuted(!settings.sound);
    this.settingsPanel.show(settings);
    this.frameCounter.setVisible(settings.developerMode);
    this.game?.player.applyComfort(settings);
  }

  private answerTouch(): void {
    this.sounds.select(0, 1);
    haptics.select();
  }

  private pressKey(event: KeyboardEvent): void {
    if (event.key === "m") this.changeSettings({ sound: !this.playerSettings().sound });
    else if (event.key === "Escape") this.goBack();
    else if (event.key === "ArrowLeft") this.turner.turn(-1);
    else if (event.key === "ArrowRight") this.turner.turn(1);
  }
}
