import { SCREEN_SHAPE } from "../config/sceneConfig";
import type { HomeView } from "./cameraRig";

/**
 * Scenery is placed by how it looks from the framed view, in painting units.
 * Something far away has to be moved and enlarged to keep that look.
 */
export function scaleAtDepth(home: HomeView, depth: number): number {
  return (home.distance + depth) / home.distance;
}

export function heightAtDepth(home: HomeView, depth: number, apparentY: number): number {
  return home.centerY + (apparentY - home.centerY) * scaleAtDepth(home, depth);
}

/** 0 on a tall phone, 1 on a wide screen. */
export function landscapeShare(home: HomeView): number {
  const share = (home.aspect - SCREEN_SHAPE.portraitAspect) / (SCREEN_SHAPE.landscapeAspect - SCREEN_SHAPE.portraitAspect);
  return Math.min(Math.max(share, 0), 1);
}

export function mix(start: number, end: number, share: number): number {
  return start + (end - start) * share;
}
