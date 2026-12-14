import { PAINTED_BACKDROP } from "../../scene/paintedBackdrop";

/** The atlas stores 24 still states and the travel of each intervening brush
 * stroke. Its tiles hold weights, so the paintings retain their full detail. */
export const LOGGIA_FRAGMENT = `
  uniform sampler2D mist;
  uniform sampler2D valley;
  uniform sampler2D terrace;
  uniform vec4 bridge;
  ${PAINTED_BACKDROP}
  void main() {
    vec2 outside;
    vec2 at = studyPoint(composition, outside);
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

    gl_FragColor = vec4(shade(color, outside), 1.);
  }
`;
