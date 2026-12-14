import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, Vector4, type IUniform, type Texture } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import { aspectOf } from "../../scene/cutout";
import { mix } from "../../scene/placement";
import type { SceneElement, SceneModule } from "../../scene/sceneModule";
import { BREATH_SHADER, type Breath } from "./breath";
import { LandPiece, type Box } from "./landPiece";
import { roomShare, sideShare } from "./landPlaces";

/** The two drawings of the body, in the units of the pipeline: the box of the picture, then the body that breathes. */
const BODY: Record<"tall" | "wide", { box: Box; body: Box }> = {
  tall: { box: [-7.85, -14.5, 15.9, 18.85], body: [1.2, -9.5, 8.5, 13.4] },
  wide: { box: [-15.85, -8.4, 31.7, 10.4], body: [0, -6, 12, 7.6] },
};
/** Drawn in front of every hill behind the canvas. */
const ORDER = { tall: -22, wide: -21, head: -20, canvasEdge: -1 };
const REACH = { tall: 0.02, wide: 0.032 };
/** Left edge, top edge and height of the head. On a phone its mane starts behind the canvas. */
const HEAD = { portrait: { left: -5.0, top: -1.5, height: 6.5 }, landscape: { left: -7.9, top: 1.5, height: 5.7 } };
/** From this share of the way between both layouts, the wide drawing takes over. */
const WIDE_FROM = 0.5;
const ARRIVAL_SECONDS = { mane: 4.5, head: 6 };
/** Share of the line from the withers to the nose that the mane alone covers. */
const MANE_END = 0.6;
/** Seconds of the last breath, when it lifts its head and lays it down again. */
const LIFT_SECONDS = 11;
const EDGE = { hem: 0.07, depth: 0.02 };

const HEAD_VERTEX = /* glsl */ `
  varying vec2 vPicture;
  varying vec2 vPlace;
  varying float vAlong;
  varying float vAir;
  uniform vec4 uBox;
  uniform vec4 uHostBody;
  uniform float uHostReach;
  uniform float uHostDelay;
  uniform vec3 uView;
  uniform float uLift;
  ${BREATH_SHADER}
  void main() {
    vPicture = uv;
    vec2 place = uBox.xy + uv * uBox.zw;
    // From the withers (0), over the mane, to the nose (1).
    vec2 fromMiddle = (uv - vec2(0.56, 0.52)) * uBox.zw;
    vAlong = (mod(degrees(atan(fromMiddle.y, fromMiddle.x)) - 40.0 + 360.0, 360.0)) / 250.0;
    // The neck bends: the head swings outward and up, the withers stay.
    float bend = smoothstep(0.15, 1.0, 1.0 - uv.y) * uLift;
    vec2 withers = uBox.xy + vec2(0.72, 0.86) * uBox.zw;
    vec2 arm = place - withers;
    float angle = -0.2 * bend;
    place = withers + vec2(arm.x * cos(angle) - arm.y * sin(angle), arm.x * sin(angle) + arm.y * cos(angle)) + vec2(0.0, 0.5 * bend);
    vAir = airAt(uHostDelay);
    place = breathe(place, uHostBody, 1.0, uHostReach, vAir);
    vPlace = place;
    gl_Position = projectionMatrix * viewMatrix * vec4(place.x * uView.y, uView.x + (place.y - uView.x) * uView.y, -uView.z, 1.0);
  }
`;

const HEAD_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  varying float vAlong;
  varying float vAir;
  uniform vec4 uBox;
  uniform sampler2D uPicture;
  uniform sampler2D uNoise;
  uniform float uMane;
  uniform float uHead;
  uniform float uAwake;
  void main() {
    vec4 picture = texture2D(uPicture, vPicture);
    vec2 fromMiddle = (vPicture - vec2(0.56, 0.52)) * uBox.zw;
    float along = mod(degrees(atan(fromMiddle.y, fromMiddle.x)) + 320.0, 360.0) / 250.0;
    float bristles = texture2D(uNoise, vec2(length(fromMiddle) * 0.35, along * 0.5)).r - 0.5;
    float reached = max(uMane * ${MANE_END.toFixed(2)}, uHead * 1.5) * 1.12;
    float painted = smoothstep(0.0, 0.12, reached - min(along, 1.15) - 0.16 * bristles) * step(0.001, uMane + uHead);
    // The light side of the neck is the flank itself: no border there.
    float neck = smoothstep(1.0, 0.8, vPicture.x + 0.12 * bristles) + smoothstep(0.4, 0.3, vPicture.y) + smoothstep(0.84, 0.9, vPicture.y);
    float alpha = picture.a * painted * min(neck, 1.0);
    if (alpha < 0.004) discard;
    vec3 color = picture.rgb;
    float gray = dot(color, vec3(0.3, 0.55, 0.15));
    vec2 past = max(abs(vPlace - vec2(0.06, -0.16)) - vec2(4.95, 2.8), 0.0);
    color = mix(color, color * vec3(0.3, 0.3, 0.48), 0.85 * exp(-2.6 * length(past)));
    gl_FragColor = vec4(mix(vec3(gray), color, mix(0.8, 1.0, uAwake)) * mix(0.9, 1.0, uAwake) * (0.97 + 0.09 * vAir), alpha);
  }
`;

const EDGE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  uniform sampler2D uNoise;
  void main() {
    float weave = texture2D(uNoise, vPicture * vec2(7.0, 4.0)).r;
    gl_FragColor = vec4(vec3(0.74, 0.65, 0.53) * (0.84 + 0.2 * weave), 1.0);
  }
`;

