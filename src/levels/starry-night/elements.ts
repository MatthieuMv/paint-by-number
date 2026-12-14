/** Cut-independent entrances of The Cypress and the Wind, in the approved order. */
export const ELEMENT_ORDER = [
  "irises", "wheat", "eveningStar", "gold", "poppies", "wind", "westStar",
  "village", "blue", "hay", "sapling", "eastWheat", "eastStar", "branches",
  "constellation", "crown", "tip", "path", "spiral", "violets", "highStar",
  "litWheat", "chair", "steeple", "straw", "redFlowers", "lastStar",
  "gust", "moon", "moonlight",
] as const;

export type Reward = (typeof ELEMENT_ORDER)[number];
