import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { drawInDepthOrder } from "../cutout";
import { Entrance } from "../entrance";
import { heightAtDepth, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";

const DEPTH = 95;
const OVERSCAN = 1.6;
const WIPE_SECONDS = 3.2;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vOffset;
  void main() {
    vOffset = position.xy * 2.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vOffset;
  uniform sampler2D uNoise;
  uniform vec3 uHigh;
  uniform vec3 uMiddle;
  uniform vec3 uLow;
  uniform vec3 uGlow;
  uniform float uBand;
  uniform float uDawn;
  uniform float uAspect;

  void main() {
    float height = vOffset.y * ${OVERSCAN.toFixed(2)};
    vec2 paper = vec2(vOffset.x * uAspect, vOffset.y);
    // The printer wipes the ink off the block by hand, so no edge of the gradient is straight.
    float wipe = (texture2D(uNoise, paper * vec2(0.05, 0.35)).r - 0.5) * 0.16;
    vec3 color = mix(uLow, uMiddle, smoothstep(-0.35, 0.45, height + wipe));
    // Streaks of warm ink above the horizon.
    float streaks = texture2D(uNoise, paper * vec2(0.09, 1.9)).r;
    float glow = smoothstep(-0.5, 0.0, height + wipe) * (1.0 - smoothstep(0.1, 0.62, height + wipe));
    color = mix(color, uGlow, glow * smoothstep(0.3, 0.75, streaks) * 0.55 * smoothstep(0.0, 0.5, uDawn * 1.5 - abs(vOffset.x) * 0.5));
    // The band of ink comes down from the top of the sheet.
    color = mix(color, uHigh, smoothstep(mix(1.5, 0.5, uBand), mix(1.9, 1.08, uBand), height + wipe) * 0.95 * smoothstep(0.0, 0.2, uBand));
    float fiber = texture2D(uNoise, paper * vec2(2.1, 0.35)).r + texture2D(uNoise, paper * vec2(0.4, 2.6)).r - 1.0;
    gl_FragColor = vec4(color * (1.0 + fiber * 0.035), 1.0);
  }
`;

/** Flat daylight on bare paper. Two inks can be wiped on it by hand: a band at the top, and a glow above the horizon. */
export class PaperSky implements SceneModule {
  readonly objects: Mesh<PlaneGeometry, ShaderMaterial>[];
  readonly band: SceneElement;
  readonly glow: SceneElement;
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  private home: HomeView | null = null;

  constructor(noise: Texture, colors: { high: string; middle: string; low: string; glow: string }) {
    const toColor = (color: string): { value: Color } => ({ value: new Color().setStyle(color, "srgb-linear") });
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uNoise: { value: noise }, uHigh: toColor(colors.high), uMiddle: toColor(colors.middle), uLow: toColor(colors.low), uGlow: toColor(colors.glow), uBand: { value: 0 }, uDawn: { value: 0 }, uAspect: { value: 1 } },
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.position.z = -DEPTH;
    drawInDepthOrder(this.mesh);
    this.objects = [this.mesh];
    // Heights as shares of the view, from its middle.
    const createWipe = (height: number): SceneElement => ({ entrance: new Entrance(WIPE_SECONDS, "power1.inOut"), destination: () => this.pointAt(height) });
    this.band = createWipe(0.42);
    this.glow = createWipe(0.12);
  }

  private pointAt(height: number): Vector3 {
    const { home } = this;
    return new Vector3(0, home ? heightAtDepth(home, DEPTH, home.centerY + home.height * height) : 0, -DEPTH);
  }

  layout(home: HomeView): void {
    this.home = home;
    const scale = scaleAtDepth(home, DEPTH) * OVERSCAN;
    this.mesh.scale.set(home.width * scale, home.height * scale, 1);
    this.mesh.position.y = home.centerY;
    this.mesh.material.uniforms.uAspect!.value = home.aspect;
  }

  update(_moment: SceneMoment): void {
    const { uBand, uDawn } = this.mesh.material.uniforms;
    uBand!.value = this.band.entrance.presence;
    uDawn!.value = this.glow.entrance.presence;
  }
}
