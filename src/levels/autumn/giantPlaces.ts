import type { HomeView } from "../../scene/cameraRig";

/** Where the giant stands. His head keeps the proportions of the Vertumnus, the portrait it comes from. */
export interface GiantFrame {
  /** Beside the canvas on a wide screen. On a phone he looks over its upper edge. */
  isBeside: boolean;
  /** Painting units covered by the whole width of the portrait. */
  width: number;
  /** Place of the middle of his nose, in painting units, while he sleeps. */
  x: number;
  y: number;
  /** The same point in the portrait, in hundredths of its width. */
  anchor: { x: number; y: number };
  /** Higher once he is awake, in painting units. */
  rise: number;
  /** Turn of the whole portrait, in radians. */
  tilt: number;
  /** His head hangs this much more while he sleeps, around his chin. */
  nod: number;
}

/** In hundredths of the width of the portrait: the bridge of the nose, between both eyes and the cheeks. */
const CANVAS_LINE = { x: 45, y: 40.2 };
const NOSE = { x: 45, y: 37.2 };
export const CHIN = { x: 46, y: 64 };

const HALF_CANVAS = 5;
/** Free width needed on each side of the canvas before he moves from above it to its left. */
const SMALLEST_SIDE = 5;
/** The wide screen that places are written for: 1280 by 720. */
const WIDE_SIDE = 11.45;
/** `above`: free height over the canvas that his size is made for. A standing tablet has less: he is smaller there. */
const PHONE = { width: 12.1, rise: 2.35, above: 4.8, smallest: 0.74 };
const WIDE = { width: 16.4, x: -10.7, y: 1.35, tilt: -0.09, nod: -0.075, rise: 0.12 };
const SMALLEST_SIZE = 0.62;

/** Share of the size and of the distances written for a wide screen. */
export function sideScale(home: HomeView): number {
  return Math.min(Math.max((home.width / 2 - HALF_CANVAS) / WIDE_SIDE, SMALLEST_SIZE), 1);
}

export function giantFrame(home: HomeView, paintingHeight: number): GiantFrame {
  const side = home.width / 2 - HALF_CANVAS;
  if (side < SMALLEST_SIDE) {
    const size = Math.min(Math.max((home.centerY + (home.height - paintingHeight) / 2) / PHONE.above, PHONE.smallest), 1);
    return { isBeside: false, width: PHONE.width * size, x: 0, y: paintingHeight / 2, anchor: CANVAS_LINE, rise: PHONE.rise * size, tilt: 0, nod: 0 };
  }
  const scale = sideScale(home);
  const x = -HALF_CANVAS - (Math.abs(WIDE.x) - HALF_CANVAS) * scale;
  return { isBeside: true, width: WIDE.width * scale, x, y: WIDE.y, anchor: NOSE, rise: WIDE.rise, tilt: WIDE.tilt, nod: WIDE.nod };
}

/** Everything written for a wide screen keeps its distance to the canvas, in proportion. */
export function besideCanvas(home: HomeView, x: number): number {
  const scale = sideScale(home);
  return Math.abs(x) <= HALF_CANVAS ? x : Math.sign(x) * (HALF_CANVAS + (Math.abs(x) - HALF_CANVAS) * scale);
}
