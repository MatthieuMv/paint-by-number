import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Object3D } from "three";
import { Entrance } from "../../scene/entrance";
import type { SceneElement } from "../../scene/sceneModule";
import { createLineMesh, GAUZE_TILE, type FloatUniform, type InkUniforms } from "./inkLine";
import { fitPlace, type Fit } from "./sheetPlaces";
import { piecesOf, type LinePiece, type WalkData } from "./walkData";

/** Seconds after the walker has lifted his hat. */
const STORY = { fillStart: 0.25, fillEnd: 2.1, liftOff: 3.1, free: 16 };
/** Once free it wanders over the town, and never over the canvas. Middle and reach of its way, from where it was drawn. */
const WANDER = {
  phone: { x: 0.5, y: 0.15, reachX: 2.7, reachY: 0.42 },
  wide: { x: 0.2, y: 0.1, reachX: 2.3, reachY: 0.5 },
} as const;
const WANDER_SPEED = 0.085;

const VERTEX_SHADER = /* glsl */ `
  uniform vec4 uDisc; // middle, radius
  uniform vec4 uFloat;
  varying vec2 vDisc;
  varying vec2 vPlace;
  void main() {
    vDisc = position.xy * 2.2;
    vPlace = uDisc.xy + vDisc * uDisc.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vPlace + uFloat.xy, 0.0, 1.0);
  }
`;

/** The red of the canvas: thick in the middle, dry near the line, with the gauze under it. */
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D uGauze;
  uniform float uFilled;
  varying vec2 vDisc;
  varying vec2 vPlace;
  void main() {
    vec3 gauze = texture2D(uGauze, vPlace / ${GAUZE_TILE.toFixed(1)}).rgb;
    vec3 cloud = texture2D(uGauze, vPlace / ${(GAUZE_TILE * 5).toFixed(1)} + 0.4).rgb;
    float radius = length(vDisc) + (cloud.b - 0.5) * 0.035;
    float front = uFilled * 2.35 - length(vDisc - vec2(-0.45, -0.95)) + (cloud.g - 0.5) * 0.22;
    float cover = (1.0 - smoothstep(0.955, 0.99, radius)) * smoothstep(0.0, 0.06, front);
    vec3 color = mix(vec3(0.845, 0.255, 0.15), vec3(0.655, 0.125, 0.095), smoothstep(0.25, 1.0, radius + 0.22 * (cloud.b - 0.5)));
    color = mix(color, vec3(0.93, 0.42, 0.22), 0.4 * smoothstep(0.35, 0.0, abs(length(vDisc - vec2(-0.2, 0.22)) - 0.28)) * cloud.g);
    color *= 0.8 + 0.4 * gauze.r;
    color *= 1.0 - 0.3 * exp(-pow((radius - 0.95) / 0.05, 2.0)) - 0.25 * exp(-front * front * 90.0) * step(uFilled, 0.999);
    float dry = smoothstep(gauze.g * 0.3 - 0.1, gauze.g * 0.3 + 0.1, 1.0 - 0.55 * smoothstep(0.7, 1.0, radius));
    gl_FragColor = vec4(color, cover * mix(0.8, 0.97, dry));
  }
