/**
 * What each color brings, in the order of the walk: the line goes on from exactly where it stopped.
 * The same order as `ELEMENT_ORDER` in `tools/pipeline/scenes/red_balloon.py`.
 */
export const ELEMENT_ORDER = [
  "house", "stair", "church", "bridge", "fir",
  "sun", "telegraph", "kite", "kiteTail", "ladder",
  "ship", "fish", "wheel", "horse", "flag",
  "bird", "crank", "town", "smoke", "stars",
  "cat", "lamp", "fermata", "garden", "hem", "walker",
] as const;

export type ElementName = (typeof ELEMENT_ORDER)[number];
