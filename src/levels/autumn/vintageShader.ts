import { PAINTED_BACKDROP } from "../../scene/paintedBackdrop";

export const VINTAGE_FRAGMENT = `
  uniform sampler2D vineyard;
  uniform bool upright;
  uniform vec2 widths;
  uniform float crown;
  uniform float homeDistance;
  ${PAINTED_BACKDROP}

  vec3 pigment(vec2 at) {
    return texture2D(vineyard, vec2(at.x, 1. - at.y)).rgb;
  }

  // The strokes reserve the silhouettes of the jug, grapes and bird until
  // late in the game. Carry the adjacent hillside and sky across those gaps.
  vec2 behind(vec2 pixel) {
    if (upright) return vec2(100. + (pixel.x - 124.) * 34./128., pixel.y);
    if (pixel.y > 724. && pixel.x < 1205.) {
      float start = pixel.x < 600. ? 370. : pixel.x < 900. ? 687. : 1116.;
      return vec2(486. + (pixel.x - start) * 55./113., pixel.y);
    }
    if (pixel.x < 500.) return vec2(311., 275.) + (pixel - vec2(180., 122.)) * vec2(84./147., 70./234.);
    if (pixel.y > 360.) return vec2(1082., 382.) + (pixel - vec2(1171., 377.)) * vec2(114./305., 324./433.);
    return pixel + vec2(46., 0.);
  }

  // Two beating wings and a forked tail turn with the tangent of the flight.
  float swallow(vec2 pixel, float time) {
    float travel = 1. - pow(1. - time, 1.65);
    float forward = upright ? -1. : 1.;
    float distanceX = upright ? 77. : 228.;
    float sway = upright ? 7. : 43.;
    float phase = travel * 6.283185;
    vec2 endPoint = upright ? vec2(312., 109.) : vec2(1295., 274.);
    vec2 offset = vec2(-forward * distanceX, sway * sin(phase)) * (1. - travel);
    vec2 bird = (pixel - endPoint - offset) / ((upright ? .56 : .94) * (.58 + .42 * travel));
    if (upright) bird.x *= clamp(length(dFdy(pixel)) / max(.001, length(dFdx(pixel))), .7, 2.5);
    bird.x *= forward;
    bird.y -= bird.x * sway / distanceX * (cos(phase) * 6.283185 * (1. - travel) - sin(phase));
    float beat = sin(time * 26.) * max(0., 1. - time * 1.43);
    float span = abs(bird.y) / (14. + 5. * beat);
    float wing = abs(bird.x - 3. + 14. * span * span) - 6. * (1. - span);
    float body = length(vec2(bird.x / 4.4, bird.y)) - 3.;
    float tail = max(abs(abs(bird.y) + bird.x * .31) - 1.5, max(bird.x, -18. - bird.x));
    float shape = min(min(wing, body), tail);
    return (1. - smoothstep(-.7, .7, shape)) * smoothstep(0., .125, time) * (upright ? 1. : 1. - smoothstep(.84, 1., time));
  }

  void main() {
    // Stretch only the margins when the camera recedes. The four edges of
    // the painted support remain registered to the panel in world space.
    float retreat = max(0., cameraPosition.z / homeDistance - 1.);
    float across = abs(screen.x - .5);
    // Above and below the panel we have the full painted width to work
    // with. Extend the canopy and the stone before reaching the thin side
    // strips. Keep the centre of the easel at the same scale in each band.
    float edge = widths.y;
    if (upright && screen.y < borders.x) edge = .24;
    if (upright && screen.y > borders.y) edge = .405;
    float anchor = edge * widths.x / widths.y;
    float x = across < anchor ? across * widths.y / widths.x
      : edge + (across - anchor) * (.5 - edge) / (.5 - anchor + .5 * retreat);
    // The finale also lifts the picture to make room for the inscription.
    // Read the actual screen edges so the canopy still reaches the top.
    float viewportY = .5 + .5 * projected.y / projected.z;
    float start = (screen.y - viewportY * (1. + retreat)) * smoothstep(0., .08, retreat);
    float down = screen.y;
    if (down < borders.x) {
      down = borders.x * (down - start) / max(.001, borders.x - start);
      float pinch = crown * (1. - smoothstep(0., .28, retreat));
      x *= (1. + pinch) / (1. + 2. * pinch * x);
    }
    if (down > borders.y) down = borders.y + (down - borders.y) * (1. - borders.y) / max(.001, 1. + start + retreat - borders.y);
    vec2 outside;
    vec2 at = studyPoint(vec2(.5 + sign(screen.x - .5) * x, down), outside);
    vec2 size = upright ? vec2(390., 844.) : vec2(1488., 837.);
    vec2 pixel = at * size;
    float turn = min(floor(progress), 22.);
    vec3 after = coverage(turn + 1., at);
    float arrival = smoothstep(.7 * after.b, .7 * after.b + .3, progress - turn);
    vec2 weights = mix(coverage(turn, at).rg, after.rg, arrival);
    vec4 wall = upright ? vec4(115., 657., 154., 61.) : vec4(640., 694., 201., 49.);
    vec3 color = pigment((wall.xy + wall.zw * at) / size) * max(0., 1. - weights.x - weights.y)
      + pigment(at) * weights.x;
    if (weights.y > 0.) color += pigment(behind(pixel) / size) * weights.y;
    if (progress > 22. && (upright || progress < 23.)) {
      color = mix(color, vec3(.188, .145, .165), swallow(pixel, progress - 22.));
    }
    // The phone painting has only twelve pixels beside the panel. Let the
    // outer edges recede into shade as the camera reveals more of the room.
    if (upright) color *= 1. - .86 * smoothstep(.40, .59, across) * max(smoothstep(0., .18, retreat), crown);
    gl_FragColor = vec4(shade(color * .86, outside), 1.);
  }
`;
