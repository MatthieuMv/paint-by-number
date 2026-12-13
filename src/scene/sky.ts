import { Mesh, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { SKY } from "../config/sceneConfig";
import type { HomeView } from "./cameraRig";
import { heightAtDepth, scaleAtDepth } from "./placement";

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
  uniform sampler2D uStrokes;
  uniform sampler2D uFlow;
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uAwake;
  uniform float uReady;
  uniform float uAspect;

  void main() {
    vec2 direction = texture2D(uFlow, vCoordinate).rg * 2.0 - 1.0;
    direction = vec2(direction.x, -direction.y * uAspect);
    float offset = texture2D(uNoise, vCoordinate * 0.4).r * 0.5;
    float phaseA = fract(uTime / FLOW_PERIOD + offset);
    float phaseB = fract(phaseA + 0.5);
    vec3 colorA = texture2D(uStrokes, vCoordinate - direction * (phaseA - 0.5) * FLOW_REACH).rgb;
    vec3 colorB = texture2D(uStrokes, vCoordinate - direction * (phaseB - 0.5) * FLOW_REACH).rgb;
    vec3 color = mix(colorA, colorB, abs(phaseA * 2.0 - 1.0));
    float brightness = mix(SLEEPING_BRIGHTNESS, AWAKE_BRIGHTNESS, uAwake);
    // Deeper at the top, where the title and the stars need contrast.
    brightness *= mix(1.06, 0.74, smoothstep(0.45, 1.0, vCoordinate.y));
    vec3 night = vec3(0.043, 0.07, 0.188);
    color = mix(night, color * vec3(0.9, 0.95, 1.0), brightness);
    gl_FragColor = vec4(mix(night, color, uReady), 1.0);
  }
`;

/** Strokes of a night sky that drift along their own direction. */
export class Sky {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(noise: Texture) {
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      defines: {
        FLOW_PERIOD: SKY.flowPeriod.toFixed(2),
        FLOW_REACH: SKY.flowReach.toFixed(4),
        SLEEPING_BRIGHTNESS: SKY.sleepingBrightness.toFixed(3),
        AWAKE_BRIGHTNESS: SKY.awakeBrightness.toFixed(3),
      },
      uniforms: {
        uStrokes: { value: null },
        uFlow: { value: null },
        uNoise: { value: noise },
        uTime: { value: 0 },
        uAwake: { value: 0 },
        uReady: { value: 0 },
        uAspect: { value: 1 },
      },
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.position.z = -SKY.depth;
  }

  get uniforms(): ShaderMaterial["uniforms"] {
    return this.mesh.material.uniforms;
  }

  setTextures(strokes: Texture, flow: Texture): void {
    this.uniforms.uStrokes!.value = strokes;
    this.uniforms.uFlow!.value = flow;
    this.uniforms.uReady!.value = 1;
    const image = strokes.image as { width: number; height: number };
    this.uniforms.uAspect!.value = image.width / image.height;
  }

  layout(home: HomeView): void {
    const scale = scaleAtDepth(home, SKY.depth) * SKY.overscan;
    const aspect = this.uniforms.uAspect!.value as number;
    const height = Math.max(home.height, home.width / aspect) * scale;
    this.mesh.scale.set(height * aspect, height, 1);
    this.mesh.position.y = heightAtDepth(home, SKY.depth, home.centerY);
  }

  update(time: number): void {
    this.uniforms.uTime!.value = time;
  }
}
