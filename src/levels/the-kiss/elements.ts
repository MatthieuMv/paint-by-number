/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 22 colors.
 * Colors give in turn to him, on the left, and to her, on the right. The meadow grows between them.
 */
export const ELEMENT_ORDER = [
  "hisFirst", "herFirst", "meadow", "blocks", "rings", "blueFlowers", "hisSecond", "falcon", "herSecond",
  "bells", "yellowFlowers", "hisArm", "herArm", "butterflies", "ovals", "violetFlowers",
  "daisies", "moons", "roseBush", "garland", "stars", "ivy", "violetBush", "spray",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];

export const MEADOW_ORDER = [
  "moss", "thread", "wildflowers", "ledge", "bells", "bough", "eastFlowers", "leaves", "ribbon",
  "cornflowers", "petals", "chains", "eastBough", "olives", "joining", "branch", "highMeadow",
  "crown", "wisteria", "lastBranch", "cascade", "crescent",
] as const;
export type MeadowElement = (typeof MEADOW_ORDER)[number];
