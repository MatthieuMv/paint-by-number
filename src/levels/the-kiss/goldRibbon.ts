import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, type IUniform } from "three";
import type { GoldLight } from "./goldLight";
import { GOLD_LIGHT } from "./goldLight";
import type { GrownRibbon } from "./treePlan";

/** Width of the brown line around the gold, in painting units. */
const CONTOUR = 0.045;
/** Where the dark ends at the foot of a tree that has no ground yet. */
const ROOT_HEIGHT = -7.2;
/** Side of a leaf of gold, in painting units. */
const LEAF = 0.27;

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 ribbon;
  attribute float start;
  varying vec2 vPlace;
  varying vec2 vRibbon;
  varying float vHalfWidth;
  varying float vSeed;
  varying float vStart;
  void main() {
    vPlace = position.xy;
    vRibbon = ribbon.xy;
    vHalfWidth = ribbon.z;
    vSeed = ribbon.w;
    vStart = start;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  varying vec2 vRibbon;
  varying float vHalfWidth;
  varying float vSeed;
  varying float vStart;
  uniform float uPresence;
  uniform float uRooted;
  uniform float uBlaze;
  ${GOLD_LIGHT}

  void main() {
    float across = vRibbon.y;
    float edge = (1.0 - abs(across)) * vHalfWidth;
    float soft = fwidth(vRibbon.y) * vHalfWidth;
    float shape = smoothstep(0.0, soft * 1.3 + 0.004, edge);
    // Before there is a meadow to stand in, the foot of a tree is lost in the dark.
    shape *= mix(smoothstep(ROOT_HEIGHT, ROOT_HEIGHT + 2.4, vPlace.y), 1.0, uRooted);
    #ifdef CONTOUR
      // First the line, drawn from the root to the tip.
      float drawn = smoothstep(vStart, vStart + 0.05, uPresence * 2.6 * 1.05);
      gl_FragColor = vec4(0.105, 0.055, 0.022, shape * drawn * 0.92);
    #else
      // Then the leaves, cut to fit: one row in a thin branch, several in a trunk.
      float rows = max(floor(vHalfWidth * 2.0 / LEAF + 0.45), 1.0);
      float up = (across * 0.5 + 0.5) * rows;
      if (rows > 1.5) up = clamp(up + 0.24 * sin(vRibbon.x * 1.7 + vSeed * 2.0) + 0.14 * sin(vRibbon.x * 4.3 + vSeed), 0.0, rows - 0.001);
      float row = floor(up);
      vec2 rowDice = hash2(vec2(row + 3.0, vSeed));
      float even = vRibbon.x / (LEAF * (0.85 + 0.5 * rowDice.x)) + rowDice.y * 7.0 + (fract(up) - 0.5) * (rowDice.y - 0.5) * 0.9;
      // No two leaves are cut to the same length.
      float along = even + 0.26 * sin(even * 2.17 + row * 3.0) + 0.17 * sin(even * 3.71 + vSeed);
      float column = floor(along);
      vec2 leaf = hash2(vec2(column, row + vSeed * 17.0));
      float laying = (uPresence - 0.16) / 0.84 * 1.16;
      float since = laying - vStart - leaf.y * 0.07;
      float laid = smoothstep(0.0, 0.015, since);
      if (shape * laid < 0.004) discard;
      vec3 color = goldLeaf(vPlace, leaf, 1.5 * exp(-since * 13.0) * step(uPresence, 0.999) + uBlaze * (0.22 + 0.30 * leaf.x));

      // Two leaves overlap, or leave a crack with the red ground in it.
      vec2 inCell = vec2(fract(along), fract(up));
      vec2 toJoint = min(inCell, 1.0 - inCell) * vec2(LEAF, vHalfWidth * 2.0 / rows);
      if (rows < 1.5) toJoint.y = 1.0;
      float joint = min(toJoint.x, toJoint.y);
      float worn = texture2D(uLeaf, vPlace * 0.21).b;
      color *= mix(0.45 + 0.5 * hash2(vec2(column, row + 5.0)).y, 1.0, smoothstep(0.0, 0.022, joint));
      float bare = (1.0 - smoothstep(0.0, 0.07 * worn, joint)) * step(0.62, hash2(vec2(column + 9.0, row)).x);
      color = mix(color, vec3(0.23, 0.085, 0.035), bare * 0.62);
      // Rounded a little where it meets the contour, like gold over raised plaster.
      color *= mix(0.62, 1.0, smoothstep(0.0, min(0.07, vHalfWidth * 0.5), edge));
      gl_FragColor = vec4(color, shape * laid);
    #endif
  }
`;

/** One branch of a tree: a brown contour, gilded leaf after leaf from the root to the tips. */
export class GoldRibbon {
  readonly contour: Mesh<BufferGeometry, ShaderMaterial>;
  readonly gold: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly presence: IUniform<number> = { value: 0 };

  /** Every branch shares one value: how much of the meadow is there. `blaze` is light that a branch keeps at any angle. */
  constructor(light: GoldLight, rooted: IUniform<number>, blaze = 0) {
    const create = (isContour: boolean): Mesh<BufferGeometry, ShaderMaterial> =>
      new Mesh(
        new BufferGeometry(),
        new ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          defines: { LEAF: LEAF.toFixed(3), ROOT_HEIGHT: `(${ROOT_HEIGHT.toFixed(2)})`, ...(isContour ? { CONTOUR: true } : {}) },
          uniforms: { ...light.uniforms, uPresence: this.presence, uRooted: rooted, uBlaze: { value: blaze } },
          transparent: true,
          depthWrite: false,
          side: DoubleSide,
        }),
      );
    this.contour = create(true);
    this.gold = create(false);
  }

  shape(ribbons: readonly GrownRibbon[]): void {
    const extent = Math.max(...ribbons.map(({ delay, line }) => delay + line.length));
    this.contour.geometry.dispose();
    this.gold.geometry.dispose();
    this.contour.geometry = ribbonGeometry(ribbons, extent, CONTOUR);
    this.gold.geometry = ribbonGeometry(ribbons, extent, 0);
  }

  show(presence: number): void {
    this.presence.value = presence;
    this.contour.visible = this.gold.visible = presence > 0;
  }
}

function ribbonGeometry(ribbons: readonly GrownRibbon[], extent: number, margin: number): BufferGeometry {
  const positions: number[] = [];
  const data: number[] = [];
  const starts: number[] = [];
  const indices: number[] = [];
  ribbons.forEach(({ line, delay }, seed) => {
    const first = positions.length / 3;
    const last = line.points.length - 1;
    line.points.forEach((point, index) => {
      const [before, after] = [line.points[Math.max(index - 1, 0)]!, line.points[Math.min(index + 1, last)]!];
      const reach = Math.hypot(after.x - before.x, after.y - before.y) || 1;
      const normal = { x: -(after.y - before.y) / reach, y: (after.x - before.x) / reach };
      // A hand that presses a little more, a little less.
      const along = line.distances[index]!;
      const wobble = 1 + 0.06 * Math.sin(along * 2.3 + seed * 1.7) + 0.04 * Math.sin(along * 5.1 + seed);
      // The tip is round.
      const toTip = line.length - along;
      const tipWidth = line.halfWidths[last]!;
      const rounding = toTip < tipWidth ? Math.sqrt(1 - (1 - toTip / tipWidth) ** 2) : 1;
      const halfWidth = line.halfWidths[index]! * wobble * rounding + margin;
      for (const side of [-1, 1]) {
        positions.push(point.x + normal.x * halfWidth * side, point.y + normal.y * halfWidth * side, 0);
        data.push(along, side, halfWidth, seed);
        starts.push((delay + along) / extent);
      }
      if (index < last) {
        const corner = first + index * 2;
        indices.push(corner, corner + 1, corner + 2, corner + 2, corner + 1, corner + 3);
      }
    });
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("ribbon", new Float32BufferAttribute(data, 4));
  geometry.setAttribute("start", new Float32BufferAttribute(starts, 1));
  geometry.setIndex(indices);
  return geometry;
}

