import type { CameraPose } from "../config/cameraConfig";
import { currentLanguage, texts, whenTranslated } from "../i18n/language";
import { CUTS, type Cut, type PaintingCard } from "../levels/level";
import { isBandTooSmall, titlePose, type FreeBand } from "../scene/titleView";
import { Choice } from "./choice";
import { createButton, createElement, setVisible } from "./elements";
import { ICONS } from "./icons";

const ASKING_DURATION = 3500;

interface TitleHandlers {
  onStart(): void;
  onRestart(): void;
  onCut(cut: Cut): void;
  onStory(): void;
  onRetry(): void;
}

/** Name of the painting, the mood, and one big button. Tapping anywhere works too. */
export class TitleScreen {
  readonly element = createElement("div", "title-screen is-loading");
  private readonly mainButton: HTMLButtonElement;
  private readonly restartButton: HTMLButtonElement;
  private readonly cutChoice: Choice<Cut>;
  private readonly heading = createElement("div", "title-name");
  private readonly storyButton: HTMLButtonElement;
  private readonly actions = createElement("div", "title-actions");
  /** Under the main button. Holds the story button too when there is no room for it above the canvas. */
  private readonly lastRow = createElement("div", "title-last-row");
  private isStoryLow = false;
  /** Where the camera stands while this title is on screen. */
  pose: CameraPose;
  /** Told when the place of the canvas changes: the screen was turned, or the texts changed. */
  onPose: ((pose: CameraPose) => void) | null = null;
  private progress = 0;
  private isReady = false;
  private hasFailed = false;
  private startsWhenReady = false;
  private askingTimer = 0;

  constructor(
    private readonly card: PaintingCard,
    cut: Cut,
    private readonly handlers: TitleHandlers,
  ) {
    const name = createElement("h1", "title-heading");
    const artist = createElement("p", "title-artist");
    const storyLabel = createElement("span", "");
    this.storyButton = createButton("story-button", "", () => handlers.onStory());
    this.storyButton.innerHTML = ICONS.story;
    this.storyButton.append(storyLabel);
    this.heading.append(name, artist, this.storyButton);
    this.cutChoice = new Choice("cut-choice", CUTS, (chosen) => handlers.onCut(chosen));
    this.cutChoice.select(cut);
    this.mainButton = createButton("main-button", "", () => this.start());
    this.restartButton = createButton("quiet-button", "", () => this.askRestart());
    this.showActions();
    this.element.append(this.heading, this.actions);
    this.pose = titlePose(window.innerWidth, window.innerHeight, card.aspect, null);
    this.element.addEventListener("click", () => this.start());

    whenTranslated(() => {
      const { title, artist: painter, origin } = card.texts[currentLanguage()];
      name.textContent = title;
      artist.textContent = `${painter}, ${origin}`;
      this.cutChoice.setLabels(texts().mood, texts().cuts);
      storyLabel.textContent = texts().aboutPainting;
      if (this.hasFailed) this.showError();
      else this.write();
    });
  }

  private showActions(): void {
    if (this.isStoryLow) this.lastRow.replaceChildren(this.restartButton, this.storyButton);
    this.actions.replaceChildren(this.cutChoice.element, this.mainButton, this.isStoryLow ? this.lastRow : this.restartButton);
  }

  private setStoryLow(isLow: boolean): void {
    if (isLow === this.isStoryLow) return;
    this.isStoryLow = isLow;
    if (!isLow) this.heading.append(this.storyButton);
    if (!this.hasFailed) this.showActions();
  }

  /** Finds the place of the canvas between the texts. One that would touch them is moved. The story button makes room for one that is too tall. */
  arrange(): void {
    const { innerWidth: width, innerHeight: height } = window;
    const { aspect } = this.card;
    // Use the same sheet size as the camera and the cover when measuring the title.
    const maxWidth = this.card.maxSheetWidth?.(width, height);
    this.setStoryLow(false);
    let band = this.freeBand();
    if (band && !this.hasFailed && width < height && isBandTooSmall(width, height, aspect, band, maxWidth)) {
      this.setStoryLow(true);
      band = this.freeBand();
    }
    this.pose = titlePose(width, height, aspect, band, maxWidth);
    this.onPose?.(this.pose);
  }

  /** Null while the page is not on screen, or when the canvas must not move. */
  private freeBand(): FreeBand | null {
    if (this.card.keepsTitlePlace) return null;
    const heading = this.heading.getBoundingClientRect();
    if (heading.height === 0) return null;
    return { top: heading.bottom, bottom: this.actions.getBoundingClientRect().top };
  }

  showCut(cut: Cut): void {
    this.cutChoice.select(cut);
  }

  /** The painting, or another cut of it, is on its way. */
  setLoading(): void {
    if (this.hasFailed) this.showActions();
    this.hasFailed = false;
    this.isReady = false;
    this.startsWhenReady = false;
    this.element.classList.add("is-loading");
    this.stopAsking();
  }

  /** The game is loaded. A tap made while waiting counts. */
  setReady(progress: number): void {
    this.isReady = true;
    this.element.classList.remove("is-loading");
    const startsNow = this.startsWhenReady;
    this.startsWhenReady = false;
    this.setProgress(progress);
    if (startsNow) this.handlers.onStart();
  }

  setProgress(progress: number): void {
    this.progress = progress;
    this.stopAsking();
  }

  setVisible(isVisible: boolean): void {
    setVisible(this.element, isVisible);
    this.stopAsking();
  }

  /** Makes room for a sheet. The name of the painting stays. */
  setAside(isAside: boolean): void {
    this.element.classList.toggle("is-aside", isAside);
  }

  showError(): void {
    this.hasFailed = true;
    this.element.classList.remove("is-loading");
    this.actions.replaceChildren(createElement("p", "error-message", texts().loadingFailed), createButton("main-button", texts().tryAgain, () => this.handlers.onRetry()));
  }

  private write(): void {
    const isAsking = this.restartButton.classList.contains("is-asking");
    this.restartButton.textContent = isAsking ? texts().confirmStartOver : texts().startOver;
    this.restartButton.hidden = !this.isReady || this.progress === 0;
    this.mainButton.textContent = this.startsWhenReady ? texts().preparing : this.mainLabel();
  }

  private mainLabel(): string {
    if (this.progress === 0) return texts().paint;
    if (this.progress >= 1) return texts().admire;
    return texts().resume(Math.min(Math.max(Math.round(this.progress * 100), 1), 99));
  }

  private start(): void {
    if (this.hasFailed) return;
    if (this.isReady) this.handlers.onStart();
    else {
      this.startsWhenReady = true;
      this.write();
    }
  }

  /** Starting over erases the painting, so it takes a second tap. */
  private askRestart(): void {
    if (this.restartButton.classList.contains("is-asking")) {
      this.stopAsking();
      this.handlers.onRestart();
      return;
    }
    this.restartButton.classList.add("is-asking");
    this.write();
    this.askingTimer = window.setTimeout(() => this.stopAsking(), ASKING_DURATION);
  }

  private stopAsking(): void {
    window.clearTimeout(this.askingTimer);
    this.restartButton.classList.remove("is-asking");
    this.write();
  }
}
