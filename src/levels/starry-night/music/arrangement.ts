import { TRIO } from "../../../config/starryMusicConfig";

// The score calls the inner chords "foundation". The plucked bass has its own
// channel so it can play with the added viola and cello from the first color.
export const groups = ["foundation", "duo", "ripples", "violins", "winds", "horns", "bass"] as const;
export type SectionLevels = [chords: number, duo: number, ripples: number, violins: number,
  winds: number, horns: number, bass: number];
export type LayerLevels = [strings: number, harmony: number, orchestra: number];

/** Painting progress alone controls the mix, including on repeat and restore. */
export function trioAt(progress: number): LayerLevels {
  const { opening, enrichmentLift, orchestraStart } = TRIO;
  const percent = Math.max(0, Math.min(100, progress));
  const fraction = percent / 100;
  // Leave room for the harps early and keep all three layers growing to the end.
  const strings = opening + (1 - opening) * fraction ** 2;
  const harmony = fraction + enrichmentLift * fraction * (1 - fraction);
  const orchestra = Math.max(0, (percent - orchestraStart) / (100 - orchestraStart));
  return [strings, harmony, orchestra];
}

export function trioBlend([strings, harmony, orchestra]: LayerLevels): SectionLevels {
  return [harmony, strings, harmony, orchestra, orchestra, orchestra, strings];
}
