/** Behind the paintings of the first screen, and on screen before anything else. Also in `index.html`, `style.css` and `capacitor.config.ts`. */
export const WALL_COLOR = "#1f302a";

const SHORT_SCREEN = 480;
const SHORT_SCREEN_SCALE = 0.75;
/** Heights covered by the interface while painting, in CSS pixels: buttons above the canvas, palette below. */
export const TOP_INSET = 66;
export const BOTTOM_INSET = 112;

export function interfaceInsets(screenHeight: number): { top: number; bottom: number } {
  const scale = screenHeight < SHORT_SCREEN ? SHORT_SCREEN_SCALE : 1;
  return { top: TOP_INSET * scale, bottom: BOTTOM_INSET * scale };
}

/** Going from one painting to the next with a finger. */
export const SWIPE = {
  /** Travel before a touch becomes a swipe, in CSS pixels. */
  startPixels: 11,
  /** Share of the screen after which the page turns by itself. */
  turnShare: 0.28,
  /** A faster finger turns the page whatever the distance, in CSS pixels per second. */
  flingSpeed: 420,
  velocitySmoothing: 0.6,
  /** How much a page follows the finger when there is nothing beyond it. */
  edgeResistance: 0.22,
  /** The page below moves less than the one on top, and gets darker. */
  lowerPageTravel: 0.3,
  lowerPageShade: 0.45,
  /** Seconds. */
  turnDuration: 0.62,
};

/** Seconds, between the wall and a painting. */
export const VISIT = {
  flightDuration: 0.75,
  coverDuration: 0.28,
  revealDuration: 0.9,
};
