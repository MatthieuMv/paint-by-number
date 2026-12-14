import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Mesh, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { Drawing } from "./drawing";
import type { Frame } from "./frame";
import { RED_PAPER, type RedPaper } from "./redPaper";

/** Across, down, and half the width of the bed. */
export type BedPoint = [across: number, down: number, halfWidth: number];

/** One stretch of the river, between two bends where something hides it. */
export interface Reach {
  /** Where it lies along the whole river: 0 at the spring, 1 under the wheel. */
  course: [start: number, end: number];
  depth: number;
  /** Follows a drawing: places from 0 to 1 across it and down, widths as a share of its width. */
  on?: Drawing;
  points?: BedPoint[];
  /** Widths are this many times larger under a standing canvas, where the drawing itself is small. */
  swell?: number;
  /** Or stands in the land by itself, in painting units. With a drawing as well: only under or above a standing canvas. */
  portrait?: BedPoint[];
  landscape?: BedPoint[];
  /** Runs to the machine, which does not move with the land. */
  isAtMachine?: boolean;
  /** From 0, a lake, to 1, a fall. */
  rush?: number;
  far?: number;
}

export interface Stage {
  /** The river is filled up to here. */
  until: number;
  /** The reach that the reward flies to. */
  reach: number;
}

const STAGE_SECONDS = 4.5;
const SAMPLES = 56;
/** The ribbon is wider than the bed: its banks wander. */
const SPREAD = 1.45;

