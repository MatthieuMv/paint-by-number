export const CAMERA = {
  fieldOfView: 40,
  near: 0.5,
  far: 400,
  maximumZoom: 12,
  /** Share of the free screen area that the painting fills at zoom 1. */
  fitWidthShare: 0.94,
  fitHeightShare: 0.86,
  /** Share of a half view the painting can be dragged past its edge. */
  edgeSlack: 0.22,
  /** How fast the camera catches up with its target, per second. */
  followRate: 9,
  directFollowRate: 30,
  /** Fast enough to arrive within one frame. */
  instantFollowRate: 1000,
  flingDecay: 4.5,
  wheelZoomSpeed: 0.0016,
};

export interface CameraPose {
  /** Distance compared to the framed painting. */
  distanceFactor: number;
  /** Offsets as a share of the view height. */
  offsetX: number;
  offsetY: number;
  lookOffsetY: number;
}

export const POSES: Record<"title" | "wideTitle" | "painting" | "finished" | "admire", CameraPose> = {
  title: { distanceFactor: 1.22, offsetX: 0.1, offsetY: -0.09, lookOffsetY: 0.02 },
  wideTitle: { distanceFactor: 1.42, offsetX: 0.12, offsetY: -0.07, lookOffsetY: 0.07 },
  painting: { distanceFactor: 1, offsetX: 0, offsetY: 0, lookOffsetY: 0 },
  finished: { distanceFactor: 0.94, offsetX: 0, offsetY: 0, lookOffsetY: 0 },
  admire: { distanceFactor: 1.2, offsetX: -0.08, offsetY: -0.07, lookOffsetY: 0.02 },
};

export const PARALLAX = {
  /** Camera travel as a share of the view height. */
  driftAmount: 0.012,
  driftSpeed: 0.22,
  pointerAmount: 0.055,
  tiltAmount: 0.09,
  /** Phone rotation, in degrees, that gives the full tilt. */
  tiltRange: 22,
  smoothing: 3,
  /** The scene holds still from this zoom on, so small regions are easy to hit. */
  calmZoom: 2,
};
