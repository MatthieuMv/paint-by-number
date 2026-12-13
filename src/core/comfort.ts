export const NUMBER_SIZES = ["normal", "large", "largest"] as const;
export type NumberSize = (typeof NUMBER_SIZES)[number];

/** How the game adapts to the player. */
export interface Comfort {
  /** Patterns and contrast show what to paint, instead of color. */
  colorblind: boolean;
  numberSize: NumberSize;
  /** No background movement, no particles, no camera travel. */
  reducedMotion: boolean;
}

export function deviceReducesMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
