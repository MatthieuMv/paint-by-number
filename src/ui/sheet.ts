import { createButton, createElement, focusWhenShown, setVisible } from "./elements";

/** A panel that slides over the scene, and leaves the canvas in view. */
export class Sheet {
  readonly element = createElement("div", "sheet is-hidden");
  protected readonly panel = createElement("section", "sheet-panel");
  protected readonly closeButton: HTMLButtonElement;

  constructor(className: string, onClose: () => void) {
    this.panel.classList.add(className);
    this.panel.setAttribute("role", "dialog");
    this.panel.addEventListener("click", (event) => event.stopPropagation());
    this.closeButton = createButton("sheet-close", "", onClose);
    this.element.append(this.panel);
    this.element.inert = true;
    // Tapping the scene closes the panel, like putting it down.
    this.element.addEventListener("click", onClose);
  }

  setOpen(isOpen: boolean): void {
    setVisible(this.element, isOpen);
    if (isOpen) focusWhenShown(this.closeButton);
  }
}
