import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { Cutout, drawInDepthOrder } from "../cutout";
import { Entrance } from "../entrance";
import { heightAtDepth, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";
import { heightAround, sizeAround, type ByScreen } from "../sheetSurroundings";

const WATER_DEPTH = 70;
const WAVES_DEPTH = 8;
const OVERSCAN = 1.7;
const INK_SECONDS = 3.6;
const RISE_SECONDS = 3;
/** The waves at the foot of the balcony roll on a circle, and travel to the right like everything at sea. */
const WAVES = { radius: 0.12, period: 11, speed: 0.09 };

const VERTEX_SHADER = /* glsl */ `
  uniform vec2 uSize;
  varying vec2 vPlace;
  void main() {
    // Distance below the horizon, in painting units.
    vPlace = vec2(position.x, 0.5 - position.y) * uSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  uniform sampler2D uNoise;
  uniform vec3 uBare;
  uniform vec3 uInks[4];
  uniform vec3 uDarkLine;
  uniform vec3 uPaleLine;
  uniform float uReach;
  uniform float uTime;
  uniform float uPresence;

  const float ROWS = 26.0;

  float hash(vec2 place) {
    return fract(sin(dot(place, vec2(41.3, 289.1))) * 4758.5);
  }

  void main() {
    float below = vPlace.y / uReach;
    vec3 color = uBare;
    if (uPresence > 0.0) {
      vec3 water = mix(uInks[0], uInks[1], smoothstep(0.0, 0.1, below));
      water = mix(water, uInks[2], smoothstep(0.08, 0.36, below));
      water = mix(water, uInks[3], smoothstep(0.34, 1.0, below));

      // Short cut lines in rows: close together far away, larger near the balcony.
      float rows = ROWS * pow(clamp(below, 0.0, 1.0), 0.6667);
      float row = floor(rows);
      float share = (row + 0.5) / ROWS;
      float size = (0.34 + 1.1 * sqrt(share)) * sqrt(uReach / 19.0);
      float rowHeight = uReach * 1.5 * sqrt(share) / ROWS;
      float along = (vPlace.x - uTime * 0.16 * size) / (1.9 * size) + hash(vec2(row, 3.0)) * 9.0;
      float cell = floor(along);
      float part = along - cell;
      float curve = 0.085 * size * sin(part * 9.42) + (hash(vec2(cell, row + 7.0)) - 0.5) * rowHeight * 0.4;
      float thickness = 0.036 * size * sqrt(sin(part * 3.1416)) * step(hash(vec2(cell, row)), 0.42) * step(1.0, row);
      float distance = abs((rows - row - 0.5) * rowHeight - curve);
      float softness = fwidth(vPlace.y) * 0.8;
      float line = thickness > 0.0 ? 1.0 - smoothstep(thickness - softness, thickness + softness, distance) : 0.0;
      water = mix(water, hash(vec2(cell, row + 31.0)) < 0.62 ? uDarkLine : uPaleLine, line);

      // The ink runs from the horizon towards the player.
      float edge = below + (texture2D(uNoise, vPlace * vec2(0.02, 0.09)).r - 0.5) * 0.3;
      color = mix(uBare, water, 1.0 - smoothstep(uPresence * 1.4 - 0.16, uPresence * 1.4 - 0.1, edge));
    }
    float fiber = texture2D(uNoise, vPlace * vec2(0.2, 0.033)).r + texture2D(uNoise, vPlace * vec2(0.04, 0.23)).r - 1.0;
    gl_FragColor = vec4(color * (1.0 + fiber * 0.045), 1.0);
  }
`;

export interface BayInks {
  bare: string;
  /** From the horizon to the foot of the balcony. */
  water: [string, string, string, string];
  darkLine: string;
  paleLine: string;
}

export interface BayPlaces {
  horizon: ByScreen;
  /** From the horizon to the darkest water. */
  reach: ByScreen;
  /** Crest and height of the waves against the balcony. */
  waves: { crest: ByScreen; height: ByScreen };
}

/** The bay in front of the balcony: bare paper, until one color fills it with water and another one brings waves. */
export class Bay implements SceneModule, SceneElement {
  readonly entrance = new Entrance(INK_SECONDS, "power1.inOut");
  readonly objects: Object3D[];
  /** Waves that come up against the foot of the balcony. */
  readonly waves: SceneElement;
  private readonly water: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly row: Cutout;
  private home: HomeView | null = null;

  constructor(
    wavesPicture: Texture,
    noise: Texture,
    inks: BayInks,
    private readonly places: BayPlaces,
  ) {
    const toColor = (color: string): Color => new Color().setStyle(color, "srgb-linear");
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uNoise: { value: noise },
        uBare: { value: toColor(inks.bare) },
        uInks: { value: inks.water.map(toColor) },
        uDarkLine: { value: toColor(inks.darkLine) },
        uPaleLine: { value: toColor(inks.paleLine) },
        uSize: { value: [1, 1] },
        uReach: { value: 1 },
        uTime: { value: 0 },
        uPresence: { value: 0 },
      },
      // Transparent, like the cut-outs, so it is drawn after the mountain that it hides the foot of.
      transparent: true,
      depthWrite: false,
    });
    this.water = new Mesh(new PlaneGeometry(1, 1), material);
    this.water.frustumCulled = false;
    this.water.position.z = -WATER_DEPTH;
    drawInDepthOrder(this.water);
    this.row = new Cutout(wavesPicture, noise, { depth: WAVES_DEPTH, extension: 1 });
    this.objects = [this.water, this.row.mesh];
    this.waves = {
      entrance: new Entrance(RISE_SECONDS),
      destination: () => {
        const { home } = this;
        return new Vector3(0, home ? heightAtDepth(home, WAVES_DEPTH, heightAround(home, places.waves.crest) - 0.5) : 0, -WAVES_DEPTH);
      },
    };
  }

  destination(): Vector3 {
    const { home } = this;
    if (!home) return new Vector3(0, 0, -WATER_DEPTH);
    const { horizon, reach } = this.places;
    return new Vector3(0, heightAtDepth(home, WATER_DEPTH, heightAround(home, horizon) - sizeAround(home, reach, "below") * 0.15), -WATER_DEPTH);
  }

  layout(home: HomeView): void {
    this.home = home;
    const scale = scaleAtDepth(home, WATER_DEPTH);
    const horizon = heightAround(home, this.places.horizon);
    const size = [home.width * OVERSCAN, home.height] as const;
    this.water.scale.set(size[0] * scale, size[1] * scale, 1);
    this.water.position.y = heightAtDepth(home, WATER_DEPTH, horizon - size[1] / 2);
    this.water.material.uniforms.uSize!.value = size;
    this.water.material.uniforms.uReach!.value = sizeAround(home, this.places.reach, "below");
    this.placeWaves(0);
  }

  update({ time }: SceneMoment): void {
    this.water.material.uniforms.uTime!.value = time;
    this.water.material.uniforms.uPresence!.value = this.entrance.presence;
    this.placeWaves(time);
  }

  private placeWaves(time: number): void {
    const { home, row } = this;
    const { presence, isVisible } = this.waves.entrance;
    if (!home) return;
    const { crest } = this.places.waves;
    const height = sizeAround(home, this.places.waves.height, "below");
    row.mesh.visible = isVisible;
    const turn = (time / WAVES.period) * Math.PI * 2;
    // They come up behind the floor of the balcony.
    const sunk = (1 - presence) * (height + 0.5);
    const width = home.width * OVERSCAN;
    const pictureWidth = height * row.aspect;
    row.repeat(width, pictureWidth, time * WAVES.speed + Math.cos(turn) * WAVES.radius, true);
    row.place(home, 0, heightAround(home, crest) - height - sunk + Math.sin(turn) * WAVES.radius * 0.6, width, pictureWidth);
  }
}
