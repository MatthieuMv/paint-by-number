import type { HomeView } from "../../scene/cameraRig";
import { mix } from "../../scene/placement";

/** A place in the framed view, in painting units: the middle of the foot of a drawing, and its width. */
export interface Spot {
  x: number;
  y: number;
  width: number;
}

export interface Spots {
  portrait: Spot;
  landscape: Spot;
  /** Stands near the machine, which keeps its size above and below every standing canvas. */
  isAtMachine?: boolean;
  /** Its place goes with its size, and not with the width of the screen: neighbors of one range leave no gap. */
  isInRow?: boolean;
  /** Land that goes on behind a standing canvas: as wide as the screen asks, and the height of its top counts, not the one of its foot. */
  isLand?: boolean;
}

/** The phone that portrait places are written for: 390 by 844. */
const TALL_PHONE = { width: 10.64, paletteTop: -9.05, top: 10.9 };
/** The wide screen that landscape places are written for: 1280 by 720. */
const WIDE_SCREEN = { width: 41.4 };
/** The palette is this many times higher than what it moves the middle of the view by. */
const PALETTE_SHARE = 4.86;
/** Widths of the view between which the land moves from above and below the canvas to both sides. A standing tablet still counts as a phone. */
const SIDE_ROOM = { none: 15.5, full: 25 };
const HALF_CANVAS_WIDTH = 5;
/** Above and below a canvas that almost fills the height, the land may go a little behind the canvas, but stays large enough to be read. */
const SMALLEST_FIT = 0.62;
const LARGEST_GROWTH = 1.5;

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

/**
 * Turns places written for two screens into places on this one. The land is one drawing: everything in a half of it
 * moves and grows by the same amount, so that the water stays in its bed.
 */
export class Frame {
  /** 0 while the canvas fills the width of the screen, 1 when there is room on both sides. */
  readonly sideShare: number;
  private readonly stretch: number;
  private readonly above: number;
  private readonly below: number;
  private readonly growth: number;

  constructor(
    readonly home: HomeView,
    private readonly halfCanvas: number,
  ) {
    this.sideShare = clamp((home.width - SIDE_ROOM.none) / (SIDE_ROOM.full - SIDE_ROOM.none), 0, 1);
    this.stretch = home.width / TALL_PHONE.width;
    const paletteTop = -(home.height / 2 + home.centerY * (PALETTE_SHARE - 1));
    this.above = clamp((home.centerY + home.height / 2 - halfCanvas) / (TALL_PHONE.top - halfCanvas), SMALLEST_FIT, 1.2);
    this.below = clamp((paletteTop + halfCanvas) / (TALL_PHONE.paletteTop + halfCanvas), SMALLEST_FIT, 1.2);
    this.growth = clamp((home.width / 2 - HALF_CANVAS_WIDTH) / (WIDE_SCREEN.width / 2 - HALF_CANVAS_WIDTH), SMALLEST_FIT, LARGEST_GROWTH);
  }

  /** Things are as large as their half of the land, but ones that hang or stand alone keep their shape. */
  place({ portrait, landscape, isAtMachine = false, isInRow = false, isLand = false }: Spots, aspect = 1): Spot {
    if (isAtMachine) return { ...this.pointAtMachine(portrait, landscape), width: mix(portrait.width, landscape.width * this.growth, this.sideShare) };
    const { x, y } = this.point({ x: portrait.x, y: portrait.y }, { x: landscape.x, y: landscape.y });
    // On a tablet the strips are wider but lower.
    const tall = Math.sqrt(this.stretch * (portrait.y > 0 ? this.above : this.below));
    const width = mix(portrait.width * (isLand ? this.stretch : tall), landscape.width * this.growth, this.sideShare);
    if (isLand) {
      const top = this.point({ x: portrait.x, y: portrait.y + portrait.width / aspect }, landscape).y;
      return { x, y: mix(top - width / aspect, y, this.sideShare), width };
    }
    const standingX = isInRow ? x + portrait.x * (tall - this.stretch) * (1 - this.sideShare) : x;
    return { x: standingX, y, width };
  }

  /** Like `point`, for what touches the machine: the machine keeps its size above and below every standing canvas. */
  pointAtMachine(portrait: { x: number; y: number }, landscape: { x: number; y: number }): { x: number; y: number } {
    const lying = this.point(landscape, landscape, 1);
    return { x: mix(portrait.x, lying.x, this.sideShare), y: mix(portrait.y, lying.y, this.sideShare) };
  }

  point(portrait: { x: number; y: number }, landscape: { x: number; y: number }, sideShare = this.sideShare): { x: number; y: number } {
    const edge = portrait.y > 0 ? this.halfCanvas : -this.halfCanvas;
    const fit = portrait.y > 0 ? this.above : this.below;
    const standing = { x: portrait.x * this.stretch, y: edge + (portrait.y - edge) * fit };
    const side = Math.max(Math.abs(landscape.x) - HALF_CANVAS_WIDTH, 0) * this.growth;
    const lying = { x: Math.abs(landscape.x) < HALF_CANVAS_WIDTH ? landscape.x : Math.sign(landscape.x) * (HALF_CANVAS_WIDTH + side), y: landscape.y };
    return { x: mix(standing.x, lying.x, sideShare), y: mix(standing.y, lying.y, sideShare) };
  }
}
