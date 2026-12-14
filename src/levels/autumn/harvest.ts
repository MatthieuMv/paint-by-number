import type { ElementName } from "./elements";
import type { Motion } from "./falling";

/**
 * "native": where Arcimboldo put it in the Vertumnus.
 * `on`: somewhere else in that portrait, in hundredths of its width.
 * `at`: around the canvas, in painting units. The width is the one of the picture, shadow included.
 */
export type Place = "native" | { on: [x: number, y: number, width: number] | "native"; turn?: number } | { at: [x: number, y: number, width: number]; turn?: number };

/** What a fruit lies on: it goes up when they arrive. "crown" stands on everything, "face" on the neck and the beard. */
export type Support = "crown" | "face" | "beard" | "body";

export interface Fruit {
  element: ElementName;
  picture: string;
  /** Where it is on each screen. Nowhere when it is left out. */
  phone?: Place;
  wide?: Place;
  motion?: Motion;
  /** Seconds after the first thing of its element. */
  delay?: number;
  /** Moves with his head. */
  support?: Support;
  isMirrored?: boolean;
  /** Hangs: from time to time it gives way under its own weight. */
  hangs?: boolean;
  /** Part of the face that moves when he wakes up. */
  part?: "podLeft" | "podRight" | "eye" | "cheek" | "moustacheLeft" | "moustacheRight" | "mouth";
}

const native = "native";

