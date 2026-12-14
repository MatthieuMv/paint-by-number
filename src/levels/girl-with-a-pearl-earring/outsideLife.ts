import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import { drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { Projection } from "./projection";
import type { RoomLight } from "./roomLight";
import { RoomPiece } from "./roomPiece";
import { sideShare } from "./roomPlaces";

/** Just in front of the wall. Far enough apart for the order of drawing. */
const DEPTH = { boat: 1.57, mill: 1.55, sails: 1.53, swifts: 1.5 };
/** Compared to the light of the wall around them. */
const BRIGHTNESS = 0.66;
/** In shares of the View of Delft. The boat sails up the river, along the far quay. */
const BOAT = { width: 0.13, water: 0.822, speed: 0.0061 };
/** Where its journey begins: on a phone, at this share of the wall above the canvas. On a wide screen, beside the canvas, on the side of the window. */
const BOAT_START = { portraitShare: 0.6, besideCanvas: 0.4 };
/** Part of the picture of the boat that is under the line of the water: its reflection. */
const BOAT_REFLECTION = 0.2;
/** A mill on the ramparts, behind the roofs. Same values as in the pipeline, which cuts the roofs out of it. */
const MILL = { width: 0.06, across: 0.272, ground: 0.632, hub: 0.535, sails: 0.084 };
/** Radians per second: a light wind. */
const MILL_SPEED = 0.42;
/** They fly between the tips of the towers and the top of the canvas. */
const SWIFTS = { count: 5, across: 0.54, down: 0.508, reach: { x: 0.3, y: 0.03 }, size: 0.022 };
/** A swift is a sickle: long narrow wings that bend backwards, in triangles of points along the flight and across it. */
const WING: readonly (readonly [number, number])[] = [
  [0.13, 0], [-0.1, 0], [0.16, 0.42],
  [-0.1, 0], [0.16, 0.42], [0.0, 0.44],
  [0.16, 0.42], [0.0, 0.44], [-0.3, 1.1],
]; // prettier-ignore
const BODY: readonly (readonly [number, number])[] = [
  [0.34, 0], [0, 0.075], [0, -0.075],
  [0, 0.075], [0, -0.075], [-0.5, 0.07],
  [0, 0.075], [0, -0.075], [-0.5, -0.07],
]; // prettier-ignore

const SWIFT_VERTEX = /* glsl */ `
  attribute vec3 bird;
  uniform float uTime;
  uniform vec4 uArea;
  uniform float uSize;
  void main() {
    float index = bird.x;
    float turn = uTime * (0.045 + 0.011 * fract(index * 0.37)) + index * 2.4;
    vec2 center = vec2(sin(turn) + 0.22 * sin(turn * 2.3 + index), cos(turn * 1.3 + index * 1.7));
    vec2 heading = normalize(vec2(cos(turn) * uArea.z, -sin(turn * 1.3 + index * 1.7) * uArea.w * 1.3) + 0.0001);
    // Swifts glide, then beat their wings for a moment.
    float beating = smoothstep(0.1, 0.5, sin(uTime * 0.7 + index * 3.1));
    float flap = 0.72 + 0.28 * sin(uTime * 15.0 + index * 5.0) * beating;
    vec2 body = vec2(bird.y, bird.z * flap) * uSize * (0.75 + 0.5 * fract(index * 0.61));
    vec2 place = uArea.xy + center * uArea.zw + heading * body.x + vec2(-heading.y, heading.x) * body.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0, 1.0);
  }
`;

const SWIFT_FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform float uPresence;
  uniform float uDay;
  void main() {
    gl_FragColor = vec4(0.10, 0.10, 0.12, 0.8 * smoothstep(0.0, 1.0, uPresence) * (1.0 - smoothstep(0.1, 0.6, uDay)));
  }
`;

/** The life of the town on the wall, upside down like everything outside: a boat under sail, a mill that turns, swifts. */
export class OutsideLife implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<"boat" | "mill" | "swifts", SceneElement>;
  private readonly boat: RoomPiece;
  private readonly mill: RoomPiece;
  private readonly sails: RoomPiece;
  private readonly swifts: Mesh<BufferGeometry, ShaderMaterial>;
  private home: HomeView | null = null;
  private boatX = 0;
  /** From the right edge of the wall, where it comes in, to its left corner. */
  private journey = { right: 1, length: 1, start: 0 };
  /** The boat leaves when it is earned, so it is always seen then. */
  private departure: number | null = null;

  constructor(
    pictures: { boat: Texture; mill: Texture; "mill-sails": Texture },
    private readonly light: RoomLight,
    private readonly projection: Projection,
  ) {
    this.boat = new RoomPiece(pictures.boat, light, { depth: DEPTH.boat, projected: BRIGHTNESS });
    this.mill = new RoomPiece(pictures.mill, light, { depth: DEPTH.mill, projected: BRIGHTNESS });
    this.sails = new RoomPiece(pictures["mill-sails"], light, { depth: DEPTH.sails, projected: BRIGHTNESS, isCentered: true });
    this.swifts = this.createSwifts();
    this.objects = [this.boat.mesh, this.mill.mesh, this.sails.mesh, this.swifts];
    const placeOf = (across: number, down: number, depth: number): Vector3 => {
      const { x, y } = projection.placeOf(across, down);
      return new Vector3(x, y, -depth);
    };
    this.elements = {
      boat: { entrance: new Entrance(3.2, "power1.inOut"), destination: () => placeOf(0.5, BOAT.water - 0.05, DEPTH.boat).setX(this.boatX) },
      mill: { entrance: new Entrance(2.6, "power1.inOut"), destination: () => placeOf(MILL.across, MILL.hub, DEPTH.mill) },
      swifts: { entrance: new Entrance(3, "sine.inOut"), destination: () => placeOf(SWIFTS.across, SWIFTS.down, DEPTH.swifts) },
    };
  }

  private createSwifts(): Mesh<BufferGeometry, ShaderMaterial> {
    const bird = [...WING, ...WING.map(([along, out]) => [along, -out] as const), ...BODY];
    const corners = Array.from({ length: SWIFTS.count }, (_, index) => bird.map(([along, out]) => [index + 1, along, out])).flat(2);
    const geometry = new BufferGeometry();
    geometry.setAttribute("bird", new BufferAttribute(new Float32Array(corners), 3));
    // Three.js reads the number of corners to draw from here.
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(corners.length), 3));
    const material = new ShaderMaterial({
      vertexShader: SWIFT_VERTEX,
      fragmentShader: SWIFT_FRAGMENT,
      uniforms: { uTime: this.light.uniforms.uTime, uDay: this.light.uniforms.uDay, uPresence: { value: 0 }, uArea: { value: [0, 0, 1, 1] }, uSize: { value: 1 } },
      transparent: true,
      depthWrite: false,
      side: 2,
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.position.z = -DEPTH.swifts;
    drawInDepthOrder(mesh);
    return mesh;
  }

  layout(home: HomeView): void {
    this.home = home;
    const { projection } = this;
    const boatWidth = BOAT.width * projection.width;
    this.layoutJourney(home, boatWidth);
    // Everything is upside down here: the foot is the highest point.
    this.boat.place(home, { x: 0, y: projection.placeOf(0, BOAT.water).y + this.boat.footBelow(boatWidth, 1 - BOAT_REFLECTION), width: boatWidth }, true);
    this.mill.place(home, { ...projection.placeOf(MILL.across, MILL.ground), width: MILL.width * projection.width }, true);
    this.sails.place(home, { ...projection.placeOf(MILL.across, MILL.hub), width: MILL.sails * projection.width }, true);
    const sky = projection.placeOf(SWIFTS.across, SWIFTS.down);
    const scale = scaleAtDepth(home, DEPTH.swifts);
    const { uArea, uSize } = this.swifts.material.uniforms;
    uArea!.value = [sky.x * scale, heightAtDepth(home, DEPTH.swifts, sky.y), SWIFTS.reach.x * projection.width * scale, SWIFTS.reach.y * projection.height * scale];
    uSize!.value = SWIFTS.size * projection.width * scale;
  }

  private layoutJourney(home: HomeView, boatWidth: number): void {
    const corner = this.light.uniforms.uCorner.value;
    const right = home.width / 2 + boatWidth;
    const aboveCanvas = mix(corner, home.width / 2, BOAT_START.portraitShare);
    const besideCanvas = -(PAINTING_WIDTH / 2 + boatWidth / 2 + BOAT_START.besideCanvas);
    this.journey = { right, length: right - corner + boatWidth, start: right - mix(aboveCanvas, besideCanvas, sideShare(home)) };
  }

  update({ time }: SceneMoment): void {
    const { boat, mill, swifts } = this.elements;
    this.mill.show(mill.entrance.presence);
    this.sails.show(mill.entrance.presence);
    this.sails.spin(time * MILL_SPEED);
    this.swifts.visible = swifts.entrance.isVisible;
    this.swifts.material.uniforms.uPresence!.value = swifts.entrance.presence;
    this.boat.show(boat.entrance.presence);
    if (!this.home) return;
    if (!boat.entrance.isVisible) this.departure = null;
    else this.departure ??= time;
    const { right, length, start } = this.journey;
    const traveled = start + (time - (this.departure ?? time)) * BOAT.speed * this.projection.width;
    this.boatX = right - (((traveled % length) + length) % length);
    this.boat.slide(this.home, this.boatX);
  }
}
