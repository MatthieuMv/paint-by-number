import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { drawInDepthOrder } from "../cutout";
import { Entrance } from "../entrance";
import { heightAtDepth, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";
import { heightAround, sizeAround, type ByScreen } from "../sheetSurroundings";

const DEPTH = 95;
const OVERSCAN = 1.6;
const WIPE_SECONDS = 3.6;

const VERTEX_SHADER = /* glsl */ `
  uniform vec2 uSize;
  uniform float uCenter;
  varying vec2 vPlace;
  void main() {
    vPlace = position.xy * uSize + vec2(0.0, uCenter);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  uniform sampler2D uNoise;
  uniform vec3 uBareHigh;
  uniform vec3 uBareLow;
  uniform vec3 uHigh;
  uniform vec3 uMiddle;
  uniform vec3 uGlow;
  uniform float uHorizon;
  uniform float uReach;
  uniform float uPresence;

  void main() {
    // 0 at the horizon, 1 at the top of the sky.
    float height = (vPlace.y - uHorizon) / uReach;
    vec3 color = mix(uBareLow, uBareHigh, clamp(height, 0.0, 1.0));
    if (uPresence > 0.0) {
      // The printer wipes the ink off the block by hand, so no edge of the gradient is straight.
      float wipe = (texture2D(uNoise, vPlace * vec2(0.004, 0.022)).r - 0.5) * 0.2;
      float blue = pow(clamp((height + wipe - 0.26) / 0.66, 0.0, 1.0), 1.15);
      vec3 inked = mix(color, uMiddle, min(blue * 2.0, 1.0));
      inked = mix(inked, uHigh, clamp(blue * 2.0 - 1.0, 0.0, 1.0));
      inked = mix(inked, uGlow, 0.5 * (1.0 - smoothstep(0.0, 0.3, height + wipe)));
      // The ink comes down from the top of the sheet.
      float reached = 1.0 - uPresence * 1.5;
      color = mix(color, inked, smoothstep(reached, reached + 0.3, height + wipe * 1.5));
    }
    float fiber = texture2D(uNoise, vPlace * vec2(0.2, 0.033)).r + texture2D(uNoise, vPlace * vec2(0.04, 0.23)).r - 1.0;
    gl_FragColor = vec4(color * (1.0 + fiber * 0.045), 1.0);
  }
`;

export interface SkyInks {
  bareHigh: string;
  bareLow: string;
  high: string;
  middle: string;
  glow: string;
}

/** Bare paper, on which one color wipes the blue of the morning and the warmth above the horizon. */
export class PaperSky implements SceneModule, SceneElement {
  readonly entrance = new Entrance(WIPE_SECONDS, "power1.inOut");
  readonly objects: Mesh<PlaneGeometry, ShaderMaterial>[];
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  private home: HomeView | null = null;

  constructor(
    noise: Texture,
    inks: SkyInks,
    /** Height of the horizon, and how far above it the darkest blue is, in painting units. */
    private readonly places: { horizon: ByScreen; reach: ByScreen },
  ) {
    const toColor = (color: string): { value: Color } => ({ value: new Color().setStyle(color, "srgb-linear") });
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uNoise: { value: noise },
        uBareHigh: toColor(inks.bareHigh),
        uBareLow: toColor(inks.bareLow),
        uHigh: toColor(inks.high),
        uMiddle: toColor(inks.middle),
        uGlow: toColor(inks.glow),
        uSize: { value: [1, 1] },
        uCenter: { value: 0 },
        uHorizon: { value: 0 },
        uReach: { value: 1 },
        uPresence: { value: 0 },
      },
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.position.z = -DEPTH;
    drawInDepthOrder(this.mesh);
    this.objects = [this.mesh];
  }

  destination(): Vector3 {
    const { home } = this;
    if (!home) return new Vector3(0, 0, -DEPTH);
    return new Vector3(0, heightAtDepth(home, DEPTH, heightAround(home, this.places.horizon) + sizeAround(home, this.places.reach, "above") * 0.7), -DEPTH);
  }

  layout(home: HomeView): void {
    this.home = home;
    const scale = scaleAtDepth(home, DEPTH);
    const [width, height] = [home.width * OVERSCAN, home.height * OVERSCAN];
    this.mesh.scale.set(width * scale, height * scale, 1);
    this.mesh.position.y = home.centerY;
    const { uSize, uCenter, uHorizon, uReach } = this.mesh.material.uniforms;
    uSize!.value = [width, height];
    uCenter!.value = home.centerY;
    uHorizon!.value = heightAround(home, this.places.horizon);
    uReach!.value = sizeAround(home, this.places.reach, "above");
  }

  update(_moment: SceneMoment): void {
    this.mesh.material.uniforms.uPresence!.value = this.entrance.presence;
  }
}
