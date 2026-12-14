import { mix } from "../../scene/placement";
import { sideRoomShare } from "../../scene/sheetSurroundings";
import type { HomeView } from "../../scene/cameraRig";
import { topOf } from "./roomPlaces";

/** The View of Delft is 6000 by 5002 pixels. */
const ASPECT = 6000 / 5002;
/** Compared to the width of the view. On a phone the town is seen above the canvas only, so it is larger than the screen. */
const WIDTH_SHARE = { portrait: 1.18, landscape: 0.86 };
/** Line of the View of Delft that touches the top of the screen: the near bank is cut, the river is seen. */
export const TOP_LINE = 0.93;

/**
 * Where the town falls on the wall. The light goes through a small hole, so the picture is turned by half a turn:
 * its bottom is at the top of the wall, and its left on the right.
 */
export class Projection {
  centerX = 0;
  top = 0;
  width = 1;
  height = 1;

  layout(home: HomeView): void {
    this.width = home.width * mix(WIDTH_SHARE.portrait, WIDTH_SHARE.landscape, sideRoomShare(home));
    this.height = this.width / ASPECT;
    this.top = topOf(home);
  }

  /** Place on the wall of a point of the View of Delft, counted from 0 to 1 from its top left corner. */
  placeOf(across: number, down: number): { x: number; y: number } {
    return { x: this.centerX + (0.5 - across) * this.width, y: this.top - (TOP_LINE - down) * this.height };
  }
}
