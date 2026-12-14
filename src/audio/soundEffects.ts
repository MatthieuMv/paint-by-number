import { Howl } from "howler";
import { BRUSH, EFFECT_VOLUMES } from "../config/audioConfig";
import type { Level } from "../levels/level";

const FOLDER = "/audio/effects";
const RATE_VARIATION = 0.12;

function createSound(file: string, volume: number, preload = true): Howl {
  return new Howl({ src: [`${FOLDER}/${file}`], volume, preload });
}

function vary(amount = RATE_VARIATION): number {
  return 1 + (Math.random() - 0.5) * amount;
}

/** Short sounds, the same in the whole game, except the melodic ones: each painting brings its own. */
export class SoundEffects {
  private readonly brushes = Array.from({ length: BRUSH.variantCount }, (_, index) => createSound(`brush-${index + 1}.wav`, BRUSH.volume, false));
  private lastBrush = 0;

  private readonly wrongSound = createSound("wrong.wav", EFFECT_VOLUMES.wrong, false);
  private readonly selectSound = createSound("select.wav", EFFECT_VOLUMES.select);
  private readonly whooshSound = createSound("whoosh.wav", EFFECT_VOLUMES.whoosh);
  private chimes: Partial<Record<keyof Level["chimes"], Howl>> | null = null;

  /** Tunes the rewards to a painting, and forgets those of the one before. */
  useChimes({ colorFinished, awakening, paintingFinished }: Level["chimes"]): void {
    for (const effect of [...this.brushes, this.wrongSound]) {
      if (effect.state() === "unloaded") effect.load();
    }
    if (this.chimes) for (const chime of Object.values(this.chimes)) chime?.unload();
    this.chimes = {
      colorFinished: colorFinished ? new Howl({ src: [colorFinished], volume: EFFECT_VOLUMES.colorFinished }) : undefined,
      awakening: awakening ? new Howl({ src: [awakening], volume: EFFECT_VOLUMES.awakening }) : undefined,
      paintingFinished: paintingFinished ? new Howl({ src: [paintingFinished], volume: EFFECT_VOLUMES.paintingFinished }) : undefined,
    };
  }

  /** A light brush stroke, a little slower on large regions. */
  fill(regionShare: number): void {
    // Any variant but the last one: hearing the same stroke twice in a row gives the recording away.
    const step = 1 + Math.floor(Math.random() * (this.brushes.length - 1));
    this.lastBrush = (this.lastBrush + step) % this.brushes.length;

    const brush = this.brushes[this.lastBrush]!;
    const play = brush.play();
    const largeness = Math.min(Math.sqrt(regionShare) * 4, 1);
    brush.rate((1 + (BRUSH.largeRegionRate - 1) * largeness) * vary(BRUSH.rateVariation), play);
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
    this.chimes?.colorFinished?.play();
  }

  awakening(): void {
    this.chimes?.awakening?.play();
  }

  paintingFinished(): void {
    this.chimes?.paintingFinished?.play();
  }
}
