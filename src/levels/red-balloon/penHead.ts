import { Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { fitPlace, type Fit } from "./sheetPlaces";
import type { WalkData } from "./walkData";

const SIZE = { phone: 0.14, short: 0.085, wide: 0.15 };
/** Between two colors the drop of ink waits, and swells a little. */
const SWELL = { amount: 0.09, seconds: 3 };

const VERTEX_SHADER = /* glsl */ `
  uniform vec3 uDrop; // place, radius
  varying vec2 vDrop;
  void main() {
    vDrop = position.xy * 2.4;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(uDrop.xy + vDrop * uDrop.z, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vDrop;
  void main() {
    float angle = atan(vDrop.y, vDrop.x);
    float radius = length(vDrop) * (1.0 + 0.05 * sin(angle * 3.0 + 1.0) + 0.03 * sin(angle * 5.0));
    float edge = fwidth(radius);
    float body = 1.0 - smoothstep(0.9 - edge, 0.9 + edge, radius);
    // Fresh ink is a little wet: one small light, at the upper left.
    float shine = 1.0 - smoothstep(0.12, 0.28, length(vDrop - vec2(-0.3, 0.34)));
    gl_FragColor = vec4(mix(vec3(0.11, 0.08, 0.075), vec3(0.78, 0.74, 0.66), shine * 0.75), body + 0.22 * exp(-radius * radius * 1.1) * (1.0 - body));
  }
`;

/** The end of the line: a drop of fresh ink. It is the only living thing on the sheet, and the eye looks for it. */
export class PenHead {
  readonly mesh = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({ vertexShader: VERTEX_SHADER, fragmentShader: FRAGMENT_SHADER, uniforms: { uDrop: { value: [0, 0, 0] } }, transparent: true, depthTest: false, depthWrite: false }),
  );

  constructor() {
    this.mesh.frustumCulled = false;
  }

  /** `moment`: place on the walk, in seconds. Gives the place on the sheet. */
  update(data: WalkData, fit: Fit, moment: number, afterWalk: number, time: number, speed: number): [number, number] {
    const line = afterWalk > 0 ? data.balloon : data;
    const wanted = (afterWalk > 0 ? afterWalk : moment) * 1000;
    let [low, high] = [0, line.moment.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (line.moment[middle]! <= wanted) low = middle;
      else high = middle;
    }
    const share = Math.min(Math.max((wanted - line.moment[low]!) / Math.max(line.moment[high]! - line.moment[low]!, 1), 0), 1);
    const between = (values: number[]): number => (values[low]! + (values[high]! - values[low]!) * share) / 1000;
    const place = fitPlace(fit, [between(line.x), between(line.y)]);
    const swell = 1 + SWELL.amount * (1 - speed) * Math.sin((time * 2 * Math.PI) / SWELL.seconds);
    this.mesh.material.uniforms.uDrop!.value = [...place, SIZE[fit.layout.name] * swell * (speed > 0 ? 0.8 : 1)];
    return place;
  }
}
