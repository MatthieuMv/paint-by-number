/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 23 colors.
 * The water goes one stage further at every third color or so, and every color brings something that a phone shows between the pots and the canvas. The stages are in their order along the river: no stage can be missing.
 */
export const ELEMENT_ORDER = [
  "range", "spring", "crag", "highLake", "valley", "mountains", "strata", "oak", "fall", "willows", "writing", "tarn",
  "river", "marigold", "broadWater", "bridge", "boat", "canal", "blackberry", "sittingCat", "cage", "sedge", "ditch",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];

/** In the order of the approved loggia study. Adjacent pairs share a pot in Cosy. */
export const LOGGIA_ORDER = [
  "ridge", "spring", "pool", "bluff", "fields", "highRoad", "cypresses", "lowerRoad", "bank", "bend",
  "woods", "grove", "slope", "leftBase", "leftColumn", "stem", "needles", "crags", "eastBank",
  "rightColumn", "piers", "flowers", "bridge",
] as const; // prettier-ignore

export type LoggiaElement = (typeof LOGGIA_ORDER)[number];
