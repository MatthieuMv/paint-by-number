/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 24 colors.
 * The town outside, which moves upside down on the wall, and the still things of the room take turns.
 */
export const ELEMENT_ORDER = [
  "sky", "carpet", "town", "fruit", "river", "pearls", "sunlight", "curtain", "barge", "pitcher", "dust", "bread",
  "map", "jug", "women", "globe", "cloth", "shutters", "letter", "cloudShadows", "rolls", "swifts", "box", "pot",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];
