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

/** The sound of painting a region. It plays thousands of times, always at the same volume. */
export const BRUSH = {
  variantCount: 6,
  volume: 0.32,
  /** Small random change of speed, as a share around the normal value. */
  rateVariation: 0.08,
  /** Large regions sound like a slightly slower brush. */
  largeRegionRate: 0.92,
};

export const EFFECT_VOLUMES = {
  wrong: 0.4,
  select: 0.35,
  whoosh: 0.3,
  colorFinished: 0.6,
  awakening: 0.4,
  paintingFinished: 0.85,
};

export const LIVE_MUSIC = {
  bankRate: 32000,
  hall: "debussy/hall.wav",
  hallRate: 22050,
  bassCutoff: 32,
  filterQ: -3,
  mixSeconds: .24,
  lookahead: .4,
};
