/**
 * The light of a still life: wide and soft, from the upper left. On the right and below, everything sinks into the lees of wine.
 * The scene stays darker than the painting.
 */
export const CELLAR_LIGHT = /* glsl */ `
  const vec3 LEES = vec3(0.098, 0.047, 0.055);

  float cellarLightAt(vec2 place) {
    float across = 1.0 - 0.34 * smoothstep(-9.0, 17.0, place.x);
    float down = 1.0 - 0.2 * smoothstep(4.0, -8.0, place.y);
    return across * down;
  }

  vec3 inTheCellar(vec3 color, vec2 place) {
    float depth = smoothstep(-9.2, -14.0, place.y);
    return mix(color * 0.9 * cellarLightAt(place), LEES * 0.45, depth);
  }
`;
