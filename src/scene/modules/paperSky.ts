import { Color, Mesh, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { drawInDepthOrder } from "../cutout";
import { scaleAtDepth } from "../placement";
import type { SceneModule, SceneMoment } from "../sceneModule";

const DEPTH = 95;
const OVERSCAN = 1.6;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vOffset;
  void main() {
    vOffset = position.xy * 2.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vOffset;
  uniform sampler2D uNoise;
  uniform vec3 uHigh;
  uniform vec3 uMiddle;
  uniform vec3 uLow;
  uniform float uAwake;
  uniform float uAspect;

  void main() {
    float height = vOffset.y * ${OVERSCAN.toFixed(2)};
    vec2 paper = vec2(vOffset.x * uAspect, vOffset.y);
    // The printer wipes the ink off the block by hand, so no edge of the gradient is straight.
    float wipe = (texture2D(uNoise, paper * vec2(0.05, 0.35)).r - 0.5) * 0.16;
    vec3 color = mix(uLow, uMiddle, smoothstep(-0.35, 0.45, height + wipe));
    color = mix(color, uHigh, smoothstep(mix(0.5, 0.72, uAwake), 1.08, height + wipe) * 0.9);
    float fiber = texture2D(uNoise, paper * vec2(2.1, 0.35)).r + texture2D(uNoise, paper * vec2(0.4, 2.6)).r - 1.0;
    gl_FragColor = vec4(color * (1.0 + fiber * 0.035), 1.0);
  }
`;

/** Flat daylight on bare paper, with a band of ink wiped by hand at the top. It clears a little as the painting advances. */
export class PaperSky implements SceneModule {
  readonly objects: Mesh<PlaneGeometry, ShaderMaterial>[];
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(noise: Texture, colors: { high: string; middle: string; low: string }) {
    const toColor = (color: string): { value: Color } => ({ value: new Color().setStyle(color, "srgb-linear") });
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uNoise: { value: noise }, uHigh: toColor(colors.high), uMiddle: toColor(colors.middle), uLow: toColor(colors.low), uAwake: { value: 0 }, uAspect: { value: 1 } },
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.position.z = -DEPTH;
    drawInDepthOrder(this.mesh);
    this.objects = [this.mesh];
  }

  layout(home: HomeView): void {
    const scale = scaleAtDepth(home, DEPTH) * OVERSCAN;
    this.mesh.scale.set(home.width * scale, home.height * scale, 1);
    this.mesh.position.y = home.centerY;
    this.mesh.material.uniforms.uAspect!.value = home.aspect;
  }

  update({ awake }: SceneMoment): void {
    this.mesh.material.uniforms.uAwake!.value = awake;
  }
}
