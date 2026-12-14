import type { DrawingSettings } from "./drawing";
import type { BedPoint } from "./water";

/** Each of Leonardo's drawings has one place above or below the canvas on a phone, and one beside it on a wide screen. */
export const LAND = {
  range: { depth: 14, portrait: { x: 0.4, y: 7.55, width: 13.6 }, landscape: { x: -15, y: 2.6, width: 27 }, isInRow: true, far: 0.34, seconds: 5, flow: [0.25, -0.6], fade: [0.06, 0.06, 0.2, 0] },
  rangeRight: { depth: 14.2, portrait: { x: 13, y: 7.5, width: 13.6 }, landscape: { x: 17.6, y: 0.9, width: 34 }, isInRow: true, isMirrored: true, far: 0.42, seconds: 5, flow: [0.25, -0.6], fade: [0.04, 0.04, 0.2, 0] },
  rangeLeft: { depth: 14.3, portrait: { x: -12.2, y: 7.5, width: 13.6 }, landscape: { x: -40, y: 2.4, width: 27 }, isInRow: true, isMirrored: true, far: 0.42, seconds: 5, flow: [0.25, -0.6], fade: [0.04, 0.04, 0.2, 0] },
  crag: { depth: 11, portrait: { x: 4, y: 7.2, width: 5.2 }, landscape: { x: 13.4, y: -2, width: 17 }, far: 0.14, flow: [-0.5, -0.5], fade: [0, 0.05, 0.1, 0] },
  mountains: { depth: 10, portrait: { x: -3.9, y: 6.7, width: 4.8 }, landscape: { x: -14.5, y: -2.7, width: 19 }, isLand: true, far: 0.24, flow: [0.8, -0.2], fade: [0.1, 0, 0.12, 0.05] },
  /** The same hills, far behind the crag: the land goes on past the edge of the view. */
  hillsRight: { depth: 12, portrait: { x: 30, y: 6.4, width: 4 }, landscape: { x: 29.5, y: -4.5, width: 21 }, isMirrored: true, far: 0.4, flow: [0.8, -0.2], fade: [0.1, 0.1, 0.12, 0] },
  valley: { depth: 8, portrait: { x: -0.2, y: -14.9, width: 18 }, landscape: { x: -14.6, y: -9.6, width: 21 }, isLand: true, flow: [0.8, -0.3], fade: [0.1, 0.06, 0.16, 0.2], quiet: [0.75, 0.1] },
  /** The near shore of the high lake on a phone. Beside the canvas, the land under the layered rock. */
  meadow: { depth: 8.5, portrait: { x: 0.2, y: 5.65, width: 5.6 }, landscape: { x: 22.5, y: -14.3, width: 29 }, isLand: true, isMirrored: true, flow: [0.6, -0.6], fade: [0.16, 0.16, 0.05, 0.14], quiet: [0.4, 0.35] },
  bridge: { depth: 7.3, portrait: { x: -3.95, y: -9.1, width: 2.5 }, landscape: { x: -12.3, y: -3.4, width: 4.4 }, isAtMachine: true, flow: [-0.7, 0.2] },
  strata: { depth: 7, portrait: { x: 3.2, y: 5.95, width: 4.6 }, landscape: { x: 13.9, y: -10, width: 18 }, isLand: true, flow: [-0.4, -0.7], fade: [0, 0.16, 0.14, 0] },
  willows: { depth: 6, portrait: { x: 4.5, y: 8.15, width: 1.7 }, landscape: { x: 17.2, y: -3.4, width: 7 }, flow: [0, 0.9], fade: [0.03, 0.03, 0.14, 0] },
  boat: { depth: 4.9, portrait: { x: -3.45, y: -10.6, width: 2.3 }, landscape: { x: -9.6, y: -11.15, width: 5.4 }, isAtMachine: true, flow: [0.5, 0.6] },
  sittingCat: { depth: 1.8, portrait: { x: -1.3, y: 7.4, width: 1.5 }, landscape: { x: -0.2, y: 7.35, width: 2.3 }, flow: [0, 0.9] },
  cage: { depth: 2, portrait: { x: -2.95, y: 7.4, width: 1.8 }, landscape: { x: -3, y: 7.35, width: 2.6 }, flow: [0, 0.9] },
  writing: { depth: 13, portrait: { x: 1.6, y: 9.8, width: 2 }, landscape: { x: 8.6, y: 8.4, width: 4.6 }, line: 0.95, fade: [0.05, 0.05, 0.05, 0.05] },
  // Their cut stems are behind a post, behind a leaf, or outside the screen.
  oak: { depth: 1.2, portrait: { x: 5.5, y: 7.8, width: 2.3 }, landscape: { x: -7.4, y: 3.5, width: 3.6 }, flow: [-0.7, -0.5] },
  blackberry: { depth: 1.3, portrait: { x: -5.3, y: 7.6, width: 3.6 }, landscape: { x: 18.3, y: -8.9, width: 7.4 }, flow: [0.7, -0.5] },
  marigold: { depth: 0.4, portrait: { x: 4.9, y: -11.1, width: 4 }, landscape: { x: -13.8, y: -14.4, width: 8 }, flow: [-0.6, 0.6], fade: [0.06, 0.06, 0.06, 0.03] },
  sedge: { depth: 0.38, portrait: { x: -5.3, y: -11.5, width: 2.5 }, landscape: { x: -20.6, y: -15.4, width: 8 }, flow: [0.6, 0.7] },
} satisfies Record<string, DrawingSettings>;

