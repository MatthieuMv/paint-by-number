import {
  CanvasTexture,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { LABEL_LOOK } from "../config/paintingConfig";
import type { PaintingSurface } from "./paintingSurface";
import type { Region } from "./regionMap";
import { REGION_STATE_SHADER } from "./regionStateTexture";

const CELL_PIXELS = 128;
const FONT_PIXELS = 76;
const HALO_PIXELS = 14;
/** Digits are shorter than their cell: this makes the visible height match the wanted size. */
const CELL_TO_DIGIT_HEIGHT = CELL_PIXELS / (FONT_PIXELS * 0.72);

/** Red holds the digits, green a soft halo that keeps them readable on any color. */
function drawAtlas(colorCount: number, columns: number): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = columns * CELL_PIXELS;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = `${LABEL_LOOK.fontWeight} ${FONT_PIXELS}px ${LABEL_LOOK.fontFamily}`;
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.lineJoin = "round";
  context.lineWidth = HALO_PIXELS * 2;
  for (let color = 0; color < colorCount; color++) {
    const x = ((color % columns) + 0.5) * CELL_PIXELS;
    const y = (Math.floor(color / columns) + 0.5) * CELL_PIXELS + FONT_PIXELS * 0.36;
    const text = String(color + 1);
    context.strokeStyle = "#0f0";
    context.strokeText(text, x, y);
    context.fillStyle = "#ff0";
    context.fillText(text, x, y);
  }
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  return texture;
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 labelPosition;
  attribute float labelRadius;
  attribute float labelRegion;
  uniform float uTime;
  uniform float uPixelsPerUnit;
  uniform float uScale;
  uniform float uWrongRegion;
  uniform float uWrongTime;
  uniform float uSelectedColor;
  varying vec2 vAtlasCoordinate;
  varying float vOpacity;
  varying float vIsSelected;
  ${REGION_STATE_SHADER}

  void main() {
    int region = int(labelRegion + 0.5);
    vec4 state = readPaintState(region);
    float color = readRegionColor(region).a;
    vIsSelected = 1.0 - step(0.5, abs(color - uSelectedColor));

    float height = min(labelRadius * LABEL_RADIUS_SHARE * min(uScale, LABEL_CROWDED_SCALE), LABEL_LARGEST_PIXELS * uScale / uPixelsPerUnit);
    float pixels = height * uPixelsPerUnit;
    vOpacity = smoothstep(LABEL_HIDDEN_PIXELS, LABEL_VISIBLE_PIXELS, pixels);

    // A painted number jumps, then shrinks away.
    float age = state.x < 0.0 ? 0.0 : clamp((uTime - state.x) / 0.26, 0.0, 1.0);
    float scale = height * CELL_TO_DIGIT_HEIGHT * (1.0 + 1.9 * age - 2.9 * age * age);
    float isWrong = (1.0 - step(0.5, abs(labelRegion - uWrongRegion))) * step(uWrongTime, 1.0);
    float shake = isWrong * sin(uWrongTime * 22.0) * (1.0 - uWrongTime) * 7.0 / uPixelsPerUnit;

    vec2 cell = vec2(mod(color, ATLAS_COLUMNS), floor(color / ATLAS_COLUMNS));
    vAtlasCoordinate = vec2((cell.x + uv.x) / ATLAS_COLUMNS, 1.0 - (cell.y + 1.0 - uv.y) / ATLAS_COLUMNS);
    vec3 worldPosition = vec3(labelPosition + position.xy * max(scale, 0.0) + vec2(shake, 0.0), 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPosition, 1.0);
    if (vOpacity <= 0.0 || age >= 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D uAtlas;
  uniform vec3 uInkColor;
  uniform vec3 uPaperColor;
  uniform float uContrast;
  varying vec2 vAtlasCoordinate;
  varying float vOpacity;
  varying float vIsSelected;

  void main() {
    vec2 shape = texture2D(uAtlas, vAtlasCoordinate).rg;
    vec3 ink = mix(uInkColor, uInkColor * 0.35, max(vIsSelected, uContrast));
    float digit = shape.r * mix(0.82, 1.0, max(vIsSelected, uContrast));
    float halo = shape.g * mix(0.0, mix(0.8, 1.0, uContrast), vIsSelected);
    float alpha = max(digit, halo);
    gl_FragColor = vec4(mix(uPaperColor, ink, shape.r), alpha * vOpacity);
  }
`;

/** Draws every number in one call, at a size that stays readable while zooming. */
export class NumberLabels {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  constructor(regions: readonly Region[], colorCount: number, surface: PaintingSurface) {
    const geometry = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1);
    geometry.index = quad.index;
    geometry.setAttribute("position", quad.getAttribute("position"));
    geometry.setAttribute("uv", quad.getAttribute("uv"));
    const positions = regions.flatMap((region) => {
      const point = surface.toWorldPoint(...region.label);
      return [point.x, point.y];
    });
    geometry.setAttribute("labelPosition", new InstancedBufferAttribute(new Float32Array(positions), 2));
    geometry.setAttribute("labelRadius", new InstancedBufferAttribute(new Float32Array(regions.map((region) => surface.toWorldLength(region.radius))), 1));
    geometry.setAttribute("labelRegion", new InstancedBufferAttribute(new Float32Array(regions.map((_, index) => index)), 1));
    geometry.instanceCount = regions.length;

    const atlasColumns = Math.ceil(Math.sqrt(colorCount));
    const { uRegionState, uTime, uWrongRegion, uWrongTime, uSelectedColor, uPaperColor, uContrast } = surface.uniforms;
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      defines: {
        ...surface.regionState.shaderDefines,
        ATLAS_COLUMNS: atlasColumns.toFixed(1),
        CELL_TO_DIGIT_HEIGHT: CELL_TO_DIGIT_HEIGHT.toFixed(4),
        LABEL_RADIUS_SHARE: LABEL_LOOK.radiusShare.toFixed(3),
        LABEL_CROWDED_SCALE: LABEL_LOOK.crowdedScale.toFixed(3),
        LABEL_LARGEST_PIXELS: (LABEL_LOOK.largestPixels * 0.72).toFixed(2),
        LABEL_HIDDEN_PIXELS: LABEL_LOOK.hiddenPixels.toFixed(2),
        LABEL_VISIBLE_PIXELS: LABEL_LOOK.visiblePixels.toFixed(2),
      },
      // Sharing the uniform objects keeps labels and canvas in step without copying values.
      uniforms: {
        uRegionState: uRegionState!,
        uTime: uTime!,
        uWrongRegion: uWrongRegion!,
        uWrongTime: uWrongTime!,
        uSelectedColor: uSelectedColor!,
        uPaperColor: uPaperColor!,
        uContrast: uContrast!,
        uInkColor: { value: surface.uniforms.uInkColor!.value },
        uAtlas: { value: drawAtlas(colorCount, atlasColumns) },
        uPixelsPerUnit: { value: 1 },
        uScale: { value: 1 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
  }

  /** Screen size of one world unit, in CSS pixels, and number size compared to the normal one. */
  update(pixelsPerUnit: number, scale: number): void {
    this.mesh.material.uniforms.uScale!.value = scale;
    this.mesh.material.uniforms.uPixelsPerUnit!.value = pixelsPerUnit;
  }

  static async loadFont(): Promise<void> {
    await document.fonts.load(`${LABEL_LOOK.fontWeight} ${FONT_PIXELS}px ${LABEL_LOOK.fontFamily}`, "0123456789").catch(() => []);
  }
}

