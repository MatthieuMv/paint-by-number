/** The First Visitor. Keep the cup and the board beneath it in this order on both cuts. */
export const ELEMENT_ORDER = [
  "child", "lean", "rail", "water", "sail", "sky", "cape", "pine", "fuji", "flotilla",
  "rod", "curtain", "breeze", "server", "tray", "tea", "bowl", "look", "plovers", "bow",
] as const;

export type Reward = (typeof ELEMENT_ORDER)[number];
