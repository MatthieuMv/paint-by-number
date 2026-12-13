import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3, type Mesh, type Object3D } from "three";
import { createRandom } from "../../painting/noiseTexture";
import { Entrance } from "../entrance";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";

const WINDOW_SEED = 88;
const LIGHTING_SECONDS = 4;

const WINDOW_VERTEX_SHADER = /* glsl */ `
  attribute float windowSeed;
  uniform float uTime;
  uniform float uPresence;
  uniform float uPixelSize;
  varying float vLight;
  void main() {
    // One after the other.
    vLight = smoothstep(windowSeed * 0.9, windowSeed * 0.9 + 0.1, uPresence);
    vLight *= 0.85 + 0.15 * sin(uTime * (2.0 + windowSeed * 3.0) + windowSeed * 60.0);
    gl_PointSize = uPixelSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WINDOW_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying float vLight;
  void main() {
    float radius = length(gl_PointCoord * 2.0 - 1.0);
    float glow = pow(max(1.0 - radius, 0.0), 2.2);
    gl_FragColor = vec4(vec3(1.0, 0.7, 0.26) * glow * vLight * 0.85, 1.0);
  }
`;

/** Windows of some houses, lit one after the other. They belong to one layer of the landscape. */
export class LitWindows implements SceneModule, SceneElement {
  readonly entrance = new Entrance(LIGHTING_SECONDS, "none");
  /** Already on stage, as a part of the layer. */
  readonly objects: Object3D[] = [];
  private readonly points: Points<BufferGeometry, ShaderMaterial>;

  /** Places go from 0 to 1 across the texture of the layer. */
  constructor(places: [number, number][], layer: Mesh) {
    const random = createRandom(WINDOW_SEED);
    const geometry = new BufferGeometry();
    // The points live inside the plane of the layer, which spans from -0.5 to 0.5.
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(places.flatMap(([x, y]) => [x - 0.5, 0.5 - y, 0.001])), 3));
    geometry.setAttribute("windowSeed", new BufferAttribute(new Float32Array(places.map(() => random())), 1));
    const material = new ShaderMaterial({
      vertexShader: WINDOW_VERTEX_SHADER,
      fragmentShader: WINDOW_FRAGMENT_SHADER,
      uniforms: { uTime: { value: 0 }, uPresence: { value: 0 }, uPixelSize: { value: 30 } },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(geometry, material);
    layer.add(this.points);
  }

  /** The window on the far right: on a wide screen, the canvas hides the middle of the village. */
  destination(): Vector3 {
    const places = this.points.geometry.getAttribute("position");
    let last = 0;
    for (let index = 1; index < places.count; index++) if (Math.abs(places.getX(index) - 0.1) < Math.abs(places.getX(last) - 0.1)) last = index;
    return this.points.localToWorld(new Vector3().fromBufferAttribute(places, last));
  }

  layout(): void {}

  update({ time, pixelsPerUnit, pixelRatio }: SceneMoment): void {
    const { uTime, uPresence, uPixelSize } = this.points.material.uniforms;
    uTime!.value = time;
    uPresence!.value = this.entrance.presence;
    this.points.visible = this.entrance.isVisible;
    uPixelSize!.value = Math.min(pixelsPerUnit * pixelRatio * 0.75, 160);
  }
}
