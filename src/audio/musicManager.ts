import { AUDIO } from "../config/audioConfig";
import type { Level } from "../levels/level";
import { LoopingTrack } from "./loopingTrack";

export type Mood = keyof Level["music"];

/** One piece of music at a time, over the constant ambience of the scene. Files load when first needed, unless they were asked for earlier. */
export class MusicManager {
  private readonly tracks: Record<Mood, LoopingTrack>;
  private readonly ambience: LoopingTrack;
  private mood: Mood | null = null;

  constructor(level: Level) {
    this.tracks = {
      menu: new LoopingTrack(level.music.menu, AUDIO.musicVolume, AUDIO.loopOverlap),
      painting: new LoopingTrack(level.music.painting, AUDIO.musicVolume, AUDIO.loopOverlap),
      completion: new LoopingTrack(level.music.completion, AUDIO.completionVolume, AUDIO.loopOverlap),
    };
    this.ambience = new LoopingTrack(level.ambience, AUDIO.ambienceVolume, AUDIO.ambienceOverlap);
  }

  /** Unpacking minutes of music freezes the game for a few frames: better before the camera moves. */
  preload(mood: Mood): void {
    this.tracks[mood].preload();
    this.ambience.preload();
  }

  play(mood: Mood): void {
    if (this.mood === mood) return;
    if (this.mood) this.tracks[this.mood].stop(AUDIO.musicFadeOut);
    this.mood = mood;
    this.tracks[mood].start(AUDIO.musicFadeIn);
    this.ambience.start(AUDIO.musicFadeIn);
  }

  /** Between two paintings. The next `play` starts again from silence. */
  silence(): void {
    if (this.mood) this.tracks[this.mood].stop(AUDIO.musicFadeOut);
    this.ambience.stop(AUDIO.musicFadeOut);
    this.mood = null;
  }

  dispose(): void {
    this.mood = null;
    for (const track of [...Object.values(this.tracks), this.ambience]) track.dispose(AUDIO.musicFadeOut);
  }

  update(): void {
    if (this.mood) this.tracks[this.mood].update();
    this.ambience.update();
  }
}
