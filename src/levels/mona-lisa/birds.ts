import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { MARGIN, type Drawing } from "./drawing";
import type { Frame, Spots } from "./frame";
import { RED_PAPER, type RedPaper } from "./redPaper";

const COUNT = 7;
/** Pictures of one bird, side by side: perched, then one beat of its wings. */
const FRAMES = 5;
const FLIGHT_SECONDS = 9;
/** They leave one after the other: the last one starts after this share of the flight. */
const WAITING = 0.42;
const BEATS_PER_SECOND = 2.6;
/** Finches beat their wings, then glide for a moment. */
const GLIDE = { seconds: 2.7, share: 0.35, frame: 2 };
/** Width of one picture as a share of the cage, and how small a bird becomes over the mountains. */
const SIZE = { perched: 0.23, flying: 0.52, far: 0.7 };
const ROUND_SECONDS = 34;

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 aPlace;
  attribute float aFar;
  varying vec2 vPicture;
  varying vec2 vPlace;
  varying float vFar;
  void main() {
    vPicture = uv;
    vPlace = aPlace;
    vFar = aFar;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  varying float vFar;
  uniform sampler2D uPicture;
  uniform vec3 uInk;
  uniform float uPresence;
  ${RED_PAPER}
  void main() {
    vec4 chalk = texture2D(uPicture, vec2(vPicture.x, 0.5 + vPicture.y * 0.5));
    vec4 glaze = texture2D(uPicture, vec2(vPicture.x, vPicture.y * 0.5));
    float stroke = max(1.0 - chalk.r * 2.0, 0.0) * 0.9;
    float alpha = (chalk.a + (1.0 - chalk.a) * stroke) * uPresence;
    if (alpha < 0.004) discard;
    vec3 far = uAirColor * 0.5;
    vec3 color = mix(mix(glaze.rgb, uInk, stroke), far, vFar);
    gl_FragColor = vec4(color * (1.0 + grainAt(vPlace) * 0.5), alpha);
  }
`;

interface Place {
  x: number;
  y: number;
}

/** He bought caged birds at the market to set them free, says Vasari. */
export class Birds implements SceneModule {
  readonly objects: Object3D[];
  readonly freedom: SceneElement;
  private readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly target = new Vector3();
  private home: HomeView | null = null;
  /** Their places in the cage are written. */
  private isPerched = false;
  private sky: Place & { width: number } = { x: 0, y: 0, width: 1 };

  constructor(
    private readonly picture: Texture,
    paper: RedPaper,
    private readonly cage: Drawing,
    private readonly depth: number,
    /** Where they circle in the end: the middle and the width of their round. */
    private readonly round: Spots,
    private readonly frame: () => Frame,
  ) {
    const geometry = new BufferGeometry();
    for (const [name, size] of Object.entries({ position: 3, uv: 2, aPlace: 2, aFar: 1 })) {
      geometry.setAttribute(name, new BufferAttribute(new Float32Array(COUNT * 4 * size), size));
    }
    geometry.setIndex(Array.from({ length: COUNT }, (_, bird) => [0, 1, 2, 1, 3, 2].map((corner) => bird * 4 + corner)).flat());
    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: { ...paper.uniforms, uPicture: { value: picture }, uPresence: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: 2,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -depth;
    drawInDepthOrder(this.mesh);
    this.objects = [this.mesh];
    this.freedom = { entrance: new Entrance(FLIGHT_SECONDS, "none"), destination: () => this.target };
  }

  layout(home: HomeView): void {
    this.home = home;
    this.isPerched = false;
    this.sky = this.frame().place(this.round);
    this.target.set(this.sky.x * scaleAtDepth(home, this.depth), heightAtDepth(home, this.depth, this.sky.y), -this.depth);
  }

  update({ time }: SceneMoment): void {
    const cage = this.cage.entrance.presence;
    this.mesh.material.uniforms.uPresence!.value = Math.min(cage * 1.6, 1);
    this.mesh.visible = cage > 0;
    if (!this.home || cage === 0) return;
    // They sit still until the cage is open.
    const isFree = this.freedom.entrance.presence > 0;
    if (!isFree && this.isPerched) return;
    this.isPerched = !isFree;
    const { geometry } = this.mesh;
    const write = (name: string): BufferAttribute => geometry.getAttribute(name) as BufferAttribute;
    const scale = scaleAtDepth(this.home, this.depth);
    const frameWidth = (1 / FRAMES) * (1 - (2 * MARGIN) / (1 + 2 * MARGIN));
    const firstFrame = MARGIN / (1 + 2 * MARGIN);
    const { image } = this.picture as Texture<{ width: number; height: number }>;
    const heightShare = (image.width * frameWidth) / (image.height / 2);

    for (let bird = 0; bird < COUNT; bird++) {
      const perch = this.perchOf(bird);
      const start = (bird / (COUNT - 1)) * WAITING;
      const share = Math.min(Math.max((this.freedom.entrance.presence - start) / (1 - WAITING), 0), 1);
      const flying = share > 0;
      const here = this.placeOf(bird, perch, share, time);
      const soon = this.placeOf(bird, perch, share + (share < 1 ? 0.01 : 0), time + 0.1);
      const isFacingRight = flying ? soon.x > here.x : bird % 3 === 1;
      const beat = time * BEATS_PER_SECOND + bird * 0.37;
      const isGliding = share >= 1 && ((time + bird * 1.3) % GLIDE.seconds) / GLIDE.seconds < GLIDE.share;
      const frame = flying ? (isGliding ? GLIDE.frame : 1 + (Math.floor(beat * 4) % 4)) : 0;
      const far = Math.min(share * 1.15, 1);
      const width = this.cage.spot.width * (flying ? SIZE.flying * mix(1, SIZE.far, far) : SIZE.perched);
      for (let corner = 0; corner < 4; corner++) {
        const [right, up] = [corner % 2, corner >> 1];
        const vertex = bird * 4 + corner;
        const x = here.x + (right - 0.5) * width;
        const y = here.y + (up - 0.5) * width;
        write("position").setXYZ(vertex, x * scale, heightAtDepth(this.home, this.depth, y), 0);
        write("aPlace").setXY(vertex, x, y);
        write("uv").setXY(vertex, firstFrame + (frame + (isFacingRight ? 1 - right : right)) * frameWidth, 0.5 + (up - 0.5) * heightShare);
        write("aFar").setX(vertex, far * 0.75);
      }
    }
    for (const attribute of Object.values(geometry.attributes)) (attribute as BufferAttribute).needsUpdate = true;
  }

  /** On the two bars of the cage. */
  private perchOf(bird: number): Place {
    const upper = bird < 3;
    const across = upper ? 0.36 + bird * 0.14 : 0.29 + (bird - 3) * 0.14;
    return this.cage.pointAt(across, upper ? 0.48 : 0.69);
  }

  private placeOf(bird: number, perch: Place, share: number, time: number): Place {
    if (share <= 0) return perch;
    const angle = (time / ROUND_SECONDS) * 2 * Math.PI + bird * 0.42 + Math.sin(bird * 7) * 0.2;
    const radius = this.sky.width * (0.4 + 0.1 * Math.sin(bird * 5));
    const high = {
      x: this.sky.x + Math.cos(angle) * radius,
      y: this.sky.y + Math.sin(angle) * radius * 0.2 + Math.sin(time * 0.9 + bird * 2) * radius * 0.03,
    };
    const eased = share * share * (3 - 2 * share);
    // They go up first, then away.
    const lift = Math.sin(Math.min(share * 1.15, 1) * Math.PI) * this.cage.spot.width * (0.5 + 0.12 * (bird % 3));
    return { x: mix(perch.x, high.x, eased), y: mix(perch.y, high.y, eased) + lift };
  }
}
