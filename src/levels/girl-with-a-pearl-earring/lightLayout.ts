import type { HomeView } from "../../scene/cameraRig";
import { mix } from "../../scene/placement";
import { paletteTopOf, sideShare, topOf } from "./roomPlaces";

/** All coordinates are in the framed view. The window stays above the panel on a
 * phone, while the pitcher, cloth and pearls share the strip above the pots. */
export function lightLayout(home: HomeView, paintingHeight: number) {
  const side = sideShare(home);
  const halfPanel = paintingHeight / 2;
  const left = -home.width / 2;
  const top = topOf(home);
  const palette = paletteTopOf(home);
  const roomAbove = top - halfPanel;
  const roomBelow = -halfPanel - palette;
  const windowWidth = mix(Math.min(2.65, 0.6 * roomAbove + 0.6), 5.35, side);
  const sill = mix(halfPanel + 0.08, -2.35, side);
  const hinge = left + windowWidth * 0.44;
  const back = mix(Math.min(palette + 1.05, -halfPanel - 0.54), -5.26, side);
  const front = mix(Math.min(palette - 0.22, -halfPanel - 2.45), -7.78, side);
  const foot = mix(back, front, mix(0.56, 0.38, side));
  const jugHeight = mix(Math.min(3.55, -halfPanel - foot - 0.13), 5.65, side);
  const jugWidth = jugHeight * 0.72;
  const jugLeft = left + mix(0.073 * home.width, 0.1 * home.width, side);
  const linenWidth = jugLeft - left + jugWidth * 1.34;
  const strandWidth = mix(3.05, 5.35, side);
  const strandY = mix(Math.min(back - 0.28, Math.max(palette + 0.32, back - 0.74)), -6.63, side);
  // On short screens keep the strand clear of the last few centered pots.
  const strandX = mix(roomBelow < 1.5 ? 0.75 : 0.3, -0.019 * home.width, side);
  const curtainWidth = mix(home.width * 0.22, home.width * 0.185, side);
  return { left, top, windowWidth, sill, hinge, back, front, foot, jugHeight, jugWidth, jugLeft,
    linenWidth, strandWidth, strandX, strandY, curtainWidth };
}

export type LightLayout = ReturnType<typeof lightLayout>;
