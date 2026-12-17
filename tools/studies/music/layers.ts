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

export function layersAt(progress: number): LayerLevels {
  const { foundation, enrichmentLift, orchestraStart } = layeredDebussy;
  const percent = Math.max(0, Math.min(100, progress));
  const fraction = percent / 100;
  // Give the harp a little more presence early, while preserving growth all
  // the way to completion. The upper melody keeps a steady rise to the end.
  const enrichment = fraction + enrichmentLift * fraction * (1 - fraction);
  const orchestra = Math.max(0, (percent - orchestraStart) / (100 - orchestraStart));
  return [foundation, enrichment, orchestra];
}

// Preserve the ratio of bass and chords to the duo at any Foundation setting.
export function layerBlend([strings, harmony, orchestra]: LayerLevels): Blend {
  const [chords, duo] = blends[0]!;
  const { harp, violins, winds, horns } = layeredDebussy;
  return [chords * strings, duo * strings, harp * harmony, violins * orchestra, winds * orchestra, horns * harmony];
}
