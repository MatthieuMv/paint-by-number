import { CAMERA, POSES, type CameraPose } from "../config/cameraConfig";
import { interfaceInsets } from "../config/interfaceConfig";
import { SCREEN_SHAPE } from "../config/sceneConfig";

/** On a wide screen the title needs room above the canvas. */
export function titlePose(screenAspect: number): CameraPose {
  const isWide = screenAspect > (SCREEN_SHAPE.portraitAspect + SCREEN_SHAPE.landscapeAspect) / 2;
  return isWide ? POSES.wideTitle : POSES.title;
}

/**
 * Where the canvas stands on the title screen, in CSS pixels, known before the scene is loaded.
 * The picture that waits there can then dissolve into the canvas without a jump. Follows `CameraRig.resize`.
 */
export function titlePicture(screenWidth: number, screenHeight: number, paintingAspect: number): { left: number; top: number; width: number; height: number } {
  const { distanceFactor, lookOffsetY } = titlePose(screenWidth / screenHeight);
  const { top, bottom } = interfaceInsets(screenHeight);
  const freeHeight = screenHeight - top - bottom;
  const width = Math.min(screenWidth * CAMERA.fitWidthShare, freeHeight * CAMERA.fitHeightShare * paintingAspect) / distanceFactor;
  const height = width / paintingAspect;
  return { left: (screenWidth - width) / 2, top: top + (freeHeight - height) / 2 + lookOffsetY * screenHeight, width, height };
}
