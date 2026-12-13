import { Color, DataTexture, Mesh, NearestFilter, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { PAINTING_LOOK, PAINTING_WIDTH } from "../config/paintingConfig";
import type { LevelLook } from "../levels/level";
import type { PaintingData } from "./loadPainting";
import { PAINTING_FRAGMENT_SHADER, PAINTING_VERTEX_SHADER } from "./paintingShader";
import { RegionStateTexture } from "./regionStateTexture";

const NOTHING = -1;
/** A finished effect: far past the end of its animation. */
const OVER = 10;

/** The canvas on the easel: paper, outlines and paint, drawn by one shader. */
export class PaintingSurface {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  readonly height: number;
  readonly regionState: RegionStateTexture;
  private readonly unitsPerMapPixel: number;
  private time = 0;
  private glintStart = -OVER;
  private wrongStart = -OVER;

  constructor(
    private readonly data: PaintingData,
    textures: { painting: Texture; flow: Texture; noise: Texture },
    look: LevelLook,
  ) {
    const { layout, image } = data.regionMap;
    this.unitsPerMapPixel = PAINTING_WIDTH / layout.width;
    this.height = layout.height * this.unitsPerMapPixel;
    this.regionState = new RegionStateTexture(layout.regions, data.palette);

    const regionTexture = new DataTexture(image.pixels, image.width, image.height);
    regionTexture.minFilter = NearestFilter;
    regionTexture.magFilter = NearestFilter;
    regionTexture.needsUpdate = true;

    const material = new ShaderMaterial({
      vertexShader: PAINTING_VERTEX_SHADER,
      fragmentShader: PAINTING_FRAGMENT_SHADER,
      defines: {
        ...this.regionState.shaderDefines,
        SPREAD_DURATION: PAINTING_LOOK.spreadDuration.toFixed(3),
        SETTLE_START: PAINTING_LOOK.settleStart.toFixed(3),
        SETTLE_END: PAINTING_LOOK.settleEnd.toFixed(3),
        OUTLINE_PIXELS: PAINTING_LOOK.outlinePixels.toFixed(3),
        TYPICAL_REGION_SIZE: Math.sqrt((layout.width * layout.height) / layout.regions.length).toFixed(2),
        CROWDED_REGION_PIXELS: PAINTING_LOOK.crowdedRegionPixels.toFixed(1),
        CLEAR_REGION_PIXELS: PAINTING_LOOK.clearRegionPixels.toFixed(1),
      },
      uniforms: {
        uRegionMap: { value: regionTexture },
        uRegionState: { value: this.regionState.texture },
        uPainting: { value: textures.painting },
        uFlow: { value: textures.flow },
        uNoise: { value: textures.noise },
        uMapSize: { value: [layout.width, layout.height] },
        uBorderDistanceScale: { value: layout.borderDistanceScale },
        uPixelRatio: { value: 1 },
        uTime: { value: 0 },
        // The shader works directly in display colors, so nothing is converted to linear light.
        uPaperColor: { value: new Color().setStyle(PAINTING_LOOK.paperColor, "srgb-linear") },
        uInkColor: { value: new Color().setStyle(PAINTING_LOOK.inkColor, "srgb-linear") },
        uSelectedColor: { value: NOTHING },
        uAttention: { value: 0 },
        uGlintColor: { value: NOTHING },
        uGlintTime: { value: OVER },
        uWrongRegion: { value: NOTHING },
        uWrongTime: { value: OVER },
        uAlive: { value: 0 },
        uLight: { value: 0 },
        uRestingCenter: { value: new Color().setStyle(look.restingLight.center, "srgb-linear") },
        uRestingEdge: { value: new Color().setStyle(look.restingLight.edge, "srgb-linear") },
        uSceneTime: { value: 0 },
        uContrast: { value: 0 },
      },
    });
    this.mesh = new Mesh(new PlaneGeometry(PAINTING_WIDTH, this.height), material);
  }

  /** Animation state that tweens can drive directly. */
  get uniforms(): ShaderMaterial["uniforms"] {
    return this.mesh.material.uniforms;
  }

  toMapPoint(worldX: number, worldY: number): { x: number; y: number } {
    return { x: (worldX + PAINTING_WIDTH / 2) / this.unitsPerMapPixel, y: (this.height / 2 - worldY) / this.unitsPerMapPixel };
  }

  toWorldPoint(mapX: number, mapY: number): { x: number; y: number } {
    return { x: mapX * this.unitsPerMapPixel - PAINTING_WIDTH / 2, y: this.height / 2 - mapY * this.unitsPerMapPixel };
  }

  toWorldLength(mapLength: number): number {
    return mapLength * this.unitsPerMapPixel;
  }

  paint(region: number, mapX: number, mapY: number): void {
    const spread = this.data.regionMap.spreadDistance(region, mapX, mapY);
    this.regionState.paint(region, this.time, mapX, mapY, spread);
  }

  restore(paintedRegions: readonly number[]): void {
    this.regionState.clear(this.data.regionMap.layout.regions.length);
    this.regionState.markPainted(paintedRegions);
  }

  selectColor(color: number | null): void {
    this.uniforms.uSelectedColor!.value = color ?? NOTHING;
  }

  glint(color: number): void {
    this.uniforms.uGlintColor!.value = color;
    this.glintStart = this.time;
  }

  showWrong(region: number): void {
    this.uniforms.uWrongRegion!.value = region;
    this.wrongStart = this.time;
  }

  update(time: number, sceneTime: number, pixelRatio: number, isContrasted: boolean): void {
    this.time = time;
    this.uniforms.uTime!.value = time;
    this.uniforms.uSceneTime!.value = sceneTime;
    this.uniforms.uContrast!.value = isContrasted ? 1 : 0;
    this.uniforms.uPixelRatio!.value = pixelRatio;
    this.uniforms.uGlintTime!.value = (time - this.glintStart) / PAINTING_LOOK.glintDuration;
    this.uniforms.uWrongTime!.value = (time - this.wrongStart) / PAINTING_LOOK.wrongDuration;
  }
}
