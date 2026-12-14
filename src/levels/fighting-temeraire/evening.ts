import { Color, RepeatWrapping, Vector3, type IUniform, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import { mix } from "../../scene/placement";
import type { SceneElement, SceneMoment } from "../../scene/sceneModule";
import { horizonOf, sideShare, spotOnRiver, type Spots } from "./riverPlaces";

interface Hour {
  /** Top of the sky. */
  zenith: string;
  /** The mist along the horizon: every ship fades into it. */
  haze: string;
  /** The mist around the sun. */
  glow: string;
  /** The light that falls on everything. */
  light: string;
  /** Water at the feet of the viewer. */
  deep: string;
}

/** From a white afternoon to the end of the day, at equal steps. */
const HOURS: readonly Hour[] = [
  { zenith: "#c6c4c2", haze: "#dbd3c5", glow: "#f3ebdc", light: "#f3ebdd", deep: "#a7a096" },
  { zenith: "#bfb4a2", haze: "#dfc79c", glow: "#fbe3a6", light: "#f6dcae", deep: "#8d7c5c" },
  { zenith: "#a49c94", haze: "#d5a973", glow: "#ffcf78", light: "#e8bd8f", deep: "#6f5944" },
  { zenith: "#7f8490", haze: "#c09274", glow: "#ffab5c", light: "#c99c86", deep: "#54463d" },
  { zenith: "#5d6678", haze: "#9c8580", glow: "#f58e4a", light: "#a08d88", deep: "#3b373f" },
];

/** Middle of the sun: high at first, then just over the water. The last color leaves it a little above, the finale lets it touch. */
const SUN: Record<"high" | "low" | "touching", Spots> = {
  high: { portrait: { x: 2.35, y: 9.1, height: 0.42 }, landscape: { x: 7.5, y: 4.3, height: 0.4 } },
  low: { portrait: { x: 2.35, y: 5.75, height: 0.5 }, landscape: { x: 7.5, y: 1.5, height: 0.5 } },
  touching: { portrait: { x: 2.35, y: 5.08, height: 0.56 }, landscape: { x: 7.5, y: 0.86, height: 0.56 } },
};
const SUNSET_SECONDS = 16;

type ColorName = keyof Hour;

/** The hour of the day, shared by the sky, the water and every ship. Each finished color moves it on. */
export class Evening {
  /** From 0, a white afternoon, to 1, nightfall. */
  hour = 0;
  readonly sunset: SceneElement = { entrance: new Entrance(SUNSET_SECONDS, "sine.inOut"), destination: () => new Vector3(0, 0, 0) };
  readonly uniforms = {
    uTime: { value: 0 } as IUniform<number>,
    uHorizon: { value: 0 } as IUniform<number>,
    /** Place and radius. */
    uSun: { value: [0, 0, 1] } as IUniform<number[]>,
    uGlowIn: { value: 0 } as IUniform<number>,
    uMistIn: { value: 0 } as IUniform<number>,
    uSunset: { value: 0 } as IUniform<number>,
    uHour: { value: 0 } as IUniform<number>,
    /** 1 while the mist has taken the far ships back, for the white one. */
    uRetreat: { value: 0 } as IUniform<number>,
    uMist: { value: null } as unknown as IUniform<Texture>,
    uZenith: { value: new Color() },
    uHaze: { value: new Color() },
    uGlow: { value: new Color() },
    uLight: { value: new Color() },
    uDeep: { value: new Color() },
  };
  private readonly colors: Record<ColorName, readonly Color[]>;
  private high = { x: 0, y: 0, height: 1 };
  private low = this.high;
  private touching = this.high;

  constructor(
    mist: Texture,
    /** Everything that the colors bring: their arrival is what makes it later. */
    private readonly arrivals: () => readonly SceneElement[],
    private readonly glow: SceneElement,
    private readonly mistBank: SceneElement,
  ) {
    mist.wrapS = mist.wrapT = RepeatWrapping;
    this.uniforms.uMist.value = mist;
    // The shaders work directly in display colors, so nothing is converted to linear light.
    const read = (name: ColorName): readonly Color[] => HOURS.map((hour) => new Color().setStyle(hour[name], "srgb-linear"));
    this.colors = { zenith: read("zenith"), haze: read("haze"), glow: read("glow"), light: read("light"), deep: read("deep") };
  }

  get sun(): { x: number; y: number } {
    const [x, y] = this.uniforms.uSun.value;
    return { x: x!, y: y! };
  }

  layout(home: HomeView): void {
    this.uniforms.uHorizon.value = horizonOf(home);
    this.high = spotOnRiver(home, SUN.high);
    this.low = spotOnRiver(home, SUN.low);
    this.touching = spotOnRiver(home, SUN.touching);
    // Where little is seen above the canvas, the sun still starts well over the far ships.
    this.high.height = this.low.height = mix(this.high.height, SUN.low.landscape.height, sideShare(home));
  }

  update({ time }: SceneMoment): void {
    const arrivals = this.arrivals();
    this.hour = arrivals.reduce((sum, { entrance }) => sum + entrance.presence, 0) / arrivals.length;
    const sunset = this.sunset.entrance.presence;
    const { uniforms } = this;
    uniforms.uTime.value = time;
    uniforms.uGlowIn.value = this.glow.entrance.presence;
    uniforms.uMistIn.value = this.mistBank.entrance.presence;
    uniforms.uSunset.value = sunset;
    uniforms.uHour.value = this.hour;
    const between = (name: "x" | "y" | "height"): number => mix(mix(this.high[name], this.low[name], this.hour), this.touching[name], sunset);
    uniforms.uSun.value = [between("x"), between("y"), between("height")];
    const step = Math.min(this.hour * (HOURS.length - 1), HOURS.length - 1.001);
    const before = Math.floor(step);
    const set = (color: Color, name: ColorName): void => void color.lerpColors(this.colors[name][before]!, this.colors[name][before + 1]!, step - before);
    set(uniforms.uZenith.value, "zenith");
    set(uniforms.uHaze.value, "haze");
    set(uniforms.uGlow.value, "glow");
    set(uniforms.uLight.value, "light");
    set(uniforms.uDeep.value, "deep");
  }
}

/** The air between the viewer and things. Every place is in painting units, as seen in the framed view. */
export const AIR = /* glsl */ `
  uniform float uTime;
  uniform float uHorizon;
  uniform vec3 uSun;
  uniform float uGlowIn;
  uniform float uMistIn;
  uniform float uSunset;
  uniform float uHour;
  uniform sampler2D uMist;
  uniform vec3 uZenith;
  uniform vec3 uHaze;
  uniform vec3 uGlow;
  uniform vec3 uLight;
  uniform vec3 uDeep;

  /** How much of the light of the sun hangs in the mist here: wide along the water, and narrower above. */
  float glowAt(vec2 place) {
    vec2 away = (place - uSun.xy) * vec2(0.5, 0.8);
    float far = length(away);
    return (exp(-far * 0.62) * 0.62 + exp(-far * 1.9) * 0.38) * (0.3 + 0.7 * uGlowIn);
  }

  vec3 airAt(vec2 place) {
    return mix(uHaze, uGlow, glowAt(place));
  }

  /** The bank of mist that lies on the far water, in slow patches. */
  float mistAt(vec2 place) {
    float up = (place.y - uHorizon - 0.12) / 0.95;
    float band = exp(-up * up);
    float patches = texture2D(uMist, vec2(place.x * 0.045 + uTime * 0.0045, place.y * 0.11)).g;
    // In the white afternoon nobody can tell the river from the sky.
    float first = max(1.0 - uHour * 5.0, 0.0);
    return band * clamp(0.24 + 0.8 * first + uMistIn * 0.66 * smoothstep(0.15, 0.8, patches), 0.0, 1.0);
  }
`;

/** Passes the place in the framed view, in painting units, whatever the depth. */
export const PLACED_VERTEX = /* glsl */ `
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform vec4 uPlace;
  void main() {
    vPicture = position.xy + vec2(0.5, 0.0);
    vPlace = uPlace.xy + position.xy * uPlace.zw;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
