import type { DecodedImage } from "./decodePng";

export interface Region {
  color: number;
  /** Best place for the number: the point farthest from the border, in map pixels. */
  label: [number, number];
  /** Distance from the label to the border, in map pixels. */
  radius: number;
  area: number;
  /** Left, top, right, bottom. */
  bounds: [number, number, number, number];
}

export interface RegionLayout {
  version: string;
  width: number;
  height: number;
  borderDistanceScale: number;
  regions: Region[];
}

const CHANNELS = 4;

/** Answers "which region is here?" for taps. */
export class RegionMap {
  constructor(
    readonly layout: RegionLayout,
    readonly image: DecodedImage,
  ) {}

  regionAt(x: number, y: number): number | null {
    const column = Math.floor(x);
    const row = Math.floor(y);
    if (column < 0 || row < 0 || column >= this.image.width || row >= this.image.height) return null;
    const offset = (row * this.image.width + column) * CHANNELS;
    return this.image.pixels[offset]! + this.image.pixels[offset + 1]! * 256;
  }

  /** Looks around the point in growing rings, so a tap that barely misses a region still counts. */
  nearestRegion(x: number, y: number, reach: number, accepts: (region: number) => boolean): number | null {
    const exact = this.regionAt(x, y);
    if (exact !== null && accepts(exact)) return exact;
    const ringCount = 10;
    const directionCount = 20;
    for (let ring = 1; ring <= ringCount; ring++) {
      const radius = (reach * ring) / ringCount;
      for (let direction = 0; direction < directionCount; direction++) {
        const angle = (direction / directionCount) * Math.PI * 2;
        const region = this.regionAt(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        if (region !== null && accepts(region)) return region;
      }
    }
    return null;
  }

  /** Distance from a point to the farthest corner of a region: how far its paint has to spread. */
  spreadDistance(region: number, x: number, y: number): number {
    const [left, top, right, bottom] = this.layout.regions[region]!.bounds;
    return Math.hypot(Math.max(x - left, right - x), Math.max(y - top, bottom - y));
  }
}
