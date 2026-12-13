import { Howl } from "howler";
import { EFFECT_VOLUMES, NOTE_SEMITONES } from "../config/audioConfig";

const FOLDER = "/audio/effects";
const RATE_VARIATION = 0.12;

function createSound(file: string, volume: number): Howl {
  return new Howl({ src: [`${FOLDER}/${file}`], volume });
}

function vary(): number {
  return 1 + (Math.random() - 0.5) * RATE_VARIATION;
}

/** Short sounds. Every one of them is tuned to the key of the music. */
export class SoundEffects {
  private readonly note = createSound("note.wav", EFFECT_VOLUMES.note);
  private readonly brushes = [1, 2, 3].map((number) => createSound(`brush-${number}.wav`, EFFECT_VOLUMES.brush));
  private readonly wrongSound = createSound("wrong.wav", EFFECT_VOLUMES.wrong);
  private readonly selectSound = createSound("select.wav", EFFECT_VOLUMES.select);
  private readonly whooshSound = createSound("whoosh.wav", EFFECT_VOLUMES.whoosh);
  private readonly colorFinishedSound = createSound("color-finished.mp3", EFFECT_VOLUMES.colorFinished);
  private readonly starSound = createSound("star.mp3", EFFECT_VOLUMES.star);
  private readonly paintingFinishedSound = createSound("painting-finished.mp3", EFFECT_VOLUMES.paintingFinished);

  /** Large regions start on a low note, and quick successive fills climb the scale and come back down. */
  fill(regionShare: number, combo: number): void {
    const brush = this.brushes[Math.floor(Math.random() * this.brushes.length)]!;
    brush.rate(vary(), brush.play());

    const highest = NOTE_SEMITONES.length - 1;
    const startStep = Math.round((1 - Math.min(Math.sqrt(regionShare) * 5, 1)) * 4);
    const position = (startStep + combo) % (highest * 2);
    const step = position <= highest ? position : highest * 2 - position;
    this.note.rate(2 ** (NOTE_SEMITONES[step]! / 12), this.note.play());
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
