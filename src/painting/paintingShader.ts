import { REGION_STATE_SHADER } from "./regionStateTexture";

export const PAINTING_VERTEX_SHADER = /* glsl */ `
  varying vec2 vCoordinate;

  void main() {
    vCoordinate = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const PAINTING_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vCoordinate;

  uniform highp sampler2D uRegionMap;
  uniform sampler2D uPainting;
  uniform sampler2D uFlow;
  uniform sampler2D uNoise;
  uniform vec2 uMapSize;
  uniform float uBorderDistanceScale;
  uniform float uPixelRatio;
  uniform float uTime;
  uniform vec3 uPaperColor;
  uniform vec3 uInkColor;
  uniform float uSelectedColor;
  uniform float uAttention;
  uniform float uGlintColor;
  uniform float uGlintTime;
  uniform float uWrongRegion;
  uniform float uWrongTime;
  uniform float uAlive;
  uniform float uLight;
  uniform vec3 uRestingCenter;
  uniform vec3 uRestingEdge;
  /** Scene clock. Unlike uTime, it does not run while the page is hidden. */
  uniform float uSceneTime;
  /** 1 when patterns and contrast must replace color. */
  uniform float uContrast;
  ${REGION_STATE_SHADER}

  const float FLOW_PERIOD = 5.5;
  const float FLOW_REACH = 0.013;

  // Values shared by the four map pixels around a fragment.
  struct Surface {
    vec2 mapPosition;
    vec3 painting;
    float grain;
    float bristle;
    float line;
    float calm;
    float edge;
    float hatch;
  };

  // The finished painting drifts along its own brush strokes. Two copies, half a cycle
  // apart, hide each other's jump back to the start.
  vec3 paintingColor() {
    if (uAlive <= 0.001) return texture2D(uPainting, vCoordinate).rgb;
    vec3 flow = texture2D(uFlow, vCoordinate).rgb;
    vec2 direction = (flow.rg * 2.0 - 1.0) * vec2(1.0, -1.0);
    float offset = texture2D(uNoise, vCoordinate * 0.07).r * 0.5;
    float phaseA = fract(uSceneTime / FLOW_PERIOD + offset);
    float phaseB = fract(phaseA + 0.5);
    float reach = FLOW_REACH * uAlive;
    vec3 colorA = texture2D(uPainting, vCoordinate - direction * (phaseA - 0.5) * reach).rgb;
    vec3 colorB = texture2D(uPainting, vCoordinate - direction * (phaseB - 0.5) * reach).rgb;
    vec3 color = mix(colorA, colorB, abs(phaseA * 2.0 - 1.0));
    float twinkle = 0.5 + 0.5 * sin(uSceneTime * 1.7 + texture2D(uNoise, vCoordinate * 0.11).r * 40.0);
    return color * (1.0 + flow.b * uAlive * (0.1 + 0.34 * twinkle));
  }

  vec3 regionColor(int region, Surface surface) {
    vec4 state = readPaintState(region);
    vec4 info = readRegionColor(region);

    float isSelected = 1.0 - step(0.5, abs(info.a - uSelectedColor));
    float luminance = dot(info.rgb, vec3(0.3, 0.59, 0.11));
    // Pale colors would vanish on paper, dark ones would hide their number.
    vec3 hint = mix(mix(info.rgb, vec3(1.0), 0.1), info.rgb * 0.82, smoothstep(0.45, 0.75, luminance));
    float strength = mix(0.36, 0.66, smoothstep(0.2, 0.7, luminance));
    float breathing = 0.5 + 0.5 * sin(uSceneTime * 2.6);
    strength += breathing * (0.05 + 0.2 * uAttention) + surface.hatch * 0.16 + surface.edge * 0.3;
    vec3 paper = uPaperColor * surface.grain;
    vec3 unpainted = mix(paper, hint, isSelected * strength);
    // Bold ink stripes on plain paper: readable whatever colors the player can tell apart.
    vec3 striped = mix(paper, uInkColor * 0.35, surface.hatch * (0.5 + 0.2 * uAttention * breathing));
    unpainted = mix(unpainted, striped, isSelected * uContrast);

    float isWrong = 1.0 - step(0.5, abs(float(region) - uWrongRegion));
    unpainted = mix(unpainted, uInkColor, isWrong * 0.22 * (1.0 - uWrongTime) * step(uWrongTime, 1.0));
    unpainted = mix(unpainted, mix(uInkColor, mix(info.rgb * 0.45, uInkColor * 0.2, uContrast), isSelected * mix(0.6, 1.0, uContrast)), surface.line * mix(0.46 * surface.calm, mix(0.85, 1.0, uContrast), isSelected));
    if (state.x < 0.0) return unpainted;

    float age = uTime - state.x;
    float progress = clamp(age / SPREAD_DURATION, 0.0, 1.0);
    float eased = 1.0 - pow(1.0 - progress, 2.6);
    float softness = 0.05 * state.w + 4.0;
    float front = eased * (state.w * 1.35 + softness * 2.0 + 8.0);
    float distanceFromTap = distance(surface.mapPosition, state.yz) + (surface.bristle - 0.5) * (state.w * 0.6 + 14.0);
    float cover = max(1.0 - smoothstep(front - softness, front, distanceFromTap), step(1.0, progress));

    // Wet paint is flat and glossy at the moving edge, then dries into the real brush strokes.
    float rim = smoothstep(front - softness * 3.0, front, distanceFromTap) * (1.0 - progress);
    vec3 wet = info.rgb * (0.9 + 0.22 * surface.bristle) + rim * 0.3;
    float settled = smoothstep(SETTLE_START, SETTLE_END, age + (surface.bristle - 0.5) * 0.5);
    vec3 painted = mix(wet, surface.painting, settled);

    float isGlinting = 1.0 - step(0.5, abs(info.a - uGlintColor));
    float sweep = (surface.mapPosition.x + surface.mapPosition.y * 0.6) / (uMapSize.x + uMapSize.y * 0.6);
    float band = 1.0 - smoothstep(0.0, 0.16, abs(sweep - (uGlintTime * 1.5 - 0.2)));
    painted += isGlinting * band * vec3(1.0, 0.92, 0.7) * 0.55;
    painted += isGlinting * 0.1 * (1.0 - smoothstep(0.0, 1.0, uGlintTime));
    return mix(unpainted, painted, cover);
  }

  int regionFromTexel(vec4 texel) {
    return int(texel.r * 255.0 + 0.5) + int(texel.g * 255.0 + 0.5) * 256;
  }

  void main() {
    vec2 mapPosition = vec2(vCoordinate.x, 1.0 - vCoordinate.y) * uMapSize;
    vec2 corner = mapPosition - 0.5;
    ivec2 base = ivec2(floor(corner));
    vec2 blend = fract(corner);
    ivec2 last = ivec2(uMapSize) - 1;
    vec4 texelA = texelFetch(uRegionMap, clamp(base, ivec2(0), last), 0);
    vec4 texelB = texelFetch(uRegionMap, clamp(base + ivec2(1, 0), ivec2(0), last), 0);
    vec4 texelC = texelFetch(uRegionMap, clamp(base + ivec2(0, 1), ivec2(0), last), 0);
    vec4 texelD = texelFetch(uRegionMap, clamp(base + ivec2(1, 1), ivec2(0), last), 0);
    int regionA = regionFromTexel(texelA);
    int regionB = regionFromTexel(texelB);
    int regionC = regionFromTexel(texelC);
    int regionD = regionFromTexel(texelD);

    float mapPixelsPerScreenPixel = length(vec2(dFdx(mapPosition.x), dFdy(mapPosition.x))) + 1e-4;
    float borderDistance = mix(mix(texelA.b, texelB.b, blend.x), mix(texelC.b, texelD.b, blend.x), blend.y) * 255.0 / uBorderDistanceScale;
    float borderPixels = borderDistance / mapPixelsPerScreenPixel;

    Surface surface;
    surface.mapPosition = mapPosition;
    surface.painting = paintingColor();
    float weave = texture2D(uNoise, mapPosition * vec2(0.012, 0.11)).r + texture2D(uNoise, mapPosition * vec2(0.11, 0.012)).r;
    surface.grain = 0.965 + 0.035 * weave;
    // Long flat grains: the marks of a brush pulled sideways.
    vec2 pull = vec2(mapPosition.x + mapPosition.y * 0.35, mapPosition.y - mapPosition.x * 0.35);
    surface.bristle = texture2D(uNoise, pull * vec2(0.00011, 0.0006)).r * 0.6 + texture2D(uNoise, pull * vec2(0.0003, 0.0021)).r * 0.4;
    float lineWidth = OUTLINE_PIXELS * uPixelRatio;
    surface.line = 1.0 - smoothstep(lineWidth * 0.5, lineWidth * 0.5 + 1.2, borderPixels);
    // Seen from afar, many small regions would turn into a net of lines: let it fade.
    float regionPixels = TYPICAL_REGION_SIZE / (mapPixelsPerScreenPixel * uPixelRatio);
    surface.calm = mix(0.45, 1.0, smoothstep(CROWDED_REGION_PIXELS, CLEAR_REGION_PIXELS, regionPixels));
    surface.edge = 1.0 - smoothstep(0.0, 7.0 * uPixelRatio, borderPixels);
    float hatchPosition = (gl_FragCoord.x + gl_FragCoord.y) / (uPixelRatio * 7.0) - uSceneTime * 0.5;
    surface.hatch = smoothstep(0.35, 0.65, abs(fract(hatchPosition) * 2.0 - 1.0));

    vec3 color = regionColor(regionA, surface);
    if (regionA != regionB || regionA != regionC || regionA != regionD) {
      vec3 top = mix(color, regionColor(regionB, surface), blend.x);
      vec3 bottom = mix(regionColor(regionC, surface), regionColor(regionD, surface), blend.x);
      color = mix(top, bottom, blend.y);
    }

    vec2 fromCenter = vCoordinate - vec2(0.5, 0.42);
    float vignette = 1.0 - dot(fromCenter, fromCenter) * 0.9;
    vec3 restingLight = mix(uRestingEdge, uRestingCenter, clamp(vignette * 1.1, 0.0, 1.0));
    gl_FragColor = vec4(color * mix(restingLight, vec3(1.0), uLight), 1.0);
  }
`;
