import { Howl } from "howler";
import { BRUSH, EFFECT_VOLUMES } from "../config/audioConfig";
import type { Level } from "../levels/level";

const FOLDER = "/audio/effects";
const RATE_VARIATION = 0.12;

function createSound(file: string, volume: number): Howl {
  return new Howl({ src: [`${FOLDER}/${file}`], volume });
}

function vary(amount = RATE_VARIATION): number {
  return 1 + (Math.random() - 0.5) * amount;
}

/** Short sounds. The melodic ones belong to the level. */
export class SoundEffects {
  private readonly brushes = Array.from({ length: BRUSH.variantCount }, (_, index) => createSound(`brush-${index + 1}.wav`, BRUSH.volume));
  private lastBrush = 0;

  constructor(chimes: Level["chimes"]) {
    this.colorFinishedSound = new Howl({ src: [chimes.colorFinished], volume: EFFECT_VOLUMES.colorFinished });
    this.awakeningSound = new Howl({ src: [chimes.awakening], volume: EFFECT_VOLUMES.awakening });
    this.paintingFinishedSound = new Howl({ src: [chimes.paintingFinished], volume: EFFECT_VOLUMES.paintingFinished });
  }
  private readonly wrongSound = createSound("wrong.wav", EFFECT_VOLUMES.wrong);
  private readonly selectSound = createSound("select.wav", EFFECT_VOLUMES.select);
  private readonly whooshSound = createSound("whoosh.wav", EFFECT_VOLUMES.whoosh);
  private readonly colorFinishedSound: Howl;
  private readonly awakeningSound: Howl;
  private readonly paintingFinishedSound: Howl;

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
    this.colorFinishedSound.play();
  }

  awakening(): void {
    this.awakeningSound.play();
  }

  paintingFinished(): void {
    this.paintingFinishedSound.play();
  }
}
