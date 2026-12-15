export const ELEMENT_ORDER = [
  "moss", "thread", "wildflowers", "ledge", "bells", "bough", "eastFlowers", "leaves", "ribbon",
  "cornflowers", "petals", "chains", "eastBough", "olives", "joining", "branch", "highMeadow",
  "crown", "wisteria", "lastBranch", "cascade", "crescent",
] as const;
export type MeadowElement = (typeof ELEMENT_ORDER)[number];
