import { Howl } from "howler";
import { BRUSH, EFFECT_VOLUMES } from "../config/audioConfig";

const FOLDER = "/audio/effects";
const RATE_VARIATION = 0.12;

function createSound(file: string, volume: number): Howl {
  return new Howl({ src: [`${FOLDER}/${file}`], volume });
}

function vary(amount = RATE_VARIATION): number {
  return 1 + (Math.random() - 0.5) * amount;
}

/** Short sounds. The melodic ones are tuned to the key of the music. */
export class SoundEffects {
  private readonly brushes = Array.from({ length: BRUSH.variantCount }, (_, index) => createSound(`brush-${index + 1}.wav`, BRUSH.volume));
  private lastBrush = 0;
  private lastBrushTime = Number.NEGATIVE_INFINITY;
  private readonly wrongSound = createSound("wrong.wav", EFFECT_VOLUMES.wrong);
  private readonly selectSound = createSound("select.wav", EFFECT_VOLUMES.select);
  private readonly whooshSound = createSound("whoosh.wav", EFFECT_VOLUMES.whoosh);
  private readonly colorFinishedSound = createSound("color-finished.mp3", EFFECT_VOLUMES.colorFinished);
  private readonly starSound = createSound("star.mp3", EFFECT_VOLUMES.star);
  private readonly paintingFinishedSound = createSound("painting-finished.mp3", EFFECT_VOLUMES.paintingFinished);

  /** A light brush stroke, a little slower on large regions. */
  fill(regionShare: number): void {
    // Any variant but the last one: hearing the same stroke twice in a row gives the recording away.
    const step = 1 + Math.floor(Math.random() * (this.brushes.length - 1));
    this.lastBrush = (this.lastBrush + step) % this.brushes.length;
    const now = performance.now() / 1000;
    const isRapid = now - this.lastBrushTime < BRUSH.rapidInterval;
    this.lastBrushTime = now;

    const brush = this.brushes[this.lastBrush]!;
    const play = brush.play();
    const largeness = Math.min(Math.sqrt(regionShare) * 4, 1);
    brush.rate((1 + (BRUSH.largeRegionRate - 1) * largeness) * vary(BRUSH.rateVariation), play);
    brush.volume(BRUSH.volume * (isRapid ? BRUSH.rapidVolume : 1) * vary(BRUSH.volumeVariation), play);
  }

  wrong(): void {
    this.wrongSound.rate(vary(), this.wrongSound.play());
  }

  select(color: number, colorCount: number): void {
    this.selectSound.rate(0.85 + (0.5 * color) / colorCount, this.selectSound.play());
  }

  whoosh(): void {
    this.whooshSound.rate(vary(), this.whooshSound.play());
  }

  colorFinished(): void {
    this.colorFinishedSound.play();
  }

  star(): void {
    this.starSound.play();
  }

  paintingFinished(): void {
    this.paintingFinishedSound.play();
  }
}
