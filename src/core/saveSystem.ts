import { NUMBER_SIZES, type PlayerSettings } from "./comfort";
import { isLanguage, type Language } from "../i18n/language";
import { CUTS, type Cut } from "../levels/level";

export interface SavedPainting {
  /** Identifies the region map: numbers mean nothing on another one. */
  version: string;
  filledRegions: number[];
  selectedColor: number | null;
  /** From 0 to 1, for the wall. Missing in saves made before it existed. */
  progress?: number;
}

export interface SavedSettings extends Omit<PlayerSettings, "sound" | "reducedMotion"> {
  muted: boolean;
  cut: Cut;
  /** Identifier of the painting opened last. Null until the player opens one. */
  painting: string | null;
  /** Null until the player chooses one: the language of the device is used. */
  language: Language | null;
  /** Null until the player chooses: the setting of the device is used. */
  reducedMotion: boolean | null;
}

type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** The cosy cut has the plain name, which older saves also use. */
export function saveNameOf(painting: string, cut: Cut): string {
  return cut === "cosy" ? painting : `${painting}:${cut}`;
}

/** Isolate quick whole-color experiments from player progress on the same host. */
const PREVIEW_NAMES: Record<string, string> = { "music-study": "music", "wave-music-study": "wave-music", "pearl-music-study": "pearl-music", "hill-music-study": "hill-music", "turner-music-study": "turner-music", "loggia-music-study": "loggia-music", "klee-music-study": "klee-music", "visitor-study": "visitor", "cypress-study": "cypress", "vintage-study": "vintage", "garden-study": "garden", "hill-study": "hill", "mooring-study": "mooring", "star-study": "star", "meadow-study": "meadow", "loggia-study": "loggia", "room-study": "light" };
const preview = PREVIEW_NAMES[import.meta.env.MODE];
/** Keep the working title for all existing saves. */
const KEY_PREFIX = preview ? `allegory-${preview}-preview` : "painted-atmospheres";
const DEFAULT_SETTINGS: SavedSettings = { muted: false, cut: "cosy", painting: null, language: null, numberSize: "normal", reducedMotion: null, developerMode: false };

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
      progress: saved.progress,
    };
  }

  /** How far the player is in one cut of a painting. */
  progressOf(painting: string, cut: Cut): number {
    return this.read<Partial<SavedPainting>>(`painting:${saveNameOf(painting, cut)}`)?.progress ?? 0;
  }

  /** The furthest the player went in a painting, whatever the cut. */
  bestProgress(painting: string): number {
    return Math.max(...CUTS.map((cut) => this.progressOf(painting, cut)));
  }

  savePainting(identifier: string, painting: SavedPainting): void {
    this.write(`painting:${identifier}`, painting);
  }

  loadSettings(): SavedSettings {
    const saved = this.read<Partial<SavedSettings>>("settings") ?? {};
    return {
      muted: saved.muted === true,
      cut: CUTS.find((cut) => cut === saved.cut) ?? DEFAULT_SETTINGS.cut,
      painting: typeof saved.painting === "string" ? saved.painting : DEFAULT_SETTINGS.painting,
      language: isLanguage(saved.language) ? saved.language : DEFAULT_SETTINGS.language,
      numberSize: NUMBER_SIZES.find((size) => size === saved.numberSize) ?? DEFAULT_SETTINGS.numberSize,
      reducedMotion: typeof saved.reducedMotion === "boolean" ? saved.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
      developerMode: typeof saved.developerMode === "boolean" ? saved.developerMode : Boolean(preview),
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
