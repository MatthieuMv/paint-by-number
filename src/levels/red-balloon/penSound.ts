import { Howl } from "howler";

const FILE = "/audio/effects/red-balloon-pen.mp3";
/** Quiet: it comes back with every color. */
const VOLUME = 0.34;
/** Seconds. The recording is short, so it ends by itself when the player leaves in the middle of a drawing. */
const FADE = 0.12;

/** A soft point on paper, heard only while the line is being drawn. Its strength follows the hand. */
export class PenSound {
  private howl: Howl | null = null;
  private volume = 0;

  /** `speed`: how fast the pen goes on the sheet, in units per second. */
  update(speed: number, usualSpeed: number, elapsed: number): void {
    const strength = Math.min(speed / usualSpeed, 1.3);
    this.volume += (strength * VOLUME - this.volume) * Math.min(elapsed / FADE, 1);
    if (speed > 0) {
      // Loaded at the first stroke: before it, nobody has touched the screen, and browsers refuse sounds.
      this.howl ??= new Howl({ src: [FILE], volume: 0 });
      if (this.howl.state() === "loaded" && !this.howl.playing()) this.howl.rate(0.94 + Math.random() * 0.12, this.howl.play());
    }
    if (!this.howl?.playing()) return;
    this.howl.volume(this.volume);
    if (speed === 0 && this.volume < 0.004) this.howl.stop();
  }
}
