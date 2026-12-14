/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 24 colors.
 * Hills first, then what sleeps on them; large and small take turns, near and far. The great horse comes last.
 */
export const ELEMENT_ORDER = [
  "yellowHill", "redHill", "plumHill", "violetMountain", "dog", "trunk", "fox", "roseSky", "blades", "deer", "orangeHill", "cow", "emeraldHill",
  "mane", "firHill", "bluePair", "agave", "disc", "roseHill", "fawn", "peaks", "thinTrunk", "clouds", "rainbow", "morning", "horse",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];