export type LandName = keyof typeof LAND;

/** The birds leave the cage for the air over the mountains. */
export const ROUND = { portrait: { x: 0.8, y: 10, width: 5 }, landscape: { x: -12, y: 8.2, width: 11 } };

/** The machine that holds the painting. It is there from the start. */
export const MACHINE = {
  leftPost: { depth: 0.5, portrait: { x: -5.62, y: -14, width: 0.91 }, landscape: { x: -5.62, y: -14, width: 0.91 }, lies: true },
  rightPost: { depth: 0.5, portrait: { x: 5.62, y: -14, width: 0.91 }, landscape: { x: 5.62, y: -14, width: 0.91 }, lies: true },
  toothedWheel: { depth: 0.7, portrait: { x: 3.9, y: -12.7, width: 4.5 }, landscape: { x: 3.1, y: -12.7, width: 4.5 }, turns: true },
  paddleWheel: { depth: 0.45, portrait: { x: 0.8, y: -13.4, width: 4.6 }, landscape: { x: 0, y: -13.4, width: 4.6 }, turns: true },
  flume: { depth: 0.65, portrait: { x: -1.1, y: -10.03, width: 3.4 }, landscape: { x: -2.75, y: -10.67, width: 5.2 } },
  beam: { depth: 0.1, portrait: { x: 0, y: -8.12, width: 12.8 }, landscape: { x: 0, y: -8.12, width: 12.8 } },
} satisfies Record<string, DrawingSettings>;

/** Where the bridge stands on the drawing of the valley beside a canvas, and its share of the width. */
export const BRIDGE = { across: 0.6, down: 0.41, width: 0.21 };

/** Places on the drawings, from 0 to 1 across and down. Widths are a share of the drawing. Lakes lie flat: their points are almost level. */
export const BEDS = {
  highLake: [[0.46, 0.70, 0.003], [0.39, 0.705, 0.014], [0.29, 0.712, 0.022], [0.16, 0.72, 0.027], [0.02, 0.73, 0.028], [-0.12, 0.735, 0.028]],
  fall: [[0.405, 0.075, 0.006], [0.385, 0.10, 0.009], [0.40, 0.14, 0.010], [0.45, 0.19, 0.011], [0.50, 0.25, 0.013], [0.49, 0.34, 0.013], [0.42, 0.42, 0.014], [0.35, 0.49, 0.016], [0.27, 0.545, 0.017], [0.22, 0.60, 0.018], [0.20, 0.66, 0.021], [0.19, 0.73, 0.030]],
  pool: [[0.36, 0.755, 0.004], [0.28, 0.76, 0.022], [0.18, 0.765, 0.032], [0.07, 0.775, 0.034], [-0.06, 0.785, 0.034]],
  tarn: [[1.08, 0.495, 0.018], [0.97, 0.50, 0.026], [0.87, 0.505, 0.030], [0.77, 0.51, 0.025], [0.68, 0.515, 0.014], [0.60, 0.52, 0.002]],
  river: [[0.99, 0.30, 0.008], [0.80, 0.31, 0.010], [0.64, 0.33, 0.016], [0.55, 0.40, 0.036], [0.49, 0.49, 0.042], [0.41, 0.60, 0.036], [0.31, 0.70, 0.034], [0.20, 0.78, 0.042], [0.10, 0.87, 0.04], [0.0, 0.97, 0.04]],
} satisfies Record<string, BedPoint[]>;

