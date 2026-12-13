import { Howl } from "howler";

/**
 * Plays a track forever: shortly before the end, a second copy fades in over the first.
 * This hides both the silence around compressed files and the seam of the music itself.
 */
export class LoopingTrack {
  private readonly howl: Howl;
  private currentPlay: number | null = null;
  private isWanted = false;

  constructor(
    url: string,
    private readonly volume: number,
    private readonly overlap: number,
  ) {
    this.howl = new Howl({ src: [url], volume: 0, preload: false });
  }

  preload(): void {
    if (this.howl.state() === "unloaded") this.howl.load();
  }

  start(fadeIn: number): void {
    if (this.isWanted) return;
    this.isWanted = true;
    const begin = (): void => {
      if (this.isWanted && this.currentPlay === null) this.playCopy(fadeIn);
    };
    if (this.howl.state() === "loaded") begin();
    else {
      this.howl.once("load", begin);
      this.preload();
    }
  }

  stop(fadeOut: number): void {
    this.isWanted = false;
    if (this.currentPlay === null) return;
    this.fadeAway(this.currentPlay, fadeOut);
    this.currentPlay = null;
  }

  /** Frees the memory of the music, once it has faded out. */
  dispose(fadeOut: number): void {
    this.stop(fadeOut);
    window.setTimeout(() => this.howl.unload(), fadeOut * 1000);
  }

  /** Called every frame: follows the real playback position, which stands still while the page is hidden. */
  update(): void {
    if (this.currentPlay === null) return;
    const position = this.howl.seek(this.currentPlay);
    if (typeof position === "number" && position > this.howl.duration() - this.overlap) {
      this.fadeAway(this.currentPlay, this.overlap);
      this.playCopy(this.overlap);
    }
  }

  private playCopy(fadeIn: number): void {
    const play = this.howl.play();
    this.currentPlay = play;
    this.howl.fade(0, this.volume, fadeIn * 1000, play);
  }

  private fadeAway(play: number, duration: number): void {
    this.howl.fade(this.howl.volume(play) as number, 0, duration * 1000, play);
    // Listening after the call matters: starting a fade first reports the end of the one it replaces.
    this.howl.once("fade", () => this.howl.stop(play), play);
  }
}
