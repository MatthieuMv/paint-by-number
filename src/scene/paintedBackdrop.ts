import { LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { PAINTING_WIDTH } from "../config/paintingConfig";
import type { HomeView } from "./cameraRig";
import { scaleAtDepth } from "./placement";

const DEPTH = 1.2;
const OVERSCAN = 2.4;

/** The study paintings share a 5 × 5 atlas layout and panel shadow.
 * The shader and the flight destinations use the same three vertical bands. */
export const PAINTED_BACKDROP = `
  uniform sampler2D steps;
  uniform float progress;
  uniform float studyWidth;
  uniform vec4 borders;
  uniform vec4 panel;
  varying vec2 screen;
  varying vec2 composition;
  varying vec4 projected;

  vec3 coverage(float stepNumber, vec2 at) {
    vec2 cell = vec2(mod(stepNumber, 5.), floor(stepNumber / 5.));
    vec2 inset = clamp(at, vec2(.003), vec2(.997));
    vec2 sampleAt = (cell + inset) / 5.;
    return texture2D(steps, vec2(sampleAt.x, 1. - sampleAt.y)).rgb;
  }

  vec2 studyPoint(vec2 positionInStudy, out vec2 outside) {
    float down = positionInStudy.y;
    float height = down < borders.x ? down * borders.z / borders.x
      : down > borders.y ? 1. - (1. - down) * (1. - borders.w) / (1. - borders.y)
      : mix(borders.z, borders.w, (down - borders.x) / (borders.y - borders.x));
    vec2 at = vec2(.5 + (positionInStudy.x - .5) / studyWidth, height);
    // Continue the shadowed edges when the camera draws back for the inscription.
    outside = max(abs(at - .5) - .5, 0.);
    at = clamp(at, 0., 1.) - sign(at - .5) * min(outside * .26, vec2(.036, .065));
    return at;
  }

  vec3 shade(vec3 color, vec2 outside) {
    vec2 distanceToPanel = max(abs(screen - panel.xy) - panel.zw, 0.);
    color *= .59 + .41 * smoothstep(0., .027, length(distanceToPanel));
    color *= exp(-5. * length(outside));
    return color;
  }
`;

export function paintedBackdrop(
  stepsWide: Texture,
  stepsPhone: Texture,
  fragmentShader: string,
  layers: Record<string, { value: unknown }>,
  depth = DEPTH,
) {
  // Avoid blending neighbouring steps when the camera pulls back.
  for (const atlas of [stepsPhone, stepsWide]) {
    atlas.generateMipmaps = false;
    atlas.minFilter = LinearFilter;
  }
  const uniforms = {
    ...layers,
    steps: { value: stepsWide }, homeDistance: { value: 1 }, progress: { value: 0 },
    studyWidth: { value: 1 }, borders: { value: [0, 0, 0, 0] }, panel: { value: [0, 0, 0, 0] },
  };
  const vertexShader = `
    uniform float homeDistance;
    varying vec2 screen;
    varying vec2 composition;
    varying vec4 projected;
    void main() {
      screen = .5 + vec2(position.x, -position.y);
      // Allow room for the title and closing words while the panel pulls away.
      float retreat = max(0., cameraPosition.z / homeDistance - 1.);
      composition = .5 + (screen - .5) / (1. + .85 * retreat);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      projected = vec4(gl_Position.x, -gl_Position.y, gl_Position.w, smoothstep(0., .18, retreat));
    }
  `;
  const mesh = new Mesh(new PlaneGeometry(OVERSCAN, OVERSCAN), new ShaderMaterial({ uniforms, vertexShader, fragmentShader }));

  function layout(home: HomeView, paintingHeight: number, composition: { phone: boolean; width: number; borders: number[] }) {
    const scale = scaleAtDepth(home, depth);
    mesh.scale.set(home.width * scale, home.height * scale, 1);
    mesh.position.set(0, home.centerY, -depth);
    uniforms.steps.value = composition.phone ? stepsPhone : stepsWide;
    uniforms.homeDistance.value = home.distance;
    uniforms.studyWidth.value = composition.width;
    uniforms.borders.value = composition.borders;
    uniforms.panel.value = [.505, .508 + home.centerY / home.height, PAINTING_WIDTH / (2 * home.width), paintingHeight / (2 * home.height)];
  }
  return { mesh, layout, progress: uniforms.progress };
}
