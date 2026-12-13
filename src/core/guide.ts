import { GUIDE, TAP } from "../config/paintingConfig";
import type { Stage } from "../scene/stage";
import type { GameState } from "./gameState";

const IDLE_REPEAT = 3.2;
const VIEW_MARGIN = 14;

/** Quiet help: brings the next region into view, and calls for attention when the player seems lost. */
export class Guide {
  private sinceTouch = 0;
  private sinceFill = Number.POSITIVE_INFINITY;
  private nextCall = GUIDE.idleDelay;
  private isFollowing = false;

  constructor(
    private readonly stage: Stage,
    private readonly state: GameState,
    private readonly handlers: { onAttract(worldX: number, worldY: number): void; onMove(): void },
  ) {}

  touched(): void {
    this.sinceTouch = 0;
    this.nextCall = GUIDE.idleDelay;
    this.isFollowing = false;
  }

  regionPainted(): void {
    this.sinceFill = 0;
    this.isFollowing = true;
  }

  /** The camera has something better to show. */
  stopFollowing(): void {
    this.isFollowing = false;
  }

  update(elapsed: number): void {
    this.sinceTouch += elapsed;
    this.sinceFill += elapsed;
    const { rig, surface } = this.stage;
    const attention = this.sinceTouch > GUIDE.idleDelay ? 1 : 0;
    const uniform = surface.uniforms.uAttention!;
    uniform.value += (attention - uniform.value) * Math.min(elapsed * 2.5, 1);

    if (this.isFollowing && this.sinceFill > GUIDE.followDelay) {
      this.isFollowing = false;
      if (rig.zoom > GUIDE.followMinimumZoom && !this.hasRegionInView()) this.showNextRegion();
    }
    if (this.sinceTouch > this.nextCall) {
      this.nextCall += IDLE_REPEAT;
      const region = this.nearestRegion();
      if (region !== null) {
        const point = this.labelPoint(region);
        this.handlers.onAttract(point.x, point.y);
      }
    }
  }

  /** Flies to the closest region that still needs the selected color. */
  showNextRegion(): void {
    const region = this.nearestRegion();
    if (region === null) return;
    const { rig, surface, data } = this.stage;
    const point = this.labelPoint(region);
    const radius = surface.toWorldLength(data.regionMap.layout.regions[region]!.radius);
    const comfortable = rig.zoomForPixelsPerUnit(TAP.comfortableRadiusPixels / radius);
    const zoom = rig.zoom > GUIDE.followMinimumZoom ? Math.max(Math.min(rig.zoom, comfortable * 1.6), comfortable) : comfortable;
    this.handlers.onMove();
    rig.flyTo(point.x, point.y, zoom);
    window.setTimeout(() => this.handlers.onAttract(point.x, point.y), 650);
  }

  private hasRegionInView(): boolean {
    return this.state.wantedRegions().some((region) => {
      const { x, y } = this.labelPoint(region);
      return this.stage.rig.isInView(x, y, VIEW_MARGIN);
    });
  }

  private nearestRegion(): number | null {
    const center = this.stage.rig.targetCenter;
    let nearest: number | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const region of this.state.wantedRegions()) {
      const { x, y } = this.labelPoint(region);
      const distance = Math.hypot(x - center.x, y - center.y);
      if (distance < nearestDistance) {
        nearest = region;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  private labelPoint(region: number): { x: number; y: number } {
    return this.stage.surface.toWorldPoint(...this.stage.data.regionMap.layout.regions[region]!.label);
  }
}
