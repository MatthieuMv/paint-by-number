export interface LayerPlacement {
  /** Center, in painting units as seen from the framed view. */
  x: number;
  /** Height of the ground line of the layer, in the same units. */
  y: number;
  width: number;
}

export interface LayerSettings {
  texture: string;
  /** Distance behind the canvas. Negative values are in front of it. */
  depth: number;
  /** Width divided by height of the texture. */
  aspect: number;
  /** Where the ground line lies in the texture, from 0 (top) to 1 (bottom). */
  groundLine: number;
  portrait: LayerPlacement;
  landscape: LayerPlacement;
  /** How far the top bends in the wind, as a share of the layer width. */
  sway: number;
  swayFrequency: number;
  /** Night tint: multiplies the texture. */
  tint: [number, number, number];
  hidesWhenZoomed?: boolean;
  /** Continues below its texture. */
  hasGround: boolean;
}

export const SCREEN_SHAPE = {
  /** Aspect ratios between which the portrait layout turns into the landscape one. */
  portraitAspect: 0.55,
  landscapeAspect: 1.45,
};

export const SKY = {
  depth: 90,
  /** The sky is larger than the view, to leave room for parallax and camera moves. */
  overscan: 1.5,
  flowPeriod: 9,
  flowReach: 0.016,
  sleepingBrightness: 0.6,
  awakeBrightness: 0.98,
};

export const STARS = {
  depth: 86,
  smallCount: 70,
  smallSize: [0.1, 0.24] as [number, number],
  /** Size of the big stars as a share of the view height. */
  greatSize: [0.085, 0.15] as [number, number],
  /** With more great stars than this, each one is smaller so the sky stays airy. */
  airyCount: 18,
  moonSize: 0.34,
  /** Brightness of a star that has not been earned yet. */
  sleepingLight: 0.1,
};

export const FIREFLIES = {
  count: 46,
  sizePixels: 26,
  /** Share that is awake before anything is painted. */
  firstShare: 0.25,
};

export const LANTERN = {
  x: -3.35,
  dropBelowTray: 1.25,
  glowSize: 11,
};

export const PARTICLES = {
  dropletCapacity: 480,
  sparkleCapacity: 720,
  dropletsPerFill: 14,
  sparklesPerFill: 5,
  sparklesPerRegion: 4,
  maximumCelebrationSparkles: 260,
  /** Regions that sparkle at most when the painting is finished. */
  finaleRegions: 220,
};

export const RESOLUTION = {
  maximumPixelRatio: 2,
  minimumPixelRatio: 1,
  /** Frames averaged before deciding. */
  sampleSize: 50,
  /** Slower than this many milliseconds per frame: lower the resolution. */
  slowFrame: 20,
  stepFactor: 0.82,
};
