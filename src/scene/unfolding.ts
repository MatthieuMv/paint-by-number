import type { SceneElement } from "./sceneModule";

/** Number of scene elements earned through this color, shared with the music. */
export function revealedCount(finished: number, total: number, elements: number): number {
  return Math.round((finished * elements) / total);
}

/**
 * Shares the elements of a scene out between the colors, in order and as evenly as possible.
 * Every cut ends with the same scene: with fewer colors, each one simply brings more.
 */
export function shareOut<Element>(elements: readonly Element[], colorCount: number): Element[][] {
  const boundary = (turn: number): number => revealedCount(turn, colorCount, elements.length);
  return Array.from({ length: colorCount }, (_, turn) => elements.slice(boundary(turn), boundary(turn + 1)));
}

/** The scene starts almost bare. Each finished color, whichever it is, brings the next elements. */
export class Unfolding {
  private shares: SceneElement[][] = [];

  constructor(
    private readonly elements: readonly SceneElement[],
    /** What only a finished painting brings. */
    private readonly finale: readonly SceneElement[],
  ) {}

  /** Shows what was already earned, without animation. */
  restore(finishedColorCount: number, colorCount: number): void {
    this.shares = shareOut(this.elements, colorCount);
    this.shares.forEach((share, turn) => share.forEach(({ entrance }) => entrance.show(turn < finishedColorCount)));
    this.finale.forEach(({ entrance }) => entrance.show(finishedColorCount === colorCount));
  }

  /** What the nth finished color brings, counted from 1. */
  broughtBy(finishedColorCount: number): readonly SceneElement[] {
    return this.shares[finishedColorCount - 1] ?? [];
  }

  paintingFinished(): void {
    this.finale.forEach(({ entrance }) => entrance.play());
  }
}
