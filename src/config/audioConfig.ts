export const AUDIO = {
  musicVolume: 0.62,
  completionVolume: 0.95,
  ambienceVolume: 0.5,
  /** Seconds. */
  musicFadeIn: 3,
  musicFadeOut: 2.2,
  /** Overlap between the end of a track and its next start. */
  loopOverlap: 5,
  ambienceOverlap: 4,
};

/** The sound of painting a region. It plays thousands of times, so it stays under the music and never repeats exactly. */
export const BRUSH = {
  variantCount: 10,
  volume: 0.4,
  /** Random change of speed and volume, as a share around the normal value. */
  rateVariation: 0.16,
  volumeVariation: 0.3,
  /** Large regions sound like a slower, wider brush. */
  largeRegionRate: 0.86,
  /** Strokes closer together than this (seconds) are softer, so painting fast does not add up to noise. */
  rapidInterval: 0.35,
  rapidVolume: 0.6,
};

export const EFFECT_VOLUMES = {
  wrong: 0.4,
  select: 0.35,
  whoosh: 0.3,
  colorFinished: 0.6,
  star: 0.4,
  paintingFinished: 0.85,
};
