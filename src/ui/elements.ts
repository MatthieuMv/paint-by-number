/** Creates an element with a class and optional text. */
export function createElement<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string, text = ""): HTMLElementTagNameMap[Name] {
  const element = document.createElement(name);
  element.className = className;
  element.textContent = text;
  return element;
}

export function createButton(className: string, label: string, onPress: () => void): HTMLButtonElement {
  const button = createElement("button", className, label);
  button.type = "button";
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onPress();
  });
  return button;
}

export function createIconButton(className: string, label: string, icon: string, onPress: () => void): HTMLButtonElement {
  const button = createButton(`round-button ${className}`, "", onPress);
  button.setAttribute("aria-label", label);
  button.innerHTML = icon;
  return button;
}

export function setVisible(element: HTMLElement, isVisible: boolean): void {
  element.classList.toggle("is-hidden", !isVisible);
  element.inert = !isVisible;
}

/** Moves the keyboard to an element that is just appearing. Browsers refuse while it is still hidden. */
export function focusWhenShown(element: HTMLElement): void {
  window.setTimeout(() => element.focus({ preventScroll: true }), 60);
}

/** White or dark text, whichever reads better on a color. */
export function readableTextColor(color: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16)) as [number, number, number];
  return red * 0.3 + green * 0.59 + blue * 0.11 > 140 ? "#26243a" : "#fff8e8";
}
