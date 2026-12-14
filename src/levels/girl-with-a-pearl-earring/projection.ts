import { mix } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import { sideShare, topOf } from "./roomPlaces";

/** The View of Delft is 6000 by 5002 pixels. */
const ASPECT = 6000 / 5002;
/** Compared to the width of the view. On a phone the town is seen above the canvas only, so it is larger than the screen. */
const WIDTH_SHARE = { portrait: 1.18, landscape: 0.86 };
/** Line of the View of Delft that touches the top of the screen: the near bank is cut, the river is seen. */
const TOP_LINE = 0.93;
/** This line shows just above the canvas: the tips of the towers, and some sky under them. */
const CANVAS_LINE = 0.465;

/**
 * Where the town falls on the wall. The light goes through a small hole, so the picture is turned by half a turn:
 * its bottom is at the top of the wall, and its left on the right.
 */
export class Projection {
  /** Line of the town at the top of the screen. */
  topLine = TOP_LINE;
  centerX = 0;
  top = 0;
  width = 1;
  height = 1;

  constructor(private readonly paintingHeight: number) {}

  layout(home: HomeView): void {
    const share = sideShare(home);
    this.width = home.width * mix(WIDTH_SHARE.portrait, WIDTH_SHARE.landscape, share);
    this.height = this.width / ASPECT;
    this.top = topOf(home);
    // Where little is seen above the canvas, the town matters more than the river.
    const lineAbove = Math.min(CANVAS_LINE + (this.top - this.paintingHeight / 2) / this.height, TOP_LINE);
    this.topLine = mix(lineAbove, TOP_LINE, share);
  }

  xOf(across: number): number {
    return this.centerX + (0.5 - across) * this.width;
  }

  /** Place on the wall of a point of the View of Delft, counted from 0 to 1 from its top left corner. */
  placeOf(across: number, down: number): { x: number; y: number } {
    return { x: this.xOf(across), y: this.top - (this.topLine - down) * this.height };
  }
}
