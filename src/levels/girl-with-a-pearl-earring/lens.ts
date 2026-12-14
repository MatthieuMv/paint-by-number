/**
 * Everything arrives out of focus and becomes sharp, as when the lens of a camera obscura is moved.
 * The blur reads smaller copies of the picture in a disc. Bright points weigh more, so they open into round spots of light.
 */
export const LENS = /* glsl */ `
  const int LENS_SAMPLES = 12;
  const float GOLDEN_ANGLE = 2.39996;

  /** Focus from 0 to 1. The reach of the blur is in shares of the picture, for each direction. */
  vec4 throughLens(sampler2D picture, vec2 place, float focus, vec2 reach) {
    if (focus > 0.995) return texture2D(picture, place);
    float blur = 1.0 - focus;
    vec4 sum = vec4(0.0);
    float total = 0.0;
    float covered = 0.0;
    for (int index = 0; index < LENS_SAMPLES; index++) {
      float share = (float(index) + 0.5) / float(LENS_SAMPLES);
      float angle = float(index) * GOLDEN_ANGLE;
      vec4 one = textureLod(picture, place + vec2(cos(angle), sin(angle)) * sqrt(share) * blur * reach, blur * 4.5);
      float brightness = max(one.r, max(one.g, one.b));
      float weight = one.a * (0.25 + 3.0 * brightness * brightness * brightness) + 0.0001;
      sum.rgb += one.rgb * weight;
      total += weight;
      covered += one.a;
    }
    return vec4(sum.rgb / total, covered / float(LENS_SAMPLES));
  }

  /** Something that arrives first lights up, then gets sharp. */
  float focusOf(float presence) {
    return smoothstep(0.1, 1.0, presence);
  }

  float opacityOf(float presence) {
    return smoothstep(0.0, 0.3, presence);
  }
`;

/** Passes the place in the framed view, in painting units, whatever the depth. */
export const PLACED_VERTEX = /* glsl */ `
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform vec4 uPlace;
  void main() {
    vPicture = uv;
    vPlace = uPlace.xy + position.xy * uPlace.zw;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
