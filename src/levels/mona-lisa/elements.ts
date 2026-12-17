/** The 23 reveals in the approved study. Cosy groups neighbouring strokes. */
export const ELEMENT_ORDER = [
  "ridge", "spring", "pool", "bluff", "fields", "highRoad", "hillside", "lowerRoad", "bank", "bend",
  "woods", "scroll", "slope", "leftBase", "leftColumn", "stem", "needles", "crags", "eastBank",
  "rightColumn", "piers", "flowers", "bridge",
] as const; // prettier-ignore

export type Cue = (typeof ELEMENT_ORDER)[number];
