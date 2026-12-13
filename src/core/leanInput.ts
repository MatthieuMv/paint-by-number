import { PARALLAX } from "../config/cameraConfig";
import type { CameraRig } from "../scene/cameraRig";

interface PermissionedOrientation {
  requestPermission?: () => Promise<"granted" | "denied">;
}

/** Parallax input: the mouse on a computer, the gyroscope on a phone, a finger when there is no gyroscope. */
export class LeanInput {
  private neutral: { beta: number; gamma: number } | null = null;
  private hasGyroscope = false;
  private isListening = false;
  private followsTilt = true;

  constructor(
    private readonly rig: CameraRig,
    private readonly signal: AbortSignal,
  ) {}

  /** Reduced motion: the scene no longer moves with the phone. A finger can still turn it. */
  setFollowsTilt(followsTilt: boolean): void {
    this.followsTilt = followsTilt;
    if (followsTilt || !this.hasGyroscope) return;
    this.hasGyroscope = false;
    this.release();
  }

  /** Has to run inside a tap: iOS asks the player for permission. */
  async enableGyroscope(): Promise<void> {
    if (!("DeviceOrientationEvent" in window) || this.isListening) return;
    const orientation = DeviceOrientationEvent as unknown as PermissionedOrientation;
    try {
      if (orientation.requestPermission && (await orientation.requestPermission()) !== "granted") return;
    } catch {
      return;
    }
    if (this.signal.aborted) return;
    this.isListening = true;
    window.addEventListener("deviceorientation", (event) => this.tilt(event), { signal: this.signal });
  }

  pointAt(x: number, y: number): void {
    if (this.hasGyroscope) return;
    this.rig.leanTowards((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2, PARALLAX.pointerAmount);
  }

  /** A finger turns the scene as if it were held: dragging right shows its left side. */
  drag(distanceX: number, distanceY: number): void {
    if (this.hasGyroscope) return;
    this.rig.leanTowards((-distanceX / window.innerWidth) * 2, (distanceY / window.innerHeight) * 2, PARALLAX.tiltAmount);
  }

  release(): void {
    if (!this.hasGyroscope) this.rig.leanTowards(0, 0, 0);
  }

  private tilt(event: DeviceOrientationEvent): void {
    if (!this.followsTilt || event.beta === null || event.gamma === null) return;
    this.hasGyroscope = true;
    this.neutral ??= { beta: event.beta, gamma: event.gamma };
    // The resting position slowly follows the hand, so lying down or sitting up both feel neutral.
    this.neutral.beta += (event.beta - this.neutral.beta) * 0.01;
    this.neutral.gamma += (event.gamma - this.neutral.gamma) * 0.01;
    this.rig.leanTowards((event.gamma - this.neutral.gamma) / PARALLAX.tiltRange, (event.beta - this.neutral.beta) / PARALLAX.tiltRange, PARALLAX.tiltAmount);
  }
}
