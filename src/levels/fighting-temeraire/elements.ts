export const ELEMENT_ORDER = [
  "mist", "shore", "piling", "marks", "sail", "light", "rope", "wharf",
  "gulls", "mooring", "tide", "bell", "gold", "tender", "coil", "inland",
  "lamp", "passage", "ripples", "departure", "wick", "veil", "flock", "bells",
] as const;
export type RiverElement = (typeof ELEMENT_ORDER)[number];
