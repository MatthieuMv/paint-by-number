import { ClampToEdgeWrapping, LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { GAUZE_TILE, SWAY_SHADER, type InkUniforms } from "./inkLine";
import { FIT_SHADER, type Layout } from "./sheetPlaces";

/** The sheet goes past the edges of the view, because the camera leans and steps back. */
const OVERSIZE = 2.1;
const MESH_STEPS = 56;
const FIGURE_COUNT = ELEMENT_ORDER.length;
/** Levels between two figures in the picture of the times, see `FIGURE_STEP` in the pipeline. */
const FIGURE_STEP = 9;

/** Large stains of very wet color that some figures leave in the gauze around them, as in Twittering Machine. They stain the light. */
const STAINS: Partial<Record<ElementName, { color: [number, number, number]; radius: number }>> = {
  house: { color: [0.98, 0.74, 0.66], radius: 2.6 },
  church: { color: [0.62, 0.86, 0.93], radius: 2.4 },
  bridge: { color: [1, 0.86, 0.6], radius: 2 },
  fir: { color: [0.76, 0.9, 0.62], radius: 2.2 },
  sun: { color: [1, 0.84, 0.52], radius: 2.5 },
  telegraph: { color: [0.63, 0.88, 0.9], radius: 2.7 },
  kite: { color: [0.94, 0.74, 0.78], radius: 2.3 },
  ladder: { color: [0.8, 0.74, 0.9], radius: 2 },
  ship: { color: [0.6, 0.86, 0.95], radius: 2.2 },
  horse: { color: [0.98, 0.8, 0.62], radius: 1.8 },
  bird: { color: [0.66, 0.9, 0.86], radius: 2 },
  town: { color: [0.84, 0.74, 0.9], radius: 2.4 },
  smoke: { color: [0.78, 0.84, 0.88], radius: 1.8 },
  cat: { color: [0.86, 0.76, 0.86], radius: 1.7 },
  garden: { color: [0.8, 0.92, 0.68], radius: 1.9 },
};
const STAIN_NAMES = Object.keys(STAINS) as ElementName[];

const VERTEX_SHADER = /* glsl */ `
  uniform vec2 uMiddle;
  uniform vec2 uSize;
  uniform vec4 uStains[${STAIN_NAMES.length}]; // middle, radius, strength
  uniform vec3 uStainColors[${STAIN_NAMES.length}];
  varying vec2 vPlace;
  varying vec3 vStain;
  varying vec2 vSlip;

  void main() {
    vPlace = uMiddle + position.xy * uSize;
    vStain = vec3(1.0);
    // Wet color never makes a circle.
    vec2 wet = vPlace + vec2(sin(vPlace.y * 1.3) + 0.5 * sin(vPlace.y * 2.9 + 1.0), sin(vPlace.x * 1.1 + 2.0) + 0.5 * cos(vPlace.x * 2.7)) * 0.42;
    for (int index = 0; index < ${STAIN_NAMES.length}; index++) {
      vec4 stain = uStains[index];
      vec2 away = (wet - stain.xy) / (stain.z * (0.55 + 0.45 * stain.w));
      vStain *= mix(vec3(1.0), uStainColors[index], stain.w * exp(-pow(dot(away, away), 1.4)));
    }
    // When the phone tilts, color slides against the line, like a bad print.
    vSlip = clamp(cameraPosition.xy - uMiddle, -3.0, 3.0) * 0.012;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vPlace, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  varying vec3 vStain;
  varying vec2 vSlip;
  uniform sampler2D uSheet;
  uniform sampler2D uGauze;
  uniform sampler2D uWashes;
  uniform sampler2D uWashTimes;
  uniform sampler2D uNoise;
  uniform vec4 uSheetBox;
  uniform vec4 uFirstPanel;
  uniform vec4 uSecondPanel;
  uniform float uWashed[${FIGURE_COUNT}];
  uniform float uTime;
  uniform float uBrightness;
  ${FIT_SHADER}
  ${SWAY_SHADER}

  /** The spray is stored above this level, see the pipeline. */
  const float LOWEST_ALPHA = 0.35;

  /** Place in the pictures of the washes: two panels, one above the other or side by side. */
  vec2 inPictures(vec2 drawn) {
    bool isFirst = uIsStanding > 0.5 ? drawn.y > 0.0 : drawn.x < 0.0;
    vec4 panel = isFirst ? uFirstPanel : uSecondPanel;
    vec2 share = clamp((drawn - panel.xy) / panel.zw, 0.002, 0.998);
    return uIsStanding > 0.5 ? vec2(share.x, (share.y + (isFirst ? 1.0 : 0.0)) * 0.5) : vec2((share.x + (isFirst ? 0.0 : 1.0)) * 0.5, share.y);
  }

  void main() {
    vec2 inSheet = (vPlace - uSheetBox.xy) / uSheetBox.zw;
    vec3 gauze = texture2D(uGauze, vPlace / ${GAUZE_TILE.toFixed(1)}).rgb;
    vec4 sheet = texture2D(uSheet, clamp(inSheet, 0.001, 0.999));
    vec3 color = sheet.rgb * (0.72 + 0.56 * gauze.r);

    // Wet stains settle between the threads.
    color *= pow(vStain, vec3(1.35 - 0.7 * gauze.r));

    vec2 drawn = unfitted(vPlace);
    vec2 times = texture2D(uWashTimes, inPictures(drawn)).rg;
    int figure = int(times.g * 255.0 / ${FIGURE_STEP.toFixed(1)} + 0.5);
    vec2 moved = drawn - swayOf(drawn, figure) + vSlip;
    vec2 pictures = inPictures(moved);
    float arrival = texture2D(uWashTimes, pictures).r * 0.86;
    float front = uWashed[figure] * 1.12 - arrival;
    vec3 wash = texture2D(uWashes, pictures).rgb * 1.3;
    float breath = 1.0 + 0.07 * sin(uTime * 0.5 + float(figure) * 2.1);
    // More color in the holes of the gauze than on its threads, and a dark rim where the water stops.
    float depth = (1.28 - 0.62 * gauze.r) * breath * smoothstep(0.0, 0.07, front) * (1.0 + 0.5 * exp(-front * front * 180.0) * step(uWashed[figure], 0.999));
    color *= pow(max(wash, 0.02), vec3(depth));

    // Ink sprayed at the edges of the sheet: grains, never a smooth shade.
    float spray = smoothstep(gauze.g - 0.16, gauze.g + 0.16, (sheet.a - LOWEST_ALPHA) / (1.0 - LOWEST_ALPHA) * 0.92);
    color = mix(color, vec3(0.185, 0.135, 0.115), spray * 0.74);
    color *= uBrightness;

    // The torn border of the sheet, with its loose threads, on the painted cardboard that carries it.
    vec2 outside = max(uSheetBox.xy - vPlace, vPlace - uSheetBox.xy - uSheetBox.zw);
    float rough = texture2D(uNoise, vPlace * 0.011).r - 0.5 + 0.4 * (texture2D(uNoise, vPlace * 0.05).r - 0.5);
    float beyond = max(outside.x, outside.y) + rough * 0.3;
    float thread = smoothstep(0.5, 0.62, gauze.r) * (1.0 - smoothstep(0.02, 0.13, beyond));
    float cover = max(1.0 - smoothstep(-0.015, 0.015, beyond), thread * 0.8);
    float brushed = texture2D(uNoise, vPlace * vec2(0.012, 0.16)).r * 0.6 + texture2D(uNoise, vPlace * vec2(0.03, 0.4) + 0.3).r * 0.4;
    vec3 cardboard = mix(vec3(0.185, 0.225, 0.235), vec3(0.29, 0.335, 0.34), brushed) * (0.86 + 0.28 * gauze.b * 0.5);
    cardboard *= 1.0 - 0.5 * exp(-max(beyond, 0.0) / 0.14);
    gl_FragColor = vec4(mix(cardboard, color, cover), 1.0);
  }
`;

export interface LayoutPictures {
  sheet: Texture;
  washes: Texture;
  times: Texture;
}

/** The gauze, the cardboard behind it, and all the watercolor: one opaque plane, the only one that fills the screen. */
export class Sheet {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(
    private readonly pictures: Record<Layout["name"], LayoutPictures>,
    noise: Texture,
    ink: InkUniforms,
  ) {
    for (const { washes, times } of Object.values(pictures)) {
      for (const texture of [washes, times]) texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
      // A smaller copy would mix the moments of two figures.
      times.generateMipmaps = false;
      times.minFilter = times.magFilter = LinearFilter;
    }
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        ...ink,
        uNoise: { value: noise },
        uSheet: { value: pictures.phone.sheet },
        uWashes: { value: pictures.phone.washes },
        uWashTimes: { value: pictures.phone.times },
        uMiddle: { value: [0, 0] },
        uSize: { value: [1, 1] },
        uSheetBox: { value: [0, 0, 1, 1] },
        uFirstPanel: { value: [0, 0, 1, 1] },
        uSecondPanel: { value: [0, 0, 1, 1] },
        uStains: { value: new Float32Array(STAIN_NAMES.length * 4) },
        uStainColors: { value: STAIN_NAMES.flatMap((name) => STAINS[name]!.color) },
        uWashed: { value: ELEMENT_ORDER.map(() => 0) },
        uBrightness: { value: 1 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1, MESH_STEPS, MESH_STEPS), material);
    this.mesh.frustumCulled = false;
  }

  /** `middles`: where each figure stands on the sheet. */
  layout(home: HomeView, { name, sheet, panels }: Layout, middles: readonly (readonly [number, number])[]): void {
    const { uniforms } = this.mesh.material;
    uniforms.uMiddle!.value = [0, home.centerY];
    uniforms.uSize!.value = [home.width * OVERSIZE, home.height * OVERSIZE];
    uniforms.uSheetBox!.value = sheet;
    [uniforms.uFirstPanel!.value, uniforms.uSecondPanel!.value] = panels;
    const { sheet: picture, washes, times } = this.pictures[name];
    uniforms.uSheet!.value = picture;
    uniforms.uWashes!.value = washes;
    uniforms.uWashTimes!.value = times;
    const stains = uniforms.uStains!.value as Float32Array;
    // The drawing of a wide screen is larger, and so are its stains.
    const growth = name === "wide" ? 1.5 : 1;
    STAIN_NAMES.forEach((stain, index) => stains.set([...middles[ELEMENT_ORDER.indexOf(stain)]!, STAINS[stain]!.radius * growth], index * 4));
  }

  /** `joy`: once the painting is finished, all colors are a little clearer. */
  update(washes: readonly number[], joy: number): void {
    const { uniforms } = this.mesh.material;
    uniforms.uWashed!.value = washes;
    uniforms.uBrightness!.value = 1 + joy * 0.1;
    const stains = uniforms.uStains!.value as Float32Array;
    STAIN_NAMES.forEach((stain, index) => (stains[index * 4 + 3] = washes[ELEMENT_ORDER.indexOf(stain)]! * (0.85 + 0.15 * joy)));
  }
}
