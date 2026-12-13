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

/** Playback speeds that turn the single recorded note (A4) into a D major pentatonic scale: always in tune with Satie. */
export const NOTE_SEMITONES = [-7, -5, -3, 0, 2, 5, 7, 9, 12, 14, 17];

export const EFFECT_VOLUMES = {
  note: 0.5,
  brush: 0.4,
  wrong: 0.4,
  select: 0.35,
  whoosh: 0.3,
  colorFinished: 0.6,
  star: 0.4,
  paintingFinished: 0.85,
};
