import { NUMBER_SIZES, type NumberSize, type PlayerSettings } from "../core/comfort";
import { currentLanguage, LANGUAGE_NAMES, LANGUAGES, texts, whenTranslated, type Language } from "../i18n/language";
import { Choice } from "./choice";
import { createButton, createElement } from "./elements";
import { Sheet } from "./sheet";

type Switch = "sound" | "colorblind" | "reducedMotion" | "developerMode";

interface SettingsHandlers {
  onChange(changes: Partial<PlayerSettings>): void;
  onLanguage(language: Language): void;
  onClose(): void;
}

/** Sound, language, comfort and developer mode. Every change shows at once. */
export class SettingsPanel extends Sheet {
  private readonly switches: Record<Switch, HTMLButtonElement>;
  private readonly sizeChoice: Choice<NumberSize>;
  private readonly languageChoice: Choice<Language>;

  constructor(private readonly handlers: SettingsHandlers) {
    super("settings-panel", handlers.onClose);
    this.switches = {
      sound: this.createSwitch("sound"),
      colorblind: this.createSwitch("colorblind"),
      reducedMotion: this.createSwitch("reducedMotion"),
      developerMode: this.createSwitch("developerMode"),
    };
    this.sizeChoice = new Choice("size-choice", NUMBER_SIZES, (numberSize) => handlers.onChange({ numberSize }));
    this.languageChoice = new Choice("language-choice", LANGUAGES, handlers.onLanguage);
    const sizeLabel = createElement("span", "settings-label");
    const languageLabel = createElement("span", "settings-label");
    const { sound, colorblind, reducedMotion, developerMode } = this.switches;
    this.panel.append(sound, this.createRow(languageLabel, this.languageChoice), this.createRow(sizeLabel, this.sizeChoice), colorblind, reducedMotion, developerMode, this.closeButton);

    whenTranslated(() => {
      this.panel.setAttribute("aria-label", texts().settings);
      for (const [name, button] of Object.entries(this.switches)) button.firstElementChild!.textContent = texts().switches[name as Switch];
      sizeLabel.textContent = texts().numberSize;
      this.sizeChoice.setLabels(texts().numberSize, texts().numberSizes);
      languageLabel.textContent = texts().language;
      this.languageChoice.setLabels(texts().language, LANGUAGE_NAMES);
      this.languageChoice.select(currentLanguage());
      this.closeButton.textContent = texts().done;
    });
  }

  private createSwitch(name: Switch): HTMLButtonElement {
    const button = createButton("settings-row", "", () => this.handlers.onChange({ [name]: button.getAttribute("aria-checked") !== "true" }));
    button.setAttribute("role", "switch");
    button.append(createElement("span", "settings-label"), createElement("span", "switch-track"));
    return button;
  }

  private createRow(label: HTMLElement, choice: Choice<string>): HTMLElement {
    const row = createElement("div", "settings-row");
    row.append(label, choice.element);
    return row;
  }

  show(settings: PlayerSettings): void {
    for (const [name, button] of Object.entries(this.switches)) button.setAttribute("aria-checked", String(settings[name as Switch]));
    this.sizeChoice.select(settings.numberSize);
  }
}
