/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 24 colors.
 * The town outside, which moves upside down on the wall, and the still things of the room take turns.
 */
export const ELEMENT_ORDER = [
  "sky", "town", "carpet", "fruit", "river", "pearls", "sunlight", "curtain", "boat", "pitcher", "dust", "bread",
  "map", "jug", "mill", "cloth", "shutters", "letter", "cloudShadows", "rolls", "pot", "swifts", "box", "globe",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];
