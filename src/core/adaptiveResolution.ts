import { RESOLUTION } from "../config/sceneConfig";

/** Renders fewer pixels while the device cannot keep up, and comes back to a sharp picture when it can. Smooth beats sharp. */
export class AdaptiveResolution {
  private ratio: number;
  private readonly highest: number;
  private readonly lowest: number;
  private frameCount = 0;
  private slowFrameCount = 0;
  private samplesAtEase = 0;
  private patience = RESOLUTION.patience;
  private isOnTrial = false;

  constructor(devicePixelRatio: number) {
    this.ratio = this.highest = Math.min(devicePixelRatio, RESOLUTION.maximumPixelRatio);
    this.lowest = Math.min(RESOLUTION.minimumPixelRatio, devicePixelRatio);
  }

  get pixelRatio(): number {
    return this.ratio;
  }

  /** Returns true when the resolution changed. */
  addFrame(milliseconds: number): boolean {
    // Long gaps come from loading or from a hidden page, not from slow drawing.
    if (milliseconds > 250) return false;
    this.frameCount += 1;
    if (milliseconds > RESOLUTION.slowFrame) this.slowFrameCount += 1;
    if (this.frameCount < RESOLUTION.sampleSize) return false;
    // Counts slow frames instead of averaging: one long hiccup would look like a whole second of slow drawing.
    const slowShare = this.slowFrameCount / this.frameCount;
    this.frameCount = this.slowFrameCount = 0;
    if (slowShare >= RESOLUTION.struggleShare) return this.lower();
    this.samplesAtEase = slowShare <= RESOLUTION.easeShare ? this.samplesAtEase + 1 : 0;
    return this.samplesAtEase >= this.patience && this.raise();
  }

  private lower(): boolean {
    this.samplesAtEase = 0;
    // The sharper picture was too much: wait longer before the next attempt.
    if (this.isOnTrial) this.patience = Math.min(this.patience * 2, RESOLUTION.longestPatience);
    this.isOnTrial = false;
    return this.change(Math.max(this.ratio * RESOLUTION.stepFactor, this.lowest));
  }

  private raise(): boolean {
    this.samplesAtEase = 0;
    this.isOnTrial = this.ratio < this.highest;
    return this.change(Math.min(this.ratio / RESOLUTION.stepFactor, this.highest));
  }

  private change(ratio: number): boolean {
    if (ratio === this.ratio) return false;
    this.ratio = ratio;
    return true;
  }
}
