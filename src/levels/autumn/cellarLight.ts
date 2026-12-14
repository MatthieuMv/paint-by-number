import type { IUniform } from "three";

/**
 * The light of a still life: wide and soft, from the upper left. On the right and below, everything sinks into the lees of wine.
 * The scene stays darker than the painting.
 */
/** Shared by everything: from 0 to 1 as he wakes up, the light reaches him better. */
export const WAKING_LIGHT: IUniform<number> = { value: 0 };

export const CELLAR_LIGHT = /* glsl */ `
  uniform float uWaking;
  const vec3 LEES = vec3(0.098, 0.047, 0.055);

  float cellarLightAt(vec2 place) {
    float across = 1.0 - 0.34 * smoothstep(-9.0, 17.0, place.x);
    float down = 1.0 - 0.2 * smoothstep(4.0, -8.0, place.y);
    return across * down;
  }

  vec3 inTheCellar(vec3 color, vec2 place) {
    float depth = smoothstep(-8.6, -13.0, place.y);
    return mix(color * (1.0 + 0.16 * uWaking) * cellarLightAt(place), LEES * 0.45, depth);
  }
`;
