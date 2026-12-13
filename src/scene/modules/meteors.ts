import { AdditiveBlending, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { createRandom } from "../../painting/noiseTexture";
import type { HomeView } from "../cameraRig";
import { Entrance } from "../entrance";
import { heightAtDepth, landscapeShare, mix, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";

const DEPTH = 84;

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 meteorNature;
  uniform float uTime;
  uniform float uPeriod;
  uniform float uIsStill;
  uniform vec4 uArea;
  varying vec2 vOffset;
  varying float vLight;

  float hash(float value) {
    return fract(sin(value * 12.9898) * 43758.5453);
  }

  void main() {
    float cycle = uTime / (uPeriod * mix(0.8, 1.3, meteorNature.x)) + meteorNature.y;
    float turn = floor(cycle);
    // Crosses the sky in about a second, then nothing for a long time.
    float flight = mix(fract(cycle) * uPeriod / 1.1, 0.5, uIsStill);
    vLight = smoothstep(0.0, 0.2, flight) * (1.0 - smoothstep(0.55, 1.0, flight));
    vec2 place = uArea.xy + uArea.zw * (vec2(hash(turn + meteorNature.z * 91.0), hash(turn * 1.7 + meteorNature.w * 47.0)) - 0.5);
    float angle = mix(-0.75, -0.4, meteorNature.z);
    vec2 direction = vec2(cos(angle), sin(angle));
    vOffset = position.xy * 2.0;
    vec2 streak = vec2(position.x * uArea.w * 0.42, position.y * uArea.w * 0.03);
    place += direction * (flight - 0.5) * uArea.w * 0.55 + vec2(streak.x * direction.x - streak.y * direction.y, streak.x * direction.y + streak.y * direction.x);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vOffset;
  varying float vLight;
  uniform float uPresence;
  void main() {
    float along = vOffset.x * 0.5 + 0.5;
    // One loaded stroke: round at the head, dry at the tail.
    float body = 1.0 - smoothstep(0.5, 1.0, abs(vOffset.y) / max(along * (1.0 - smoothstep(0.94, 1.0, along)), 0.02));
    gl_FragColor = vec4(mix(vec3(0.36, 0.58, 0.84), vec3(1.0, 0.94, 0.68), along) * body * along * vLight * uPresence, 1.0);
  }
`;

/** Shooting stars, rare enough to be a surprise. */
export class Meteors implements SceneModule, SceneElement {
  readonly entrance = new Entrance(0.5);
  readonly objects: Mesh[];
  private readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  /** The period counts the seconds between two passages of the same star. */
  constructor(count: number, period: number, seed: number) {
    const random = createRandom(seed);
    const geometry = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1);
    geometry.index = quad.index;
    geometry.setAttribute("position", quad.getAttribute("position"));
    geometry.setAttribute("meteorNature", new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, random), 4));
    geometry.instanceCount = count;
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uTime: { value: 0 }, uPeriod: { value: period }, uIsStill: { value: 0 }, uArea: { value: [0, 0, 1, 1] }, uPresence: { value: 0 } },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -DEPTH;
    this.objects = [this.mesh];
  }

  layout(home: HomeView): void {
    const wide = landscapeShare(home);
    const scale = scaleAtDepth(home, DEPTH);
    const height = home.height * mix(0.26, 0.4, wide);
    const middle = home.centerY + home.height * mix(0.36, 0.24, wide);
    this.mesh.material.uniforms.uArea!.value = [0, heightAtDepth(home, DEPTH, middle), home.width * 0.9 * scale, height * scale];
  }

  destination(): Vector3 {
    const [x, y] = this.mesh.material.uniforms.uArea!.value as [number, number, number, number];
    return new Vector3(x, y, -DEPTH);
  }

  update({ time, isStill }: SceneMoment): void {
    const { uTime, uIsStill, uPresence } = this.mesh.material.uniforms;
    uTime!.value = time;
    uIsStill!.value = isStill ? 1 : 0;
    uPresence!.value = this.entrance.presence;
    this.mesh.visible = this.entrance.isVisible;
  }
}
