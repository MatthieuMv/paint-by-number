import type { HomeView } from "../../scene/cameraRig";
import type { OpeningName } from "./elements";

/** A place around the canvas as seen from the framed view, in painting units. */
export interface Spot {
  x: number;
  y: number;
  width: number;
  /** On a shorter screen it comes lower. For each unit, it also moves this far to the side, away from its neighbor. */
  aside?: number;
}

/** A hole in the leaves: its middle, and half its width and height. */
export interface Hole {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A picture of the park: the place of its upper left corner, and its size. Same values as in the pipeline. */
export interface ParkView {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Things that stand in the park or hang in the leaves. Placed by the middle of their foot. */
export type ThingName = "cupid" | "venus" | "lover" | "urn" | "pink-roses" | "white-roses" | "golden-twig" | "letter" | "spaniel" | "red-flowers" | "slipper";

export interface GardenPlan {
  park: ParkView;
  holes: Record<OpeningName, Hole>;
  things: Record<ThingName, Spot>;
  /** The lady on the far swing: her middle, her height, and the branch that holds her ropes. */
  lady: { x: number; y: number; height: number; branch: { x: number; y: number } };
  /** Half the size of the window that the thicket leaves around the canvas at the end, and its middle. */
  window: { width: number; height: number; y: number };
  /** Falling water in the park picture: the middle, half the width and half the height. */
  water: [number, number, number, number];
  sunbeam: { fromX: number; toX: number; fromY: number; toY: number; width: number };
}

/** Below this width there is no room beside the canvas: the garden is seen above and below it. A standing tablet counts as a phone. */
const NARROW_WIDTH = 17;
/** The screens that the plans are written for: 390 by 844, and 1280 by 720. */
const TALL_PHONE_TOP = 10.9;
const WIDE_SCREEN_WIDTH = 34.8;
const WIDE_SCALE = { smallest: 0.82, largest: 1.2 };
/** The garden keeps this height when it is made smaller or larger on a wide screen. */
const WIDE_GROUND = -7.4;

/** On a phone: The Swing of Washington above the canvas, Blindman's Buff below it. */
export const TALL_PLAN: GardenPlan = {
  park: { left: -8, top: 14.5, width: 16, height: 28 },
  holes: {
    sky: { x: 1.9, y: 9.3, width: 1.75, height: 1.25 },
    cupid: { x: -2.95, y: 8.2, width: 1.35, height: 1.9 },
    pines: { x: 0.7, y: 7.6, width: 1.3, height: 1.4 },
    fountain: { x: -4.2, y: -8, width: 1.2, height: 1.15 },
    rock: { x: 2.8, y: 7.5, width: 1.4, height: 1.15 },
    lady: { x: -0.7, y: 7.6, width: 1.2, height: 1.3 },
    players: { x: -1.9, y: -8, width: 1.4, height: 1.05 },
    tallTree: { x: -1.3, y: 9.9, width: 1.5, height: 1.15 },
    venus: { x: 4.25, y: 7.8, width: 1.05, height: 1.7 },
    storm: { x: 3.6, y: 10.3, width: 1.4, height: 1.1 },
    picnic: { x: 1, y: -8.1, width: 1.3, height: 1 },
    lover: { x: 3.7, y: -8.3, width: 1.45, height: 1.25 },
  },
  things: {
    cupid: { x: -2.95, y: 4.8, width: 1.75 },
    venus: { x: 4.35, y: 6, width: 1.85 },
    lover: { x: 3.65, y: -9.95, width: 1.75 },
    urn: { x: 1.8, y: -10.7, width: 1.45 },
    "pink-roses": { x: -4.2, y: -11.6, width: 2.6 },
    "white-roses": { x: 4.7, y: -9.5, width: 1.25 },
    "golden-twig": { x: 1.4, y: 8.2, width: 3.2 },
    letter: { x: -1.7, y: 5.73, width: 1.15 },
    spaniel: { x: 2.4, y: 6.04, width: 1.5 },
    "red-flowers": { x: -0.5, y: -9.8, width: 1.9 },
    slipper: { x: 1.15, y: 7.8, width: 1.35, aside: -0.45 },
  },
  lady: { x: -0.5, y: 7.6, height: 1.3, branch: { x: -1.9, y: 10.6 } },
  window: { width: 5.4, height: 10.9, y: 0.8 },
  water: [-4.8, -7.2, 0.5, 0.5],
  sunbeam: { fromX: 3.4, fromY: 12, toX: -3, toY: 5.6, width: 1.5 },
};

/** On a wide screen: the two paintings side by side. They meet behind the canvas. */
export const WIDE_PLAN: GardenPlan = {
  park: { left: -20, top: 13, width: 40, height: 22.5 },
  holes: {
    sky: { x: 12.4, y: 6.6, width: 3.6, height: 2.9 },
    cupid: { x: -13.4, y: -0.6, width: 2.2, height: 3.2 },
    pines: { x: 8, y: -0.6, width: 2.5, height: 2.4 },
    fountain: { x: -15.6, y: -4.3, width: 1.9, height: 3.4 },
    rock: { x: 12.4, y: -3.4, width: 2.4, height: 1.5 },
    lady: { x: 7.9, y: -3.7, width: 2, height: 2 },
    players: { x: -11.4, y: -5.9, width: 2.1, height: 1.8 },
    tallTree: { x: -7.2, y: 3.4, width: 2.2, height: 3.6 },
    venus: { x: 15.7, y: -3.4, width: 1.7, height: 2.9 },
    storm: { x: 11.4, y: 2.1, width: 3.3, height: 2.1 },
    picnic: { x: 9.1, y: -6.8, width: 2.5, height: 1.2 },
    lover: { x: -7.5, y: -5, width: 2, height: 2 },
  },
  things: {
    cupid: { x: -13.4, y: -7.7, width: 3.4 },
    venus: { x: 15.7, y: -6.6, width: 3 },
    lover: { x: -7.5, y: -7.4, width: 3.3 },
    urn: { x: 12.6, y: -9.2, width: 2.6 },
    "pink-roses": { x: -14.6, y: -11, width: 4.6 },
    "white-roses": { x: 16.3, y: 1.6, width: 3 },
    "golden-twig": { x: 12.6, y: 5.9, width: 5.2 },
    letter: { x: -2.6, y: 5.44, width: 1.7 },
    spaniel: { x: 2.3, y: 5.95, width: 2 },
    "red-flowers": { x: 6, y: -8.9, width: 3 },
    slipper: { x: -7.5, y: 5, width: 2 },
  },
  lady: { x: 7.9, y: -3.9, height: 2, branch: { x: 5, y: 0.6 } },
  window: { width: 16.2, height: 9.4, y: 1 },
  water: [-15.75, -3.6, 0.5, 2.4],
  sunbeam: { fromX: 17, fromY: 11, toX: 6, toY: -8, width: 2.6 },
};

/** How the plan fits on this screen. */
export interface GardenFit {
  plan: GardenPlan;
  isWide: boolean;
  scale: number;
  /** What is above the canvas comes closer to it on a shorter screen. */
  drop: number;
}

export function fitGarden(home: HomeView): GardenFit {
  const isWide = home.width > NARROW_WIDTH;
  const top = home.centerY + home.height / 2;
  return {
    isWide,
    plan: isWide ? WIDE_PLAN : TALL_PLAN,
    scale: isWide ? Math.min(Math.max(home.width / WIDE_SCREEN_WIDTH, WIDE_SCALE.smallest), WIDE_SCALE.largest) : 1,
    drop: isWide ? 0 : Math.min(Math.max((TALL_PHONE_TOP - top) * 0.5, 0), 1.2),
  };
}

/** From a place of the plan to a place around the canvas. */
export function settle({ scale, drop }: GardenFit, x: number, y: number): { x: number; y: number } {
  return { x: x * scale, y: WIDE_GROUND + (y - WIDE_GROUND) * scale - (y > 0 ? drop : 0) };
}