/** From back to front, in three layers: the giant, the fruits inside the vat, the ones that hang over its rim. */
export const GIANT: readonly Fruit[] = [
  { element: "ivy", picture: "ivy", phone: { on: [58, 2.5, 25], turn: -0.5 }, wide: { on: [57, 2, 24], turn: -0.5 }, motion: "float", support: "crown" },
  { element: "sheaf", picture: "small_sheaf", phone: { on: [24, 2, 17], turn: -2.5 }, motion: "float", support: "crown" },
  { element: "sheaf", picture: "ear_long", wide: { at: [7.2, 0.15, 3.5], turn: 2.25 }, motion: "float", support: "body", delay: 0.1 },
  { element: "sheaf", picture: "ear_long", wide: { at: [7.95, 0.5, 3.7], turn: 1.85 }, motion: "float", support: "body", delay: 0.1 },
  { element: "sheaf", picture: "ear_long", wide: { at: [8.75, 0.55, 3.8], turn: 1.45 }, motion: "float", support: "body", delay: 0.1 },
  { element: "sheaf", picture: "ear_long", wide: { at: [9.5, 0.2, 3.6], turn: 1.05 }, motion: "float", support: "body", delay: 0.1 },
  { element: "sheaf", picture: "ear_long", wide: { at: [10, -0.45, 3.3], turn: 0.65 }, motion: "float", support: "body", delay: 0.1 },
  { element: "sheaf", picture: "sheaf", wide: { at: [10.1, -6.6, 11.8], turn: 0.28 }, support: "body" },
  { element: "sheaf", picture: "ear_long", wide: { at: [7.6, -4.3, 3.2], turn: 1.75 }, motion: "float", support: "body", delay: 0.25 },
  { element: "sheaf", picture: "ear_long", wide: { at: [9.6, -4.2, 3.2], turn: 2.05 }, motion: "float", support: "body", delay: 0.3 },
  { element: "savoy", picture: "great_leaf", wide: { on: [23, 89, 34], turn: -0.05 }, motion: "float", delay: 0.25, support: "body", isMirrored: true },
  { element: "savoy", picture: "pale_cabbage", wide: { on: [22, 104, 46], turn: 0.05 }, delay: 0.5, support: "body", isMirrored: true },
  { element: "melon", picture: "chest", wide: { on: native }, support: "body" },
  { element: "leeks", picture: "leeks", wide: { on: [74.5, 69.5, 19] }, support: "body" },
  { element: "squash", picture: "black_grapes", wide: { on: [47.5, 68, 24], turn: -0.6 }, support: "body" },
  { element: "squash", picture: "celery", wide: { on: native }, support: "body", delay: 0.18 },
  { element: "squash", picture: "squash", wide: { on: native }, support: "body" },
  { element: "squash", picture: "pale_onion", wide: { on: native }, support: "body", delay: 0.3 },
  { element: "onions", picture: "onions", wide: { on: native }, support: "body" },
  { element: "squash", picture: "turnip", wide: { on: native }, support: "body", delay: 0.42 },

  { element: "crown", picture: "ear_long", phone: { on: [67.5, 2.5, 21], turn: 0.95 }, wide: { on: [67.5, 2.5, 21], turn: 0.95 }, motion: "dart", support: "crown", hangs: true, delay: 0.1 },
  { element: "crown", picture: "ear_high", phone: { on: [33, 2.5, 14], turn: -1.05 }, wide: { on: [33, 2.5, 14], turn: -1.05 }, motion: "dart", support: "crown", delay: 0.2 },
  { element: "crown", picture: "ear_left", phone: { on: [42, 0, 15], turn: -1.5 }, wide: { on: [42, 0, 15], turn: -1.5 }, motion: "dart", support: "crown", delay: 0.3 },
  { element: "crown", picture: "ear_long", phone: { on: [51.5, -0.5, 18], turn: 1.4 }, wide: { on: [51.5, -0.5, 18], turn: 1.4 }, motion: "dart", support: "crown", delay: 0.4 },
  { element: "crown", picture: "ear_high", phone: native, wide: native, motion: "dart", support: "crown", hangs: true, delay: 0.5 },
  { element: "crown", picture: "ear_left", phone: native, wide: native, motion: "dart", support: "crown", hangs: true, delay: 0.6 },
  { element: "eyebrows", picture: "ear_low", phone: native, wide: native, motion: "dart", support: "crown", delay: 0.7 },
  { element: "eyebrows", picture: "ear_long", phone: native, wide: native, motion: "dart", support: "crown", hangs: true, delay: 0.8 },

  { element: "blackGrapes", picture: "black_grapes", phone: { on: [64.2, 28, 20], turn: 0.5 }, wide: { on: [64.2, 28, 20], turn: 0.5 }, support: "crown" },
  { element: "blackGrapes", picture: "black_grapes", phone: { on: [28.6, 29.5, 16], turn: -0.5 }, wide: { on: [28.6, 29.5, 16], turn: -0.5 }, support: "crown", isMirrored: true, delay: 0.25 },
  { element: "whiteGrapes", picture: "black_grapes", phone: { on: [51, 11, 15], turn: 0.9 }, wide: { on: [51, 11, 15], turn: 0.9 }, support: "crown" },
  { element: "maize", picture: "maize", phone: native, wide: native, support: "crown" },
  { element: "maize", picture: "ear_front", phone: native, wide: native, motion: "dart", support: "crown", hangs: true, delay: 0.6 },
  { element: "fig", picture: "fig", phone: native, wide: native, support: "face", hangs: true },
  { element: "olives", picture: "yellow_grapes", phone: native, wide: native, support: "crown", hangs: true },
  { element: "melon", picture: "melon", phone: native, wide: native, motion: "rollFromLeft", support: "crown", delay: 0.1 },
  { element: "greenGrapes", picture: "green_grapes", phone: native, wide: native, support: "crown" },
  { element: "pomegranate", picture: "pomegranate", phone: native, wide: native, support: "crown" },
  { element: "whiteGrapes", picture: "white_grapes", phone: { on: [55, 8, 14] }, wide: { on: [55, 8, 14] }, support: "crown", delay: 0.2 },
  { element: "millet", picture: "millet", phone: { on: [42, 10.6, 18.6] }, wide: { on: [42, 10.6, 18.6] }, motion: "float", support: "crown" },
  { element: "whiteGrapes", picture: "plums", phone: native, wide: native, support: "crown", delay: 0.4 },
  { element: "pomegranate", picture: "green_pears", phone: native, wide: native, support: "crown", delay: 0.28 },
  { element: "olives", picture: "olives", phone: native, wide: native, support: "crown" },
  { element: "fig", picture: "rosehips", phone: native, wide: native, support: "crown", hangs: true, delay: 0.2 },
  { element: "cherries", picture: "rowan", phone: native, wide: native, support: "crown", hangs: true, delay: 0.3 },
  { element: "cherries", picture: "cherries", phone: native, wide: native, support: "crown", hangs: true },

  { element: "eyebrows", picture: "brow_left", phone: native, wide: native, motion: "float", support: "crown" },
  { element: "eyebrows", picture: "brow_right", phone: native, wide: native, motion: "float", support: "crown", delay: 0.35 },
  { element: "pods", picture: "eye_left", phone: native, wide: native, support: "face", part: "eye" },
  { element: "pods", picture: "eye_right", phone: native, wide: native, support: "face", part: "eye", delay: 0.2 },
  { element: "artichoke", picture: "beard", phone: native, wide: native, support: "beard" },
  { element: "cheeks", picture: "cheek_left", phone: native, wide: native, support: "face", part: "cheek" },
  { element: "cheeks", picture: "cheek_right", phone: native, wide: native, support: "face", part: "cheek", delay: 0.16 },
  { element: "cherries", picture: "mouth", phone: native, wide: native, support: "beard", part: "mouth", delay: 0.15 },
  { element: "cheeks", picture: "bags_left", phone: native, wide: native, support: "face", part: "cheek", delay: 0.5 },
  { element: "cheeks", picture: "bags_right", phone: native, wide: native, support: "face", part: "cheek", delay: 0.6 },
  { element: "cheeks", picture: "nose", phone: native, wide: native, support: "face", delay: 0.34 },
  { element: "cheeks", picture: "beard_right", phone: native, wide: native, support: "face", delay: 0.16 },
  { element: "peppers", picture: "moustache_left", phone: native, wide: native, support: "face", part: "moustacheLeft", delay: 0.2 },
  { element: "peppers", picture: "moustache_right", phone: native, wide: native, support: "face", part: "moustacheRight", delay: 0.3 },
  { element: "pods", picture: "pod_left", phone: native, wide: native, support: "face", part: "podLeft" },
  { element: "pods", picture: "pod_right", phone: native, wide: native, support: "face", part: "podRight", delay: 0.2 },
]; // prettier-ignore

