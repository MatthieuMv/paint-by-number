import { Color, DataTexture, FloatType, NearestFilter, RGBAFormat } from "three";
import type { Region } from "./regionMap";

const TEXELS_PER_ROW = 256;
const CHANNELS = 4;
const UNPAINTED = -1;
/** Paint that was there before the game started: old enough to be fully spread and dry. */
const LONG_AGO = 0;

/**
 * What the shaders know about each region, two texels per region:
 * first  = paint time, tap point (x, y), spread distance;
 * second = palette color (red, green, blue), palette index.
 */
export class RegionStateTexture {
  readonly texture: DataTexture;
  private readonly values: Float32Array<ArrayBuffer>;
  private readonly rowsPerBlock: number;

  constructor(regions: readonly Region[], palette: readonly string[]) {
    this.rowsPerBlock = Math.ceil(regions.length / TEXELS_PER_ROW);
    this.values = new Float32Array(TEXELS_PER_ROW * this.rowsPerBlock * 2 * CHANNELS);
    const colors = palette.map((color) => new Color().setStyle(color, "srgb-linear"));
    const colorBlock = TEXELS_PER_ROW * this.rowsPerBlock * CHANNELS;
    regions.forEach((region, index) => {
      const color = colors[region.color]!;
      this.values.set([UNPAINTED, 0, 0, 0], index * CHANNELS);
      this.values.set([color.r, color.g, color.b, region.color], colorBlock + index * CHANNELS);
    });
    this.texture = new DataTexture(this.values, TEXELS_PER_ROW, this.rowsPerBlock * 2, RGBAFormat, FloatType);
    this.texture.minFilter = NearestFilter;
    this.texture.magFilter = NearestFilter;
    this.texture.needsUpdate = true;
  }

  /** Constants that the shader function below needs. */
  get shaderDefines(): Record<string, number> {
    return { STATE_TEXELS_PER_ROW: TEXELS_PER_ROW, STATE_ROWS_PER_BLOCK: this.rowsPerBlock };
  }

  paint(region: number, time: number, x: number, y: number, spreadDistance: number): void {
    this.values.set([time, x, y, spreadDistance], region * CHANNELS);
    this.texture.needsUpdate = true;
  }

  markPainted(regions: readonly number[]): void {
    for (const region of regions) this.paint(region, LONG_AGO, 0, 0, 1);
  }

  clear(regionCount: number): void {
    for (let region = 0; region < regionCount; region++) this.paint(region, UNPAINTED, 0, 0, 0);
  }
}

export const REGION_STATE_SHADER = /* glsl */ `
  uniform highp sampler2D uRegionState;

  vec4 readPaintState(int region) {
    return texelFetch(uRegionState, ivec2(region % STATE_TEXELS_PER_ROW, region / STATE_TEXELS_PER_ROW), 0);
  }

  vec4 readRegionColor(int region) {
    return texelFetch(uRegionState, ivec2(region % STATE_TEXELS_PER_ROW, region / STATE_TEXELS_PER_ROW + STATE_ROWS_PER_BLOCK), 0);
  }
`;
