/** The atlas stores 24 still states and the travel of each intervening brush
 * stroke. Its tiles hold weights, so the paintings retain their full detail. */
export const LOGGIA_FRAGMENT = `
  uniform sampler2D mist;
  uniform sampler2D valley;
  uniform sampler2D terrace;
  uniform sampler2D steps;
  uniform float progress;
  uniform float studyWidth;
  uniform vec4 borders;
  uniform vec4 panel;
  uniform vec4 bridge;
  varying vec2 screen;
  varying vec2 composition;

  vec3 coverage(float stepNumber, vec2 at) {
    vec2 cell = vec2(mod(stepNumber, 5.), floor(stepNumber / 5.));
    vec2 inset = clamp(at, vec2(.003), vec2(.997));
    vec2 sampleAt = (cell + inset) / 5.;
    return texture2D(steps, vec2(sampleAt.x, 1. - sampleAt.y)).rgb;
  }

  void main() {
    float down = composition.y;
    float height = down < borders.x ? down * borders.z / borders.x
      : down > borders.y ? 1. - (1. - down) * (1. - borders.w) / (1. - borders.y)
      : mix(borders.z, borders.w, (down - borders.x) / (borders.y - borders.x));
    vec2 at = vec2(.5 + (composition.x - .5) / studyWidth, height);
    // Continue the shadowed edges when the camera draws back for the inscription.
    vec2 outside = max(abs(at - .5) - .5, 0.);
    at = clamp(at, 0., 1.) - sign(at - .5) * min(outside * .26, vec2(.036, .065));
    vec2 source = vec2(at.x, 1. - at.y);
    float turn = min(floor(progress), 22.);
    vec3 before = coverage(turn, at);
    vec3 after = coverage(turn + 1., at);
    float arrival = smoothstep(.7 * after.b, .7 * after.b + .3, progress - turn);
    vec2 weights = mix(before.rg, after.rg, arrival);
    vec3 color = texture2D(mist, source).rgb * max(0., 1. - weights.x - weights.y)
      + texture2D(valley, source).rgb * weights.x + texture2D(terrace, source).rgb * weights.y;

    // The last arch settles in the current after the stones meet.
    vec2 water = (at - bridge.xy) / bridge.zw;
    float reflection = smoothstep(22.5, 23., progress);
    if (reflection > 0. && water.x > .21 && water.x < .70 && water.y > 1. && water.y < 1.77) {
      float depth = water.y - 1.;
      float ripple = sin(depth * 104. + reflection * 14.) * (.006 + depth * .024);
      vec2 reflected = bridge.xy + vec2(water.x + ripple, .88 - depth) * bridge.zw;
      float strength = .39 * reflection * (1. - smoothstep(0., .77 * reflection, depth));
      color = mix(color, texture2D(terrace, vec2(reflected.x, 1. - reflected.y)).rgb, strength);
    }

    vec2 distanceToPanel = max(abs(screen - panel.xy) - panel.zw, 0.);
    color *= .59 + .41 * smoothstep(0., .027, length(distanceToPanel));
    color *= exp(-5. * length(outside));
    gl_FragColor = vec4(color, 1.);
  }
`;
