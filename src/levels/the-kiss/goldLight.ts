import { MirroredRepeatWrapping, RepeatWrapping, type IUniform, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneMoment } from "../../scene/sceneModule";

/** The lamp behind the player is never quite still, so gold lives without a gyroscope too: slow swings, in slope, and seconds for each of them. */
const LAMP = { reach: [0.17, 0.12], periods: [26, 37] } as const;
/** Units per second of the wave of light that leaves the two trees when they touch. */
const WAVE_SPEED = 3.4;
const WAVE_START = -3;
const WAVE_END = 60;
const FEAST_SECONDS = 6;

/** The only light of the scene: one lamp behind the player, and what gold gives back of it. Shared by everything in the scene. */
export class GoldLight {
  readonly uniforms = {
    uTime: { value: 0 } as IUniform<number>,
    uLeaf: { value: null } as IUniform<Texture | null>,
    /** Slope of the lamp, as seen from the canvas. */
    uLamp: { value: [0, 0] } as IUniform<number[]>,
    /** Where the camera stands in the framed view: x, y, distance. */
    uEye: { value: [0, 0, 1] } as IUniform<number[]>,
    /** x and y of the place where the trees touch, then how far the wave of light has gone from there. */
    /** From 0 to 1 once the trees have touched: all the gold is a little brighter, for good. */
    uFeast: { value: 0 } as IUniform<number>,
    uWave: { value: [0, 0, WAVE_START] } as IUniform<number[]>,
  };
  private waveStart: number | undefined;
  private lastTouch = 0;

  constructor(leaf: Texture) {
    leaf.wrapS = leaf.wrapT = RepeatWrapping;
    this.uniforms.uLeaf.value = leaf;
  }

  layout(home: HomeView, kissPoint: { x: number; y: number }): void {
    this.uniforms.uEye.value = [0, home.centerY, home.distance];
    this.uniforms.uWave.value = [kissPoint.x, kissPoint.y, WAVE_START];
  }

  /** The wave leaves once, when the trees touch. `touch` goes from 0 to 1. */
  update({ time }: SceneMoment, touch: number): void {
    this.uniforms.uTime.value = time;
    const { reach, periods } = LAMP;
    this.uniforms.uLamp.value = [reach[0] * Math.sin((time / periods[0]) * 2 * Math.PI), reach[1] * Math.sin((time / periods[1]) * 2 * Math.PI + 1)];
    // A painting that was finished on another day opens with its light already there.
    if (touch < 1) this.waveStart = undefined;
    else this.waveStart ??= this.lastTouch > 0 ? time : -Infinity;
    this.lastTouch = touch;
    this.uniforms.uFeast.value = this.waveStart === undefined ? 0 : Math.min((time - this.waveStart) / FEAST_SECONDS, 1);
    this.uniforms.uWave.value[2] = this.waveStart === undefined ? WAVE_START : Math.min(WAVE_START + (time - this.waveStart) * WAVE_SPEED, WAVE_END);
  }
}

export function repeatInMirror(texture: Texture): void {
  texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
}

/** Keeps the place in painting units for the light. */
export const PLACE_VERTEX = /* glsl */ `
  varying vec2 vPlace;
  varying vec2 vPicture;
  void main() {
    vPlace = position.xy;
    vPicture = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const GOLD_LIGHT = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uLeaf;
  uniform vec2 uLamp;
  uniform vec3 uEye;
  uniform vec3 uWave;
  uniform float uFeast;

  vec2 hash2(vec2 cell) {
    vec3 mixed = fract(vec3(cell.xyx) * vec3(0.1031, 0.1030, 0.0973));
    mixed += dot(mixed, mixed.yzx + 33.33);
    return fract((mixed.xx + mixed.yz) * mixed.zy);
  }

  /** The slope that a small mirror needs here to show the lamp to the player. It follows the camera, so it follows the hand. */
  vec2 shiningSlope(vec2 place) {
    vec2 glance = (cameraPosition.xy - uEye.xy) / uEye.z * 5.0;
    // However far the player leans, some gold still answers.
    glance /= 1.0 + length(glance) / 0.30;
    return glance + uLamp - vec2(place.x * 0.011, (place.y - 2.0) * 0.014);
  }

  /** Light that runs through both trees once they touch. */
  float waveAt(vec2 place) {
    float behind = uWave.z - length(place - uWave.xy);
    return smoothstep(-0.6, 0.0, behind) * exp(-max(behind, 0.0) * 0.75);
  }

  /** Brown in the shade, then ocher, gold, and almost white where it burns. */
  vec3 goldRamp(float light) {
    vec3 color = mix(vec3(0.15, 0.082, 0.028), vec3(0.44, 0.262, 0.07), smoothstep(0.0, 0.34, light));
    color = mix(color, vec3(0.80, 0.555, 0.17), smoothstep(0.28, 0.66, light));
    color = mix(color, vec3(0.97, 0.80, 0.42), smoothstep(0.62, 1.0, light));
    return mix(color, vec3(1.0, 0.95, 0.76), smoothstep(1.0, 1.7, light));
  }

  /**
   * Gold leaf at this place. Each leaf lies a little differently (its own two random numbers), and is creased in itself.
   * Extra light burnishes it: the flash of a leaf that has just been pressed flat.
   */
  vec3 goldLeaf(vec2 place, vec2 leaf, float extra) {
    vec3 crease = texture2D(uLeaf, place * 0.46 + leaf * 7.0).rgb;
    vec2 away = (leaf - 0.5) * 0.46 + (crease.rg - 0.5) * 0.62 - shiningSlope(place);
    float square = dot(away, away);
    float sheen = exp(-square / 0.085);
    float glint = exp(-square / 0.0045);
    float light = 0.13 + 0.16 * leaf.x + 0.34 * crease.b * (0.4 + sheen) + 0.40 * sheen + 0.62 * glint;
    light += uFeast * (0.02 + 0.16 * leaf.y * crease.b);
    light += (extra + waveAt(place)) * (0.35 + 0.75 * crease.b);
    // Leaves are never from the same book: redder, or greener.
    return goldRamp(light) * mix(vec3(1.03, 0.94, 0.84), vec3(0.95, 1.0, 0.92), leaf.y);
  }
`;
