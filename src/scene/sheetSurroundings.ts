import type { HomeView } from "./cameraRig";
import { mix } from "./placement";

/** A value that differs between a tall phone and a wide screen, in painting units. */
export interface ByScreen {
  portrait: number;
  landscape: number;
}

/** The phone that portrait places are written for: 390 by 844, with the palette at the bottom. */
const TALL_PHONE = { top: 10.9, paletteTop: -9.05 };
/** The palette is this many times higher than what it moves the middle of the view by. */
const PALETTE_SHARE = 4.86;
/** The sheet covers everything up to this height, and down to the same depth. */
const SHEET_EDGE = 3.8;
/** Widths of the view between which the scenery moves from above and below the sheet to both sides. */
const SIDE_ROOM = { none: 11, full: 16 };
const SMALLEST_FIT = 0.35;
/** The view above the sheet shrinks less than its room does: its layers may overlap. Below, every head stays under the edge of the sheet. */
const SIZE_POWER = { above: 0.7, below: 1 };

/** 0 while the sheet fills the width of the screen, 1 when there is room for scenery on both sides. */
export function sideRoomShare({ width }: HomeView): number {
  return Math.min(Math.max((width - SIDE_ROOM.none) / (SIDE_ROOM.full - SIDE_ROOM.none), 0), 1);
}

/** Room above or below the sheet, compared to the tall phone. */
function roomShare(home: HomeView, isAbove: boolean): number {
  const room = isAbove ? home.centerY + home.height / 2 : home.height / 2 + home.centerY * (PALETTE_SHARE - 1);
  const tallRoom = isAbove ? TALL_PHONE.top : -TALL_PHONE.paletteTop;
  return Math.min(Math.max((room - SHEET_EDGE) / (tallRoom - SHEET_EDGE), SMALLEST_FIT), 1);
}

/** A height above the middle of the canvas. On a shorter phone everything moves closer to the sheet, so it stays on screen. */
export function heightAround(home: HomeView, { portrait, landscape }: ByScreen): number {
  const beyond = Math.max(Math.abs(portrait) - SHEET_EDGE, 0);
  const fitted = portrait - Math.sign(portrait) * beyond * (1 - roomShare(home, portrait > 0));
  return mix(fitted, landscape, sideRoomShare(home));
}

/** The size of something that stands above or below the sheet on a phone. */
export function sizeAround(home: HomeView, { portrait, landscape }: ByScreen, stands: "above" | "below"): number {
  return mix(portrait * roomShare(home, stands === "above") ** SIZE_POWER[stands], landscape, sideRoomShare(home));
}
