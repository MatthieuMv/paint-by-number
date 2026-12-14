import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { Projection } from "./projection";
import type { RoomLight } from "./roomLight";
import { RoomPiece } from "./roomPiece";

/** Just in front of the wall. Far enough apart for the order of drawing. */
const DEPTH = { barge: 1.56, women: 1.54, swifts: 1.5 };
/** Compared to the light of the wall around them. */
const BRIGHTNESS = 0.66;
/** In shares of the View of Delft. The barge passes along the near bank, where Vermeer moored it. */
const BARGE = { width: 0.2, water: 0.878, start: -0.14, end: 1.16, period: 210, firstShare: 0.53 };
const WOMEN = { width: 0.045, across: 0.29, ground: 0.914 };
const SWIFTS = { count: 7, across: 0.56, down: 0.5, reach: { x: 0.3, y: 0.045 }, size: 0.0088 };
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
    gl_FragColor = vec4(0.10, 0.10, 0.12, 0.72 * smoothstep(0.0, 1.0, uPresence) * (1.0 - smoothstep(0.1, 0.6, uDay)));
  }
`;

/** The life of the town on the wall, upside down like everything outside: a barge, two women who talk, swifts. */
export class OutsideLife implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<"barge" | "women" | "swifts", SceneElement>;
  private readonly barge: RoomPiece;
  private readonly women: RoomPiece;
  private readonly swifts: Mesh<BufferGeometry, ShaderMaterial>;
  private home: HomeView | null = null;
  private bargeAcross: number = BARGE.start;

  constructor(
    pictures: { barge: Texture; women: Texture },
    private readonly light: RoomLight,
    private readonly projection: Projection,
  ) {
    this.barge = new RoomPiece(pictures.barge, light, { depth: DEPTH.barge, projected: BRIGHTNESS });
    this.women = new RoomPiece(pictures.women, light, { depth: DEPTH.women, projected: BRIGHTNESS });
    this.swifts = this.createSwifts();
    this.objects = [this.barge.mesh, this.women.mesh, this.swifts];
    const placeOf = (across: number, down: number, depth: number): Vector3 => {
      const { x, y } = projection.placeOf(across, down);
      return new Vector3(x, y, -depth);
    };
    this.elements = {
      barge: { entrance: new Entrance(3.2, "power1.inOut"), destination: () => placeOf(this.bargeAcross, BARGE.water - 0.02, DEPTH.barge) },
      women: { entrance: new Entrance(2.6, "power1.inOut"), destination: () => placeOf(WOMEN.across, WOMEN.ground - 0.03, DEPTH.women) },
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
    const women = projection.placeOf(WOMEN.across, WOMEN.ground);
    this.women.place(home, { ...women, width: WOMEN.width * projection.width }, true);
    const sky = projection.placeOf(SWIFTS.across, SWIFTS.down);
    const scale = scaleAtDepth(home, DEPTH.swifts);
    const { uArea, uSize } = this.swifts.material.uniforms;
    uArea!.value = [sky.x * scale, heightAtDepth(home, DEPTH.swifts, sky.y), SWIFTS.reach.x * projection.width * scale, SWIFTS.reach.y * projection.height * scale];
    uSize!.value = SWIFTS.size * projection.width * scale;
  }

  update({ time }: SceneMoment): void {
    const { barge, women, swifts } = this.elements;
    this.women.show(women.entrance.presence);
    this.swifts.visible = swifts.entrance.isVisible;
    this.swifts.material.uniforms.uPresence!.value = swifts.entrance.presence;
    this.barge.show(barge.entrance.presence);
    if (!this.home) return;
    const share = (BARGE.firstShare + time / BARGE.period) % 1;
    this.bargeAcross = BARGE.start + (BARGE.end - BARGE.start) * share;
    const place = this.projection.placeOf(this.bargeAcross, BARGE.water);
    this.barge.place(this.home, { ...place, width: BARGE.width * this.projection.width }, true);
  }
}
