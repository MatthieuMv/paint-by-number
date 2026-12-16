import { CAMERA, POSES, type CameraPose } from "../config/cameraConfig";
import { interfaceInsets } from "../config/interfaceConfig";
import { SCREEN_SHAPE } from "../config/sceneConfig";

/** The part of the screen between the name of the painting and the buttons, in CSS pixels. */
export interface FreeBand {
  top: number;
  bottom: number;
}

export interface Placed {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Between the canvas and the texts above and below it, when it has to be moved. */
const CANVAS_GAP = 14;
/** The usual place is kept while the texts are at least this far. */
const SMALLEST_GAP = 7;

/** On a wide screen the title needs room above the canvas. */
function usualPose(screenAspect: number): CameraPose {
  const isWide = screenAspect > (SCREEN_SHAPE.portraitAspect + SCREEN_SHAPE.landscapeAspect) / 2;
  return isWide ? POSES.wideTitle : POSES.title;
}

/** Height that a canvas can have in this band. */
function roomIn({ top, bottom }: FreeBand): number {
  return bottom - top - 2 * CANVAS_GAP;
}

/** True when a canvas of the usual size has no room there, wherever it stands. */
export function isBandTooSmall(screenWidth: number, screenHeight: number, paintingAspect: number, band: FreeBand, maxWidth = Infinity): boolean {
  return titlePicture(screenWidth, screenHeight, paintingAspect, usualPose(screenWidth / screenHeight), maxWidth).height > roomIn(band);
}

/** Where the camera stands on the title screen. A canvas too tall for the free band is seen from further away, in the middle of it. */
export function titlePose(screenWidth: number, screenHeight: number, paintingAspect: number, band: FreeBand | null, maxWidth = Infinity): CameraPose {
  const usual = usualPose(screenWidth / screenHeight);
  const { top, height } = titlePicture(screenWidth, screenHeight, paintingAspect, usual, maxWidth);
  if (!band || roomIn(band) <= 0 || (top - band.top >= SMALLEST_GAP && band.bottom - top - height >= SMALLEST_GAP)) return usual;
  const closest = titlePicture(screenWidth, screenHeight, paintingAspect, { ...usual, distanceFactor: 1, lookOffsetY: 0 }, maxWidth);
  const middle = closest.top + closest.height / 2;
  return {
    ...usual,
    distanceFactor: Math.max(usual.distanceFactor, closest.height / roomIn(band)),
    lookOffsetY: ((band.top + band.bottom) / 2 - middle) / screenHeight,
  };
}

/**
 * Where the canvas stands on the title screen, in CSS pixels, known before the scene is loaded.
 * The picture that waits there can then dissolve into the canvas without a jump. Follows `CameraRig.resize`.
 */
export function titlePicture(screenWidth: number, screenHeight: number, paintingAspect: number, { distanceFactor, lookOffsetY }: CameraPose, maxWidth = Infinity): Placed {
  const { top, bottom } = interfaceInsets(screenHeight);
  const freeHeight = screenHeight - top - bottom;
  const width = Math.min(screenWidth * CAMERA.fitWidthShare, maxWidth, freeHeight * CAMERA.fitHeightShare * paintingAspect) / distanceFactor;
  const height = width / paintingAspect;
  return { left: (screenWidth - width) / 2, top: top + (freeHeight - height) / 2 + lookOffsetY * screenHeight, width, height };
}
