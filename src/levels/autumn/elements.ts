export const ELEMENT_ORDER = [
  "valley", "vine", "leaves", "cypresses", "lowerLeaves", "firstBunch", "clouds",
  "spray", "wicker", "basketLeaf", "secondBunch", "fields", "harvest", "firstSpill",
  "crown", "ewer", "mist", "tendril", "lastBunch", "lastSpill", "fallingLeaf",
  "distantSwallow", "swallow",
] as const;
export type VintageElement = (typeof ELEMENT_ORDER)[number];
export type Presence = Record<VintageElement, number>;
