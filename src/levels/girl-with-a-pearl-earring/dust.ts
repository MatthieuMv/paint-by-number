import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3, type Object3D } from "three";
import { createRandom } from "../../painting/noiseTexture";
import { drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { RoomLight } from "./roomLight";

const COUNT = 90;
const SEED = 1632;
/** In front of the wall, behind the canvas: nothing passes over the picture that the player paints. */
const DEPTH = 0.7;

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 speck;
  uniform float uTime;
  uniform float uPresence;
  uniform float uDay;
  uniform float uPixels;
  uniform vec4 uArea;
  varying float vLight;
  varying float vSoft;
  void main() {
    // Air that hardly moves.
    vec2 drift = vec2(uTime * (0.003 + 0.004 * speck.z), uTime * (0.0022 - 0.006 * speck.w));
    drift += 0.012 * vec2(sin(uTime * 0.13 + speck.z * 40.0), cos(uTime * 0.11 + speck.w * 40.0));
    vec2 place = fract(speck.xy + drift);
    vec2 toEdge = smoothstep(0.0, 0.12, place) * smoothstep(1.0, 0.88, place);
    // A speck shines only while it turns the right side to the light.
    float shine = pow(0.5 + 0.5 * sin(uTime * (0.25 + 0.5 * speck.z) + speck.w * 50.0), 3.0);
    vSoft = speck.z;
    vLight = toEdge.x * toEdge.y * (0.12 + 0.88 * shine) * uPresence * mix(0.5, 0.36, uDay);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(uArea.xy + (place - 0.5) * uArea.zw, 0.0, 1.0);
    gl_PointSize = uPixels * mix(0.045, 0.15, speck.z * speck.z);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  varying float vLight;
  varying float vSoft;
  void main() {
    float radius = length(gl_PointCoord - 0.5) * 2.0;
    // The largest are out of focus: pale discs.
    float disc = 1.0 - smoothstep(mix(0.1, 0.7, vSoft), 1.0, radius);
    gl_FragColor = vec4(vec3(1.0, 0.95, 0.86) * disc * vLight * mix(1.0, 0.4, vSoft), 1.0);
  }
`;

/** Dust in the beam that carries the town to the wall. */
export class Dust implements SceneModule, SceneElement {
  readonly objects: Object3D[];
  readonly entrance = new Entrance(4, "sine.inOut");
  private readonly points: Points<BufferGeometry, ShaderMaterial>;
  private top = 0;

  constructor(light: RoomLight) {
    const random = createRandom(SEED);
    const geometry = new BufferGeometry();
    geometry.setAttribute("speck", new BufferAttribute(Float32Array.from({ length: COUNT * 4 }, random), 4));
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(COUNT * 3), 3));
    const { uTime, uDay } = light.uniforms;
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uTime, uDay, uPresence: { value: 0 }, uPixels: { value: 1 }, uArea: { value: [0, 0, 1, 1] } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.position.z = -DEPTH;
    drawInDepthOrder(this.points);
    this.objects = [this.points];
  }

  destination(): Vector3 {
    return new Vector3(0, this.top - 2, -DEPTH);
  }

  layout(home: HomeView): void {
    this.top = home.centerY + home.height / 2;
    this.points.material.uniforms.uArea!.value = [0, home.centerY, home.width * 1.1, home.height * 1.1];
  }

  update({ pixelRatio, pixelsPerUnit }: SceneMoment): void {
    this.points.visible = this.entrance.isVisible;
    const { uPresence, uPixels } = this.points.material.uniforms;
    uPresence!.value = this.entrance.presence;
    uPixels!.value = pixelsPerUnit * pixelRatio;
  }
}
