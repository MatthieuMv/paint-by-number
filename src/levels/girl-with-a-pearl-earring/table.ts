import { Mesh, MirroredRepeatWrapping, PlaneGeometry, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import { aspectOf, drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { LENS, PLACED_VERTEX } from "./lens";
import { ROOM_LIGHT, type RoomLight } from "./roomLight";
import { paletteTopOf, sideShare } from "./roomPlaces";

const DEPTH = 0.25;
const OVERSIZE = 1.8;
/** Width of one copy of the carpet, in painting units. */
const CARPET_WIDTH = { portrait: 5.6, landscape: 9 };
/** Height of the far edge of the table, under the canvas on a phone. */
const BACK_EDGE = { portrait: -5.45, landscape: -4.5 };
/** The near edge, above the palette. */
const FRONT_ABOVE_PALETTE = { portrait: 0.75, landscape: 1.25 };

/** Where the palette touches the canvas, the table still has some depth. */
const SMALLEST_DEPTH = 1.4;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uCarpet;
  uniform sampler2D uNoise;
  uniform float uPresence;
  uniform float uBack;
  uniform float uFront;
  uniform vec2 uCarpetSize;
  uniform vec2 uCanvas;
  ${ROOM_LIGHT}
  ${LENS}
  void main() {
    float carpetIn = opacityOf(uPresence);
    // A carpet is never straight.
    float front = uFront + carpetIn * (0.07 * sin(vPlace.x * 0.83 + 0.4) + 0.035 * sin(vPlace.x * 2.1 + 1.3));
    float beyond = vPlace.y - front;
    float depth = min(beyond / (uBack - front), 1.0);
    float edge = smoothstep(uBack + 0.02, uBack - 0.02, vPlace.y);
    if (edge <= 0.0) discard;
    bool isTop = beyond > 0.0;

    // The top is seen from a low point: what is far is narrow and flat.
    float away = isTop ? depth / (2.4 - depth) * 2.0 : 0.0;
    float fold = isTop ? 0.0 : smoothstep(0.0, 1.6, -beyond);
    float wave = sin(vPlace.x * 1.25 + 0.7 * sin(vPlace.x * 0.6)) * fold;
    vec2 place = vec2(vPlace.x * (1.0 + 0.09 * away) + wave * 0.12, isTop ? away * 1.9 : beyond) / uCarpetSize;

    float grain = texture2D(uNoise, vec2(vPlace.x * 0.02, vPlace.y * 0.45)).r + texture2D(uNoise, vec2(vPlace.x * 0.05, vPlace.y * 1.3)).r - 1.0;
    vec3 wood = vec3(0.27, 0.19, 0.14) * (1.0 + 0.22 * grain);
    vec3 surface = wood;
    if (uPresence > 0.0) surface = mix(wood, throughLens(uCarpet, place, focusOf(uPresence), vec2(0.1, 0.2)).rgb, carpetIn);

    // Light comes from above and from the wall. It rolls over the edge, and dies down the front.
    float light = isTop ? mix(1.45, 0.95, depth) : 0.26 + 1.0 * exp(beyond * 0.85);
    light *= 1.0 + 0.16 * wave;
    light += 0.16 * exp(-abs(beyond) * 7.0);
    // The foot of the canvas, and its shadow on the cloth.
    float inside = smoothstep(uCanvas.x + 0.9, uCanvas.x - 0.2, abs(vPlace.x - 0.25));
    light *= 1.0 - 0.68 * inside * exp(-abs(vPlace.y + uCanvas.y + 0.08) * 2.6);
    gl_FragColor = vec4(inTheRoom(surface * light, vPlace.x), edge);
  }
`;

/** The table that carries the canvas and the still life, with its oriental carpet. */
export class Table implements SceneModule {
  readonly objects: Object3D[];
  readonly carpet: SceneElement;
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly carpetAspect: number;
  private front = 0;

  constructor(carpet: Texture, noise: Texture, light: RoomLight, paintingHeight: number) {
    carpet.wrapS = carpet.wrapT = MirroredRepeatWrapping;
    this.carpetAspect = aspectOf(carpet);
    const material = new ShaderMaterial({
      vertexShader: PLACED_VERTEX,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        ...light.uniforms,
        uCarpet: { value: carpet },
        uNoise: { value: noise },
        uPresence: { value: 0 },
        uPlace: { value: [0, 0, 1, 1] },
        uBack: { value: 0 },
        uFront: { value: 0 },
        uCarpetSize: { value: [1, 1] },
        uCanvas: { value: [PAINTING_WIDTH / 2, paintingHeight / 2] },
      },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -DEPTH;
    drawInDepthOrder(this.mesh);
    this.objects = [this.mesh];
    this.carpet = { entrance: new Entrance(3.6, "power1.inOut"), destination: () => new Vector3(0, this.front, 0) };
  }

  layout(home: HomeView): void {
    const share = sideShare(home);
    const back = mix(BACK_EDGE.portrait, BACK_EDGE.landscape, share);
    this.front = Math.min(paletteTopOf(home) + mix(FRONT_ABOVE_PALETTE.portrait, FRONT_ABOVE_PALETTE.landscape, share), back - SMALLEST_DEPTH);
    const bottom = home.centerY - (home.height / 2) * OVERSIZE;
    const [width, height] = [home.width * OVERSIZE, back - bottom + 0.2];
    const middle = bottom + height / 2;
    const scale = scaleAtDepth(home, DEPTH);
    this.mesh.scale.set(width * scale, height * scale, 1);
    this.mesh.position.y = heightAtDepth(home, DEPTH, middle);
    const { uniforms } = this.mesh.material;
    uniforms.uPlace!.value = [0, middle, width, height];
    uniforms.uBack!.value = back;
    uniforms.uFront!.value = this.front;
    const carpetWidth = mix(CARPET_WIDTH.portrait, CARPET_WIDTH.landscape, share);
    uniforms.uCarpetSize!.value = [carpetWidth, carpetWidth / this.carpetAspect];
  }

  update(_moment: SceneMoment): void {
    this.mesh.material.uniforms.uPresence!.value = this.carpet.entrance.presence;
  }
}