/** Water that crosses the land by itself. */
export const STREAMS = {
  spring: {
    portrait: [[1.15, 10.15, 0.05], [0.92, 9.8, 0.08], [1.1, 9.45, 0.11], [0.82, 9.1, 0.15], [0.9, 8.7, 0.22]],
    landscape: [[7.8, 5.5, 0.04], [7.3, 4.8, 0.07], [7.7, 4.1, 0.1], [7, 3.2, 0.13], [7.4, 1.6, 0.2]],
  },
  /** Above a standing canvas it lies between the mountains and the meadow, and ends at the notch of the rock, where the fall starts. */
  phoneLake: [[2.85, 8.86, 0.03], [2.2, 8.76, 0.14], [1.2, 8.68, 0.22], [0, 8.64, 0.24], [-1.2, 8.62, 0.22], [-2, 8.6, 0.16], [-2.7, 8.6, 0.03]],
  phoneTarn: [[-0.9, 7.92, 0.1], [-1.8, 7.95, 0.17], [-2.7, 7.97, 0.19], [-3.5, 8, 0.14], [-4.3, 8.03, 0.02]],
  /** Under a standing canvas the river leaves on the left, before the wheels: only the last water touches them. */
  phoneRiver: [[-4.7, -7.8, 0.09], [-4.5, -8.2, 0.12], [-3.75, -8.5, 0.18], [-3.75, -8.85, 0.26], [-4.4, -9.2, 0.35], [-4.4, -9.65, 0.45]],
  broadWater: {
    portrait: [[-4.45, -9.35, 0.32], [-3.9, -9.85, 0.62], [-3.5, -10.5, 1.05], [-4.2, -11.6, 1.1], [-8, -12.8, 1], [-16, -13.6, 1]],
    landscape: [[-34, -9.3, 0.7], [-25, -9.6, 0.95], [-19, -10, 1], [-14.5, -10.4, 1], [-9, -10.6, 0.75], [-5.6, -10.1, 0.35]],
  },
  canal: {
    portrait: [[-3.8, -8.62, 0.1], [-2.9, -8.66, 0.13], [-1.6, -8.7, 0.13], [-0.3, -8.74, 0.13], [0.5, -8.74, 0.13]],
    landscape: [[-6.2, -10.2, 0.36], [-5.2, -9.6, 0.26], [-4.2, -9, 0.19], [-2.8, -8.72, 0.16], [-0.3, -8.74, 0.14]],
  },
  ditch: {
    portrait: [[-0.1, -8.72, 0.13], [1.4, -8.85, 0.2], [2.55, -9.6, 0.27], [3, -11.1, 0.31], [2.5, -12.6, 0.36], [2.7, -13.3, 0.42]],
    landscape: [[-0.9, -8.72, 0.13], [0.6, -8.85, 0.19], [1.75, -9.6, 0.26], [2.2, -11.1, 0.3], [1.7, -12.6, 0.36], [1.9, -13.3, 0.42]],
  },
  race: {
    portrait: [[2.5, -12.9, 0.3], [3, -13.4, 0.45], [4.2, -13.8, 0.55], [7.8, -14, 0.6], [16, -14, 0.6]],
    landscape: [[1.7, -12.9, 0.3], [2.4, -13.4, 0.45], [4.5, -13.6, 0.55], [12, -13.2, 0.7], [36, -12.6, 0.9]],
  },
} satisfies Record<string, BedPoint[] | { portrait: BedPoint[]; landscape: BedPoint[] }>;
