/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 24 colors.
 * Hills first, then what sleeps on them; large and small take turns, near and far. The great horse comes last.
 */
export const ELEMENT_ORDER = [
  "yellowHill", "redHill", "plumHill", "violetMountain", "fox", "trunk", "dog", "roseSky", "blades", "roseHill", "cat", "firHill", "orangeHill",
  "cow", "emeraldHill", "bull", "peaks", "disc", "agave", "thinTrunk", "clouds", "rainbow", "morning", "mane", "horse",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];
