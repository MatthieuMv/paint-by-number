import type { HomeView } from "../../scene/cameraRig";
import type { Layout, Placer } from "./treePlan";

/** The phone and the wide screen that the two plans are written for: 390 by 844, and 1280 by 720. */
const TALL_PHONE = { width: 10.64, top: 10.9 };
const WIDE_SCREEN = { width: 27.4 };
/** Edges of the band of brass around the canvas. */
export const BAND = { side: 0.24, height: 0.34 };
const CANVAS_EDGE = 5;
const BAND_TOP = 5.36;
/** From this width of the view on, the trees have room beside the canvas. */
const SIDE_ROOM = 17;
/** Things may become smaller to stay in the picture, but must still be seen. */
const SMALLEST_FIT = 0.5;
const ROOMIEST = 1.25;

const limit = (value: number, lowest: number, highest: number): number => Math.min(Math.max(value, lowest), highest);

export function layoutFor({ width }: HomeView): Layout {
  return width >= SIDE_ROOM ? "landscape" : "portrait";
}

/** Keeps the trees between the canvas and the edges of this screen. */
export function placerFor(home: HomeView): Placer {
  if (layoutFor(home) === "landscape") {
    const edge = CANVAS_EDGE + BAND.side;
    const room = limit((home.width / 2 - edge) / (WIDE_SCREEN.width / 2 - edge), SMALLEST_FIT, ROOMIEST);
    return {
      fit: Math.min(room, 1),
      point: (x, y) => ({ x: Math.abs(x) <= edge ? x : Math.sign(x) * (edge + (Math.abs(x) - edge) * room), y }),
    };
  }
  const top = home.centerY + home.height / 2;
  const fit = limit((top - BAND_TOP) / (TALL_PHONE.top - BAND_TOP), SMALLEST_FIT, 1);
  return {
    fit,
    point: (x, y) => ({ x: (x * home.width) / TALL_PHONE.width, y: y > BAND_TOP ? BAND_TOP + (y - BAND_TOP) * fit : y }),
  };
}
