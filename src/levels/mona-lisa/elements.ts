/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 23 colors.
 * The water goes one stage further at every third color or so. The stages are in their order along the river: no stage can be missing.
 */
export const ELEMENT_ORDER = [
  "range", "spring", "crag", "highLake", "mountains", "oak", "strata", "fall", "tarn", "writing", "willows",
  "valley", "river", "bridge", "marigold", "broadWater", "boat", "blackberry", "sittingCat", "canal", "sedge", "cage", "sleepingCat", "ditch",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];
