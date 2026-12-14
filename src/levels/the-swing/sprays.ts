import { DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, type Object3D, type Texture } from "three";
import { createRandom } from "../../painting/noiseTexture";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneModule } from "../../scene/sceneModule";
import { OPENINGS } from "./elements";
import { GardenLayer, SWAY, LAYERS, type Garden, type LayerName } from "./garden";
import { settle } from "./gardenPlaces";

/** A spray is bent along its stem: it must have a few joints. */
const JOINTS = 7;
const ATLAS_SIDE = 3;
/** The last cell of the atlas is a bare twig: it only hangs at the edges. */
const TWIG_CELL = 8;
/** Cells with light leaves. The others are too dark to stand beside a hole. */
const GUARD_CELLS = [0, 2, 5, 6, 7];
const SPRAYS_PER_HOLE = 5;
const SEED = 1767;

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 place;
  attribute vec4 look;
  attribute vec4 move;
  varying vec2 vCell;
  varying float vTone;
  varying float vOpened;
  varying float vFade;
  uniform vec4 uHoles[${OPENINGS.length}];
  uniform float uPresence[${OPENINGS.length}];
  uniform float uFinale;
  uniform float uTime;
  uniform float uReach;
  ${SWAY}
  vec2 turned(vec2 point, float angle) {
    return vec2(point.x * cos(angle) - point.y * sin(angle), point.x * sin(angle) + point.y * cos(angle));
  }
  void main() {
    int hole = int(look.w + 0.5) - 1;
    float opened = hole >= 0 ? uPresence[hole] : 0.0;
    // Not all at once: the leaves nearest to the hand turn first.
    opened = opened <= 1.0 ? smoothstep(move.y, 1.0, opened) : opened;
    float leaving = hole >= 0 ? smoothstep(move.y, move.y + 0.45, uFinale) : 0.0;
    // A spray never hides a hole that is already open: it draws back into the thicket.
    float covers = 0.0;
    if (hole >= 0) {
      for (int index = 0; index < ${OPENINGS.length}; index++) {
        vec2 away = (place.xy - uHoles[index].xy) / uHoles[index].zw;
        covers = max(covers, min(uPresence[index], 1.0) * exp(-dot(away, away)));
      }
    }
    float size = place.z * (1.0 - 0.75 * leaving) * (1.0 - 0.4 * min(opened, 1.0)) * (1.0 - smoothstep(0.14, 0.34, covers));
    float along = position.x;
    float rustle = sin(uTime * 1.3 + move.w + along * 2.0) * 0.022 + sin(uTime * 2.1 + move.w * 1.7) * 0.012;
    float angle = place.w + move.x * (opened + leaving * 0.6);
    // The tip follows its stem late.
    float bend = -move.x * 0.5 * opened * (1.0 - opened) * 2.0 + rustle + move.x * 0.16 * opened;
    vec2 point = vec2(along, position.y * look.y) + vec2(-0.5, 1.0) * bend * along * along;
    point = place.xy + turned(point * size, angle);
    vec2 cell = vec2(mod(look.x, ${ATLAS_SIDE}.0), floor(look.x / ${ATLAS_SIDE}.0));
    vCell = (vec2(cell.x, ${ATLAS_SIDE - 1}.0 - cell.y) + uv) / ${ATLAS_SIDE}.0;
    vTone = look.z;
    vOpened = min(opened, 1.0);
    vFade = 1.0 - smoothstep(0.4, 1.0, leaving);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(swayed(point, uReach * move.z), 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vCell;
  varying float vTone;
  varying float vOpened;
  varying float vFade;
  uniform sampler2D uPicture;
  uniform float uAwake;
  uniform float uFinale;
  void main() {
    vec4 leaf = texture2D(uPicture, vCell);
    float alpha = leaf.a * vFade;
    if (alpha < 0.01) discard;
    vec3 color = leaf.rgb * vTone * (0.66 + 0.2 * uAwake + 0.3 * uFinale);
    // Thin leaves let the light of the hole through.
    color += vec3(0.42, 0.46, 0.16) * max(leaf.g - 0.12, 0.0) * vOpened;
    gl_FragColor = vec4(color, alpha);
  }
`;

interface Spray {
  x: number;
  y: number;
  /** Length of the stem, in painting units. */
  size: number;
  angle: number;
  cell: number;
  isMirrored: boolean;
  tone: number;
  /** Index of the hole that it guards. Without one, it never turns aside. */
  hole?: number;
  turn?: number;
  delay?: number;
  phase: number;
}

/** A row of one layer of sprays, drawn at once. */
class SprayRow implements SceneModule {
  readonly objects: Object3D[];
  private readonly layer: GardenLayer;
  private readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  constructor(
    atlas: Texture,
    garden: Garden,
    layer: LayerName,
    private readonly grow: (random: () => number) => Spray[],
  ) {
    this.layer = new GardenLayer(layer);
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { ...garden.shared, uHoles: garden.uHoles, uPresence: garden.uPresence, uPicture: { value: atlas }, uReach: { value: LAYERS[layer].reach } },
      transparent: true,
      // A mirrored spray shows its back.
      side: DoubleSide,
      depthWrite: false,
    });
    this.mesh = new Mesh(new InstancedBufferGeometry(), material);
    this.layer.hold(this.mesh);
    this.objects = [this.layer];
  }

  layout(home: HomeView): void {
    this.layer.fit(home);
    const sprays = this.grow(createRandom(SEED));
    const plane = new PlaneGeometry(1, 1, JOINTS, 1).translate(0.5, 0, 0);
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(plane.getIndex());
    for (const name of ["position", "uv"]) geometry.setAttribute(name, plane.getAttribute(name));
    const attribute = (read: (spray: Spray) => number[]) => new InstancedBufferAttribute(new Float32Array(sprays.flatMap(read)), 4);
    geometry.setAttribute("place", attribute(({ x, y, size, angle }) => [x, y, size, angle]));
    geometry.setAttribute("look", attribute(({ cell, isMirrored, tone, hole }) => [cell, isMirrored ? -1 : 1, tone, hole === undefined ? 0 : hole + 1]));
    geometry.setAttribute("move", attribute(({ turn = 0, delay = 0, phase }) => [turn, delay, 1, phase]));
    geometry.instanceCount = sprays.length;
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
  }

  update(): void {}
}

const pick = (random: () => number, count: number) => Math.min(Math.floor(random() * count), count - 1);

/** Leaves around each hole. Closed, their tips meet in its middle. Open, they stand around it like a curtain drawn aside. */
function guardHoles(garden: Garden, random: () => number): Spray[] {
  return garden.uHoles.value.flatMap(({ x, y, z: width, w: height }, hole) => {
    const start = random() * Math.PI * 2;
    return Array.from({ length: SPRAYS_PER_HOLE }, (_, index): Spray => {
      const around = start + ((index + random() * 0.5) / SPRAYS_PER_HOLE) * Math.PI * 2;
      const side = random() < 0.5 ? -1 : 1;
      const size = (width + height) * (0.5 + random() * 0.25);
      return {
        x: x + Math.cos(around) * width * 1.42,
        y: y + Math.sin(around) * height * 1.42,
        size,
        angle: around + Math.PI + side * -0.25,
        cell: GUARD_CELLS[pick(random, GUARD_CELLS.length)]!,
        isMirrored: Math.cos(around) > 0,
        tone: 0.8 + random() * 0.5,
        hole,
        turn: side * (1.15 + random() * 0.75),
        delay: random() * 0.3,
        phase: random() * 20,
      };
    });
  });
}

/** Where the leaves that never open stand: the place of the stem, where it points to (in turns), its length, and its cell. */
type Standing = [x: number, y: number, turns: number, size: number, cell: number, tone?: number];
const FRAME: Record<"tall" | "wide", Standing[]> = {
  tall: [
    [-7.2, 12.8, -0.08, 4.6, 6], [7.2, 12.6, 0.57, 4.8, 1], [-6.6, 9.4, -0.02, 2.4, 0], [6.9, 10.2, 0.54, 2.6, 2],
    [-7.4, 4.5, 0.02, 2.9, 1], [7.4, 3.6, 0.49, 2.8, 3], [-7.2, -1.2, -0.03, 2.5, 5], [7.3, -2.4, 0.52, 2.7, 0],
    [-6.9, -6, 0.04, 2.3, 2], [7, -6.6, 0.47, 2.4, 1], [-6.6, -11.2, 0.09, 4.4, 0], [6.6, -11.6, 0.4, 4.6, 1],
    [-2.2, -13, 0.22, 4, 3], [2.6, -13.2, 0.27, 4.2, 2], [-4.6, 14.6, -0.2, 4.2, 8], [2.6, 14.8, -0.28, 4, 4],
  ],
  wide: [
    [-19.4, 11, -0.07, 9, 6], [19.6, 11.4, 0.57, 9, 1], [-19.8, 5.2, -0.02, 5.6, 0], [20, 4.6, 0.52, 5.4, 2],
    [-20, -0.4, 0.03, 5, 1], [20, -1.4, 0.48, 5, 0], [-19, -8, 0.06, 6.4, 2], [19.2, -8.6, 0.43, 6.6, 3],
    [-11.6, 12.4, -0.2, 6, 5], [10.8, 12.6, -0.3, 6, 4], [-5.4, 12.2, -0.22, 5, 8], [5.6, 12.4, -0.27, 4.8, 8],
    [-11.4, -12.6, 0.17, 6.6, 0], [6.6, -12.8, 0.28, 6.6, 1], [13.8, -13, 0.31, 6.8, 2], [-4.4, -12.4, 0.22, 5.6, 3],
  ],
}; // prettier-ignore

/** Leaves at the feet of the statues and behind the canvas, where they hide how things stand. */
const FEET: Record<"tall" | "wide", Standing[]> = {
  tall: [
    [-4.6, 5.4, 0.2, 1.9, 1, 1.25], [-2.1, 5.2, 0.27, 1.8, 2, 1.2], [3.2, 5.3, 0.22, 1.8, 0, 1.25], [5.3, 5.3, 0.3, 1.9, 3, 1.2],
    [2.5, -9.9, 0.2, 1.9, 1, 1.2], [4.8, -10, 0.29, 1.9, 2, 1.2],
  ],
  wide: [
    [-13.9, -7, 0.2, 2.6, 0, 1.7], [-11, -7, 0.28, 2.5, 2, 1.7], [14.2, -8.2, 0.2, 3.1, 0, 1.4], [17.3, -8, 0.3, 3, 3, 1.3],
    [-9.2, -9, 0.19, 3.4, 2, 1.3], [-5.6, -8.8, 0.3, 3.2, 0, 1.3], [4.4, -8.4, 0.16, 3, 1, 1.2],
  ],
}; // prettier-ignore

function stand(garden: Garden, places: Record<"tall" | "wide", Standing[]>, random: () => number): Spray[] {
  const fit = garden.fit!;
  return places[fit.isWide ? "wide" : "tall"].map(([x, y, turns, size, cell, tone = 1]) => ({
    ...settle(fit, x, y),
    size: size * fit.scale,
    angle: turns * Math.PI * 2,
    cell,
    isMirrored: cell !== TWIG_CELL && Math.cos(turns * Math.PI * 2) < 0,
    tone: tone * (0.9 + random() * 0.2),
    phase: random() * 20,
  }));
}

export function growSprays(atlas: Texture, garden: Garden): SceneModule[] {
  return [
    new SprayRow(atlas, garden, "statues", (random) => stand(garden, FEET, random)),
    new SprayRow(atlas, garden, "sprays", (random) => guardHoles(garden, random)),
    new SprayRow(atlas, garden, "frame", (random) => stand(garden, FRAME, random)),
  ];
}
