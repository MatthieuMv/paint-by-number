import { blends, layeredDebussy, type Blend } from "../../../src/config/starryMusicConfig";

export const layers = {
  strings: "Foundation",
  harmony: "Enrichment",
  orchestra: "Orchestra",
};

export const layerParts = [
  "Viola, cello, plucked bass & chords",
  "Harp figures, cymbal & horns",
  "Woodwinds & soft violins",
];

export type LayerLevels = [number, number, number];

function swell(progress: number, start: number, end: number) {
  const fraction = Math.max(0, Math.min(1, (progress - start) / (end - start)));
  return fraction * fraction * (3 - 2 * fraction);
}

export function layersAt(progress: number): LayerLevels {
  // Overlap the two entrances so there is no plateau halfway through the painting.
  const { enrichmentFull, orchestraStart } = layeredDebussy;
  return [1, swell(progress, 0, enrichmentFull), swell(progress, orchestraStart, 100)];
}

// Keep the opening balance of Evolving Debussy. The upper melody now doubles
// the viola throughout, so give the violin octaves less weight than the winds.
export function layerBlend([strings, harmony, orchestra]: LayerLevels): Blend {
  const [chords, duo] = blends[0]!;
  const { harp, violins, winds, horns } = layeredDebussy;
  return [chords * strings, duo * strings, harp * harmony, violins * orchestra, winds * orchestra, horns * harmony];
}
