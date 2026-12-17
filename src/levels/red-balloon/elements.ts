export const ELEMENT_ORDER = [
  "window", "chimneys", "neighbors", "lantern", "tower", "belfry", "smoke", "swifts",
  "sunset", "child", "thread", "cat", "wind", "flock", "dust", "spark",
  "unspool", "milkyWay", "higher", "sparks", "above", "night", "taut", "star",
] as const;
export type RooftopElement = (typeof ELEMENT_ORDER)[number];
