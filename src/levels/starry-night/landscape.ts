import { Mesh, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { CYPRESS } from "../../config/cypressConfig";
import type { HomeView } from "../../scene/cameraRig";
import { PAPER_WIDTH, UNIT, type compose } from "./composition";

const VERTEX = /* glsl */ `
  uniform vec2 span;
  uniform vec2 center;
  varying vec2 point;
  void main() {
    point = center + vec2(position.x, -position.y) * span;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const COLORS = /* glsl */ `
  uniform sampler2D picture;
  uniform vec2 origin;
  uniform vec2 extent;
  uniform vec2 center;
  uniform vec2 span;
  uniform vec3 paper;
  uniform vec3 light;
  uniform float floorY;
  varying vec2 point;

  // Determine the mip level before wrapping coordinates. Otherwise a single
  // row can sample the entire meadow at a transition.
  vec2 gradientX;
  vec2 gradientY;
  vec4 sampleArt(vec2 at) {
    return textureGrad(picture, vec2(at.x, 1. - at.y), gradientX, gradientY);
  }
  vec4 strip(vec2 at, float start) {
    float feather = .08 * (1. - start);
    float stride = .92 * (1. - start);
    float x = at.x;
    if (x < 0.) {
      x = mod(x, .92);
      vec4 previous = sampleArt(vec2(x, at.y));
      return mix(previous, sampleArt(vec2(0., at.y)), smoothstep(.89, .92, x));
    }
    if (x > 1.) x = start + feather + mod(x - 1., stride);
    vec4 ink = sampleArt(vec2(x, at.y));
    if (x > 1. - feather) {
      vec4 next = sampleArt(vec2(x - stride, at.y));
      ink = mix(ink, next, smoothstep(1. - feather, 1., x));
    }
    return ink;
  }

  void main() {
    vec2 at = (point - origin) / extent;
    gradientX = dFdx(at) * vec2(1., -1.);
    gradientY = dFdy(at) * vec2(1., -1.);
    #ifdef FIELD
      if (at.y < 0.) discard;
      // Only the grass repeats below the easel. Overlap the soft ends of each row.
      float row = max(0., ceil((at.y - 1.) / .27));
      at.y -= .27 * row;
      at.x += mod(row * 173., 310.) / extent.x;
      vec4 ink = strip(at, 0.);
      if (at.y > .82) {
        float shift = mod((row + 1.) * 173., 310.) - mod(row * 173., 310.);
        vec4 next = strip(at + vec2(shift / extent.x, -.27), 0.);
        ink = mix(ink, next, (at.y - .82) / .18);
      }
      float ridge = origin.y + extent.y * .197;
      float share = clamp((point.y - ridge) / (floorY - ridge), 0., 1.);
      vec4 shadow = vec4(.024, .082, .173, .65 - .26 * light.x);
      vec4 nearShade = vec4(.004, .043, .102, .74 - .13 * light.y - .12 * light.z);
      vec4 shade = mix(shadow, nearShade, max(0., share - .33) / .67);
      ink.rgb = mix(ink.rgb, shade.rgb, shade.a * min(1., share / .33));
    #else
      if (at.y < 0.) at.y = -at.y * .45;
      vec3 blue = strip(at, .42).rgb;
      vec3 tint = vec3(.192, .4, .843);
      vec3 overlay = mix(2. * blue * tint, 1. - 2. * (1. - blue) * (1. - tint), step(.5, blue));
      vec3 sky = mix(mix(blue, overlay, .392), vec3(.016,.067,.2), .46 - .18 * light.x - .13 * light.z);
      sky = 1. - (1. - sky) * (1. - blue * light.y);
      float halo = max(0., 1. - length((at - vec2(.16,.35)) * extent) / (extent.x * .13));
      vec4 ink = vec4(sky + (1. - sky) * vec3(.65,.79,.94) * .357 * halo * light.y, 1.);
    #endif
    float edge = length((point - center) / span);
    float distanceToPaper = length(max(vec2(0.), abs(point - vec2(center.x, paper.y)) - vec2(paper.x, paper.z)));
    ink.rgb *= (1. - .32 * smoothstep(.34, .58, edge)) * (.67 + .33 * smoothstep(0., 13., distanceToPaper));
    gl_FragColor = ink;
  }
`;

/** Two continuous planes extend past the title camera. Overscan changes coverage, never the size of a mark. */
export function landscape(picture: Texture, field: boolean) {
  const depth = field ? CYPRESS.depth.land : CYPRESS.depth.sky;
  const uniforms = {
    picture: { value: picture },
    span: { value: [1, 1] }, center: { value: [0, 0] },
    origin: { value: [0, 0] }, extent: { value: [1, 1] },
    paper: { value: [PAPER_WIDTH / 2, CYPRESS.paperCenter, CYPRESS.paperHeight / 2] },
    floorY: { value: CYPRESS.height as number },
    light: { value: [0, 0, 0] },
  };
  const mesh = new Mesh(new PlaneGeometry(2.6, 2.6), new ShaderMaterial({
    uniforms, vertexShader: VERTEX, fragmentShader: COLORS,
    defines: field ? { FIELD: 1 } : {}, transparent: true, depthWrite: false,
  }));
  mesh.renderOrder = field ? -2 : -4;

  function layout(home: HomeView, plan: ReturnType<typeof compose>) {
    const width = home.width / UNIT;
    mesh.position.set(0, home.centerY, -home.distance * depth);
    mesh.scale.set(home.width * (1 + depth), home.height * (1 + depth), 1);
    uniforms.span.value = [width, home.height / UNIT];
    uniforms.center.value = [width / 2, CYPRESS.paperCenter - home.centerY / UNIT];
    uniforms.floorY.value = CYPRESS.height + plan.extra;
    if (field) {
      const strip = (CYPRESS.height - CYPRESS.hedge) / 0.55;
      uniforms.extent.value = [CYPRESS.width, strip];
      uniforms.origin.value = [(width - CYPRESS.width) / 2, plan.field - strip * 0.45];
    } else {
      uniforms.extent.value = [CYPRESS.skyWidth, CYPRESS.skyHeight];
      uniforms.origin.value = [plan.coilX - CYPRESS.skyWidth * 0.16, plan.skyY];
    }
  }
  return { mesh, layout, light: uniforms.light.value };
}