const VERTEX_SHADER = /* glsl */ `
  attribute float aCourse;
  attribute float aAcross;
  attribute float aAlong;
  attribute float aHalf;
  attribute vec2 aPlace;
  varying float vCourse;
  varying float vAcross;
  varying float vAlong;
  varying float vHalf;
  varying vec2 vPlace;
  void main() {
    vCourse = aCourse;
    vAcross = aAcross;
    vAlong = aAlong;
    vHalf = aHalf;
    vPlace = aPlace;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying float vCourse;
  varying float vAcross;
  varying float vAlong;
  varying float vHalf;
  varying vec2 vPlace;
  uniform vec3 uInk;
  uniform vec3 uWhite;
  uniform vec3 uDeep;
  uniform vec3 uPale;
  uniform float uLevel;
  uniform float uStart;
  uniform float uRush;
  uniform float uFar;
  uniform float uTime;
  ${RED_PAPER}

  uniform sampler2D uNoise;

  /** Without any grain: banks and currents are drawn with one movement of the wrist. */
  float soft(vec2 place) {
    return texture2D(uNoise, place).r - 0.5;
  }

  /** How far the current bends its lines, in lanes. */
  float bend(vec2 place) {
    return sin(place.x * 0.83 + place.y * 1.4) * 0.45 + sin(place.x * 0.31 - place.y * 0.9 + 1.7) * 0.8 + sin(place.x * 1.9 + place.y * 2.3 + 0.6) * 0.12;
  }

  void main() {
    float grain = grainAt(vPlace);
    // Distance to the bank, in painting units. Wide water has calm banks, a brook has nervous ones.
    float wander = soft(vPlace * 0.0070) * 1.15 + soft(vPlace * 0.021 + 0.4) * 0.34;
    float bank = (1.0 - abs(vAcross)) * vHalf + wander * min(vHalf * 1.1, 0.55);
    float shape = smoothstep(0.0, 0.035, bank);
    float reached = smoothstep(0.0, 0.016, uLevel - vCourse + 0.012 + (soft(vPlace * 0.012) + 0.5) * 0.03);
    // A dry stretch stays dry until its own color.
    reached *= smoothstep(0.0, 0.02, uLevel - uStart);
    float water = shape * reached;

    // The empty bed, as he drew it: two thin lines.
    float line = (1.0 - smoothstep(0.012, 0.04, abs(bank - 0.02))) * (0.65 + grain * 2.0);
    // Around a brook the pen is lighter, or the ink would cover the blue.
    float bed = line * mix(0.34, 0.75 * clamp(vHalf * 4.0, 0.3, 1.0), reached) * (1.0 - uFar * 0.5);

    // Azurite settles in clouds, and is thicker along the banks.
    float cloud = soft(vPlace * vec2(0.004, 0.012) + 0.7) * 0.9 + soft(vPlace * vec2(0.011, 0.034)) * 0.35 + grain * 0.6;
    float shore = exp(-max(bank, 0.0) * 5.0);
    vec3 color = mix(uPale, uDeep, clamp(0.5 + cloud + shore * 0.45, 0.0, 1.0));
    color = mix(color, uAirColor, uFar * 0.5);

    // Thin white lines that slide along the current, like hair. They part and join, and never cross.
    float speed = mix(0.14, 0.85, uRush);
    float flow = vAlong - uTime * speed;
    float count = clamp(vHalf * 7.0, 2.0, 9.0);
    float lane = vAcross * count + bend(vec2(flow, vAcross));
    float name = floor(lane);
    float thread = abs(fract(lane) - 0.5) * 2.0;
    float width = fwidth(lane) * 1.5 + 0.10;
    float dash = smoothstep(mix(0.10, -0.10, uRush), 0.28, soft(vec2(flow * 0.0065 + name * 0.37, name * 0.173)));
    float threads = (1.0 - smoothstep(width * 0.4, width, thread)) * dash;
    // Behind a fall, foam.
    float foam = uRush * smoothstep(0.02, 0.22, soft(vec2(vAcross * 0.035, flow * 0.008)) + soft(vec2(vAcross * 0.10, flow * 0.02)) * 0.6);
    color = mix(color, uWhite, clamp(threads * 0.62 + foam * 0.7, 0.0, 0.85) * (1.0 - uFar * 0.5));
    color *= 1.0 + grain * 0.7;
    // His own lines of the current, in red chalk under the blue.
    float second = vAcross * count * 0.8 + bend(vec2(flow * 0.8 + 9.0, vAcross)) * 1.3;
    float secondName = floor(second);
    float secondWidth = fwidth(second) * 1.3 + 0.07;
    float chalk = 1.0 - smoothstep(secondWidth * 0.4, secondWidth, abs(fract(second) - 0.5) * 2.0);
    chalk *= smoothstep(0.02, 0.2, soft(vec2(flow * 0.006 + secondName * 0.29, secondName * 0.41)));
    color = mix(color, uInk, chalk * 0.4 * (1.0 - uFar));

    // The wet front runs ahead on the dry paper.
    float front = reached * (1.0 - reached) * 4.0 * shape;
    float alpha = max(water * 0.95, max(bed, front * 0.5));
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(mix(uInk, color, clamp(water * 1.1 - bed * 0.6, 0.0, 1.0)), alpha);
  }
`;

/** The water that Leonardo would follow from its spring: every stage fills the next stretch of the dry bed. */
export class Water implements SceneModule {
  readonly objects: Object3D[];
  readonly stages: SceneElement[];
  private readonly meshes: Mesh<BufferGeometry, ShaderMaterial>[];
  private readonly level = { value: 0 };
  private readonly centers: Vector3[];

