import type { IUniform } from "three";
import type { SceneMoment } from "../../scene/sceneModule";

/** Seconds: in, held, and out. Never a sine: a sleeper breathes in faster than out. */
const BREATH = { period: 7, inhaled: 2.6, held: 3 };

/** One breath for the whole country. Every material shares these values, so they change once per frame. */
export class Breath {
  /** `uAwake`: the land is calmer than the canvas while the player paints, and gets its full colors with the last one. */
  readonly uniforms: Record<"uTime" | "uMorning" | "uDeep" | "uAwake", IUniform<number>> = { uTime: { value: 0 }, uMorning: { value: 0 }, uDeep: { value: 0 }, uAwake: { value: 0 } };

  update({ time }: SceneMoment): void {
    this.uniforms.uTime.value = time;
  }
}

/**
 * A body is (middle of the chest, ground line, half width, height), in painting units.
 * Its lungs go from 0, flat on the ground, to a little more than 1 before they settle.
 */
export const BREATH_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uDeep;

  /** From 0, empty, to 1. The delay makes the breath travel from the canvas to the horizon. */
  float airAt(float delay) {
    float moment = mod(uTime - delay + ${(BREATH.period * 10).toFixed(1)}, ${BREATH.period.toFixed(1)});
    float air = smoothstep(0.0, ${BREATH.inhaled.toFixed(1)}, moment) * (1.0 - smoothstep(${BREATH.held.toFixed(1)}, ${BREATH.period.toFixed(1)}, moment));
    return air * (1.0 + uDeep);
  }

  float lungsOf(float presence) {
    float inhaled = smoothstep(0.0, 0.66, presence) * 1.07;
    return inhaled - 0.07 * smoothstep(0.66, 1.0, presence);
  }

  /** Where the skin of a body is, for a point given as it looks at rest. */
  vec2 breathe(vec2 point, vec4 body, float lungs, float reach, float air) {
    float across = (point.x - body.x) / body.z;
    float above = max((point.y - body.y) / body.w, 0.0);
    // The chest fills first, the two ends follow.
    float filled = clamp(lungs * (1.0 + 0.5 * across * across) - 0.5 * across * across, 0.0, 1.1);
    float bell = exp(-1.4 * across * across);
    float rise = reach * air * bell * min(above, 1.3) * body.w;
    vec2 moved = point;
    if (point.y > body.y) moved.y = body.y + (point.y - body.y) * filled;
    moved.x = body.x + (point.x - body.x) * mix(0.9, 1.0, min(lungs, 1.0));
    return moved + vec2(across * 0.4, 1.0) * rise;
  }
`;
