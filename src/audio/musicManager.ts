import { AUDIO } from "../config/audioConfig";
import type { Level } from "../levels/level";
import { LoopingTrack } from "./loopingTrack";

export type Mood = keyof Level["music"];

type Track = Pick<LoopingTrack, "preload" | "start" | "stop" | "dispose" | "update">;

export interface PaintingScore extends Track {
  setFinishedColors(finished: number, total: number): void;
}

/** One piece of music at a time, over the constant ambience of the scene. Files load when first needed, unless they were asked for earlier. */
export class MusicManager {
  private readonly tracks: Record<Mood, Track>;
  private readonly score?: PaintingScore;
  private readonly ambience: LoopingTrack;
  private mood: Mood | null = null;
  private enabled = true;
  private readonly ambienceAfterColors: number;
  private ambienceReady: boolean;

  constructor(level: Level) {
    this.ambienceAfterColors = level.ambienceAfterColors ?? 0;
    this.ambienceReady = this.ambienceAfterColors === 0;
    const painting = new LoopingTrack(level.music.painting, AUDIO.musicVolume, AUDIO.loopOverlap);
    this.score = level.createScore?.(painting);
    this.tracks = {
      menu: new LoopingTrack(level.music.menu, AUDIO.musicVolume, AUDIO.loopOverlap),
      painting: this.score ?? painting,
      completion: this.score ?? new LoopingTrack(level.music.completion, AUDIO.completionVolume, AUDIO.loopOverlap),
    };
    this.ambience = new LoopingTrack(level.ambience, AUDIO.ambienceVolume, AUDIO.ambienceOverlap);
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (!this.mood) return;
    if (enabled) this.start(this.mood);
    else this.stop();
  }

  /** Unpacking minutes of music freezes the game for a few frames: better before the camera moves. */
  preload(mood: Mood): void {
    if (!this.enabled) return;
    this.tracks[mood].preload();
    this.ambience.preload();
  }

  play(mood: Mood): void {
    if (this.mood === mood) return;
    // A continuous score reaches its finale without restarting the phrase.
    const previous = this.mood && this.tracks[this.mood];
    this.mood = mood;
    if (previous === this.tracks[mood]) return;
    previous?.stop(AUDIO.musicFadeOut);
    if (this.enabled) this.start(mood);
  }

  private start(mood: Mood): void {
    this.tracks[mood].start(AUDIO.musicFadeIn);
    if (this.ambienceReady) this.ambience.start(AUDIO.musicFadeIn);
  }

  setFinishedColors(count: number, total: number): void {
    this.score?.setFinishedColors(count, total);
    this.ambienceReady = count >= this.ambienceAfterColors;
    if (!this.ambienceReady) this.ambience.stop(AUDIO.musicFadeOut);
    else if (this.enabled && this.mood) this.ambience.start(AUDIO.musicFadeIn);
  }

  /** Between two paintings. The next `play` starts again from silence. */
  silence(): void {
    this.stop();
    this.mood = null;
  }

  private stop(): void {
    if (this.mood) this.tracks[this.mood].stop(AUDIO.musicFadeOut);
    this.ambience.stop(AUDIO.musicFadeOut);
  }

  dispose(): void {
    this.mood = null;
    for (const track of new Set([...Object.values(this.tracks), this.ambience])) track.dispose(AUDIO.musicFadeOut);
  }

  update(): void {
    if (this.mood) this.tracks[this.mood].update();
    this.ambience.update();
  }
}
