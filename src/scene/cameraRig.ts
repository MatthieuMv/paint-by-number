import { PerspectiveCamera, Vector3 } from "three";
import { CAMERA, PARALLAX, POSES, type CameraPose } from "../config/cameraConfig";
import { PAINTING_WIDTH } from "../config/paintingConfig";

/** The framed view at zoom 1, used to place the scenery so it looks the same on every screen. */
export interface HomeView {
  distance: number;
  width: number;
  height: number;
  /** Height the camera looks at: not zero, because the palette covers the bottom. */
  centerY: number;
  aspect: number;
}

interface View {
  x: number;
  y: number;
  zoom: number;
}

const HALF_VIEW_TANGENT = Math.tan((CAMERA.fieldOfView / 2) * (Math.PI / 180));

function smoothstep(start: number, end: number, value: number): number {
  const share = Math.min(Math.max((value - start) / (end - start), 0), 1);
  return share * share * (3 - 2 * share);
}

/** Zoom, pan, camera poses and parallax. */
export class CameraRig {
  readonly camera = new PerspectiveCamera(CAMERA.fieldOfView, 1, CAMERA.near, CAMERA.far);
  /** Tweened by the game when it moves from one moment to another. */
  readonly pose: CameraPose = { ...POSES.title };
  /** 1 lets the scene drift, 0 holds it still. */
  motionAmount = 1;
  private readonly view: View = { x: 0, y: 0, zoom: 1 };
  private readonly target: View = { x: 0, y: 0, zoom: 1 };
  private readonly fling = { x: 0, y: 0 };
  private readonly lean = { x: 0, y: 0 };
  private readonly leanTarget = { x: 0, y: 0 };
  private readonly lookPoint = new Vector3();
  private followRate = CAMERA.followRate;
  private viewport = { width: 1, height: 1, top: 0, bottom: 0 };
  private homeDistance = 1;

  constructor(private readonly paintingHeight: number) {}

  get zoom(): number {
    return this.view.zoom;
  }

  /** CSS pixels covered by one world unit at the canvas. */
  get pixelsPerUnit(): number {
    return this.viewport.height / this.viewHeight(this.view.zoom);
  }

  get home(): HomeView {
    const height = 2 * HALF_VIEW_TANGENT * this.homeDistance;
    const aspect = this.viewport.width / this.viewport.height;
    return { distance: this.homeDistance, height, width: height * aspect, centerY: -this.centerShift * height, aspect };
  }

  resize(width: number, height: number, top: number, bottom: number): void {
    this.viewport = { width, height, top, bottom };
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const freeHeightShare = (height - top - bottom) / height;
    const distanceForHeight = this.paintingHeight / (CAMERA.fitHeightShare * freeHeightShare * 2 * HALF_VIEW_TANGENT);
    const distanceForWidth = PAINTING_WIDTH / (CAMERA.fitWidthShare * 2 * HALF_VIEW_TANGENT * this.camera.aspect);
    this.homeDistance = Math.max(distanceForHeight, distanceForWidth);
    this.clampTarget();
  }

  pan(deltaX: number, deltaY: number): void {
    const unitsPerPixel = 1 / this.targetPixelsPerUnit;
    this.fling.x = this.fling.y = 0;
    this.followRate = CAMERA.directFollowRate;
    this.target.x -= deltaX * unitsPerPixel;
    this.target.y += deltaY * unitsPerPixel;
    this.clampTarget();
  }

  startFling(velocityX: number, velocityY: number): void {
    const unitsPerPixel = 1 / this.targetPixelsPerUnit;
    this.fling.x = -velocityX * unitsPerPixel;
    this.fling.y = velocityY * unitsPerPixel;
  }

  stopFling(): void {
    this.fling.x = this.fling.y = 0;
  }

  /** Zooms while keeping the point under the fingers in place. */
  zoomAt(focusX: number, focusY: number, scale: number, isDirect: boolean): void {
    const pixelsBefore = this.targetPixelsPerUnit;
    this.target.zoom = Math.min(Math.max(this.target.zoom * scale, 1), CAMERA.maximumZoom);
    const pixelsAfter = this.targetPixelsPerUnit;
    const fromCenterX = focusX - this.viewport.width / 2;
    const fromCenterY = focusY - this.viewport.height * (0.5 - this.centerShift);
    this.target.x += fromCenterX / pixelsBefore - fromCenterX / pixelsAfter;
    this.target.y -= fromCenterY / pixelsBefore - fromCenterY / pixelsAfter;
    this.followRate = isDirect ? CAMERA.directFollowRate : CAMERA.followRate;
    this.stopFling();
    this.clampTarget();
  }

  flyTo(x: number, y: number, zoom: number): void {
    this.stopFling();
    this.followRate = CAMERA.followRate * 0.55;
    this.target.zoom = Math.min(Math.max(zoom, 1), CAMERA.maximumZoom);
    this.target.x = x;
    this.target.y = y;
    this.clampTarget();
  }

  showWhole(): void {
    this.flyTo(0, 0, 1);
  }

  /** Zoom at which one world unit covers this many CSS pixels. */
  zoomForPixelsPerUnit(pixelsPerUnit: number): number {
    return (pixelsPerUnit * this.viewHeight(1)) / this.viewport.height;
  }

