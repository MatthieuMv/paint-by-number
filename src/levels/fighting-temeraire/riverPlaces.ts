import { mix } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";

/** A place in the framed view, in painting units: the middle of the waterline of a thing, and its height. */
export interface Spot {
  x: number;
  y: number;
  height: number;
}

export interface Spots {
  /** Cut by the side of the screen: it stays there when the strip gets shorter. The others stay between the piles. */
  holdsToEdge?: boolean;
  portrait: Spot;
  landscape: Spot;
}

/** The phone that portrait places are written for: 390 by 844. */
const TALL_PHONE = { width: 10.64, top: 10.9, paletteTop: -9.05 };
/** The wide screen that landscape places are written for: 1280 by 720. */
const WIDE_SCREEN = { width: 20.4 };
/** The palette is this many times higher than what it moves the middle of the view by. */
const PALETTE_SHARE = 4.86;
const HALF_CANVAS = { width: 5, height: 3.71 };
/** Just under the lower spar: everything in the near water hangs from this line, so the spar never cuts it. */
const NEAR_TOP = -4.4;
/** Widths of the view between which the river moves from above and below the canvas to both sides. */
const SIDE_ROOM = { none: 12, full: 17 };
const SMALLEST_FIT = 0.4;
/** Ships shrink less than the room above the canvas does: they may overlap. */
const SIZE_POWER = 0.65;
const HORIZON = { portrait: 4.95, landscape: 0.75, aboveCanvas: 0.95 };

/** 0 while the canvas fills the width of the screen, 1 when there is room on both sides. */
export function sideShare({ width }: HomeView): number {
  return Math.min(Math.max((width - SIDE_ROOM.none) / (SIDE_ROOM.full - SIDE_ROOM.none), 0), 1);
}

function roomShare(home: HomeView, isAbove: boolean): number {
  const room = isAbove ? home.centerY + home.height / 2 : home.height / 2 + home.centerY * (PALETTE_SHARE - 1);
  const tallRoom = isAbove ? TALL_PHONE.top : -TALL_PHONE.paletteTop;
  return Math.min(Math.max((room - HALF_CANVAS.height) / (tallRoom - HALF_CANVAS.height), SMALLEST_FIT), 1);
}

function nearShare({ height, centerY }: HomeView): number {
  const paletteTop = -(height / 2 + centerY * (PALETTE_SHARE - 1));
  return Math.min(Math.max((NEAR_TOP - paletteTop) / (NEAR_TOP - TALL_PHONE.paletteTop), SMALLEST_FIT), 1);
}

/** Where the far water meets the sky. On a phone it shows above the canvas, so the river goes on behind it. */
export function horizonOf(home: HomeView): number {
  const portrait = HALF_CANVAS.height + Math.max((HORIZON.portrait - HALF_CANVAS.height) * roomShare(home, true), HORIZON.aboveCanvas);
  return mix(portrait, HORIZON.landscape, sideShare(home));
}

/** Turns a place written for the two model screens into a place on this one. */
export function spotOnRiver(home: HomeView, { portrait, landscape, holdsToEdge = false }: Spots): Spot {
  const isAbove = portrait.y > 0;
  const fit = isAbove ? roomShare(home, true) : nearShare(home);
  // Above the canvas, everything keeps its distance to the horizon.
  const portraitY = isAbove ? horizonOf(home) + (portrait.y - HORIZON.portrait) * fit : NEAR_TOP + (portrait.y - NEAR_TOP) * fit;
  // Near things shrink with the strip.
  const nearX = holdsToEdge ? Math.sign(portrait.x) * (home.width / 2 - (TALL_PHONE.width / 2 - Math.abs(portrait.x)) * fit) : portrait.x * Math.sqrt(fit);
  const phone = isAbove
    ? { x: (portrait.x * home.width) / TALL_PHONE.width, y: portraitY, height: portrait.height * fit ** SIZE_POWER }
    : { x: nearX, y: portraitY, height: portrait.height * fit };
  const room = Math.max((home.width / 2 - HALF_CANVAS.width) / (WIDE_SCREEN.width / 2 - HALF_CANVAS.width), 0);
  const wideFit = Math.min(Math.max(room, SMALLEST_FIT), 1.15);
  const wideReach = holdsToEdge
    ? home.width / 2 - (WIDE_SCREEN.width / 2 - Math.abs(landscape.x)) * wideFit
    : HALF_CANVAS.width + (Math.abs(landscape.x) - HALF_CANVAS.width) * room;
  const wide = { x: Math.sign(landscape.x) * wideReach, y: landscape.y, height: landscape.height * wideFit };
  const share = sideShare(home);
  return { x: mix(phone.x, wide.x, share), y: mix(phone.y, wide.y, share), height: mix(phone.height, wide.height, share) };
}

const DEEPEST = 10;
const NEAREST = 0.4;

/** How far behind the canvas something floats. The lower its waterline, the nearer it is. */
export function depthOf(home: HomeView, waterline: number): number {
  const below = Math.max(horizonOf(home) - waterline, 0);
  return Math.max(DEEPEST / (1 + 1.5 * below), NEAREST);
}

/** Behind every ship. */
export const RIVER_DEPTH = 12;
