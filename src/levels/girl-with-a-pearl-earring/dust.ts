import { AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, PlaneGeometry, Points, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { createRandom } from "../../painting/noiseTexture";
import { drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { PLACED_VERTEX } from "./lens";
import type { RoomLight } from "./roomLight";
import { sideShare, topOf } from "./roomPlaces";

const COUNT = 40;
const SEED = 1632;
/** In front of the wall, behind the canvas: nothing passes over the picture that the player paints. */
const DEPTH = { beam: 0.76, specks: 0.72 };
/** The far end of the beam, on the wall: its height, counted down from the top of the screen, and half its opening. */
const FAR_END = { portrait: { down: 3.1, half: 2.7 }, landscape: { down: 8.2, half: 7.4 } };
/** It goes past the right edge of the screen by this share of its width. */
const BEYOND_SCREEN = 0.12;

const BEAM_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uNoise;
  uniform vec4 uBeam;
  uniform float uHalf;
  uniform float uTime;
  uniform float uDay;
  uniform float uPresence;
  void main() {
    float along = (vPlace.x - uBeam.x) / (uBeam.z - uBeam.x);
    float away = abs(vPlace.y - mix(uBeam.y, uBeam.w, along)) / mix(0.06, uHalf, along);
    float inside = smoothstep(1.0, 0.5, away) * smoothstep(0.0, 0.03, along) * smoothstep(1.0, 0.8, along);
    if (inside <= 0.0) discard;
    // Air that hardly moves, seen where the light crosses it. The light spreads as the beam opens.
    float air = texture2D(uNoise, vec2(along * 0.016 - uTime * 0.00012, vPlace.y * 0.004 + uTime * 0.00009)).r;
    float light = mix(0.30, 0.12, smoothstep(0.0, 0.7, along)) * (0.62 + 0.76 * air);
    gl_FragColor = vec4(vec3(1.0, 0.95, 0.84) * light * inside * uPresence * (1.0 - smoothstep(0.1, 0.6, uDay)), 1.0);
  }
`;

const SPECK_VERTEX = /* glsl */ `
  attribute vec4 speck;
  uniform float uTime;
  uniform float uPresence;
  uniform float uDay;
  uniform float uPixels;
  uniform vec4 uBeam;
  uniform float uHalf;
  varying float vLight;
  varying float vSoft;
  void main() {
    vec2 drift = vec2(uTime * (0.002 + 0.003 * speck.z), uTime * (0.0022 - 0.005 * speck.w));
    drift += 0.012 * vec2(sin(uTime * 0.13 + speck.z * 40.0), cos(uTime * 0.11 + speck.w * 40.0));
    vec2 place = fract(speck.xy + drift);
    vec2 toEdge = smoothstep(0.0, 0.12, place) * smoothstep(1.0, 0.88, place);
    // Dust is seen where the light is strong: near the hole. Over the bright sky there is none.
    float along = 0.03 + 0.8 * pow(place.x, 1.5);
    float inLight = 1.0 - smoothstep(0.25, 0.75, along);
    // A speck shines only while it turns the right side to the light.
    float shine = pow(0.5 + 0.5 * sin(uTime * (0.25 + 0.5 * speck.z) + speck.w * 50.0), 2.0);
    // A few are close to the eye: large, and almost nothing.
    vSoft = smoothstep(0.90, 0.92, speck.z);
    float few = mix(1.0, step(speck.w, 0.4), smoothstep(0.1, 0.6, uDay));
    vLight = toEdge.x * toEdge.y * inLight * few * (0.25 + 0.75 * shine) * uPresence * mix(0.55, 0.16, uDay);
    vec2 inBeam = vec2(mix(uBeam.x, uBeam.z, along), mix(uBeam.y, uBeam.w, along) + (place.y * 2.0 - 1.0) * 0.8 * mix(0.06, uHalf, along));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(inBeam, 0.0, 1.0);
    gl_PointSize = uPixels * mix(mix(0.07, 0.13, speck.z * speck.z), 0.3, vSoft);
  }
`;

const SPECK_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying float vLight;
  varying float vSoft;
  void main() {
    float radius = length(gl_PointCoord - 0.5) * 2.0;
    float glow = max(exp(-radius * radius * 4.5) - 0.011, 0.0);
    gl_FragColor = vec4(vec3(1.0, 0.95, 0.86) * glow * vLight * mix(1.0, 0.3, vSoft), 1.0);
  }
`;

/** The beam that carries the town from the hole in the shutter to the wall, and the dust that makes it visible. */
export class Dust implements SceneModule, SceneElement {
  readonly objects: Object3D[];
  readonly entrance = new Entrance(4, "sine.inOut");
  private readonly beam: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly specks: Points<BufferGeometry, ShaderMaterial>;
  private readonly middle = { x: 0, y: 0 };

  constructor(
    light: RoomLight,
    noise: Texture,
    private readonly hole: () => { x: number; y: number },
  ) {
    const { uTime, uDay } = light.uniforms;
    const shared = { uTime, uDay, uPresence: { value: 0 } };
    const look = { transparent: true, depthWrite: false, blending: AdditiveBlending } as const;
    const beamMaterial = new ShaderMaterial({
      vertexShader: PLACED_VERTEX,
      fragmentShader: BEAM_FRAGMENT,
      uniforms: { ...shared, uNoise: { value: noise }, uPlace: { value: [0, 0, 1, 1] }, uBeam: { value: [0, 0, 1, 1] }, uHalf: { value: 1 } },
      ...look,
    });
    this.beam = new Mesh(new PlaneGeometry(1, 1), beamMaterial);
    this.beam.position.z = -DEPTH.beam;

    const random = createRandom(SEED);
    const geometry = new BufferGeometry();
    geometry.setAttribute("speck", new BufferAttribute(Float32Array.from({ length: COUNT * 4 }, random), 4));
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(COUNT * 3), 3));
    const speckMaterial = new ShaderMaterial({
      vertexShader: SPECK_VERTEX,
      fragmentShader: SPECK_FRAGMENT,
      uniforms: { ...shared, uPixels: { value: 1 }, uBeam: { value: [0, 0, 1, 1] }, uHalf: { value: 1 } },
      ...look,
    });
    this.specks = new Points(geometry, speckMaterial);
    this.specks.position.z = -DEPTH.specks;
    this.objects = [this.beam, this.specks];
    for (const object of [this.beam, this.specks]) {
      object.frustumCulled = false;
      drawInDepthOrder(object);
    }
  }

  destination(): Vector3 {
    return new Vector3(this.middle.x, this.middle.y, -DEPTH.beam);
  }

  layout(home: HomeView): void {
    const share = sideShare(home);
    const start = this.hole();
    const half = mix(FAR_END.portrait.half, FAR_END.landscape.half, share);
    const end = { x: home.width * (0.5 + BEYOND_SCREEN), y: topOf(home) - mix(FAR_END.portrait.down, FAR_END.landscape.down, share) };
    const [width, height] = [end.x - start.x, 2 * (half + Math.abs(end.y - start.y))];
    const middle = { x: (start.x + end.x) / 2, y: end.y };
    Object.assign(this.middle, { x: middle.x, y: (start.y + end.y) / 2 });

    const scale = scaleAtDepth(home, DEPTH.beam);
    this.beam.scale.set(width * scale, height * scale, 1);
    this.beam.position.set(middle.x * scale, heightAtDepth(home, DEPTH.beam, middle.y), -DEPTH.beam);
    this.beam.material.uniforms.uPlace!.value = [middle.x, middle.y, width, height];
    this.beam.material.uniforms.uBeam!.value = [start.x, start.y, end.x, end.y];
    this.beam.material.uniforms.uHalf!.value = half;

    const near = scaleAtDepth(home, DEPTH.specks);
    const heightOf = (y: number) => heightAtDepth(home, DEPTH.specks, y);
    this.specks.material.uniforms.uBeam!.value = [start.x * near, heightOf(start.y), end.x * near, heightOf(end.y)];
    this.specks.material.uniforms.uHalf!.value = half * near;
  }

  update({ pixelRatio, pixelsPerUnit }: SceneMoment): void {
    this.beam.visible = this.specks.visible = this.entrance.isVisible;
    this.beam.material.uniforms.uPresence!.value = this.entrance.presence;
    this.specks.material.uniforms.uPixels!.value = pixelsPerUnit * pixelRatio;
  }
}
