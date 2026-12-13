export interface FillResult {
  color: number;
  colorFinished: boolean;
  paintingFinished: boolean;
}

/** The rules of the game, without any rendering. */
export class GameState {
  private readonly filled: Uint8Array;
  private readonly remainingByColor: number[];
  private readonly totalByColor: number[];
  private filledCount = 0;
  private chosenColor: number | null = null;

  constructor(
    private readonly regions: readonly { color: number; area: number }[],
    readonly colorCount: number,
  ) {
    this.filled = new Uint8Array(regions.length);
    this.totalByColor = new Array<number>(colorCount).fill(0);
    for (const region of regions) this.totalByColor[region.color]! += 1;
    this.remainingByColor = [...this.totalByColor];
    this.chosenColor = this.mostUsefulColor();
  }

  get selectedColor(): number | null {
    return this.chosenColor;
  }

  get regionCount(): number {
    return this.regions.length;
  }

  get progress(): number {
    return this.filledCount / this.regions.length;
  }

  get isFinished(): boolean {
    return this.filledCount === this.regions.length;
  }

  get finishedColorCount(): number {
    return this.remainingByColor.filter((remaining) => remaining === 0).length;
  }

  colorOf(region: number): number {
    return this.regions[region]!.color;
  }

  isFilled(region: number): boolean {
    return this.filled[region] === 1;
  }

  isColorFinished(color: number): boolean {
    return this.remainingByColor[color] === 0;
  }

  /** Painted share of one color, from 0 to 1. */
  colorProgress(color: number): number {
    return 1 - this.remainingByColor[color]! / this.totalByColor[color]!;
  }

  /** Can this region be painted with the color in hand? */
  isWanted(region: number): boolean {
    return !this.isFilled(region) && this.colorOf(region) === this.chosenColor;
  }

  wantedRegions(): number[] {
    return this.regions.flatMap((_, region) => (this.isWanted(region) ? [region] : []));
  }

  filledRegions(): number[] {
    return this.regions.flatMap((_, region) => (this.isFilled(region) ? [region] : []));
  }

  selectColor(color: number): boolean {
    if (color < 0 || color >= this.colorCount || this.isColorFinished(color)) return false;
    this.chosenColor = color;
    return true;
  }

  /** Paints a region with the selected color. Returns null when the color does not match. */
  fill(region: number): FillResult | null {
    if (!this.isWanted(region)) return null;
    const color = this.colorOf(region);
    this.markFilled(region);
    const colorFinished = this.isColorFinished(color);
    if (colorFinished) this.chosenColor = this.neighborColor(color);
    return { color, colorFinished, paintingFinished: this.isFinished };
  }

  /** The next unfinished color of the palette, or the closest one before when there is none after. */
  private neighborColor(color: number): number | null {
    for (let next = color + 1; next < this.colorCount; next++) if (!this.isColorFinished(next)) return next;
    for (let previous = color - 1; previous >= 0; previous--) if (!this.isColorFinished(previous)) return previous;
    return null;
  }

  /** The unfinished color that still covers the largest area: a good one to start with. */
  mostUsefulColor(): number | null {
    const remainingArea = new Array<number>(this.colorCount).fill(0);
    this.regions.forEach((region, index) => {
      if (!this.isFilled(index)) remainingArea[region.color]! += region.area;
    });
    const largest = Math.max(...remainingArea);
    return largest > 0 ? remainingArea.indexOf(largest) : null;
  }

  restore(filledRegions: readonly number[], selectedColor: number | null): void {
    this.reset();
    for (const region of filledRegions) {
      if (region >= 0 && region < this.regions.length && !this.isFilled(region)) this.markFilled(region);
    }
    this.chosenColor = this.mostUsefulColor();
    if (selectedColor !== null) this.selectColor(selectedColor);
  }

  reset(): void {
    this.filled.fill(0);
    this.filledCount = 0;
    this.totalByColor.forEach((total, color) => (this.remainingByColor[color] = total));
    this.chosenColor = this.mostUsefulColor();
  }

  private markFilled(region: number): void {
    this.filled[region] = 1;
    this.filledCount += 1;
    this.remainingByColor[this.colorOf(region)]! -= 1;
  }
}
