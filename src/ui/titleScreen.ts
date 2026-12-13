import { currentLanguage, LANGUAGE_NAMES, LANGUAGES, texts, whenTranslated, type Language } from "../i18n/language";
import { CUTS, type Cut, type PaintingCard } from "../levels/level";
import { Choice } from "./choice";
import { createButton, createElement, focusWhenShown, setVisible } from "./elements";
import { ICONS } from "./icons";

const ASKING_DURATION = 3500;

interface TitleHandlers {
  onStart(): void;
  onRestart(): void;
  onCut(cut: Cut): void;
  onLanguage(language: Language): void;
  onGallery(): void;
}

/** Name of the painting, the mood, and one big button. Tapping anywhere works too. */
export class TitleScreen {
  readonly element = createElement("main", "title-screen is-loading");
  private readonly mainButton: HTMLButtonElement;
  private readonly restartButton: HTMLButtonElement;
  private readonly galleryButton: HTMLButtonElement;
  private readonly cutChoice: Choice<Cut>;
  private readonly actions = createElement("div", "title-actions");
  private progress = 0;
  private isReady = false;
  private hasFailed = false;
  private startsWhenReady = false;
  private askingTimer = 0;

  constructor(
    card: PaintingCard,
    cut: Cut,
    private readonly handlers: TitleHandlers,
  ) {
    const heading = createElement("div", "title-name");
    const name = createElement("h1", "title-heading");
    const artist = createElement("p", "title-artist");
    const galleryLabel = createElement("span", "");
    this.galleryButton = createButton("gallery-button", "", () => handlers.onGallery());
    this.galleryButton.innerHTML = ICONS.paintings;
    this.galleryButton.append(galleryLabel);
    heading.append(name, artist, this.galleryButton);
    this.cutChoice = new Choice("cut-choice", CUTS, (chosen) => handlers.onCut(chosen));
    this.cutChoice.select(cut);
    const languageChoice = new Choice("language-choice", LANGUAGES, (language) => handlers.onLanguage(language));
    this.mainButton = createButton("main-button", "", () => this.start());
    this.restartButton = createButton("quiet-button", "", () => this.askRestart());
    this.actions.append(this.cutChoice.element, this.mainButton, this.restartButton);
    this.element.append(heading, this.actions, languageChoice.element);
    this.element.addEventListener("click", () => this.start());

    whenTranslated(() => {
      const { title, artist: painter, origin } = card.texts[currentLanguage()];
      name.textContent = title;
      artist.textContent = `${painter}, ${origin}`;
      this.cutChoice.setLabels(texts().mood, texts().cuts);
      galleryLabel.textContent = texts().paintings;
      languageChoice.setLabels(texts().language, LANGUAGE_NAMES);
      languageChoice.select(currentLanguage());
      if (this.hasFailed) this.showError();
      else this.write();
    });
  }

  showCut(cut: Cut): void {
    this.cutChoice.select(cut);
  }

  /** Another cut of the painting is on its way. */
  setLoading(): void {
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

  /** While the gallery covers the title, the keyboard cannot reach what is behind it. */
  setCovered(isCovered: boolean): void {
    this.element.inert = isCovered;
    if (!isCovered) focusWhenShown(this.galleryButton);
  }

  /** Makes room for the settings. The name of the painting stays. */
  setAside(isAside: boolean): void {
    this.element.classList.toggle("is-aside", isAside);
    this.element.inert = isAside;
  }

  showError(): void {
    this.hasFailed = true;
    this.element.classList.remove("is-loading");
    this.actions.replaceChildren(createElement("p", "error-message", texts().loadingFailed), createButton("main-button", texts().tryAgain, () => location.reload()));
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
