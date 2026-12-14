import { mix } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";

/** A place in the framed view, in painting units: the middle of the foot of a thing, and its width. */
export interface Spot {
  x: number;
  y: number;
  width: number;
}

export interface Spots {
  portrait: Spot;
  landscape: Spot;
}

/** A place on the table: the middle of the foot, from 0 at its far edge to 1 at its near edge. Further is over the edge. */
export interface TableSpot {
  x: number;
  forward: number;
  width: number;
}

export interface TableSpots {
  portrait: TableSpot;
  landscape: TableSpot;
}

/** The phone that portrait places are written for: 390 by 844. */
const TALL_PHONE = { width: 10.64, paletteTop: -9.05, top: 10.9 };
/** The palette is this many times higher than what it moves the middle of the view by. */
const PALETTE_SHARE = 4.86;
/** Below and above a canvas that almost fills the height, things may disappear a little behind the palette, but stay large enough to be seen. */
const SMALLEST_FIT = 0.6;
/** Widths of the view between which things move from above and below the canvas to both sides. A standing tablet still counts as a phone. */
const SIDE_ROOM = { none: 13.5, full: 22 };
/** The wide screen that landscape places are written for: 1280 by 720. */
const WIDE_SCREEN = { width: 32.4 };
const HALF_CANVAS = 5;
/** Height of the far edge of the table, hidden by the canvas. */
const TABLE_BACK = { portrait: -5.45, landscape: -3.9 };
/** The near edge, above the palette. */
const FRONT_ABOVE_PALETTE = { portrait: 0.35, landscape: 0.2 };
/** Below the canvas on a tall phone. */
const TABLE_FRONT_BELOW_CANVAS = 2.77;
/** Small things stay this far above the palette on every screen. */
const ABOVE_PALETTE = 0.12;

/** 0 while the canvas fills the width of the screen, 1 when there is room on both sides. */
export function sideShare({ width }: HomeView): number {
  return Math.min(Math.max((width - SIDE_ROOM.none) / (SIDE_ROOM.full - SIDE_ROOM.none), 0), 1);
}

export function topOf(home: HomeView): number {
  return home.centerY + home.height / 2;
}

/** Highest point of the palette. */
export function paletteTopOf(home: HomeView): number {
  return -(home.height / 2 + home.centerY * (PALETTE_SHARE - 1));
}

/** How much of the size it has on a tall phone a thing below the canvas can keep. */
function fitBelow(home: HomeView, canvasBottom: number): number {
  return Math.min(Math.max((canvasBottom - paletteTopOf(home)) / (canvasBottom - TALL_PHONE.paletteTop), SMALLEST_FIT), 1);
}

/** Heights of the far and near edges of the table. */
export function tableEdges(home: HomeView, canvasBottom: number): { back: number; front: number } {
  const share = sideShare(home);
  const palette = paletteTopOf(home);
  const belowCanvas = Math.min(palette + FRONT_ABOVE_PALETTE.portrait, canvasBottom - TABLE_FRONT_BELOW_CANVAS * fitBelow(home, canvasBottom));
  return { back: mix(TABLE_BACK.portrait, TABLE_BACK.landscape, share), front: mix(belowCanvas, palette + FRONT_ABOVE_PALETTE.landscape, share) };
}

/** Where something stands on this screen: below the canvas on a phone, beside it on a wide screen. What is small stays in front, above the palette. */
export function spotOnTable(home: HomeView, { portrait, landscape }: TableSpots, canvasBottom: number, isSmall = false): Spot {
  const share = sideShare(home);
  const fit = fitBelow(home, canvasBottom);
  const { back, front } = tableEdges(home, canvasBottom);
  const phone = { x: (portrait.x * home.width) / TALL_PHONE.width, y: mix(back, front, portrait.forward), width: portrait.width * fit };
  const spot = blend(phone, beside(home, { ...landscape, y: mix(back, front, landscape.forward) }), share);
  return isSmall ? { ...spot, y: Math.max(spot.y, paletteTopOf(home) + ABOVE_PALETTE) } : spot;
}

/** Things around the top of the canvas follow the upper edge of the screen. The ones that leave the screen by its sides keep their size. */
export function spotOnWall(home: HomeView, { portrait, landscape }: Spots, canvasTop: number, keepsSize = false): Spot {
  const fit = keepsSize ? 1 : Math.min(Math.max((topOf(home) - canvasTop) / (TALL_PHONE.top - canvasTop), SMALLEST_FIT), 1);
  const phone = { x: (portrait.x * home.width) / TALL_PHONE.width, y: canvasTop + (portrait.y - canvasTop) * fit, width: portrait.width * fit };
  return blend(phone, beside(home, landscape), sideShare(home));
}

/** Keeps its place in the room between the canvas and the edge of the screen. */
function beside(home: HomeView, spot: Spot): Spot {
  const room = (home.width / 2 - HALF_CANVAS) / (WIDE_SCREEN.width / 2 - HALF_CANVAS);
  const distance = (Math.abs(spot.x) - HALF_CANVAS) * Math.max(room, 0);
  return { x: Math.sign(spot.x) * (HALF_CANVAS + distance), y: spot.y, width: spot.width * Math.min(Math.max(room, SMALLEST_FIT), 1) };
}

function blend(start: Spot, end: Spot, share: number): Spot {
  return { x: mix(start.x, end.x, share), y: mix(start.y, end.y, share), width: mix(start.width, end.width, share) };
}
