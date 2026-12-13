export const NUMBER_SIZES = ["normal", "large"] as const;
export type NumberSize = (typeof NUMBER_SIZES)[number];

/** How the game adapts to the player. */
export interface Comfort {
  /** Patterns and contrast show what to paint, instead of color. */
  colorblind: boolean;
  numberSize: NumberSize;
  /** The scene does not move with the phone. All animations stay. */
  reducedMotion: boolean;
}

/** Everything the settings panel changes. */
export interface PlayerSettings extends Comfort {
  sound: boolean;
  /** Adds a frame counter, and a button that paints a whole color at once, to preview how the scene builds up. */
  developerMode: boolean;
}

export function deviceReducesMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
