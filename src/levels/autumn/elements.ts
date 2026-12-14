/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 23 colors.
 * First a heap of fruit, in front of the painting and behind it. Nobody is there before the two cheeks and the nose:
 * his neck comes just before them, or he would already stand there on a wide screen.
 */
export const ELEMENT_ORDER = [
  "melon", "apples", "savoy", "blackGrapes", "onions", "millet", "pomegranate", "greenGrapes", "artichoke", "squash", "cheeks", "sheaf",
  "maize", "leafyGrapes", "whiteGrapes", "leeks", "pods", "olives", "crown", "peppers", "eyebrows", "cherries", "fig", "ivy",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];
