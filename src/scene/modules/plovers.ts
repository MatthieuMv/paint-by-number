import { InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, type Texture } from "three";
import { createRandom } from "../../painting/noiseTexture";
import type { HomeView } from "../cameraRig";
import { drawInDepthOrder } from "../cutout";
import { Entrance } from "../entrance";
import { heightAtDepth, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";
import { heightAround, sizeAround, type ByScreen } from "../sheetSurroundings";

const COUNT = 16;
const FLOCKS = 2;
/** Share of the crossing between the first and the last bird of a flock. */
const FLOCK_LENGTH = 0.17;
const SEED = 1831;
/** Over the bay: in front of the mountain and the shore, behind the ships, the sheet and everything near the player. */
const DEPTH = 50;
/** Seconds to cross the whole view. */
const CROSSING = 30;
const MARGIN = 1;

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 birdNature;
  uniform float uFlown;
  uniform vec2 uStart;
  uniform vec2 uReach;
  uniform float uSize;
  varying vec2 vCoordinate;

  void main() {
    // birdNature: place in the flock, height, size, rhythm of the wings.
    float flown = uFlown - birdNature.x;
    float journey = fract(flown);
    float height = (birdNature.y - 0.5) * 0.9 + 0.35 * sin(journey * 3.1416) + 0.12 * sin(journey * 21.0 + birdNature.y * 9.0);
    // Two carved wing positions, changed by hand: nothing in between.
    float beat = step(0.5, fract(uFlown * mix(46.0, 70.0, birdNature.w) + birdNature.x * 7.0));
    vCoordinate = vec2((uv.x + beat) * 0.5, uv.y);
    // Nobody appears in the middle of the sky: each bird starts from outside the view.
    float size = uSize * birdNature.z * step(0.0, flown);
    vec2 place = uStart + vec2(journey, height) * uReach + position.xy * size;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vCoordinate;
  uniform sampler2D uPicture;
  void main() {
    vec4 picture = texture2D(uPicture, vCoordinate);
    if (picture.a < 0.01) discard;
    gl_FragColor = picture;
  }
`;

export interface PloverSky {
  /** Middle of the flock, above the middle of the canvas, and how far it spreads up and down, in painting units. */
  height: ByScreen;
  spread: ByScreen;
  size: ByScreen;
}

/** Small flocks that cross the bay, far away, once the painting is finished. They fly to the right, like everything at sea. */
export class Plovers implements SceneModule, SceneElement {
  readonly entrance = new Entrance(1);
  readonly objects: Mesh[];
  private readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** Scene time at which the first bird took off. */
  private takeOff: number | null = null;

  constructor(
    picture: Texture,
    private readonly sky: PloverSky,
  ) {
    const random = createRandom(SEED);
    const geometry = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1);
    geometry.index = quad.index;
    geometry.setAttribute("position", quad.getAttribute("position"));
    geometry.setAttribute("uv", quad.getAttribute("uv"));
    const natures = Array.from({ length: COUNT }, (_, index) => [(index % FLOCKS) / FLOCKS + random() * FLOCK_LENGTH, random(), 0.75 + random() * 0.4, random()]).flat();
    geometry.setAttribute("birdNature", new InstancedBufferAttribute(new Float32Array(natures), 4));
    geometry.instanceCount = COUNT;
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uPicture: { value: picture }, uFlown: { value: 0 }, uStart: { value: new Vector2() }, uReach: { value: new Vector2() }, uSize: { value: 1 } },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -DEPTH;
    drawInDepthOrder(this.mesh);
    this.objects = [this.mesh];
  }

  layout(home: HomeView): void {
    const scale = scaleAtDepth(home, DEPTH);
    const { uStart, uReach, uSize } = this.mesh.material.uniforms;
    const halfWidth = home.width * 0.65 + MARGIN;
    uStart!.value.set(-halfWidth * scale, heightAtDepth(home, DEPTH, heightAround(home, this.sky.height)));
    uReach!.value.set(2 * halfWidth * scale, sizeAround(home, this.sky.spread, "above") * scale);
    uSize!.value = sizeAround(home, this.sky.size, "above") * scale;
  }

  destination(): Vector3 {
    const { x, y } = this.mesh.material.uniforms.uStart!.value as Vector2;
    return new Vector3(x, y, -DEPTH);
  }

  update({ time }: SceneMoment): void {
    const { presence, isVisible } = this.entrance;
    this.mesh.visible = isVisible;
    if (!isVisible) {
      this.takeOff = null;
      return;
    }
    // In a painting that was finished before, the birds are already on their way.
    this.takeOff ??= presence === 1 ? time - CROSSING : time;
    this.mesh.material.uniforms.uFlown!.value = (time - this.takeOff) / CROSSING;
  }
}
