import gsap from "gsap";
import { InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector2, type Texture } from "three";
import { createRandom } from "../../painting/noiseTexture";
import type { HomeView } from "../cameraRig";
import { drawInDepthOrder } from "../cutout";
import { heightAtDepth, landscapeShare, mix, scaleAtDepth } from "../placement";
import type { SceneModule, SceneMoment } from "../sceneModule";

const COUNT = 34;
const SEED = 1831;
const DEPTH = 22;
const TAKE_OFF_SECONDS = 9;

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 birdNature;
  uniform float uTime;
  uniform float uPresence;
  uniform vec2 uStart;
  uniform vec2 uReach;
  uniform float uSize;
  varying vec2 vCoordinate;
  varying float vOpacity;

  void main() {
    // birdNature: moment in the cycle, side of the path, size, rhythm of the wings.
    float journey = fract(uTime / mix(15.0, 23.0, birdNature.y) + birdNature.x);
    float away = pow(journey, 0.85);
    vec2 path = vec2(away, (0.25 + birdNature.y) * sin(away * 2.2) + 0.1 * sin(away * 9.0 + birdNature.x * 40.0));
    float size = uSize * birdNature.z * mix(0.35, 1.0, smoothstep(0.0, 0.25, journey));
    // Two carved wing positions, changed by hand: nothing in between.
    float beat = step(0.5, fract(uTime * mix(1.6, 2.6, birdNature.w) + birdNature.x * 7.0));
    vCoordinate = vec2((uv.x + beat) * 0.5, uv.y);
    if (uReach.x < 0.0) vCoordinate.x = (1.0 - uv.x + beat) * 0.5;
    vOpacity = step(birdNature.x, uPresence) * step(0.02, journey);
    vec2 place = uStart + path * uReach + position.xy * size;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vCoordinate;
  varying float vOpacity;
  uniform sampler2D uPicture;
  void main() {
    vec4 picture = texture2D(uPicture, vCoordinate);
    gl_FragColor = vec4(picture.rgb, picture.a * vOpacity);
    if (gl_FragColor.a < 0.01) discard;
  }
`;

export interface PloverPath {
  /** Where the foam turns into birds, then how far they fly, in painting units. */
  start: [number, number];
  reach: [number, number];
  size: number;
}

/** The foam of the great wave flies off as small birds, once the painting is finished. */
export class Plovers implements SceneModule {
  readonly objects: Mesh[];
  private readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  constructor(
    picture: Texture,
    private readonly paths: { portrait: PloverPath; landscape: PloverPath },
  ) {
    const random = createRandom(SEED);
    const geometry = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1);
    geometry.index = quad.index;
    geometry.setAttribute("position", quad.getAttribute("position"));
    geometry.setAttribute("uv", quad.getAttribute("uv"));
    const natures = Float32Array.from({ length: COUNT * 4 }, (_, index) => {
      // Spread over the whole cycle, so the stream of birds never stops.
      if (index % 4 === 0) return (Math.floor(index / 4) + random() * 0.8) / COUNT;
      return index % 4 === 2 ? 0.6 + random() * 0.6 : random();
    });
    geometry.setAttribute("birdNature", new InstancedBufferAttribute(natures, 4));
    geometry.instanceCount = COUNT;
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uPicture: { value: picture }, uTime: { value: 0 }, uPresence: { value: 0 }, uStart: { value: new Vector2() }, uReach: { value: new Vector2() }, uSize: { value: 1 } },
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
    const wide = landscapeShare(home);
    const scale = scaleAtDepth(home, DEPTH);
    const { portrait, landscape } = this.paths;
    const { uStart, uReach, uSize } = this.mesh.material.uniforms;
    uStart!.value.set(mix(portrait.start[0], landscape.start[0], wide) * scale, heightAtDepth(home, DEPTH, mix(portrait.start[1], landscape.start[1], wide)));
    uReach!.value.set(mix(portrait.reach[0], landscape.reach[0], wide) * scale, mix(portrait.reach[1], landscape.reach[1], wide) * scale);
    uSize!.value = mix(portrait.size, landscape.size, wide) * scale;
  }

  /** Shows the flock, or none of it, without any transition. */
  setFlying(isFlying: boolean): void {
    gsap.killTweensOf(this.mesh.material.uniforms.uPresence!);
    this.mesh.material.uniforms.uPresence!.value = isFlying ? 1 : 0;
  }

  takeOff(): void {
    gsap.to(this.mesh.material.uniforms.uPresence!, { value: 1, duration: TAKE_OFF_SECONDS, ease: "power1.in" });
  }

  update({ time }: SceneMoment): void {
    const { uTime, uPresence } = this.mesh.material.uniforms;
    uTime!.value = time;
    this.mesh.visible = uPresence!.value > 0;
  }
}
