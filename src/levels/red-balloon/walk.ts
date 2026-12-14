import { Entrance } from "../../scene/entrance";
import { ELEMENT_ORDER } from "./elements";

/** Seconds. The color waits until the hand has gone on looking for a moment. */
const WASH = { delay: 0.5, duration: 1.9 };
/** When drawings wait for the pen, the hand walks faster, the more it is behind. In seconds of walk: hardly for one drawing, a lot for a whole town. */
const HASTE = { gentle: 8, strong: 15 };
/** Seconds. Once every color is finished, the balloon waits for the line, and nobody should wait for the balloon. */
const LONGEST_FINISH = 5;
/** Seconds. The sparks of the last color have this long to land, before the line goes on without them. */
const SPARKS_LANDING = 1.5;
/** Seconds. The pace is chosen again this often, even inside one long frame. */
const STRIDE = 1 / 30;

/** A figure is never in a hurry: it waits until the line has drawn everything before it. */
class FigureEntrance extends Entrance {
  isAsked = false;

  constructor(private readonly onShow: () => void) {
    super(0);
  }

  override show(isShown: boolean): void {
    this.isAsked = isShown;
    this.presence = isShown ? 1 : 0;
    this.onShow();
  }

  override play(): void {
    this.isAsked = true;
  }
}

/** Where the pen is. There is one line, and it is never lifted. */
export class Walk {
  readonly entrances = ELEMENT_ORDER.map(() => new FigureEntrance(() => (this.mustJump = true)));
  /** From 0, no color, to 1, dry. */
  readonly washes: number[] = ELEMENT_ORDER.map(() => 0);
  private readonly waits: number[] = ELEMENT_ORDER.map(() => 0);
  /** Counted in figures, so it means the same for every layout. */
  private drawn = 0;
  private mustJump = true;
  /** The pace that brings the line to its end in time, once everything is asked. 0 before. */
  private lastPace = 0;
  private endingFor = 0;
  private ends: readonly number[] = ELEMENT_ORDER.map((_, index) => index + 1);
  /** From 0, at rest, to about 1. */
  speed = 0;

  /** In milliseconds, as written by the pipeline. */
  setEnds(ends: readonly number[]): void {
    this.ends = ends.map((end) => end / 1000);
  }

  get isComplete(): boolean {
    return this.drawn >= this.entrances.length;
  }

  /** The figure in progress, or the last one. */
  get currentFigure(): number {
    return Math.min(Math.max(Math.ceil(this.drawn) - 1, 0), this.entrances.length - 1);
  }

  /** The place of the pen, as a moment of the walk in seconds. */
  get moment(): number {
    const figure = Math.min(Math.floor(this.drawn), this.entrances.length - 1);
    return this.startOf(figure) + (this.ends[figure]! - this.startOf(figure)) * (this.drawn - figure);
  }

  startOf(figure: number): number {
    return this.ends[figure - 1] ?? 0;
  }

  endOf(figure: number): number {
    return this.ends[figure]!;
  }

  /** Seconds of walk drawn per second, with everything asked before the figure `asked`. */
  private paceTo(asked: number): number {
    const behind = this.endOf(asked - 1) - this.moment;
    const waiting = this.endOf(asked - 1) - this.endOf(Math.floor(this.drawn));
    if (asked === this.entrances.length && this.lastPace === 0) this.lastPace = waiting > 0 ? behind / LONGEST_FINISH : 1;
    return Math.max(1 + waiting / HASTE.gentle + (waiting / HASTE.strong) ** 2, this.lastPace);
  }

  /** One line, in order: each figure is finished before the next one begins, so that its color can start. */
  private walk(elapsed: number, asked: number): void {
    let left = elapsed;
    while (left > 0 && this.drawn < asked) {
      const figure = Math.floor(this.drawn);
      const pace = this.paceTo(asked);
      const needed = (this.endOf(figure) - this.moment) / pace;
      const stride = Math.min(left, STRIDE);
      if (needed <= stride) {
        this.drawn = figure + 1;
        this.waits[figure] = 0;
      } else this.drawn += (stride * pace) / (this.endOf(figure) - this.startOf(figure));
      left -= Math.min(needed, stride);
    }
  }

  /**
   * `isEnding`: the painting is finished, so everything has been earned. The sparks that ask for each figure are slower than the end
   * of the painting on a slow machine: then nobody waits for them.
   */
  update(elapsed: number, isEnding = false): void {
    this.endingFor = isEnding ? this.endingFor + elapsed : 0;
    if (this.endingFor > SPARKS_LANDING) for (const entrance of this.entrances) entrance.play();
    const firstMissing = this.entrances.findIndex(({ isAsked }) => !isAsked);
    const asked = firstMissing < 0 ? this.entrances.length : firstMissing;
    if (this.mustJump) {
      this.mustJump = false;
      this.lastPace = 0;
      this.drawn = asked;
      this.washes.forEach((_, figure) => (this.washes[figure] = figure < asked ? 1 : 0));
      this.waits.fill(WASH.delay);
    }
    this.speed = this.drawn < asked ? 1 : 0;
    this.walk(elapsed, asked);
    this.entrances.forEach((entrance, figure) => {
      entrance.presence = Math.min(Math.max(this.drawn - figure, 0), 1);
      if (entrance.presence < 1) return;
      this.waits[figure]! += elapsed;
      if (this.waits[figure]! > WASH.delay) this.washes[figure] = Math.min(this.washes[figure]! + elapsed / WASH.duration, 1);
    });
  }
}
