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
  /** From 0, a lake that lies flat, to 1, water that twists like hair in a braid. */
  braid?: number;
  /** Turns of the braid per second. */
  speed?: number;
  /** From 0, near, to 1: as pale as the air. */
  far?: number;
  /** Where the strip above a standing canvas is small, from 0 to 1: pure azurite instead of the air of the distance. */
  strong?: number;
}

export interface Stage {
  /** The river is filled up to here. */
  until: number;
  /** The reach that the reward flies to. */
  reach: number;
}

const STAGE_SECONDS = 4.5;
const SAMPLES = 64;
/** Several points across, or the values between the banks would break at every triangle. */
const COLUMNS = 6;
/** The ribbon is wider than the bed: the pen goes over its banks. */
const SHORE = { least: 0.07, share: 0.6, most: 0.3 };
/** Width of a dry bank on a standing screen, as a share of the usual one. */
const FINE_PEN = 0.62;
/** One turn of the braid is this many times as long as the water is wide. */
const TURN_LENGTH = 6.5;

const VERTEX_SHADER = /* glsl */ `
  attribute float aCourse;
  attribute float aAside;
  attribute float aAlong;
  attribute float aTurns;
  attribute float aHalf;
  attribute vec2 aPlace;
  attribute vec2 aAcross;
  varying float vCourse;
  varying float vAside;
  varying float vAlong;
  varying float vTurns;
  varying float vHalf;
  varying vec2 vPlace;
  varying float vLee;
  void main() {
    vCourse = aCourse;
    vAside = aAside;
    vAlong = aAlong;
    vTurns = aTurns;
    vHalf = aHalf;
    vPlace = aPlace;
    // The light comes from the upper left: the bank on that side throws its shade on the water.
    vLee = dot(aAcross, vec2(-0.45, 0.89));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying float vCourse;
  varying float vAside;
  varying float vAlong;
  varying float vTurns;
  varying float vHalf;
  varying vec2 vPlace;
  varying float vLee;
  uniform vec3 uInk;
  uniform vec3 uWhite;
  uniform vec3 uDeep;
  uniform vec3 uPale;
  uniform float uLevel;
  uniform vec2 uCourse;
  uniform float uBraid;
  uniform float uSpeed;
  uniform float uFar;
  uniform float uStrong;
  uniform float uPen;
  uniform float uTime;
  ${RED_PAPER}

  uniform sampler2D uNoise;
  const float TURN = 6.2832;

  /** Without any grain: banks and currents are drawn with one movement of the wrist. */
  float soft(vec2 place) {
    return texture2D(uNoise, place).r - 0.5;
  }

  float pen(float distance, float width) {
    return 1.0 - smoothstep(width * 0.45, width, distance);
  }

  void main() {
    float grain = grainAt(vPlace);
    float breadth = max(vHalf, 0.005);
    float side = vAside / breadth;
    // Distance to the bank, in painting units. Banks are calm: one long line, with the small tremble of a hand.
    float wander = soft(vPlace * 0.011) * min(breadth * 0.55, 0.2) + soft(vPlace * 0.05 + 0.4) * min(breadth * 0.16, 0.035);
    float bank = breadth - abs(vAside) + wander;
    float shape = smoothstep(-0.006, 0.03, bank);
    float reached = smoothstep(0.0, 0.016, uLevel - vCourse + 0.012 + (soft(vPlace * 0.012) + 0.5) * 0.03);
    // A dry stretch stays dry until its own color.
    reached *= smoothstep(0.0, 0.02, uLevel - uCourse.x);
    // Two stretches flow into each other: none has an end that is cut.
    float share = (vCourse - uCourse.x) / (uCourse.y - uCourse.x);
    float ends = smoothstep(0.0, 0.03, share) * smoothstep(1.0, 0.95, share);
    float water = shape * reached * ends;
    float near = 1.0 - uFar;

    // Azurite in a thin wash: thick under the bank that throws its shade, almost bare paper in the middle.
    float lee = side * vLee;
    float cloud = soft(vPlace * vec2(0.006, 0.016) + 0.7) * 0.9 + soft(vPlace * vec2(0.015, 0.05)) * 0.4;
    float pigment = clamp(0.36 + cloud + smoothstep(0.05, 1.0, lee) * 0.55 - smoothstep(0.1, 0.9, -lee) * 0.12, 0.0, 1.0);
    // It gathers where the wash stops.
    pigment = min(pigment + exp(-max(bank, 0.0) * 34.0) * 0.4, 1.0);
    pigment = mix(pigment, 0.82 + pigment * 0.18, uStrong);
    vec3 color = mix(uPale, uDeep, pigment);
    color = mix(color, uAirColor * 0.96, uFar * 0.8) * (1.0 + grain * 1.1);
    // The high points of the paper stay bare.
    float cover = mix(0.60, 0.84, pigment) * (1.0 - smoothstep(0.02, 0.22, grain) * 0.35) * mix(1.0, 0.86, uFar);
    cover = mix(cover, 0.95, uStrong);

    // Three strands that pass over and under each other, each one made of a few hairs.
    float thickness = fwidth(side);
    float turns = (vTurns - uTime * uSpeed) * TURN + soft(vPlace * 0.009 + 0.2) * 2.2;
    float top = -2.0;
    float hair = 0.0;
    float spot = 0.0;
    for (int strand = 0; strand < 3; strand++) {
      float turn = turns + float(strand) * TURN / 3.0;
      float middle = (0.50 + 0.08 * sin(turns * 0.31 + float(strand))) * sin(turn);
      float above = sin(turn * 2.0 + 0.4);
      float within = (side - middle) / 0.40;
      if (abs(within) < 1.0 && above > top) {
        top = above;
        spot = within;
        float row = (within * 0.5 + 0.5) * 3.0;
        hair = pen(abs(fract(row) - 0.5), thickness * 4.0 + 0.05);
        hair *= smoothstep(-0.16, 0.08, soft(vec2(turn * 0.021 + float(strand) * 0.31, floor(row) * 0.17 + float(strand) * 0.23)));
      }
    }
    // Where there is hardly any room for hairs, a few long streaks slide down instead.
    float room = smoothstep(0.17, 0.05, thickness);
    hair *= room * smoothstep(1.02, 0.86, abs(side)) * uBraid;
    float streak = smoothstep(0.07, 0.2, soft(vec2(turns * 0.018, side * 0.05 + 0.3))) * smoothstep(0.95, 0.5, abs(side)) * (1.0 - room) * uBraid;

    // On a lake, flat lines, longer and closer together towards the far bank.
    float row = vPlace.y * 7.0 + soft(vPlace * vec2(0.008, 0.02)) * 1.6;
    float name = floor(row);
    float ripple = pen(abs(fract(row) - 0.5), fwidth(row) * 0.9 + 0.06);
    ripple *= smoothstep(0.06, 0.2, soft(vec2(vPlace.x * 0.016 + name * 0.37 + uTime * 0.0012, name * 0.173)) + lee * 0.06) * (1.0 - uBraid) * smoothstep(0.02, 0.1, bank);

    float dark = hair * smoothstep(-0.35, 0.75, spot) * 0.7 + ripple * step(0.5, fract(name * 0.37)) * 0.6;
    float white = hair * smoothstep(0.25, -0.7, spot) * 0.85 + streak * 0.6 + ripple * step(fract(name * 0.37), 0.5) * 0.8;
    dark = dark * water * mix(1.0, 0.35, uFar);
    white = white * water * mix(1.0, 0.5, uFar);

    // The banks: a thin line that the pen leaves and takes up again, heavier on the side of the shade.
    float weight = 0.014 + 0.016 * smoothstep(-0.2, 0.8, lee);
    float nib = mix(uPen, 1.0, reached * (1.0 - uStrong));
    float line = pen(abs(bank - 0.008), (weight + fwidth(bank)) * nib) * smoothstep(-0.16, 0.02, soft(vec2(vAlong * 0.018, side > 0.0 ? 0.3 : 0.8)) + smoothstep(0.0, 1.0, lee) * 0.12);
    line *= clamp(breadth * 6.0, 0.45, 1.0);
    // Short strokes from the land that go over the edge, only where he shaded the bank.
    float tuft = vAlong * 9.0 + bank * 5.0;
    float reachOut = fract(sin(floor(tuft) * 12.9898) * 43758.5453);
    float tufts = pen(abs(fract(tuft) - 0.5), 0.17 + fwidth(tuft) * 0.6) * smoothstep(0.03, 0.16, soft(vec2(vAlong * 0.010 + 0.1, side > 0.0 ? 0.15 : 0.65)));
    tufts *= smoothstep(-0.05 - reachOut * 0.22, -0.02, bank) * smoothstep(0.02 + reachOut * 0.07, 0.0, bank) * smoothstep(0.08, 0.2, breadth);
    float drawn = max(line, tufts * 0.8) * ends * (0.75 + grain * 1.5) * near;
    // The whole plan is on the dry sheet from the start.
    drawn *= mix(0.62, 0.8, reached) * mix(1.0 + uFar * 1.2, 1.0, reached);

    // The wet front runs ahead on the dry paper.
    float front = reached * (1.0 - reached) * 4.0 * shape * ends;
    float wash = max(water * cover, front * 0.45);
    float ink = clamp(max(drawn, dark), 0.0, 1.0);
    white *= 1.0 - ink;
    float alpha = 1.0 - (1.0 - wash) * (1.0 - ink) * (1.0 - white);
    if (alpha < 0.004) discard;
    vec3 stroke = mix(uInk, uDeep * 0.55, dark > drawn ? 0.55 : min(uFar * 3.0, 0.85) * reached);
    vec3 sum = color * wash * (1.0 - ink) * (1.0 - white) + stroke * ink + uWhite * white;
    gl_FragColor = vec4(sum / alpha, alpha);
  }
`;

