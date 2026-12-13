import { FRAME_COUNTER } from "../config/timingConfig";
import { createElement, setVisible } from "./elements";

/** Developer mode: frames per second, slowest recent frame, and the resolution the device can hold. */
export class FrameCounter {
  readonly element = createElement("p", "frame-counter is-hidden");
  private isVisible = false;
  private totalTime = 0;
  private frameCount = 0;
  private slowestFrame = 0;

  constructor() {
    this.element.setAttribute("aria-hidden", "true");
  }

  setVisible(isVisible: boolean): void {
    this.isVisible = isVisible;
    setVisible(this.element, isVisible);
    this.restart();
  }

  addFrame(milliseconds: number, pixelRatio: number): void {
    // Coming back to a hidden page is not a slow frame.
    if (!this.isVisible || milliseconds > FRAME_COUNTER.longestFrameMilliseconds) return;
    this.totalTime += milliseconds;
    this.frameCount += 1;
    this.slowestFrame = Math.max(this.slowestFrame, milliseconds);
    if (this.totalTime < FRAME_COUNTER.refreshMilliseconds) return;
    const framesPerSecond = Math.round((this.frameCount * 1000) / this.totalTime);
    this.element.textContent = `${framesPerSecond} fps · max ${Math.round(this.slowestFrame)} ms · ×${pixelRatio.toFixed(2)}`;
    this.restart();
  }

  private restart(): void {
    this.totalTime = this.frameCount = this.slowestFrame = 0;
  }
}
