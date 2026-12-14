import type { DrawingSettings } from "./drawing";
import type { BedPoint } from "./water";

/** Each of Leonardo's drawings has one place above or below the canvas on a phone, and one beside it on a wide screen. */
export const LAND = {
  range: { depth: 14, portrait: { x: 0.4, y: 7.55, width: 13.6 }, landscape: { x: -15, y: 2.6, width: 27 }, far: 0.34, seconds: 5, flow: [0.25, -0.6], fade: [0.06, 0.06, 0.2, 0] },
  rangeRight: { depth: 14.2, portrait: { x: 12.6, y: 7.5, width: 13.6 }, landscape: { x: 11.5, y: 3, width: 29 }, far: 0.38, seconds: 5, flow: [0.25, -0.6], fade: [0.06, 0.1, 0.2, 0] },
  crag: { depth: 11, portrait: { x: 3.1, y: 6.75, width: 5.6 }, landscape: { x: 13.4, y: -2, width: 17 }, far: 0.12, flow: [-0.5, -0.5], fade: [0, 0.12, 0.1, 0] },
  mountains: { depth: 10, portrait: { x: -3.4, y: 6.4, width: 5 }, landscape: { x: -14.5, y: -2.7, width: 19 }, far: 0.24, flow: [0.8, -0.2], fade: [0.1, 0, 0.12, 0.05] },
  valley: { depth: 8, portrait: { x: -1.2, y: -13.4, width: 13 }, landscape: { x: -14.6, y: -9.6, width: 21 }, flow: [0.8, -0.3], fade: [0.1, 0.02, 0.12, 0.2] },
  bridge: { depth: 7.5, portrait: { x: 3.3, y: -8.95, width: 2.7 }, landscape: { x: -8, y: -5, width: 4.4 }, flow: [-0.7, 0.2] },
  strata: { depth: 7, portrait: { x: 0.9, y: 6.6, width: 3.4 }, landscape: { x: 13.9, y: -10, width: 18 }, flow: [-0.4, -0.7], fade: [0, 0.14, 0.16, 0] },
  willows: { depth: 6, portrait: { x: 3.9, y: 7.2, width: 1.7 }, landscape: { x: 17.2, y: -3.4, width: 7 }, flow: [0, 0.9], fade: [0.03, 0.03, 0.14, 0] },
  boat: { depth: 4.9, portrait: { x: -4.3, y: -8.95, width: 1.4 }, landscape: { x: -13.4, y: -11, width: 3.6 }, flow: [0.5, 0.6] },
  sittingCat: { depth: 1.8, portrait: { x: -1.5, y: 7.4, width: 1.15 }, landscape: { x: -0.9, y: 7.35, width: 1.7 }, flow: [0, 0.9] },
  sleepingCat: { depth: 2.5, portrait: { x: -3.6, y: -10.3, width: 1.7 }, landscape: { x: 11.4, y: -9.6, width: 3.4 }, flow: [0, 0.9] },
  cage: { depth: 2, portrait: { x: -2.95, y: 7.4, width: 1.5 }, landscape: { x: -3, y: 7.35, width: 2.1 }, flow: [0, 0.9] },
  writing: { depth: 13, portrait: { x: 1.6, y: 9.8, width: 2 }, landscape: { x: 8.6, y: 8.4, width: 4.6 }, line: 0.6, fade: [0.05, 0.05, 0.05, 0.05] },
  // Their cut stems are behind a post, or outside the screen.
  oak: { depth: 1.2, portrait: { x: 5.5, y: 7.8, width: 2.3 }, landscape: { x: -7.5, y: 2.2, width: 3.6 }, flow: [-0.7, -0.5] },
  blackberry: { depth: 1.3, portrait: { x: -5.3, y: 7.6, width: 3.6 }, landscape: { x: 19.6, y: -13, width: 9 }, flow: [0.7, -0.5], turns: true },
  marigold: { depth: 1.5, portrait: { x: 4.3, y: -13.8, width: 3.6 }, landscape: { x: -13.8, y: -14.4, width: 8 }, flow: [-0.6, 0.6], fade: [0.06, 0.06, 0.06, 0.03] },
  sedge: { depth: 1.4, portrait: { x: -4.5, y: -14.8, width: 3.4 }, landscape: { x: -20.6, y: -15.4, width: 8 }, flow: [0.6, 0.7] },
} satisfies Record<string, DrawingSettings>;

export type LandName = keyof typeof LAND;

/** The birds leave the cage for the air over the mountains. */
export const ROUND = { portrait: { x: 0.8, y: 10, width: 5 }, landscape: { x: -12, y: 8.2, width: 11 } };

