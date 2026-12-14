import { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { Entrance } from "../../scene/entrance";
import type { SceneElement } from "../../scene/sceneModule";
import { createLineMesh, GAUZE_TILE, type FloatUniform, type InkUniforms } from "./inkLine";
import { fitPlace, type Fit } from "./sheetPlaces";
import type { Drawing } from "./drawing";
import type { WalkData } from "./walkData";

/** Seconds after the walker has lifted his hat. */
const STORY = { fillStart: 0.25, fillEnd: 2.1, liftOff: 3.1, free: 13 };
/** Once free it stays over the town, at the torn edge of the sheet or above it, and never comes back to the walker. Middle and reach of its way, from where it was drawn. */
const WANDER = {
  phone: { x: -0.35, y: 1.8, reachX: 0.6, reachY: 0.12 },
  short: { x: 0.15, y: 0.42, reachX: 0.3, reachY: 0.05 },
  wide: { x: 0.1, y: 2.2, reachX: 0.4, reachY: 0.14 },
} as const;
const WANDER_SPEED = 0.16;

const VERTEX_SHADER = /* glsl */ `
  uniform vec4 uDisc; // middle, half width, half height
  uniform vec4 uFloat;
  varying vec2 vDisc;
  varying vec2 vPlace;
  void main() {
    vDisc = position.xy * 2.2;
    vPlace = uDisc.xy + vDisc * uDisc.zw;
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
    vec3 color = mix(vec3(0.80, 0.235, 0.145), vec3(0.585, 0.115, 0.09), smoothstep(0.3, 1.0, radius + 0.5 * (cloud.b - 0.5)));
    // Two paler places, at the left and at the right, as on the balloon of the canvas.
    color = mix(color, vec3(0.92, 0.40, 0.21), 0.55 * exp(-pow((abs(vDisc.x) - 0.62) / 0.16, 2.0) - vDisc.y * vDisc.y * 3.0) * (0.5 + cloud.g));
    color *= 0.66 + 0.62 * gauze.r;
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
  readonly disc: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly float: FloatUniform = { value: [0, 0, 0, 0] };
  private readonly lines = new Map<Drawing, Mesh>();
  private data: WalkData | null = null;
  private center: [number, number] = [0, 0];
  /** The way is as high as the drawing around it. */
  private height = 1;
  private way: (typeof WANDER)[keyof typeof WANDER] = WANDER.phone;
  /** Seconds since the pen left the hat. */
  private age = 0;

  constructor(private readonly ink: InkUniforms) {
    this.disc = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: { uGauze: ink.uGauze, uFloat: this.float, uDisc: { value: [0, 0, 1, 1] }, uFilled: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.disc.frustumCulled = false;
  }

  /** The line of the balloon in this drawing. */
  lineOf(drawing: Drawing): Mesh {
    const line = this.lines.get(drawing) ?? createLineMesh(drawing.floatingPieces, this.ink, this.float);
    this.lines.set(drawing, line);
    return line;
  }

  /** How long the pen needs for the string and the circle. */
  private get lineSeconds(): number {
    return (this.data?.balloon.moment.at(-1) ?? 0) / 1000;
  }

  /** The painting is finished. */
  get isAsked(): boolean {
    return this.entrance.presence > 0;
  }

  get isLineClosed(): boolean {
    return this.age >= this.lineSeconds;
  }

  destination(): Vector3 {
    return new Vector3(this.center[0], this.center[1], 0);
  }

  layout({ data }: Drawing, fit: Fit): void {
    this.data = data;
    this.way = WANDER[fit.layout.name];
    this.center = fitPlace(fit, data.balloon.center);
    this.height = fit.layout.isStanding ? fit.sides[0] : fit.across;
    // Squeezed like the circle around it: the balloon is always above the canvas, or on its right.
    const [away, across] = [data.balloon.radius * fit.sides[0], data.balloon.radius * fit.across];
    this.disc.material.uniforms.uDisc!.value = fit.layout.isStanding ? [...this.center, across, away] : [...this.center, away, across];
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
    const { way } = this;
    const phase = time * WANDER_SPEED;
    this.float.value[0] = freedom * (way.x + way.reachX * Math.sin(phase));
    this.float.value[1] = freedom * (way.y + way.reachY * Math.sin(phase * 2.3 + 1)) * this.height;
    this.float.value[2] = freedom * (0.07 * Math.sin(time * 0.9) - 0.06 * Math.cos(phase));
    return Math.min(this.age, this.lineSeconds);
  }

  /** From 0 to 1: the gust that goes with the balloon. */
  get joy(): number {
    return smoothstep(STORY.liftOff, STORY.liftOff + 3, this.age - this.lineSeconds);
  }
}
