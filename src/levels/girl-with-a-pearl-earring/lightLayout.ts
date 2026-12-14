import type { HomeView } from "../../scene/cameraRig";
import { mix } from "../../scene/placement";
import { paletteTopOf, sideShare, topOf } from "./roomPlaces";

const WIDE_TABLE = { back: -5.26, front: -7.78, jugPosition: 0.38 };

/** A close view of the same room on upright screens. Size the jug from the space
 * below the portrait, including the area revealed when the palette goes away. */
export function lightLayout(home: HomeView, paintingHeight: number) {
  const side = sideShare(home);
  const halfPanel = paintingHeight / 2;
  const left = -home.width / 2;
  const top = topOf(home);
  const roomAbove = top - halfPanel;
  const roomBelow = home.height / 2 - home.centerY - halfPanel;

  // Continue the light behind the panel so the pane pattern keeps its angle.
  const windowWidth = mix(home.width * 0.36, 5.35, side);
  const sill = mix(halfPanel + roomAbove * 0.18, -2.35, side);
  const hinge = left + windowWidth * 0.44;
  const windowHeight = top - sill;
  const castHeight = mix(Math.max(windowWidth * 2.45, roomAbove * 1.55), windowHeight * 1.38, side);
  const castBottom = mix(top - castHeight * 0.74, sill + windowHeight * 0.082, side);
  const frameHeight = mix(Math.max(windowWidth * 2.2, windowHeight + home.height * 0.18), windowHeight + home.height * 0.32, side);

  // Let the handle and linen cross the left edge. Keep the lid below the panel.
  const uprightJug = Math.min(4.35, Math.max(2.55, roomBelow * 0.71));
  const jugHeight = mix(uprightJug, 5.65, side);
  const jugWidth = jugHeight * 0.72;
  const jugLeft = left + mix(-jugWidth * 0.07, 0.1 * home.width, side);
  const uprightFoot = -halfPanel - 0.23 - uprightJug;
  const foot = mix(uprightFoot, mix(WIDE_TABLE.back, WIDE_TABLE.front, WIDE_TABLE.jugPosition), side);
  const front = mix(uprightFoot - 0.40, WIDE_TABLE.front, side);
  const trayGap = -halfPanel - paletteTopOf(home);
  const back = mix(-halfPanel - Math.min(1.7, trayGap * 0.38), WIDE_TABLE.back, side);
  const linenWidth = mix(home.width * 0.38, jugLeft - left + jugWidth * 1.34, side);
  const uprightLinen = Math.min(linenWidth, uprightJug) * 0.55;
  const linenHeight = mix(uprightLinen, Math.min(linenWidth * 0.41, (back - front) * 1.27), side);
  const curtainWidth = mix(home.width * 0.264, home.width * 0.185, side);

  // Keep the pearls on the wood even on unusually tall phones with a very low tray.
  const strandWidth = mix(4.05, 5.35, side);
  const strandX = mix(0.34, -0.019 * home.width, side);
  const strandY = mix(-halfPanel - Math.min(uprightJug - 0.26, Math.max(0.98, trayGap - 0.18)), -6.63, side);
  return {
    left, top, windowWidth, sill, hinge, castBottom, castHeight, frameHeight, back, front, foot,
    jugHeight, jugWidth, jugLeft, linenWidth, linenHeight, strandWidth, strandX, strandY, curtainWidth,
  };
}

export type LightLayout = ReturnType<typeof lightLayout>;