/** The machine that holds the painting. It is there from the start. */
export const MACHINE = {
  leftPost: { depth: 0.5, portrait: { x: -5.62, y: -14, width: 1.75 }, landscape: { x: -5.62, y: -14, width: 1.75 } },
  rightPost: { depth: 0.5, portrait: { x: 5.62, y: -14, width: 1.75 }, landscape: { x: 5.62, y: -14, width: 1.75 } },
  toothedWheel: { depth: 0.7, portrait: { x: 3.1, y: -12.7, width: 4.5 }, landscape: { x: 3.1, y: -12.7, width: 4.5 }, turns: true },
  paddleWheel: { depth: 0.45, portrait: { x: 0, y: -13.4, width: 4.6 }, landscape: { x: 0, y: -13.4, width: 4.6 }, turns: true },
  flume: { depth: 0.65, portrait: { x: -2, y: -9.42, width: 3.2 }, landscape: { x: -2, y: -9.42, width: 3.2 } },
  beam: { depth: 0.1, portrait: { x: 0, y: -8.12, width: 12.8 }, landscape: { x: 0, y: -8.12, width: 12.8 } },
} satisfies Record<string, DrawingSettings>;

/** Places on the drawings, from 0 to 1 across and down. Widths are a share of the drawing. */
export const BEDS = {
  highLake: [[0.43, 0.70, 0.004], [0.40, 0.705, 0.022], [0.33, 0.715, 0.030], [0.25, 0.73, 0.030], [0.17, 0.755, 0.024], [0.12, 0.80, 0.014]],
  fallTop: [[0.30, 0.10, 0.006], [0.40, 0.17, 0.010], [0.50, 0.24, 0.014], [0.49, 0.34, 0.013], [0.42, 0.42, 0.014], [0.36, 0.50, 0.018], [0.25, 0.555, 0.020]],
  fall: [[0.245, 0.545, 0.016], [0.215, 0.60, 0.017], [0.20, 0.66, 0.020], [0.19, 0.72, 0.030]],
  pool: [[0.21, 0.70, 0.02], [0.19, 0.745, 0.06], [0.16, 0.79, 0.065], [0.09, 0.86, 0.045], [0.0, 0.95, 0.03]],
  tarn: [[0.99, 0.44, 0.012], [0.93, 0.50, 0.040], [0.84, 0.53, 0.050], [0.77, 0.56, 0.020]],
  river: [[0.99, 0.30, 0.008], [0.80, 0.31, 0.010], [0.64, 0.33, 0.016], [0.55, 0.40, 0.040], [0.49, 0.49, 0.046], [0.41, 0.60, 0.036], [0.31, 0.70, 0.032], [0.20, 0.78, 0.042], [0.10, 0.87, 0.04], [0.0, 0.97, 0.04]],
} satisfies Record<string, BedPoint[]>;

/** Water that crosses the land by itself. */
export const STREAMS = {
  spring: {
    portrait: [[2.0, 9.55, 0.02], [1.75, 9.2, 0.04], [2.05, 8.85, 0.05], [1.7, 8.5, 0.07], [1.9, 8.1, 0.1]],
    landscape: [[7.6, 7.1, 0.03], [7.0, 6.1, 0.06], [7.9, 5.1, 0.08], [7.1, 4.0, 0.11], [7.7, 2.7, 0.17]],
  },
  broadWater: {
    portrait: [[-11, -8.3, 0.25], [-7, -8.5, 0.3], [-5.2, -8.65, 0.3], [-4, -8.75, 0.26], [-3.2, -8.75, 0.14]],
    landscape: [[-34, -9.3, 0.7], [-23, -9.6, 0.95], [-15.5, -10.3, 1.05], [-10, -10.6, 0.7], [-5.6, -10.1, 0.3]],
  },
  canal: {
    portrait: [[-3.4, -8.75, 0.13], [-2.6, -8.72, 0.12], [-1.6, -8.72, 0.12], [-0.5, -8.74, 0.12]],
    landscape: [[-6, -10.2, 0.3], [-4.2, -9.1, 0.18], [-2.8, -8.72, 0.13], [-0.5, -8.74, 0.12]],
  },
  ditch: {
    portrait: [[-0.7, -8.72, 0.12], [0.6, -8.85, 0.17], [1.75, -9.6, 0.24], [2.2, -11.1, 0.28], [1.7, -12.7, 0.34], [2.6, -13.6, 0.5], [5.5, -13.9, 0.6], [12, -14, 0.6]],
    landscape: [[-0.7, -8.72, 0.12], [0.6, -8.85, 0.17], [1.75, -9.6, 0.24], [2.2, -11.1, 0.28], [1.7, -12.7, 0.34], [4, -13.5, 0.5], [12, -13.2, 0.7], [34, -12.6, 0.9]],
  },
} satisfies Record<string, { portrait: BedPoint[]; landscape: BedPoint[] }>;