/** Their feet are hidden by the front of the vat. The canvas stands behind them: none of them reaches its lower edge. */
export const IN_THE_VAT: readonly Fruit[] = [
  { element: "savoy", picture: "pale_cabbage", wide: { at: [10.2, -11.4, 7.6], turn: 0.06 }, delay: 0.35 },
  { element: "savoy", picture: "savoy", wide: { at: [15.4, -11.9, 7.4], turn: -0.08 }, delay: 0.5, isMirrored: true },
  { element: "artichoke", picture: "artichoke", phone: { at: [2.95, -7.42, 1.9], turn: -0.1 }, wide: { at: [14.6, -6.9, 4.8], turn: -0.15 } },
  { element: "squash", picture: "squash", phone: { at: [4.55, -7.12, 1.75], turn: -1.05 }, motion: "rollFromRight" },
  { element: "squash", picture: "turnip", phone: { at: [1.75, -7.3, 1.25] }, delay: 0.3 },
  { element: "savoy", picture: "savoy", phone: { at: [-4.0, -7.47, 2.7] }, wide: { at: [-7.7, -11, 7.2] } },
  { element: "onions", picture: "onions", phone: { at: [1.45, -7.27, 2.1] }, motion: "rollFromRight" },
  { element: "apples", picture: "red_apple", phone: { at: [0.1, -7.07, 1.62] }, wide: { at: [12.3, -8.3, 3.8] }, delay: 0.3 },
  { element: "apples", picture: "apple", phone: { at: [-1.3, -7.12, 1.7] }, wide: { at: [9.1, -7.7, 4.2] } },
]; // prettier-ignore

export const OVER_THE_RIM: readonly Fruit[] = [
  { element: "sheaf", picture: "ear_long", phone: { at: [2.9, -6.85, 3], turn: 0.1 }, motion: "float" },
  { element: "sheaf", picture: "ear_long", phone: { at: [2.7, -7.1, 3.1], turn: -0.08 }, motion: "float", delay: 0.12 },
  { element: "sheaf", picture: "ear_long", phone: { at: [2.9, -7.4, 2.9], turn: -0.28 }, motion: "float", delay: 0.24 },
  { element: "ivy", picture: "ivy", phone: { at: [-4.25, -7.95, 2.3], turn: 2.5 }, motion: "float", delay: 0.3 },
  { element: "leeks", picture: "black_grapes", phone: { at: [4.4, -7.95, 1.75], turn: -0.15 }, hangs: true },
  { element: "leafyGrapes", picture: "leafy_grapes", phone: { at: [-2.6, -7.87, 1.75], turn: 0.1 }, wide: { at: [-14.4, -4.4, 3.6] }, hangs: true },
  { element: "peppers", picture: "peppers", phone: { at: [0.65, -7.9, 1.4] }, wide: { at: [4.5, -7.75, 2] }, hangs: true },
]; // prettier-ignore
