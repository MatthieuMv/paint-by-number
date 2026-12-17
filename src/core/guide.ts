import { GUIDE, TAP } from "../config/paintingConfig";
import type { Stage } from "../scene/stage";
import type { GameState } from "./gameState";

const IDLE_REPEAT = 3.2;

/** Nudges the first pot until a color is chosen. Finds a region only when asked. */
export class Guide {
  private sinceTouch = 0;
  private nextCall = GUIDE.idleDelay;

  constructor(
    private readonly stage: Stage,
    private readonly currentState: () => GameState,
    private readonly handlers: { onMove(): void; onNoColor(): void },
  ) {}

  touched(): void {
    this.sinceTouch = 0;
    this.nextCall = GUIDE.idleDelay;
  }

  update(elapsed: number): void {
    if (this.currentState().selectedColor !== null) return;
    this.sinceTouch += elapsed;
    if (this.sinceTouch > this.nextCall) {
      this.nextCall += IDLE_REPEAT;
      this.handlers.onNoColor();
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
    const zoom = rig.zoom > GUIDE.closeUpZoom ? Math.max(Math.min(rig.zoom, comfortable * 1.6), comfortable) : comfortable;
    this.handlers.onMove();
    rig.flyTo(point.x, point.y, zoom);
  }

  private nearestRegion(): number | null {
    const center = this.stage.rig.targetCenter;
    let nearest: number | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const region of this.currentState().wantedRegions()) {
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
