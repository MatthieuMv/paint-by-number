import type { Level, PaintingCard } from "./level";
import { greatWaveCard } from "./great-wave/card";
import { starryNightCard } from "./starry-night/card";

export interface CatalogEntry {
  card: PaintingCard;
  /** The code of a level is downloaded only when its painting is chosen. */
  loadLevel(): Promise<Level>;
}

/** Every painting of the game, in the order of the gallery. */
export const CATALOG: readonly [CatalogEntry, ...CatalogEntry[]] = [
  { card: starryNightCard, loadLevel: async () => (await import("./starry-night/level")).starryNight },
  { card: greatWaveCard, loadLevel: async () => (await import("./great-wave/level")).greatWave },
];

/** The first known painting among the names, or the first one of the gallery. */
export function findPainting(...identifiers: (string | null)[]): CatalogEntry {
  for (const identifier of identifiers) {
    const entry = CATALOG.find(({ card }) => card.identifier === identifier);
    if (entry) return entry;
  }
  return CATALOG[0];
}
