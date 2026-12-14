import type { HomeView } from "../../scene/cameraRig";
import { mix } from "../../scene/placement";

/** A place in the framed view, in painting units: the middle of the line where a thing touches the ground, and its width. */
export interface Spot {
  x: number;
  y: number;
  width: number;
}

export interface Spots {
  portrait: Spot;
  landscape: Spot;
}

/** The phone that portrait places are written for: 390 by 844. */
const TALL_PHONE = { width: 10.64, top: 10.9, paletteTop: -9.05 };
/** The wide screen that landscape places are written for: 1280 by 720. */
const WIDE_SCREEN = { width: 16.6 };
/** The palette is this many times higher than what it moves the middle of the view by. */
const PALETTE_SHARE = 4.86;
const HALF_CANVAS = { width: 5, height: 2.85 };
/** Widths of the view between which the land moves from above and below the canvas to both sides. */
const SIDE_ROOM = { none: 11.5, full: 15 };
const SMALLEST_FIT = 0.4;
/** Hills shrink less than the room above the canvas does: they may overlap. */
const SIZE_POWER = 0.65;

/** 0 while the canvas fills the width of the screen, 1 when there is room on both sides. */
export function sideShare({ width }: HomeView): number {
  return Math.min(Math.max((width - SIDE_ROOM.none) / (SIDE_ROOM.full - SIDE_ROOM.none), 0), 1);
}

/** Room above or below the canvas, compared to the tall phone. */
export function roomShare(home: HomeView, isAbove: boolean): number {
  const room = isAbove ? home.centerY + home.height / 2 : home.height / 2 + home.centerY * (PALETTE_SHARE - 1);
  const tallRoom = isAbove ? TALL_PHONE.top : -TALL_PHONE.paletteTop;
  return Math.min(Math.max((room - HALF_CANVAS.height) / (tallRoom - HALF_CANVAS.height), SMALLEST_FIT), 1);
}

/** Turns a place written for the two model screens into a place on this one. */
export function spotOnLand(home: HomeView, { portrait, landscape }: Spots): Spot {
  const isAbove = portrait.y > 0;
  const fit = roomShare(home, isAbove);
  const edge = isAbove ? HALF_CANVAS.height : -HALF_CANVAS.height;
  const phone = { x: (portrait.x * home.width) / TALL_PHONE.width, y: edge + (portrait.y - edge) * fit, width: portrait.width * fit ** SIZE_POWER };
  // What stands beside the canvas follows the width of the screen, so it is neither hidden behind the canvas nor out of sight.
  const room = Math.max((home.width / 2 - HALF_CANVAS.width) / (WIDE_SCREEN.width / 2 - HALF_CANVAS.width), 0);
  const isBeside = Math.abs(landscape.x) > HALF_CANVAS.width;
  const wide = {
    x: isBeside ? Math.sign(landscape.x) * (HALF_CANVAS.width + (Math.abs(landscape.x) - HALF_CANVAS.width) * Math.min(room, 1.5)) : landscape.x,
    y: landscape.y,
    width: landscape.width * Math.min(Math.max(room, 0.6), 1.25) ** SIZE_POWER,
  };
  const share = sideShare(home);
  return { x: mix(phone.x, wide.x, share), y: mix(phone.y, wide.y, share), width: mix(phone.width, wide.width, share) };
}
