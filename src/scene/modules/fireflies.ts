import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3 } from "three";
import { FIREFLIES } from "../../config/sceneConfig";
import { createRandom } from "../../painting/noiseTexture";
import type { HomeView } from "../cameraRig";
import { Entrance } from "../entrance";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";

const SEED = 1890;
const WAKING_SECONDS = 6;

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 fireflySeed;
  uniform float uTime;
  uniform float uPresence;
  uniform float uPointSize;
  uniform vec3 uArea;
  varying float vLight;

  void main() {
    vec3 place = vec3((fireflySeed.x - 0.5) * uArea.x, uArea.y + fireflySeed.y * fireflySeed.y * uArea.z, mix(-1.2, 2.2, fireflySeed.z));
    float pace = 0.25 + fireflySeed.w * 0.3;
    place.x += sin(uTime * pace + fireflySeed.w * 40.0) * 1.1 + sin(uTime * pace * 2.7 + fireflySeed.x * 30.0) * 0.3;
    place.y += sin(uTime * pace * 1.6 + fireflySeed.z * 50.0) * 0.55;
    float blink = smoothstep(-0.2, 0.9, sin(uTime * (0.9 + fireflySeed.y) + fireflySeed.x * 80.0));
    vLight = blink * step(fireflySeed.w, uPresence);
    vec4 viewPosition = modelViewMatrix * vec4(place, 1.0);
    gl_PointSize = uPointSize * (0.55 + 0.6 * fireflySeed.z);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying float vLight;
  void main() {
    float radius = length(gl_PointCoord * 2.0 - 1.0);
    float glow = pow(max(1.0 - radius, 0.0), 3.0);
    float core = 1.0 - smoothstep(0.08, 0.2, radius);
    gl_FragColor = vec4((vec3(0.78, 0.95, 0.32) * glow * 0.8 + vec3(1.0, 1.0, 0.75) * core) * vLight, 1.0);
  }
`;

/** Fireflies over the meadow. They wake up one by one. */
export class Fireflies implements SceneModule, SceneElement {
  readonly entrance = new Entrance(WAKING_SECONDS, "none");
  readonly objects: Points[];
  private readonly points: Points<BufferGeometry, ShaderMaterial>;

  constructor() {
    const random = createRandom(SEED);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(FIREFLIES.count * 3), 3));
    geometry.setAttribute("fireflySeed", new BufferAttribute(Float32Array.from({ length: FIREFLIES.count * 4 }, random), 4));
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uTime: { value: 0 }, uPresence: { value: 0 }, uPointSize: { value: 20 }, uArea: { value: [10, -8, 6] } },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
    this.objects = [this.points];
  }

  layout(home: HomeView): void {
    const bottom = home.centerY - home.height * 0.46;
    this.points.material.uniforms.uArea!.value = [home.width * 1.1, bottom, home.height * 0.36];
  }

  destination(): Vector3 {
    const [width, bottom, height] = this.points.material.uniforms.uArea!.value as [number, number, number];
    return new Vector3(width * 0.3, bottom + height * 0.3, 0);
  }

  update({ time, zoom, pixelRatio }: SceneMoment): void {
    const { uTime, uPresence, uPointSize } = this.points.material.uniforms;
    uTime!.value = time;
    uPresence!.value = this.entrance.presence;
    uPointSize!.value = FIREFLIES.sizePixels * pixelRatio;
    // Up close they would distract from the small regions.
    this.points.visible = zoom < 1.35 && this.entrance.isVisible;
  }
}