const ATTRIBUTES = { position: 3, aPlace: 2, aAcross: 2, aCourse: 1, aAside: 1, aAlong: 1, aTurns: 1, aHalf: 1 };
const ROW = COLUMNS + 1;

function ribbon(): BufferGeometry {
  const geometry = new BufferGeometry();
  for (const [name, size] of Object.entries(ATTRIBUTES)) geometry.setAttribute(name, new BufferAttribute(new Float32Array((SAMPLES + 1) * ROW * size), size));
  const corners = [0, 1, ROW, 1, ROW + 1, ROW];
  geometry.setIndex(Array.from({ length: SAMPLES * COLUMNS }, (_, tile) => corners.map((corner) => Math.floor(tile / COLUMNS) * ROW + (tile % COLUMNS) + corner)).flat());
  return geometry;
}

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
    const deep = new Color().setStyle("#245a78", "srgb-linear");
    const pale = new Color().setStyle("#86afb4", "srgb-linear");
    this.centers = reaches.map(() => new Vector3());
    this.meshes = reaches.map(({ course, depth, braid = 0, speed = 0.06, far = 0 }) => {
      const material = new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: { ...paper.uniforms, uNoise: { value: noise }, uDeep: { value: deep }, uPale: { value: pale }, uLevel: this.level, uCourse: { value: course }, uBraid: { value: braid }, uSpeed: { value: speed }, uFar: { value: far }, uStrong: { value: 0 }, uPen: { value: 1 } },
        transparent: true,
        depthWrite: false,
        side: 2,
      });
      const mesh = new Mesh(ribbon(), material);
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
      const { geometry, material } = this.meshes[index]!;
      const strong = (reach.strong ?? 0) * (1 - frame.sideShare);
      material.uniforms.uStrong!.value = strong;
      material.uniforms.uFar!.value = (reach.far ?? 0) * (1 - strong);
      // The plan of the dry river is drawn with a finer pen in the small strips of a standing screen.
      material.uniforms.uPen!.value = mix(FINE_PEN, 1, frame.sideShare);
      const write = (name: keyof typeof ATTRIBUTES): BufferAttribute => geometry.getAttribute(name) as BufferAttribute;
      const scale = scaleAtDepth(home, reach.depth);
      const [start, end] = reach.course;
      const places = curve.getSpacedPoints(SAMPLES);
      let along = index * 7;
      let turns = index * 0.37;
      places.forEach((place, sample) => {
        const before = places[Math.max(sample - 2, 0)]!;
        const after = places[Math.min(sample + 2, SAMPLES)]!;
        const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
        const [acrossX, acrossY] = [(before.y - after.y) / length, (after.x - before.x) / length];
        const last = places[Math.max(sample - 1, 0)]!;
        const step = Math.hypot(place.x - last.x, place.y - last.y);
        along += step;
        turns += step / (Math.max(place.z, 0.05) * 2 * TURN_LENGTH);
        const reachAside = place.z + Math.min(SHORE.least + place.z * SHORE.share, SHORE.most);
        for (let column = 0; column < ROW; column++) {
          const vertex = sample * ROW + column;
          const aside = ((column / COLUMNS) * 2 - 1) * reachAside;
          const [x, y] = [place.x + acrossX * aside, place.y + acrossY * aside];
          write("aPlace").setXY(vertex, x, y);
          write("aAcross").setXY(vertex, acrossX, acrossY);
          write("position").setXYZ(vertex, x * scale, heightAtDepth(home, reach.depth, y), 0);
          write("aCourse").setX(vertex, mix(start, end, sample / SAMPLES));
          write("aAside").setX(vertex, aside);
          write("aAlong").setX(vertex, along);
          write("aTurns").setX(vertex, turns);
          write("aHalf").setX(vertex, place.z);
        }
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
