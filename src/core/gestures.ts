import { TAP } from "../config/paintingConfig";
import { TIMING } from "../config/timingConfig";

export interface GestureHandlers {
  onTouch(): void;
  onTap(x: number, y: number): void;
  onPan(deltaX: number, deltaY: number): void;
  /** Speed of the finger when it left the screen, in pixels per second. */
  onPanEnd(velocityX: number, velocityY: number): void;
  onPinch(focusX: number, focusY: number, scale: number, deltaX: number, deltaY: number): void;
  onWheel(focusX: number, focusY: number, delta: number): void;
  /** Press and hold, then drag: paints everything the finger touches. */
  onBrushStart(x: number, y: number): boolean;
  onBrush(x: number, y: number): void;
  onHover(x: number, y: number): void;
}

interface Point {
  x: number;
  y: number;
}

type Mode = "idle" | "pressing" | "panning" | "pinching" | "brushing" | "spent";

const VELOCITY_SMOOTHING = 0.6;
/** A finger that rested this long before lifting does not fling the painting. */
const FLING_MAXIMUM_PAUSE = 60;

/** Turns raw pointer events into the few gestures the game understands. */
export class Gestures {
  private readonly pointers = new Map<number, Point>();
  private mode: Mode = "idle";
  private start: Point = { x: 0, y: 0 };
  private brushPoint: Point = { x: 0, y: 0 };
  private velocity: Point = { x: 0, y: 0 };
  private lastMoveTime = 0;
  private holdTimer = 0;

  constructor(
    element: HTMLElement,
    private readonly handlers: GestureHandlers,
  ) {
    element.addEventListener("pointerdown", (event) => {
      element.setPointerCapture(event.pointerId);
      this.press(event);
    });
    element.addEventListener("pointermove", (event) => this.move(event));
    element.addEventListener("pointerup", (event) => this.release(event, true));
    element.addEventListener("pointercancel", (event) => this.release(event, false));
    element.addEventListener("contextmenu", (event) => event.preventDefault());
    element.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 16 : event.deltaY;
        this.handlers.onWheel(event.clientX, event.clientY, pixels);
      },
      { passive: false },
    );
  }

  private press(event: PointerEvent): void {
    this.handlers.onTouch();
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    window.clearTimeout(this.holdTimer);
    if (this.pointers.size > 1) {
      this.mode = "pinching";
      return;
    }
    this.mode = "pressing";
    this.start = { x: event.clientX, y: event.clientY };
    this.velocity = { x: 0, y: 0 };
    this.holdTimer = window.setTimeout(() => this.hold(), TIMING.tapMaximumDuration * 1000);
  }

  private hold(): void {
    if (this.mode !== "pressing") return;
    this.brushPoint = { ...this.start };
    if (this.handlers.onBrushStart(this.start.x, this.start.y)) this.mode = "brushing";
  }

  private move(event: PointerEvent): void {
    if (event.pointerType === "mouse") this.handlers.onHover(event.clientX, event.clientY);
    const previous = this.pointers.get(event.pointerId);
    if (!previous) return;
    const point = { x: event.clientX, y: event.clientY };
    if (this.mode === "pinching") {
      this.pinch(event.pointerId, previous, point);
      return;
    }
    if (this.mode === "pressing") {
      if (Math.hypot(point.x - this.start.x, point.y - this.start.y) < TIMING.tapMaximumTravelPixels) return;
      window.clearTimeout(this.holdTimer);
      this.mode = "panning";
      this.lastMoveTime = event.timeStamp;
    }
    this.pointers.set(event.pointerId, point);
    if (this.mode === "panning") this.pan(previous, point, event.timeStamp);
    else if (this.mode === "brushing") this.brushTo(point);
  }

  private pan(previous: Point, point: Point, time: number): void {
    const elapsed = Math.max(time - this.lastMoveTime, 1) / 1000;
    const deltaX = point.x - previous.x;
    const deltaY = point.y - previous.y;
    this.velocity.x += (deltaX / elapsed - this.velocity.x) * VELOCITY_SMOOTHING;
    this.velocity.y += (deltaY / elapsed - this.velocity.y) * VELOCITY_SMOOTHING;
    this.lastMoveTime = time;
    this.handlers.onPan(deltaX, deltaY);
  }

  private pinch(pointerId: number, previous: Point, point: Point): void {
    const other = [...this.pointers].find(([identifier]) => identifier !== pointerId)?.[1];
    this.pointers.set(pointerId, point);
    if (!other) return;
    const distanceBefore = Math.hypot(previous.x - other.x, previous.y - other.y);
    const distanceAfter = Math.hypot(point.x - other.x, point.y - other.y);
    this.handlers.onPinch(
      (point.x + other.x) / 2,
      (point.y + other.y) / 2,
      distanceAfter / Math.max(distanceBefore, 1),
      (point.x - previous.x) / 2,
      (point.y - previous.y) / 2,
    );
  }

  private brushTo(point: Point): void {
    const distance = Math.hypot(point.x - this.brushPoint.x, point.y - this.brushPoint.y);
    const stepCount = Math.ceil(distance / TAP.brushStepPixels);
    for (let step = 1; step <= stepCount; step++) {
      const share = step / stepCount;
      this.handlers.onBrush(this.brushPoint.x + (point.x - this.brushPoint.x) * share, this.brushPoint.y + (point.y - this.brushPoint.y) * share);
    }
    this.brushPoint = point;
  }

  private release(event: PointerEvent, lifted: boolean): void {
    if (!this.pointers.delete(event.pointerId)) return;
    window.clearTimeout(this.holdTimer);
    if (this.mode === "pressing" && lifted) this.handlers.onTap(this.start.x, this.start.y);
    if (this.mode === "panning") {
      const isFling = lifted && event.timeStamp - this.lastMoveTime < FLING_MAXIMUM_PAUSE;
      this.handlers.onPanEnd(isFling ? this.velocity.x : 0, isFling ? this.velocity.y : 0);
    }
    // The finger that stays after a pinch must not paint or fling anything.
    this.mode = this.pointers.size > 1 ? "pinching" : this.pointers.size === 1 ? "spent" : "idle";
  }
}