  /** Is this point of the canvas on screen, clear of the palette? */
  isInView(x: number, y: number, margin: number): boolean {
    const pixelsPerUnit = this.targetPixelsPerUnit;
    const halfWidth = this.viewport.width / 2 - margin;
    const halfHeight = (this.viewport.height - this.viewport.top - this.viewport.bottom) / 2 - margin;
    return Math.abs(x - this.target.x) * pixelsPerUnit < halfWidth && Math.abs(y - this.target.y) * pixelsPerUnit < halfHeight;
  }

  get targetCenter(): { x: number; y: number } {
    return { x: this.target.x, y: this.target.y };
  }

  /** Point of the canvas plane under a screen position. */
  screenToCanvas(screenX: number, screenY: number): { x: number; y: number } {
    const point = new Vector3((screenX / this.viewport.width) * 2 - 1, 1 - (screenY / this.viewport.height) * 2, 0.5).unproject(this.camera);
    const origin = this.camera.position;
    const share = origin.z / (origin.z - point.z);
    return { x: origin.x + (point.x - origin.x) * share, y: origin.y + (point.y - origin.y) * share };
  }

  canvasToScreen(x: number, y: number): { x: number; y: number } {
    const point = new Vector3(x, y, 0).project(this.camera);
    return { x: ((point.x + 1) / 2) * this.viewport.width, y: ((1 - point.y) / 2) * this.viewport.height };
  }

  /** Both values from -1 to 1. */
  leanTowards(x: number, y: number, amount: number): void {
    this.leanTarget.x = Math.min(Math.max(x, -1), 1) * amount;
    this.leanTarget.y = Math.min(Math.max(y, -1), 1) * amount;
  }

  update(time: number, elapsed: number): void {
    const decay = Math.exp(-CAMERA.flingDecay * elapsed);
    if (this.fling.x !== 0 || this.fling.y !== 0) {
      this.target.x += this.fling.x * elapsed;
      this.target.y += this.fling.y * elapsed;
      this.fling.x *= decay;
      this.fling.y *= decay;
      this.clampTarget();
    }
    const follow = 1 - Math.exp(-this.followRate * elapsed);
    this.view.zoom *= (this.target.zoom / this.view.zoom) ** follow;
    this.view.x += (this.target.x - this.view.x) * follow;
    this.view.y += (this.target.y - this.view.y) * follow;

    const leanFollow = 1 - Math.exp(-PARALLAX.smoothing * elapsed);
    this.lean.x += (this.leanTarget.x - this.lean.x) * leanFollow;
    this.lean.y += (this.leanTarget.y - this.lean.y) * leanFollow;
    this.placeCamera(time);
  }

  private placeCamera(time: number): void {
    const height = this.viewHeight(this.view.zoom);
    const freedom = (1 - smoothstep(1, PARALLAX.calmZoom, this.view.zoom)) * this.motionAmount;
    const driftX = Math.sin(time * PARALLAX.driftSpeed) * PARALLAX.driftAmount;
    const driftY = Math.sin(time * PARALLAX.driftSpeed * 1.37 + 1) * PARALLAX.driftAmount * 0.7;
    const offsetX = (this.pose.offsetX + (this.lean.x + driftX) * freedom) * height;
    const offsetY = (this.pose.offsetY + (this.lean.y + driftY) * freedom) * height;
    const lookY = this.view.y - this.centerShift * height;
    this.camera.position.set(this.view.x + offsetX, lookY + offsetY, this.distance(this.view.zoom));
    this.camera.lookAt(this.lookPoint.set(this.view.x, lookY + this.pose.lookOffsetY * height, 0));
    this.camera.updateMatrixWorld();
  }

  /** How far the middle of the free area is above the middle of the screen, as a share of its height. */
  private get centerShift(): number {
    return (this.viewport.bottom - this.viewport.top) / 2 / this.viewport.height;
  }

  private get targetPixelsPerUnit(): number {
    return this.viewport.height / this.viewHeight(this.target.zoom);
  }

  private distance(zoom: number): number {
    return (this.homeDistance * this.pose.distanceFactor) / zoom;
  }

  private viewHeight(zoom: number): number {
    return 2 * HALF_VIEW_TANGENT * this.distance(zoom);
  }

  private clampTarget(): void {
    const pixelsPerUnit = this.targetPixelsPerUnit;
    const halfWidth = this.viewport.width / 2 / pixelsPerUnit;
    const halfHeight = (this.viewport.height - this.viewport.top - this.viewport.bottom) / 2 / pixelsPerUnit;
    const slack = CAMERA.edgeSlack * smoothstep(1, 1.5, this.target.zoom);
    const limitX = Math.max(PAINTING_WIDTH / 2 - halfWidth, 0) + halfWidth * slack;
    const limitY = Math.max(this.paintingHeight / 2 - halfHeight, 0) + halfHeight * slack;
    this.target.x = Math.min(Math.max(this.target.x, -limitX), limitX);
    this.target.y = Math.min(Math.max(this.target.y, -limitY), limitY);
  }
}
