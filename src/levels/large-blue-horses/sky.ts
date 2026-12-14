import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from "three";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import { aspectOf } from "../../scene/cutout";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { SceneElement, SceneModule } from "../../scene/sceneModule";
import { sideShare } from "./landPlaces";

const DEPTH = 14;
const ORDER = -100;
/** Width and bottom edge of the picture, in painting units. The arcs need to stay round the canvas on every screen. */
const PLACE = { portrait: { width: 22, bottom: 1.2 }, landscape: { width: 34, bottom: -6 } };
/** More sky under the picture, as a share of its height: the title of a phone on its side looks under the hills. */
const FOOT = 0.25;
const ARRIVAL_SECONDS = 5;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vPicture;
  void main() {
    vPicture = vec2(uv.x, uv.y * ${(1 + FOOT).toFixed(3)} - ${FOOT.toFixed(3)});
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  uniform sampler2D uBare;
  uniform sampler2D uRose;
  uniform sampler2D uNoise;
  uniform float uPresence;
  uniform float uAspect;
  void main() {
    // Its foot is its own mirror.
    vec2 place = vec2(vPicture.x, abs(vPicture.y));
    vec3 color = texture2D(uBare, place).rgb;
    // The arcs are painted from one side to the other, like the line of a back.
    vec2 fromMiddle = (vPicture - vec2(0.52, -0.1)) * vec2(uAspect, 1.0);
    float along = 1.0 - atan(fromMiddle.y, fromMiddle.x) / 3.1416;
    float ring = length(fromMiddle);
    float bristles = texture2D(uNoise, vec2(ring * 2.3, along * 0.22)).r;
    float painted = smoothstep(0.0, 0.16, uPresence * 1.5 - along - 0.3 * bristles);
    color = mix(color, texture2D(uRose, place).rgb, painted);
    gl_FragColor = vec4(color, 1.0);
  }
`;

/** Bare canvas with a first wash, then great arcs of rose and yellow that answer the hills. It is the only thing that never moves. */
export class Sky implements SceneModule, SceneElement {
  readonly entrance = new Entrance(ARRIVAL_SECONDS, "sine.inOut");
  readonly objects: Mesh<PlaneGeometry, ShaderMaterial>[];
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly aspect: number;
  private readonly middle = new Vector3();

  constructor(bare: Texture, rose: Texture, noise: Texture) {
    this.aspect = aspectOf(bare);
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uBare: { value: bare }, uRose: { value: rose }, uNoise: { value: noise }, uPresence: { value: 0 }, uAspect: { value: this.aspect } },
      depthWrite: false,
      // Drawn with the other layers, which are sorted by their order.
      transparent: true,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = ORDER;
    this.objects = [this.mesh];
  }

  destination(): Vector3 {
    return this.middle;
  }

  layout(home: HomeView): void {
    const share = sideShare(home);
    const width = mix(PLACE.portrait.width, PLACE.landscape.width, share);
    const bottom = mix(PLACE.portrait.bottom, PLACE.landscape.bottom, share);
    const height = width / this.aspect;
    const scale = scaleAtDepth(home, DEPTH);
    this.mesh.scale.set(width * scale, height * (1 + FOOT) * scale, 1);
    this.mesh.position.set(0, heightAtDepth(home, DEPTH, bottom + (height * (1 - FOOT)) / 2), -DEPTH);
    this.middle.set(0, heightAtDepth(home, DEPTH, home.centerY + home.height * 0.42), -DEPTH);
  }

  update(): void {
    this.mesh.material.uniforms.uPresence!.value = this.entrance.presence;
  }
}
