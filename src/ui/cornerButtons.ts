import { texts, whenTranslated } from "../i18n/language";
import { createIconButton, setVisible } from "./elements";
import { ICONS } from "./icons";

interface CornerHandlers {
  onBack(): void;
  onSettings(): void;
  onWhole(): void;
  onWholeColor(): void;
}

/** Back and settings on every screen, then "see the whole painting" and the developer shortcut while painting. The back button carries the progress ring. */
export class CornerButtons {
  readonly back: HTMLButtonElement;
  readonly settings: HTMLButtonElement;
  readonly whole: HTMLButtonElement;
  readonly wholeColor: HTMLButtonElement;
  private leadsToTitle = false;

  constructor(handlers: CornerHandlers) {
    this.back = createIconButton("round-button back-button is-ringless is-hidden", "", ICONS.back, handlers.onBack);
    this.settings = createIconButton("round-button settings-button", "", ICONS.settings, handlers.onSettings);
    this.whole = createIconButton("round-button whole-button is-hidden", "", ICONS.whole, handlers.onWhole);
    this.wholeColor = createIconButton("round-button whole-color-button is-hidden", "", ICONS.wholeColor, handlers.onWholeColor);
    this.back.inert = this.whole.inert = this.wholeColor.inert = true;
    whenTranslated(() => {
      this.labelBack();
      this.settings.setAttribute("aria-label", texts().settings);
      this.whole.setAttribute("aria-label", texts().seeWholePainting);
      this.wholeColor.setAttribute("aria-label", texts().paintWholeColor);
    });
  }

  setProgress(progress: number): void {
    this.back.querySelector<SVGElement>(".value")!.style.strokeDashoffset = String(1 - progress);
  }

  setBackVisible(isVisible: boolean): void {
    setVisible(this.back, isVisible);
  }

  /** From the canvas, back leads to the title, and the ring shows the progress. From the title, it leads to the wall. */
  setLeadsToTitle(leadsToTitle: boolean): void {
    this.leadsToTitle = leadsToTitle;
    this.back.classList.toggle("is-ringless", !leadsToTitle);
    this.labelBack();
  }

  private labelBack(): void {
    this.back.setAttribute("aria-label", this.leadsToTitle ? texts().backToTitle : texts().backToMovements);
  }

  setWholeColorVisible(isVisible: boolean): void {
    setVisible(this.wholeColor, isVisible);
  }

  setWholeVisible(isVisible: boolean): void {
    if (this.whole.inert === isVisible) setVisible(this.whole, isVisible);
  }
}
