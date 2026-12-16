export const ELEMENT_ORDER = [
  "body", "eye", "carmine", "fold", "poplar", "grove", "crown", "hollow",
  "hoof", "secondTree", "nearHill", "smallCrown", "ochre", "leaves", "pass", "branch",
  "lily", "fan", "treetops", "violet", "pair", "tips", "flowers", "breath",
] as const;
export type HillElement = (typeof ELEMENT_ORDER)[number];
