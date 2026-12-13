import type { Level } from "../levels/level";
import { createButton, createElement, setVisible } from "./elements";

const ASKING_DURATION = 3500;

/** Name of the painting and one big button. Tapping anywhere works too. */
export class TitleScreen {
  readonly element = createElement("main", "title-screen is-loading");
  private readonly mainButton: HTMLButtonElement;
  private readonly restartButton: HTMLButtonElement;
  private readonly actions = createElement("div", "title-actions");
  private isReady = false;
  private startsWhenReady = false;
  private askingTimer = 0;

  constructor(
    level: Level,
    private readonly handlers: { onStart(): void; onRestart(): void },
  ) {
    const heading = createElement("div", "");
    heading.append(createElement("h1", "title-heading", level.title), createElement("p", "title-artist", `${level.artist}, ${level.origin}`));
    this.mainButton = createButton("main-button", "Paint", () => this.start());
    this.restartButton = createButton("quiet-button", "Start over", () => this.askRestart());
    this.restartButton.hidden = true;
    this.actions.append(this.mainButton, this.restartButton);
    this.element.append(heading, this.actions);
    this.element.addEventListener("click", () => this.start());
  }

  /** The game is loaded. A tap made while waiting counts. */
  setReady(progress: number): void {
    this.isReady = true;
    this.element.classList.remove("is-loading");
    this.setProgress(progress);
    if (this.startsWhenReady) this.handlers.onStart();
  }

  setProgress(progress: number): void {
    const percentage = Math.min(Math.max(Math.round(progress * 100), 1), 99);
    this.mainButton.textContent = progress === 0 ? "Paint" : progress < 1 ? `Continue, ${percentage}%` : "Admire";
    this.restartButton.hidden = progress === 0;
    this.stopAsking();
  }

  setVisible(isVisible: boolean): void {
    setVisible(this.element, isVisible);
    this.stopAsking();
  }

  showError(message: string): void {
    this.element.classList.remove("is-loading");
    this.actions.replaceChildren(createElement("p", "error-message", message), createButton("main-button", "Try again", () => location.reload()));
  }

  private start(): void {
    if (this.isReady) this.handlers.onStart();
    else {
      this.startsWhenReady = true;
      this.mainButton.textContent = "Preparing…";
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
    this.restartButton.textContent = "Tap again to erase your painting";
    this.askingTimer = window.setTimeout(() => this.stopAsking(), ASKING_DURATION);
  }

  private stopAsking(): void {
    window.clearTimeout(this.askingTimer);
    this.restartButton.classList.remove("is-asking");
    this.restartButton.textContent = "Start over";
  }
}
