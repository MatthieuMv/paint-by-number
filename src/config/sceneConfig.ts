export const SCREEN_SHAPE = {
  /** Aspect ratios between which the portrait layout turns into the landscape one. */
  portraitAspect: 0.55,
  landscapeAspect: 1.45,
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
