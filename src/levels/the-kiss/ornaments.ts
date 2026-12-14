import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, Vector3, type IUniform, type Texture } from "three";
import { Entrance } from "../../scene/entrance";
import type { SceneElement } from "../../scene/sceneModule";
import { GOLD_LIGHT, type GoldLight } from "./goldLight";
import { ATLAS, ATLAS_BORDER } from "./ornamentAtlas";

export type OrnamentName = keyof typeof ATLAS;

/** One ornament in the scene, in painting units. */
export interface Placed {
  ornament: OrnamentName;
  /** Its middle. */
  x: number;
  y: number;
  width: number;
  /** Other than its own proportions. */
  height?: number;
  /** Degrees against the clock. */
  angle?: number;
  /** When it comes, from 0 to 1 within its element. Without it, the order of the list decides. */
  start?: number;
  isMirrored?: boolean;
  /** Opens its wings once in a while. */
  flutters?: boolean;
  /** Its foot is hidden by blades of grass. */
  isRooted?: boolean;
}

/** The part of an entrance that one ornament takes. */
const LAYING_SHARE = 0.45;

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 corner;
  attribute vec4 turn;
  attribute vec3 moment;
  uniform float uTime;
  varying vec2 vPlace;
  varying vec2 vPicture;
  varying vec3 vMoment;
  varying vec2 vCorner;
  varying float vFoot;
  void main() {
    vec2 local = corner * turn.zw;
    // Wings close and open again: twice, then they rest for half a minute.
    float rest = fract(uTime / 31.0 + moment.y * 7.31) * 31.0;
    float fold = max(moment.z, 0.0) * 0.72 * pow(sin(min(rest * 1.25, 6.2832)), 2.0);
    local.x *= 1.0 - fold;
    vec2 place = position.xy + vec2(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
    vPlace = place;
    vPicture = uv;
    vMoment = moment;
    vCorner = corner * turn.zw;
    vFoot = moment.z < 0.0 ? (corner.y + 0.5) * turn.w : 100.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  varying vec2 vPicture;
  varying vec3 vMoment;
  varying vec2 vCorner;
  varying float vFoot;
  uniform sampler2D uOrnaments;
  uniform float uPresence;
  ${GOLD_LIGHT}
  void main() {
    vec4 picture = texture2D(uOrnaments, vPicture);
    if (picture.a < 0.01) discard;
    // Blades of grass in front of the foot of a bush: what they cover is not drawn.
    vec2 blade = vec2(floor(vPlace.x / 0.085), fract(vPlace.x / 0.085) - 0.5);
    picture.a *= smoothstep(0.0, 0.02, vFoot - 0.18 - 0.34 * hash2(vec2(blade.x, 3.0)).x + blade.y * blade.y * 0.5);
    // Laid square after square, like the gold.
    vec2 square = floor(vCorner / 0.17 + 0.5);
    float since = (uPresence * (1.0 + 0.02) - vMoment.x * (1.0 - LAYING_SHARE)) / LAYING_SHARE - hash2(square + vMoment.y * 91.0).x * 0.7;
    float laid = smoothstep(0.0, 0.06, since);
    if (laid < 0.004) discard;

    vec3 paint = picture.rgb;
    float light = dot(paint, vec3(0.35, 0.5, 0.15));
    float strongest = max(paint.r, max(paint.g, paint.b)) + 0.001;
    // Where Klimt used gold or bronze, there is metal here too. His pencil lines stay on it.
    float yellow = (paint.g - paint.b) / strongest;
    float red = (paint.r - paint.g) / strongest;
    float metal = smoothstep(0.13, 0.24, yellow) * smoothstep(-0.06, 0.0, red) * (1.0 - smoothstep(0.30, 0.40, red)) * smoothstep(0.22, 0.36, light);
    float flash = 1.3 * exp(-since * 5.0) * step(uPresence, 0.999);
    vec3 gold = goldLeaf(vPlace, mix(vec2(0.5), hash2(floor(vPlace / 0.31) + vMoment.y * 37.0), 0.55), flash) * (0.42 + 0.95 * light);

    // Enamel, seen at night: deep colors, and whites that stay below the paper of the canvas.
    vec3 enamel = pow(paint, vec3(1.22)) * vec3(0.80, 0.74, 0.69);
    vec2 away = -shiningSlope(vPlace) + (hash2(square) - 0.5) * 0.2;
    enamel += (0.035 * exp(-dot(away, away) / 0.02) + 0.5 * flash + 0.25 * waveAt(vPlace)) * vec3(1.0, 0.85, 0.6) * smoothstep(0.02, 0.2, light);
    gl_FragColor = vec4(mix(enamel, gold, metal), picture.a * laid);
  }
`;

/** All the ornaments that one color brings, drawn at once. */
export class OrnamentSet implements SceneElement {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  readonly entrance: Entrance;
  private readonly presence: IUniform<number> = { value: 0 };
  private middle = new Vector3();

  constructor(
    picture: Texture,
    light: GoldLight,
    private readonly depth: number,
    seconds = 3.4,
  ) {
    this.entrance = new Entrance(seconds, "none");
    this.mesh = new Mesh(
      new BufferGeometry(),
      new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        defines: { LAYING_SHARE: LAYING_SHARE.toFixed(2) },
        uniforms: { ...light.uniforms, uOrnaments: { value: picture }, uPresence: this.presence },
        transparent: true,
        depthWrite: false,
      }),
    );
  }

  destination(): Vector3 {
    return this.middle.clone();
  }

  update(): void {
    this.presence.value = this.entrance.presence;
    this.mesh.visible = this.entrance.isVisible;
  }

  arrange(placed: readonly Placed[]): void {
    const data = { position: [] as number[], corner: [] as number[], uv: [] as number[], turn: [] as number[], moment: [] as number[] };
    const indices: number[] = [];
    placed.forEach(({ ornament, x, y, width, height, angle = 0, start, isMirrored, flutters, isRooted }, index) => {
      const { box, width: pixels, height: rows } = ATLAS[ornament];
      const [left, bottom, right, top] = box;
      // The picture has an empty border around the ornament.
      const full = [(width * (pixels + 2 * ATLAS_BORDER)) / pixels, ((height ?? (width * rows) / pixels) * (rows + 2 * ATLAS_BORDER)) / rows] as const;
      const radians = (angle * Math.PI) / 180;
      const when = start ?? (placed.length > 1 ? index / (placed.length - 1) : 0);
      const first = data.position.length / 3;
      for (const [across, up] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) {
        data.position.push(x, y, 0);
        data.corner.push(across, up);
        data.uv.push(across < 0 === Boolean(isMirrored) ? right : left, up < 0 ? bottom : top);
        data.turn.push(Math.cos(radians), Math.sin(radians), ...full);
        data.moment.push(when, index * 0.137 + 0.05, flutters ? 1 : isRooted ? -1 : 0);
      }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    });
    const geometry = new BufferGeometry();
    const sizes = { position: 3, corner: 2, uv: 2, turn: 4, moment: 3 } as const;
    for (const name of Object.keys(sizes) as (keyof typeof sizes)[]) geometry.setAttribute(name, new Float32BufferAttribute(data[name], sizes[name]));
    geometry.setIndex(indices);
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
    const main = placed[Math.floor(placed.length / 2)];
    if (main) this.middle = new Vector3(main.x, main.y, -this.depth);
  }
}
