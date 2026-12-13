export interface SavedPainting {
  /** Identifies the region map: numbers mean nothing on another one. */
  version: string;
  filledRegions: number[];
  selectedColor: number | null;
}

export interface SavedSettings {
  muted: boolean;
}

type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY_PREFIX = "painted-atmospheres";
const DEFAULT_SETTINGS: SavedSettings = { muted: false };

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
    return { ...DEFAULT_SETTINGS, ...this.read<Partial<SavedSettings>>("settings") };
  }

  saveSettings(settings: SavedSettings): void {
    this.write("settings", settings);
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
