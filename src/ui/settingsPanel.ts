import { NUMBER_SIZES, type NumberSize, type PlayerSettings } from "../core/comfort";
import { texts, whenTranslated } from "../i18n/language";
import { Choice } from "./choice";
import { createButton, createElement, focusWhenShown, setVisible } from "./elements";

type Switch = "colorblind" | "reducedMotion" | "developerMode";

interface SettingsHandlers {
  onChange(changes: Partial<PlayerSettings>): void;
  onClose(): void;
}

/** Comfort settings and developer mode. The panel leaves the canvas in view, so every change shows at once. */
export class SettingsPanel {
  readonly element = createElement("div", "settings is-hidden");
  private readonly panel = createElement("section", "settings-panel");
  private readonly switches: Record<Switch, HTMLButtonElement>;
  private readonly sizeChoice: Choice<NumberSize>;

  constructor(private readonly handlers: SettingsHandlers) {
    this.switches = {
      colorblind: this.createSwitch("colorblind"),
      reducedMotion: this.createSwitch("reducedMotion"),
      developerMode: this.createSwitch("developerMode"),
    };
    this.sizeChoice = new Choice("size-choice", NUMBER_SIZES, (numberSize) => handlers.onChange({ numberSize }));
    const sizeLabel = createElement("p", "settings-label");
    const closeButton = createButton("settings-close", "", () => this.close());
    this.panel.setAttribute("role", "dialog");
    this.panel.append(this.switches.colorblind, this.switches.reducedMotion, sizeLabel, this.sizeChoice.element, this.switches.developerMode, closeButton);
    this.panel.addEventListener("click", (event) => event.stopPropagation());
    this.element.append(this.panel);
    this.element.inert = true;
    // Tapping the scene closes the panel, like putting it down.
    this.element.addEventListener("click", () => this.close());
    this.element.addEventListener("keydown", (event) => event.key === "Escape" && this.close());

    whenTranslated(() => {
      this.panel.setAttribute("aria-label", texts().settings);
      this.switches.colorblind.firstElementChild!.textContent = texts().colorblindMode;
      this.switches.reducedMotion.firstElementChild!.textContent = texts().reducedMotion;
      this.switches.developerMode.firstElementChild!.textContent = texts().developerMode;
      sizeLabel.textContent = texts().numberSize;
      this.sizeChoice.setLabels(texts().numberSize, texts().numberSizes);
      closeButton.textContent = texts().done;
    });
  }

  private createSwitch(name: Switch): HTMLButtonElement {
    const button = createButton("settings-switch", "", () => this.handlers.onChange({ [name]: button.getAttribute("aria-checked") !== "true" }));
    button.setAttribute("role", "switch");
    button.append(createElement("span", "settings-label"), createElement("span", "switch-track"));
    return button;
  }

  show(settings: PlayerSettings): void {
    this.switches.colorblind.setAttribute("aria-checked", String(settings.colorblind));
    this.switches.reducedMotion.setAttribute("aria-checked", String(settings.reducedMotion));
    this.switches.developerMode.setAttribute("aria-checked", String(settings.developerMode));
    this.sizeChoice.select(settings.numberSize);
  }

  open(): void {
    setVisible(this.element, true);
    focusWhenShown(this.switches.colorblind);
  }

  private close(): void {
    setVisible(this.element, false);
    this.handlers.onClose();
  }
}
