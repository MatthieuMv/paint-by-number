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
  /** Mirrored copies on both sides fill very wide screens. Always true for the ground. */
  isEndless?: boolean;
  /** Seconds for one full turn around its own middle. */
  spinPeriod?: number;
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
  moonSize: 0.34,
};

export const FIREFLIES = {
  count: 46,
  sizePixels: 26,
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
  /** Frames watched before deciding. */
  sampleSize: 60,
  /** A frame that takes this many milliseconds missed its turn. */
  slowFrame: 20,
  /** Share of slow frames that shows a device that cannot keep up. A few isolated ones are not about resolution. */
  struggleShare: 0.3,
  /** Share of slow frames below which the device is at ease. */
  easeShare: 0.04,
  stepFactor: 0.82,
  /** Samples at ease before trying a sharper picture again. Doubles each time the attempt fails, up to the second value. */
  patience: 8,
  longestPatience: 128,
};
