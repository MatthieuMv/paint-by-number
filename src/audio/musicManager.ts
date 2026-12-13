import { AUDIO } from "../config/audioConfig";
import type { Level } from "../levels/level";
import { LoopingTrack } from "./loopingTrack";

export type Mood = keyof Level["music"];

/** One piece of music at a time, over the constant ambience of the scene. Files load when first needed. */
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

  play(mood: Mood): void {
    if (this.mood === mood) return;
    if (this.mood) this.tracks[this.mood].stop(AUDIO.musicFadeOut);
    this.mood = mood;
    this.tracks[mood].start(AUDIO.musicFadeIn);
    this.ambience.start(AUDIO.musicFadeIn);
  }

  update(): void {
    if (this.mood) this.tracks[this.mood].update();
    this.ambience.update();
  }
}
