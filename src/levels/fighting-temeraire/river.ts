import { Mesh, MirroredRepeatWrapping, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { AIR, PLACED_VERTEX, type Evening } from "./evening";
import { horizonOf, RIVER_DEPTH, sideShare, spotOnRiver, type Spots } from "./riverPlaces";

/** The river goes past the edges of the view, because the camera leans and steps back. */
const OVERSIZE = 2;
/** Drawn after the canvas, which hides its middle, and before all the ships. */
const DRAWN_AFTER_CANVAS = 1;

/** Size of the skies, in painting units. */
const SKY = { portrait: { width: 17, height: 7 }, landscape: { width: 30, height: 8.5 } };
/** Middle and height of what is laid over the sky. Their width follows from the picture. */
const CLOUDS: Record<"blue" | "gold", Spots> = {
  blue: { portrait: { x: -1.2, y: 9.4, height: 3.4 }, landscape: { x: -5.4, y: 4.4, height: 3.6 } },
  gold: { portrait: { x: -0.6, y: 7.5, height: 2.6 }, landscape: { x: 4.5, y: 3.7, height: 3 } },
};
const CLOUD_ASPECT = 1024 / 320;
const CRIMSON = { portrait: 3.4, landscape: 3.9, aspect: 1024 / 524 };
const BANK = { portrait: { width: 12.5, height: 1.15 }, landscape: { width: 15, height: 1.35 } };
const MOON: Spots = { portrait: { x: -3.6, y: 9.0, height: 0.3 }, landscape: { x: -7.3, y: 4.55, height: 0.3 } };

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uPale;
  uniform sampler2D uGold;
  uniform sampler2D uDusk;
  uniform sampler2D uWater;
  uniform sampler2D uBank;
  uniform sampler2D uCrimson;
  uniform sampler2D uBlueClouds;
  uniform sampler2D uGoldClouds;
  uniform vec3 uSkies;
  uniform vec2 uSkySize;
  uniform vec4 uBluePlace;
  uniform vec4 uGoldPlace;
  uniform vec2 uCrimsonSize;
  uniform vec2 uBankSize;
  uniform vec3 uMoon;
  uniform float uBlueIn;
  uniform float uGoldIn;
  uniform float uCrimsonIn;
  uniform float uBankIn;
  uniform float uPathIn;
  uniform float uRedIn;
  uniform float uNightIn;
  uniform float uMoonIn;
  ${AIR}

  const float SKY_GRAY = 0.62;

  /** Clouds that change the sky behind them: middle gray changes nothing. Their edges appear last. */
  vec3 cloudsOver(sampler2D clouds, vec4 frame, vec2 place, float presence) {
    vec2 picture = (place - frame.xy) / frame.zw + 0.5;
    vec2 inside = step(abs(picture - 0.5), vec2(0.5));
    vec3 change = texture2D(clouds, picture, (1.0 - presence) * 4.0).rgb * 2.0;
    return mix(vec3(1.0), change, presence * inside.x * inside.y);
  }

  /** The sky at this height over the horizon. The water asks for it too. */
  vec3 skyAt(vec2 place, float sunShare) {
    float up = min(place.y / uSkySize.y, 1.0);
    vec2 picture = vec2(place.x / uSkySize.x + 0.5 + uTime * 0.00035, place.y / uSkySize.y);
    vec3 paint = vec3(0.0);
    if (uSkies.x > 0.0) paint += uSkies.x * texture2D(uPale, picture).rgb;
    if (uSkies.y > 0.0) paint += uSkies.y * texture2D(uGold, picture).rgb;
    if (uSkies.z > 0.0) paint += uSkies.z * texture2D(uDusk, picture).rgb;
    paint /= SKY_GRAY;
    vec2 whole = vec2(place.x, place.y + uHorizon);
    if (uBlueIn > 0.0) paint *= cloudsOver(uBlueClouds, uBluePlace, whole, uBlueIn);
    if (uGoldIn > 0.0) paint *= cloudsOver(uGoldClouds, uGoldPlace, whole, uGoldIn);

    vec3 zenith = mix(uZenith, uZenith * vec3(0.66, 0.76, 0.92), uNightIn);
    vec3 color = mix(uHaze, zenith, smoothstep(0.0, 1.0, up * 1.05));
    float glow = glowAt(whole);
    color = mix(color, uGlow, glow * 0.92);
    // In the heart of the light, the strokes are thinner.
    // At the end of the day the pink of the paint goes out, and its touch remains.
    paint = mix(paint, vec3(dot(paint, vec3(0.3, 0.55, 0.15))), 0.45 * smoothstep(0.6, 1.0, uHour));
    color *= mix(vec3(1.0), paint, 0.95 - 0.45 * glow);

    if (uCrimsonIn > 0.0) {
      vec2 fire = (whole - uSun.xy - vec2(0.0, uCrimsonSize.y * 0.36)) / uCrimsonSize + 0.5;
      vec4 stroke = texture2D(uCrimson, fire, (1.0 - uCrimsonIn) * 4.0);
      float inside = step(abs(fire.x - 0.5), 0.5) * step(abs(fire.y - 0.5), 0.5);
      color = mix(color, stroke.rgb * mix(vec3(1.0), uLight, 0.45) * 1.06, stroke.a * inside * uCrimsonIn * 0.92);
    }

    // The disc: lost in the mist at first, then clear.
    float fromSun = length(whole - uSun.xy);
    float spread = 1.0 + 0.16 * uSunset * smoothstep(0.35, 0.0, place.y);
    float edge = mix(0.5, 0.2, smoothstep(0.0, 0.25, uHour));
    float disc = (1.0 - smoothstep(uSun.z * (1.0 - edge), uSun.z * (1.0 + edge * 0.4), length((whole - uSun.xy) * vec2(1.0 / spread, 1.0)))) * sunShare;
    color += uGlow * exp(-fromSun * 1.5 / uSun.z) * 0.22;
    color = mix(color, mix(vec3(1.0, 0.985, 0.93), uGlow * 1.18 + 0.1, 0.45), disc * (0.5 + 0.5 * uGlowIn));

    if (uMoonIn > 0.0) {
      // A thin crescent scraped out of the paint, lit from the side of the sun.
      vec2 fromMoon = (whole - uMoon.xy) / uMoon.z;
      float full = 1.0 - smoothstep(0.7, 1.15, length(fromMoon));
      float dark = 1.0 - smoothstep(0.7, 1.2, length(fromMoon - vec2(-0.42, 0.2)));
      color += vec3(0.93, 0.93, 0.86) * (max(full - dark, 0.0) * 0.34 + exp(-length(fromMoon) * 1.0) * 0.13) * uMoonIn;
    }
    return color;
  }

  /** Broken strokes of light on the water, under something that shines: narrow far away, and wider toward the viewer. */
  float lightPath(float across, float down, float strokes) {
    // It stops widening near the viewer, where it would set the whole river on fire.
    float width = 0.22 + 0.95 * (1.0 - exp(-down * 0.2));
    float share = exp(-pow(across / width, 2.0));
    float broken = smoothstep(0.47 - 0.1 * share, 0.66, strokes);
    return share * mix(broken, 1.0, 0.28 * exp(-down * 1.6)) * smoothstep(0.0, 0.12, down);
  }

  void main() {
    float up = vPlace.y - uHorizon;
    float down = max(-up, 0.0);
    bool isWater = up < 0.0;

    // Strokes of water: thin and close together in the distance, loose and wide near the viewer.
    float nearness = 1.0 / (1.0 + 0.07 * down);
    vec2 flow = vec2(vPlace.x * 0.17 * nearness + uTime * 0.0022, 0.9 * log(1.0 + 1.9 * down) + 0.24 * down - uTime * 0.0035);
    vec3 strokes = texture2D(uWater, flow).rgb;
    vec3 wide = texture2D(uWater, flow * vec2(0.43, 0.37) + vec2(0.31 - uTime * 0.0035, 0.2)).rgb;
    float ripple = strokes.g * 0.6 + wide.g * 0.4 - 0.5;

    vec2 look = isWater ? vec2(vPlace.x + ripple * (0.4 + 0.22 * down), down * 0.86 + ripple * min(down, 3.0) * 0.9) : vec2(vPlace.x, up);
    vec3 color = skyAt(vec2(look.x, max(look.y, 0.0)), isWater ? 0.08 : 1.0);

    if (uBankIn > 0.0) {
      float height = isWater ? down * 1.5 + abs(ripple) * 1.2 : up;
      vec2 picture = vec2(look.x / uBankSize.x + 0.46, height / uBankSize.y + 0.012);
      vec4 bank = texture2D(uBank, vec2(picture.x, min(picture.y, 0.995)), (1.0 - uBankIn) * 5.0);
      float share = bank.a * smoothstep(0.0, 0.7, uBankIn) * step(picture.y, 1.0) * (isWater ? 0.5 * exp(-down * 1.8) : 1.0);
      // The light of the sun eats the towers in front of it.
      share *= smoothstep(uSun.z * 0.95, uSun.z * 2.6, length(vPlace - uSun.xy));
      vec3 wash = mix(bank.rgb * uLight * 0.95, airAt(vPlace), 0.42);
      color = mix(color, wash, share);
    }

    if (isWater) {
      float near = smoothstep(0.0, 9.0, down);
      color *= mix(vec3(0.95), vec3(0.80, 0.80, 0.79), near);
      color = mix(color, uDeep, 0.12 + 0.5 * near);
      color *= 1.0 + (strokes - 0.5) * (0.55 + 0.1 * near) + (wide - 0.5) * 0.7;
      if (uRedIn > 0.0) {
        float patches = texture2D(uMist, vec2(vPlace.x * 0.05 - uTime * 0.002, down * 0.16)).g;
        float wash = exp(-pow((vPlace.x - uSun.x) / (2.2 + 0.42 * down), 2.0)) * smoothstep(0.1, 0.9, patches + ripple * 1.4) * smoothstep(0.0, 1.2, down);
        color = mix(color, uGlow * vec3(0.74, 0.46, 0.38), wash * mix(0.5, 0.3, near) * uRedIn);
      }
      float shine = strokes.g * 0.42 + wide.g * 0.58 + 0.02 * sin(uTime * 0.9 + down * 7.0 + vPlace.x * 3.0);
      float sunPath = lightPath(vPlace.x - uSun.x, down, shine);
      color = mix(color, uGlow * 1.1 + 0.06, sunPath * (0.22 + 0.7 * uPathIn) * mix(1.0, 0.5, near));
      if (uMoonIn > 0.0) color += vec3(0.80, 0.83, 0.82) * lightPath(vPlace.x - uMoon.x, down, shine) * 0.26 * uMoonIn;
    }

    color = mix(color, airAt(vPlace), mistAt(vPlace) * 0.82);
    // Finer than one step of color, so a slow passage shows no bands.
    color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 150.0;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export interface RiverPictures {
  "sky-pale": Texture;
  "sky-gold": Texture;
  "sky-dusk": Texture;
  water: Texture;
  bank: Texture;
  crimson: Texture;
  "clouds-blue": Texture;
  "clouds-gold": Texture;
}

type WashName = "bank" | "lightPath" | "crimson" | "blueClouds" | "goldClouds" | "redWater" | "eveningBlue" | "moon";

/** Sky, water and far bank on one opaque plane: everything that has no edge. The water repeats the sky, so both always agree. */
export class River implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<WashName, SceneElement>;
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  private places: Record<WashName, { x: number; y: number }>;

  constructor(
    pictures: RiverPictures,
    private readonly evening: Evening,
  ) {
    for (const name of ["sky-pale", "sky-gold", "sky-dusk"] as const) {
      // In a mirror, so no seam shows. The sky goes on above its picture in the same way.
      pictures[name].wrapS = pictures[name].wrapT = MirroredRepeatWrapping;
    }
    pictures.water.wrapS = pictures.water.wrapT = RepeatWrapping;
    pictures.bank.wrapS = MirroredRepeatWrapping;
    const material = new ShaderMaterial({
      vertexShader: PLACED_VERTEX,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        ...evening.uniforms,
        uPale: { value: pictures["sky-pale"] },
        uGold: { value: pictures["sky-gold"] },
        uDusk: { value: pictures["sky-dusk"] },
        uWater: { value: pictures.water },
        uBank: { value: pictures.bank },
        uCrimson: { value: pictures.crimson },
        uBlueClouds: { value: pictures["clouds-blue"] },
        uGoldClouds: { value: pictures["clouds-gold"] },
        uPlace: { value: [0, 0, 1, 1] },
        uSkies: { value: [1, 0, 0] },
        uSkySize: { value: [1, 1] },
        uBluePlace: { value: [0, 0, 1, 1] },
        uGoldPlace: { value: [0, 0, 1, 1] },
        uCrimsonSize: { value: [1, 1] },
        uBankSize: { value: [1, 1] },
        uMoon: { value: [0, 0, 1] },
        ...Object.fromEntries(["uBlueIn", "uGoldIn", "uCrimsonIn", "uBankIn", "uPathIn", "uRedIn", "uNightIn", "uMoonIn"].map((name) => [name, { value: 0 }])),
      },
    });
    const geometry = new PlaneGeometry(1, 1);
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -RIVER_DEPTH;
    this.mesh.renderOrder = DRAWN_AFTER_CANVAS;
    this.objects = [this.mesh];

    const nowhere = { x: 0, y: 0 };
    this.places = { bank: nowhere, lightPath: nowhere, crimson: nowhere, blueClouds: nowhere, goldClouds: nowhere, redWater: nowhere, eveningBlue: nowhere, moon: nowhere };
    const wash = (name: WashName, seconds: number): SceneElement => ({
      entrance: new Entrance(seconds, "sine.inOut"),
      destination: () => new Vector3(this.places[name].x, this.places[name].y, 0),
    });
    this.elements = {
      bank: wash("bank", 6),
      lightPath: wash("lightPath", 5),
      crimson: wash("crimson", 6),
      blueClouds: wash("blueClouds", 6),
      goldClouds: wash("goldClouds", 6),
      redWater: wash("redWater", 6),
      eveningBlue: wash("eveningBlue", 7),
      moon: wash("moon", 6),
    };
  }

  layout(home: HomeView): void {
    const share = sideShare(home);
    const { uniforms } = this.mesh.material;
    const [width, height] = [home.width * OVERSIZE, home.height * OVERSIZE];
    const scale = scaleAtDepth(home, RIVER_DEPTH);
    this.mesh.scale.set(width * scale, height * scale, 1);
    this.mesh.position.y = heightAtDepth(home, RIVER_DEPTH, home.centerY);
    uniforms.uPlace!.value = [0, home.centerY, width, height];
    uniforms.uSkySize!.value = [mix(SKY.portrait.width, SKY.landscape.width, share), mix(SKY.portrait.height, SKY.landscape.height, share)];
    uniforms.uBankSize!.value = [mix(BANK.portrait.width, BANK.landscape.width, share), mix(BANK.portrait.height, BANK.landscape.height, share)];
    const crimson = mix(CRIMSON.portrait, CRIMSON.landscape, share);
    uniforms.uCrimsonSize!.value = [crimson * CRIMSON.aspect, crimson];
    const [blue, gold, moon] = [spotOnRiver(home, CLOUDS.blue), spotOnRiver(home, CLOUDS.gold), spotOnRiver(home, MOON)];
    uniforms.uBluePlace!.value = [blue.x, blue.y, blue.height * CLOUD_ASPECT, blue.height];
    uniforms.uGoldPlace!.value = [gold.x, gold.y, gold.height * CLOUD_ASPECT, gold.height];
    uniforms.uMoon!.value = [moon.x, moon.y, moon.height];

    const horizon = horizonOf(home);
    const { x: sunX } = spotOnRiver(home, { portrait: { x: 2.35, y: 5.75, height: 1 }, landscape: { x: 7.5, y: 1.5, height: 1 } });
    const onWater = mix(-5.4, horizon - 2.4, share);
    this.places = {
      bank: { x: mix(0, 6.5, share), y: horizon + 0.3 },
      lightPath: { x: sunX, y: onWater },
      crimson: { x: sunX, y: horizon + 1.6 },
      blueClouds: blue,
      goldClouds: { x: mix(gold.x, 7, share), y: gold.y },
      redWater: { x: sunX, y: onWater - 0.6 },
      eveningBlue: { x: mix(0, -7, share), y: home.centerY + home.height * 0.45 },
      moon,
    };
  }

  update(_moment: SceneMoment): void {
    const { uniforms } = this.mesh.material;
    const { hour } = this.evening;
    const dusk = Math.min(Math.max((hour - 0.5) / 0.4, 0), 1);
    const gold = Math.min(Math.max((hour - 0.02) / 0.34, 0), 1) * (1 - dusk);
    uniforms.uSkies!.value = [1 - gold - dusk, gold, dusk];
    const { bank, lightPath, crimson, blueClouds, goldClouds, redWater, eveningBlue, moon } = this.elements;
    uniforms.uBankIn!.value = bank.entrance.presence;
    uniforms.uPathIn!.value = lightPath.entrance.presence;
    uniforms.uCrimsonIn!.value = crimson.entrance.presence;
    uniforms.uBlueIn!.value = blueClouds.entrance.presence;
    uniforms.uGoldIn!.value = goldClouds.entrance.presence;
    uniforms.uRedIn!.value = redWater.entrance.presence;
    uniforms.uNightIn!.value = eveningBlue.entrance.presence;
    uniforms.uMoonIn!.value = moon.entrance.presence;
  }
}
