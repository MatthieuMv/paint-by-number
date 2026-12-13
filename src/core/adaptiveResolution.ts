import type { WebGLRenderer } from "three";
import { RESOLUTION } from "../config/sceneConfig";

/** Renders fewer pixels when the device cannot keep up. Smooth beats sharp. */
export class AdaptiveResolution {
  private ratio = Math.min(window.devicePixelRatio, RESOLUTION.maximumPixelRatio);
  private totalTime = 0;
  private frameCount = 0;

  constructor(private readonly renderer: WebGLRenderer) {
    renderer.setPixelRatio(this.ratio);
  }

  get pixelRatio(): number {
    return this.ratio;
  }

  /** Returns true when the resolution changed. */
  addFrame(milliseconds: number): boolean {
    // Long gaps come from loading or from a hidden page, not from slow drawing.
    if (milliseconds > 250) return false;
    this.totalTime += milliseconds;
    this.frameCount += 1;
    if (this.frameCount < RESOLUTION.sampleSize) return false;
    const average = this.totalTime / this.frameCount;
    this.totalTime = this.frameCount = 0;
    const lowest = Math.min(RESOLUTION.minimumPixelRatio, window.devicePixelRatio);
    if (average < RESOLUTION.slowFrame || this.ratio <= lowest) return false;
    this.ratio = Math.max(this.ratio * RESOLUTION.stepFactor, lowest);
    this.renderer.setPixelRatio(this.ratio);
    return true;
  }
}
