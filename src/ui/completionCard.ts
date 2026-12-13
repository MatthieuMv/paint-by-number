import type { Level } from "../levels/level";
import { createButton, createElement, setVisible } from "./elements";

/** A few words once the painting is finished. */
export class CompletionCard {
  readonly element = createElement("section", "completion-card is-hidden");

  constructor(level: Level, onAdmire: () => void) {
    const quote = createElement("p", "completion-quote", `“${level.closingLine}”`);
    const credit = createElement("p", "completion-credit", `${level.artist}, letter to his brother Theo, 1888`);
    this.element.append(quote, credit, createButton("main-button", "Look around", onAdmire));
    this.element.inert = true;
  }

  setVisible(isVisible: boolean): void {
    setVisible(this.element, isVisible);
  }
}