`;

function smoothstep(start: number, end: number, value: number): number {
  const share = Math.min(Math.max((value - start) / (end - start), 0), 1);
  return share * share * (3 - 2 * share);
}

class FinaleEntrance extends Entrance {
  mustJump = false;

  constructor() {
    super(0);
  }

  override show(isShown: boolean): void {
    this.presence = isShown ? 1 : 0;
    this.mustJump = true;
  }

  override play(): void {
    // Anything above zero: the balloon goes on by itself, at its own pace.
    this.presence = 0.01;
  }
}

/** The last thing that the line draws, the only red outside the canvas, and the only thing that leaves the paper. */
export class RedBalloon implements SceneElement {
  readonly entrance = new FinaleEntrance();
  readonly objects: Object3D[] = [];
  private readonly float: FloatUniform = { value: [0, 0, 0, 0] };
  private readonly disc: Mesh<PlaneGeometry, ShaderMaterial>;
  private lines: { data: WalkData; mesh: ReturnType<typeof createLineMesh> }[] = [];
  private data: WalkData;
  private center: [number, number] = [0, 0];
  private isWide = false;
  /** Seconds since the pen left the hat. */
  private age = 0;

  constructor(walks: readonly WalkData[], ink: InkUniforms) {
    this.data = walks[0]!;
    this.disc = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: { uGauze: ink.uGauze, uFloat: this.float, uDisc: { value: [0, 0, 1, 0] }, uFilled: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.disc.frustumCulled = false;
    this.lines = walks.map((data) => ({ data, mesh: createLineMesh(floatingPieces(data), ink, this.float) }));
    this.objects.push(this.disc, ...this.lines.map(({ mesh }) => mesh));
  }

  /** How long the pen needs for the string and the circle. */
  private get lineSeconds(): number {
    return this.data.balloon.moment.at(-1)! / 1000;
  }

  get isLineClosed(): boolean {
    return this.age >= this.lineSeconds;
  }

  destination(): Vector3 {
    return new Vector3(this.center[0], this.center[1], 0);
  }

  layout(data: WalkData, fit: Fit): void {
    this.data = data;
    this.isWide = !fit.layout.isStanding;
    for (const line of this.lines) line.mesh.visible = line.data === data;
    this.center = fitPlace(fit, data.balloon.center);
    this.disc.material.uniforms.uDisc!.value = [...this.center, data.balloon.radius * Math.min(...fit.sides, fit.across), 0];
    this.float.value[3] = this.center[1];
  }

  /** Gives the seconds drawn after the end of the walk. */
  update(elapsed: number, time: number, isWalkComplete: boolean): number {
    if (this.entrance.mustJump) {
      this.entrance.mustJump = false;
      this.age = this.entrance.presence > 0 ? this.lineSeconds + STORY.free : 0;
    } else if (this.entrance.presence > 0 && isWalkComplete) this.age += elapsed;
    const afterLine = this.age - this.lineSeconds;
    const { uniforms } = this.disc.material;
    uniforms.uFilled!.value = smoothstep(STORY.fillStart, STORY.fillEnd, afterLine);
    this.disc.visible = afterLine > STORY.fillStart;
    const freedom = smoothstep(STORY.liftOff, STORY.free, afterLine);
    const way = WANDER[this.isWide ? "wide" : "phone"];
    const phase = time * WANDER_SPEED;
    this.float.value[0] = freedom * (way.x + way.reachX * Math.sin(phase));
    this.float.value[1] = freedom * (way.y + way.reachY * Math.sin(phase * 2.3 + 1)) + 0.55 * freedom * (1 - freedom) * 2;
    this.float.value[2] = freedom * (0.07 * Math.sin(time * 0.9) - 0.06 * Math.cos(phase));
    return Math.min(this.age, this.lineSeconds);
  }

  /** From 0 to 1: the gust that goes with the balloon. */
  get joy(): number {
    return smoothstep(STORY.liftOff, STORY.liftOff + 3, this.age - this.lineSeconds);
  }
}

/** The hat, drawn with the walker, then the string and the circle, drawn after everything else. */
function floatingPieces(data: WalkData): LinePiece[] {
  const end = data.ends.at(-1)! / 1000;
  const still = { figure: 0, firmness: [0, 0] as [number, number] };
  const hat = piecesOf(data, data.floatsFrom).map((piece) => ({ ...piece, ...still }));
  const balloon = piecesOf(data.balloon).map((piece) => ({ ...piece, ...still, moments: [piece.moments[0] + end, piece.moments[1] + end] as [number, number] }));
  return [...hat, ...balloon];
}
