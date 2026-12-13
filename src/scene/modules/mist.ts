import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { Entrance } from "../entrance";
import { heightAtDepth, landscapeShare, mix, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";

const DEPTH = 44;
const OPACITY = 0.34;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vCoordinate;
  void main() {
    vCoordinate = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vCoordinate;
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uPresence;
  void main() {
    float slow = texture2D(uNoise, vec2(vCoordinate.x * 0.045 + uTime * 0.0007, vCoordinate.y * 0.016)).r;
    float fine = texture2D(uNoise, vec2(vCoordinate.x * 0.09 - uTime * 0.0011, vCoordinate.y * 0.03 + 0.5)).r;
    float height = sin(vCoordinate.y * 3.14159);
    float sides = smoothstep(0.0, 0.15, vCoordinate.x) * (1.0 - smoothstep(0.85, 1.0, vCoordinate.x));
    float density = smoothstep(0.25, 0.85, slow * 0.65 + fine * 0.35) * height * height * sides;
    gl_FragColor = vec4(0.62, 0.74, 0.86, density * MIST_OPACITY * uPresence);
  }
`;

/** A thin bank of mist drifting between the hills and the village. */
export class Mist implements SceneModule, SceneElement {
  readonly entrance = new Entrance(4, "sine.inOut");
  readonly objects: Mesh[];
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(noise: Texture) {
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      defines: { MIST_OPACITY: OPACITY.toFixed(3) },
      uniforms: { uNoise: { value: noise }, uTime: { value: 0 }, uPresence: { value: 0 } },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.position.z = -DEPTH;
    this.objects = [this.mesh];
  }

  layout(home: HomeView): void {
    const wide = landscapeShare(home);
    const scale = scaleAtDepth(home, DEPTH);
    this.mesh.scale.set(mix(20, 34, wide) * scale, 2.4 * scale, 1);
    this.mesh.position.y = heightAtDepth(home, DEPTH, mix(-5.5, -1.5, wide));
  }

  destination(): Vector3 {
    return new Vector3(this.mesh.scale.x * 0.2, this.mesh.position.y, -DEPTH);
  }

  update({ time }: SceneMoment): void {
    this.mesh.material.uniforms.uPresence!.value = this.entrance.presence;
    this.mesh.visible = this.entrance.isVisible;
    this.mesh.material.uniforms.uTime!.value = time;
  }
}
