import { NUMBER_SIZES, type Comfort } from "./comfort";
import { isLanguage, type Language } from "../i18n/language";
import { CUTS, type Cut } from "../levels/level";

export interface SavedPainting {
  /** Identifies the region map: numbers mean nothing on another one. */
  version: string;
  filledRegions: number[];
  selectedColor: number | null;
}

export interface SavedSettings extends Omit<Comfort, "reducedMotion"> {
  muted: boolean;
  cut: Cut;
  /** Null until the player chooses one: the language of the device is used. */
  language: Language | null;
  /** Null until the player chooses: the setting of the device is used. */
  reducedMotion: boolean | null;
}

type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY_PREFIX = "painted-atmospheres";
const DEFAULT_SETTINGS: SavedSettings = { muted: false, cut: "cosy", language: null, colorblind: false, numberSize: "normal", reducedMotion: null };

/** Local progress. Storage can be missing or full (private browsing): the game then simply forgets. */
export class SaveSystem {
  constructor(private readonly storage: KeyValueStorage | null) {}

  static forBrowser(): SaveSystem {
    try {
      return new SaveSystem(window.localStorage);
    } catch {
      return new SaveSystem(null);
    }
  }

  loadPainting(identifier: string, version: string): SavedPainting | null {
    const saved = this.read<Partial<SavedPainting>>(`painting:${identifier}`);
    if (!saved || saved.version !== version || !Array.isArray(saved.filledRegions)) return null;
    return {
      version,
      filledRegions: saved.filledRegions.filter(Number.isInteger),
      selectedColor: Number.isInteger(saved.selectedColor) ? saved.selectedColor! : null,
    };
  }

  savePainting(identifier: string, painting: SavedPainting): void {
    this.write(`painting:${identifier}`, painting);
  }

  loadSettings(): SavedSettings {
    const saved = this.read<Partial<SavedSettings>>("settings") ?? {};
    return {
      muted: saved.muted === true,
      cut: CUTS.find((cut) => cut === saved.cut) ?? DEFAULT_SETTINGS.cut,
      language: isLanguage(saved.language) ? saved.language : DEFAULT_SETTINGS.language,
      colorblind: saved.colorblind === true,
      numberSize: NUMBER_SIZES.find((size) => size === saved.numberSize) ?? DEFAULT_SETTINGS.numberSize,
      reducedMotion: typeof saved.reducedMotion === "boolean" ? saved.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
    };
  }

  /** Changes some settings and keeps the others. */
  saveSettings(changes: Partial<SavedSettings>): void {
    this.write("settings", { ...this.loadSettings(), ...changes });
  }

  private read<Value>(name: string): Value | null {
    try {
      const text = this.storage?.getItem(`${KEY_PREFIX}:${name}`);
      return text ? (JSON.parse(text) as Value) : null;
    } catch {
      return null;
    }
  }

  private write(name: string, value: unknown): void {
    try {
      this.storage?.setItem(`${KEY_PREFIX}:${name}`, JSON.stringify(value));
    } catch {
      // Losing the save is better than interrupting the game.
    }
  }
}