  constructor(
    paper: RedPaper,
    noise: Texture,
    private readonly reaches: readonly Reach[],
    private readonly steps: readonly Stage[],
    private readonly frame: () => Frame,
  ) {
    const deep = new Color().setStyle("#2a5c7c", "srgb-linear");
    const pale = new Color().setStyle("#86adb0", "srgb-linear");
    this.centers = reaches.map(() => new Vector3());
    this.meshes = reaches.map(({ course, depth, rush = 0, far = 0 }) => {
      const geometry = new BufferGeometry();
      const count = (SAMPLES + 1) * 2;
      for (const [name, size] of Object.entries({ position: 3, aPlace: 2, aCourse: 1, aAcross: 1, aAlong: 1, aHalf: 1 })) {
        geometry.setAttribute(name, new BufferAttribute(new Float32Array(count * size), size));
      }
      geometry.setIndex(Array.from({ length: SAMPLES }, (_, index) => [0, 1, 2, 1, 3, 2].map((corner) => index * 2 + corner)).flat());
      const material = new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: { ...paper.uniforms, uNoise: { value: noise }, uDeep: { value: deep }, uPale: { value: pale }, uLevel: this.level, uStart: { value: course[0] }, uRush: { value: rush }, uFar: { value: far } },
        transparent: true,
        depthWrite: false,
        side: 2,
      });
      const mesh = new Mesh(geometry, material);
      mesh.frustumCulled = false;
      mesh.position.z = -depth;
      drawInDepthOrder(mesh);
      return mesh;
    });
    this.objects = this.meshes;
    this.stages = steps.map(({ reach }) => ({ entrance: new Entrance(STAGE_SECONDS, "power1.inOut"), destination: () => this.centers[reach]! }));
  }

  layout(home: HomeView): void {
    const frame = this.frame();
    this.reaches.forEach((reach, index) => {
      const points = this.bedOf(reach, frame);
      const curve = new CatmullRomCurve3(points.map(({ x, y, half }) => new Vector3(x, y, half)), false, "centripetal");
      const { geometry } = this.meshes[index]!;
      const write = (name: string): BufferAttribute => geometry.getAttribute(name) as BufferAttribute;
      const scale = scaleAtDepth(home, reach.depth);
      const [start, end] = reach.course;
      const places = curve.getPoints(SAMPLES);
      let along = index * 7;
      places.forEach((place, sample) => {
        const before = places[Math.max(sample - 1, 0)]!;
        const after = places[Math.min(sample + 1, SAMPLES)]!;
        const [acrossX, acrossY] = [before.y - after.y, after.x - before.x];
        const length = Math.hypot(acrossX, acrossY) || 1;
        along += Math.hypot(place.x - before.x, place.y - before.y);
        [-SPREAD, SPREAD].forEach((side, edge) => {
          const vertex = sample * 2 + edge;
          const x = place.x + (acrossX / length) * place.z * side;
          const y = place.y + (acrossY / length) * place.z * side;
          write("aPlace").setXY(vertex, x, y);
          write("position").setXYZ(vertex, x * scale, heightAtDepth(home, reach.depth, y), 0);
          write("aCourse").setX(vertex, mix(start, end, sample / SAMPLES));
          write("aAcross").setX(vertex, side);
          write("aAlong").setX(vertex, along);
          write("aHalf").setX(vertex, place.z);
        });
      });
      for (const attribute of Object.values(geometry.attributes)) (attribute as BufferAttribute).needsUpdate = true;
      const middle = places[SAMPLES / 2]!;
      this.centers[index]!.set(middle.x * scale, heightAtDepth(home, reach.depth, middle.y), -reach.depth);
    });
  }

  private bedOf({ on, points = [], swell = 1, portrait, landscape = [], isAtMachine = false }: Reach, frame: Frame): { x: number; y: number; half: number }[] {
    const isBeside = frame.sideShare > 0.5;
    if (on && (isBeside || !portrait)) {
      return points.map(([across, down, half]) => ({ ...on.pointAt(across, down), half: half * on.spot.width * mix(swell, 1, frame.sideShare) }));
    }
    const beds = { portrait: portrait ?? [], landscape: on ? (portrait ?? []) : landscape };
    return beds.portrait.map(([x, y, half], index) => {
      const [wideX, wideY, wideHalf] = beds.landscape[index]!;
      const place = isAtMachine ? frame.pointAtMachine({ x, y }, { x: wideX, y: wideY }) : frame.point({ x, y }, { x: wideX, y: wideY });
      return { ...place, half: mix(half, wideHalf, frame.sideShare) };
    });
  }

  update(_moment: SceneMoment): void {
    let filled = 0;
    let before = 0;
    this.stages.forEach(({ entrance }, index) => {
      const { until } = this.steps[index]!;
      filled += (until - before) * entrance.presence;
      before = until;
    });
    this.level.value = filled;
  }
}
