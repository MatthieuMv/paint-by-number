/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 24 colors.
 * Sky, river and ships take turns, near and far. The evening moves on with every one of them.
 */
export const ELEMENT_ORDER = [
  "glow", "farShip", "buoy", "bank", "lightPath", "brownSail", "crimson", "loading", "tug", "hull", "mist", "raft", "blueClouds", "barge",
  "gulls", "masts", "fires", "baskets", "goldClouds", "smack", "redWater", "greatShip", "keelmen", "ridingLights", "anchor", "eveningBlue", "moon",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];
