import { createButton, createElement } from "./elements";

/** A few options side by side in one pill. The marker slides to the chosen one. */
export class Choice<Value extends string> {
  readonly element: HTMLElement;
  private readonly buttons: Map<Value, HTMLButtonElement>;

  constructor(className: string, values: readonly Value[], onChoose: (value: Value) => void) {
    this.element = createElement("div", `choice ${className}`);
    this.element.setAttribute("role", "group");
    this.element.style.setProperty("--count", String(values.length));
    // A tap that slips between two options must not start the game.
    this.element.addEventListener("click", (event) => event.stopPropagation());
    this.buttons = new Map(values.map((value) => [value, createButton("choice-option", "", () => onChoose(value))]));
    this.element.append(...this.buttons.values());
  }

  select(chosen: Value): void {
    [...this.buttons].forEach(([value, button], index) => {
      button.setAttribute("aria-pressed", String(value === chosen));
      if (value === chosen) this.element.style.setProperty("--chosen", String(index));
    });
  }

  setLabels(groupLabel: string, labels: Record<Value, string>): void {
    this.element.setAttribute("aria-label", groupLabel);
    for (const [value, button] of this.buttons) button.textContent = labels[value];
  }
}
