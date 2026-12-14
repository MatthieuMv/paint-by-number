import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, Vector3, type Object3D } from "three";
import { createRandom } from "../../painting/noiseTexture";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule } from "../../scene/sceneModule";
import { FlatLayer } from "./flatLayer";
import { GOLD_LIGHT, type GoldLight } from "./goldLight";

interface FlakesOptions {
  count: number;
  /** Smallest and largest side, in painting units. */
  size: readonly [number, number];
  /** Units per second. */
  speed: number;
  depth: number;
  seconds: number;
  seed: number;
}

/** Flakes of gold that sink through the void. They turn as they fall, and shine when they face the lamp. Always behind the canvas. */
export class GoldFlakes implements SceneModule, SceneElement {
  readonly objects: Object3D[];
  readonly entrance: Entrance;
  private readonly layer: FlatLayer;
  private readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private top = 0;

  constructor(light: GoldLight, { count, size, speed, depth, seconds, seed }: FlakesOptions) {
    this.entrance = new Entrance(seconds, "none");
    this.layer = new FlatLayer(depth);
    this.objects = [this.layer.group];
    const random = createRandom(seed);
    const flakes: number[] = [];
    const corners: number[] = [];
    const sizes: number[] = [];
    const indices: number[] = [];
    for (let flake = 0; flake < count; flake++) {
      const dice = [random(), random(), random(), random()];
      const side = size[0] + (size[1] - size[0]) * random() ** 2;
      for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) {
        flakes.push(...dice);
        corners.push(x, y, 0);
        sizes.push(side);
      }
      const first = flake * 4;
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(corners, 3));
    geometry.setAttribute("flake", new Float32BufferAttribute(flakes, 4));
    geometry.setAttribute("side", new Float32BufferAttribute(sizes, 1));
    geometry.setIndex(indices);
    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        defines: { SPEED: speed.toFixed(3) },
        uniforms: { ...light.uniforms, uPresence: { value: 0 }, uArea: { value: [0, 0, 1, 1] } },
        transparent: true,
        depthWrite: false,
      }),
    );
    this.layer.add(this.mesh);
  }

  destination(): Vector3 {
    return new Vector3(0, this.top - 1.5, 0);
  }

  layout(home: HomeView): void {
    this.layer.layout(home);
    this.top = home.centerY + home.height / 2;
    this.mesh.material.uniforms.uArea!.value = [0, home.centerY, home.width * 1.35, home.height * 1.25];
  }

  update(): void {
    this.mesh.visible = this.entrance.isVisible;
    this.mesh.material.uniforms.uPresence!.value = this.entrance.presence;
  }
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 flake;
  attribute float side;
  uniform float uPresence;
  uniform float uTime;
  uniform vec4 uArea;
  varying vec2 vPlace;
  varying vec2 vDice;
  varying vec2 vSlope;
  varying float vShown;
  void main() {
    float fallen = fract(flake.y + uTime * SPEED * (0.6 + 0.8 * flake.z) / uArea.w);
    float height = 0.5 - fallen;
    vec2 middle = uArea.xy + vec2(flake.x - 0.5, height) * uArea.zw;
    middle.x += 0.35 * sin(uTime * (0.16 + 0.12 * flake.w) + flake.z * 40.0);
    // It tumbles around an axis of its own.
    float tumble = uTime * (0.35 + 0.5 * flake.w) + flake.x * 60.0;
    float turn = flake.z * 6.28 + uTime * 0.12 * (flake.w - 0.5);
    vec2 local = position.xy * side * vec2(max(abs(cos(tumble)), 0.12), 1.0);
    vec2 place = middle + vec2(local.x * cos(turn) - local.y * sin(turn), local.x * sin(turn) + local.y * cos(turn));
    vPlace = place;
    vDice = flake.zw;
    vSlope = vec2(cos(turn), sin(turn)) * sin(tumble) * 0.5;
    // They come one after the other.
    vShown = smoothstep(flake.w * 0.8, flake.w * 0.8 + 0.2, uPresence) * smoothstep(0.0, 0.05, fallen) * smoothstep(1.0, 0.9, fallen);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  varying vec2 vDice;
  varying vec2 vSlope;
  varying float vShown;
  ${GOLD_LIGHT}
  void main() {
    vec2 away = vSlope - shiningSlope(vPlace);
    float shine = exp(-dot(away, away) / 0.02);
    gl_FragColor = vec4(goldLeaf(vPlace, vDice, 0.75 * shine), vShown * 0.95);
  }
`;