/** The long blue hill that carries the canvas. It is there from the start; only the last color tells what it is. */
export class GreatHorse implements SceneModule {
  readonly objects: Mesh[];
  readonly elements: Record<"mane" | "horse", SceneElement>;
  /** One deep breath of the whole country, while the horse turns over in its sleep. */
  readonly awakening: SceneElement;
  private readonly bodies: Record<"tall" | "wide", LandPiece>;
  private readonly head: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly headAspect: number;
  private readonly box: IUniform<Vector4> = { value: new Vector4() };
  private readonly view: IUniform<Vector3> = { value: new Vector3() };
  private readonly places = { mane: new Vector3(), head: new Vector3() };
  private isWide = false;

  constructor(
    pictures: { tall: Texture; wide: Texture; head: Texture },
    noise: Texture,
    private readonly breath: Breath,
    paintingHeight: number,
  ) {
    const body = (kind: "tall" | "wide"): LandPiece =>
      // No crest: cream on this blue turns gray, and the horse is the one thing that needs no morning.
      new LandPiece(pictures[kind], noise, breath, { depth: 0.4, order: ORDER[kind], reach: REACH[kind], margin: 0, isShaded: true });
    this.bodies = { tall: body("tall"), wide: body("wide") };
    for (const piece of Object.values(this.bodies)) piece.entrance.show(true);
    this.headAspect = aspectOf(pictures.head);
    const material = new ShaderMaterial({
      vertexShader: HEAD_VERTEX,
      fragmentShader: HEAD_FRAGMENT,
      uniforms: {
        ...breath.uniforms,
        ...this.bodies.tall.ground,
        uPicture: { value: pictures.head },
        uNoise: { value: noise },
        uBox: this.box,
        uView: this.view,
        uMane: { value: 0 },
        uHead: { value: 0 },
        uLift: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
    });
    this.head = new Mesh(new PlaneGeometry(1, 1, 16, 24), material);
    this.head.frustumCulled = false;
    this.head.renderOrder = ORDER.head;
    const edge = new Mesh(
      new PlaneGeometry(PAINTING_WIDTH + 2 * EDGE.hem, paintingHeight + 2 * EDGE.hem),
      new ShaderMaterial({
        vertexShader: "varying vec2 vPicture; void main() { vPicture = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: EDGE_FRAGMENT,
        uniforms: { uNoise: { value: noise } },
        transparent: true,
        depthWrite: false,
      }),
    );
    edge.position.z = -EDGE.depth;
    edge.renderOrder = ORDER.canvasEdge;
    this.objects = [this.bodies.tall.mesh, this.bodies.wide.mesh, this.head, edge];
    this.elements = {
      mane: { entrance: new Entrance(ARRIVAL_SECONDS.mane, "sine.inOut"), destination: () => this.places.mane },
      horse: { entrance: new Entrance(ARRIVAL_SECONDS.head, "sine.inOut"), destination: () => this.places.head },
    };
    this.awakening = { entrance: new Entrance(LIFT_SECONDS, "none"), destination: () => this.places.head };
  }

  layout(home: HomeView): void {
    const share = sideShare(home);
    this.isWide = share > WIDE_FROM;
    for (const kind of ["tall", "wide"] as const) this.bodies[kind].placeBox(home, BODY[kind].box, BODY[kind].body);
    Object.assign(this.head.material.uniforms, this.bodies[this.isWide ? "wide" : "tall"].ground);
    const fit = mix(roomShare(home, false), 1, share);
    const height = mix(HEAD.portrait.height, HEAD.landscape.height, share) * fit;
    const width = height * this.headAspect;
    // Beside the canvas, it keeps to the edge of the screen when there is less room, but never leaves it.
    const left = mix(HEAD.portrait.left, Math.max(HEAD.landscape.left, -home.width / 2 - 0.5), share);
    const top = mix(HEAD.portrait.top, HEAD.landscape.top, share);
    this.box.value.set(left, top - height, width, height);
    this.view.value.copy((this.bodies.tall.mesh.material.uniforms.uView as IUniform<Vector3>).value);
    this.places.mane.set(left + width * 0.2, top - height * 0.5, 0);
    this.places.head.set(left + width * 0.6, top - height * 0.85, 0);
  }

  update(): void {
    for (const piece of Object.values(this.bodies)) piece.update();
    this.bodies.tall.mesh.visible = !this.isWide;
    this.bodies.wide.mesh.visible = this.isWide;
    const { uMane, uHead, uLift } = this.head.material.uniforms;
    uMane!.value = this.elements.mane.entrance.presence;
    uHead!.value = this.elements.horse.entrance.presence;
    this.head.visible = this.elements.mane.entrance.isVisible || this.elements.horse.entrance.isVisible;
    const turn = this.awakening.entrance.presence;
    this.breath.uniforms.uAwake.value = smoothstep(0, 0.3, turn);
    const lift = smoothstep(0.08, 0.4, turn) * (1 - smoothstep(0.58, 0.97, turn));
    uLift!.value = lift;
    this.breath.uniforms.uDeep.value = lift * 0.9;
  }
}

function smoothstep(start: number, end: number, value: number): number {
  const share = Math.min(Math.max((value - start) / (end - start), 0), 1);
  return share * share * (3 - 2 * share);
}
