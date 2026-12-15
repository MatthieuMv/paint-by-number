/** Cosy groups neighbouring gestures. The last pearl stays in place after its glint. */
export const ELEMENT_ORDER = [
  "jamb", "glass", "sill", "shutter", "hinge", "panes",
  "grain", "bevel", "linen", "fold", "jug", "handle",
  "lid", "reflection", "velvet", "border", "pins", "fineBrush",
  "brush", "thread", "pearls", "clasp", "drop", "morning",
] as const; // prettier-ignore
export type Cue = (typeof ELEMENT_ORDER)[number];
