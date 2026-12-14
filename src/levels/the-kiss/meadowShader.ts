import { PAINTED_BACKDROP } from "../../scene/paintedBackdrop";

export const MEADOW_FRAGMENT = `
  uniform sampler2D garden;
  uniform bool upright;
  uniform float finale;
  ${PAINTED_BACKDROP}

  vec3 pigment(vec2 at) {
    return texture2D(garden, vec2(at.x, 1. - at.y)).rgb;
  }

  void main() {
    vec2 outside;
    // Branches run right to the edge of the art. When the camera draws back
    // for the quotation, keep those leaves inside the original painted field.
    vec2 framed = .5 + .499 * projected.xy / projected.z;
    vec2 at = studyPoint(mix(composition, framed, projected.w), outside);
    vec2 size = upright ? vec2(852., 1846.) : vec2(1672., 941.);
    vec4 sky = upright ? vec4(35., 361., 780., 710.) : vec4(320., 180., 1030., 267.);
    float turn = min(floor(progress), 21.);
    vec3 after = coverage(turn + 1., at);
    float arrival = smoothstep(.7 * after.b, .7 * after.b + .3, progress - turn);
    float mask = mix(coverage(turn, at).r, after.r, arrival);
    vec3 paint = pigment(at);
    vec2 pixel = at * size;
    vec2 moon = pixel - (upright ? vec2(430., 209.) : vec2(838., 65.));
    float chord = 2.05 / 3.;
    // Reveal the two horns independently, joining at the bottom of the crescent.
    if (abs(moon.x) < 44. && moon.y > -54. && moon.y < 12.) {
      float across = length(moon) / (moon.x < 0. ? 43. : 61.);
      mask = smoothstep(0., .08, finale / chord - .92 * (1. - min(1., across)));
    }
    vec3 color = mix(pigment((sky.xy + at * sky.zw) / size), paint, mask);
    float glint = smoothstep(.42, chord, finale) * (1. - smoothstep(chord, 1., finale));
    vec2 chain = (pixel - (upright ? vec2(577., 1644.) : vec2(1214., 856.))) / vec2(124., 92.);
    float shine = .58 * max(0., 1. - length(moon) / 85.) + paint.r * max(0., 1. - length(chain));
    color += (1. - color) * vec3(1., .85, .55) * glint * shine;
    gl_FragColor = vec4(shade(color * .74, outside), 1.);
  }
`;
