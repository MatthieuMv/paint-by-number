export const ELEMENT_ORDER = [
  "mist", "pool", "buds", "canopy", "garden", "dove", "whiteFlowers", "sun",
  "garland", "thorn", "climber", "blush", "plinth", "opening", "stem", "cluster",
  "trailing", "bank", "spray", "tangle", "ring", "curl", "roses", "clearing",
] as const;
export type GardenElement = (typeof ELEMENT_ORDER)[number];
