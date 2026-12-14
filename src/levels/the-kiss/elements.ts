/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 18 colors.
 * Colors give in turn to him, on the left, and to her, on the right. The meadow grows between them.
 */
export const ELEMENT_ORDER = [
  "hisFirst", "herFirst", "meadow", "blocks", "rings", "blueFlowers", "hisSecond", "falcon", "herSecond",
  "bells", "seal", "redDisc", "yellowFlowers", "hisArm", "herArm", "butterflies", "dust", "violetFlowers",
  "eyes", "ovals", "daisies", "moons", "garland", "stars", "ivy", "violetBush", "roseBush", "spray",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];
