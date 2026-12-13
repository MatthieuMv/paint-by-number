import { currentLanguage, texts, whenTranslated } from "../i18n/language";
import type { Level } from "../levels/level";
import { createButton, createElement, setVisible } from "./elements";

/** A few words once the painting is finished. */
export class CompletionCard {
  readonly element = createElement("section", "completion-card is-hidden");

  constructor(level: Level, onAdmire: () => void, signal: AbortSignal) {
    const quote = createElement("p", "completion-quote");
    const credit = createElement("p", "completion-credit");
    const button = createButton("main-button", "", onAdmire);
    this.element.append(quote, credit, button);
    this.element.inert = true;
    whenTranslated(() => {
      const { closingLine, closingCredit } = level.texts[currentLanguage()];
      quote.textContent = closingLine;
      credit.textContent = closingCredit;
      button.textContent = texts().lookAround;
    }, signal);
  }

  setVisible(isVisible: boolean): void {
    setVisible(this.element, isVisible);
  }
}
