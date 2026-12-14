import { Mesh, MirroredRepeatWrapping, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import { aspectOf, drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { LENS, PLACED_VERTEX } from "./lens";
import type { Projection } from "./projection";
import { ROOM_LIGHT, type RoomLight } from "./roomLight";
import { sideShare, spotOnWall, type Spots } from "./roomPlaces";

export const WALL_DEPTH = 1.6;
/** The wall goes past the edges of the view, because the camera leans. */
const OVERSIZE = 1.8;
/** The canvas hides the wall. This border is still drawn, for when the camera leans. */
const HIDDEN_BORDER = 0.9;

/** On a wide screen the sky stands beside her face: it must not be the brightest thing there. */
const PROJECTED_LIGHT = { portrait: 1, landscape: 0.88 };

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uSky;
  uniform sampler2D uTown;
  uniform sampler2D uTownLight;
  uniform sampler2D uPlaster;
  uniform sampler2D uMap;
  uniform sampler2D uNoise;
  uniform vec4 uProjection;
  uniform vec4 uMapPlace;
  uniform vec2 uCanvas;
  uniform float uSkyIn;
  uniform float uTownIn;
  uniform float uRiverIn;
  uniform float uSunIn;
  uniform float uShadowsIn;
  uniform float uMapIn;
  uniform float uCorner;
  uniform float uTopLine;
  uniform float uProjected;
  ${ROOM_LIGHT}
  ${LENS}

  const float TOWN_TOP = 0.5;

  float softNoise(vec2 place) {
    return texture2D(uNoise, place / 128.0).r * 0.62 + texture2D(uNoise, place * 2.3 / 128.0 + 0.37).r * 0.38;
  }

  float outsideBox(vec2 place, vec2 halfSize) {
    vec2 beyond = abs(place) - halfSize;
    return length(max(beyond, 0.0)) + min(max(beyond.x, beyond.y), 0.0);
  }

  /** The light of the town that reaches this point of the wall. */
  vec3 projectedLight() {
    vec2 view = vec2(0.5 - (vPlace.x - uProjection.x) / uProjection.z, uTopLine - (uProjection.y - vPlace.y) / uProjection.w);
    // Clouds, stretched a little so they go on behind the roofs.
    vec2 skyPlace = vec2(view.x * 1.3 + uTime * 0.0016, 1.0 - clamp(view.y / 0.8, 0.0, 1.0));
    vec3 light = vec3(0.0);
    // Sharp pictures cost one reading, blurred ones twelve: nothing is read for what is not there yet, nor behind the roofs.
    if (uSkyIn > 0.0 && view.y < 0.84) light = throughLens(uSky, skyPlace, focusOf(uSkyIn), vec2(0.12)).rgb * (1.0 - smoothstep(0.62, 0.84, view.y)) * opacityOf(uSkyIn);

    vec2 townPlace = vec2(clamp(view.x, 0.002, 0.998), 1.0 - (view.y - TOWN_TOP) / (1.0 - TOWN_TOP));
    if (townPlace.y < 1.0 && uTownIn + uRiverIn > 0.0) {
      vec3 masks = texture2D(uTownLight, townPlace).rgb;
      float waves = softNoise(vec2(view.x * 70.0 + uTime * 0.25, view.y * 900.0 - uTime * 0.9)) - 0.5;
      float ground = smoothstep(0.2, 0.8, masks.r + masks.b);
      float presence = mix(uTownIn, uRiverIn, ground);
      if (presence > 0.0) {
        vec4 town = throughLens(uTown, townPlace + vec2(waves * 0.007 * masks.r, 0.0), focusOf(presence), vec2(0.06, 0.12));
        float gray = dot(town.rgb, vec3(0.3, 0.55, 0.15));
        vec3 overcast = mix(vec3(gray) * vec3(0.94, 1.0, 1.08), town.rgb, 0.6) * 0.72;
        vec3 sunny = town.rgb * (0.86 + 0.62 * masks.g) + vec3(0.10, 0.06, 0.0) * masks.g;
        town.rgb = mix(overcast, sunny, smoothstep(0.0, 1.0, uSunIn));
        float cloudShadow = smoothstep(0.42, 0.66, softNoise(vec2(view.x * 2.6 + uTime * 0.016, 7.0 + view.y * 1.4)));
        town.rgb *= 1.0 - 0.5 * cloudShadow * uShadowsIn;
        // Where the light plays on the water.
        town.rgb += masks.r * town.b * smoothstep(0.24, 0.42, waves) * 0.5 * uRiverIn;
        light = mix(light, town.rgb, town.a * opacityOf(presence));
      }
    }
    // Below the bank there is nothing more to see of the town.
    light *= smoothstep(1.0, 0.975, view.y) * uProjected;
    // A lens gives a round picture, darker at its border.
    vec2 fromMiddle = (view - vec2(0.5, 0.62)) * vec2(1.0, 0.72);
    return light * (1.0 - smoothstep(0.25, 0.6, length(fromMiddle)));
  }

  void main() {
    if (max(abs(vPlace.x) - uCanvas.x, abs(vPlace.y) - uCanvas.y) < -${HIDDEN_BORDER.toFixed(2)}) discard;
    vec3 surface = texture2D(uPlaster, vPlace * vec2(0.1, 0.08)).rgb * vec3(1.16, 1.13, 1.07);
    surface *= 0.94 + 0.12 * softNoise(vPlace * 0.9);

    float day = daylightAt(vPlace.x);
    if (uMapIn > 0.0) {
      vec2 mapPlace = (vPlace - uMapPlace.xy) / uMapPlace.zw + vec2(0.5, 0.0);
      float blur = 1.0 - focusOf(uMapIn);
      float edge = outsideBox(mapPlace - 0.5, vec2(0.5));
      float mapShare = (1.0 - smoothstep(-0.002 - blur * 0.2, 0.004 + blur * 0.2, edge)) * opacityOf(uMapIn);
      // In the dark it is paper under the light of the town, and must not cut through the roofs.
      mapShare *= mix(0.78, 1.0, day);
      float shadow = mix(0.4, 1.0, day) * exp(-max(outsideBox(mapPlace - vec2(0.515, 0.485), vec2(0.5)), 0.0) * 34.0);
      surface *= 1.0 - 0.45 * shadow * opacityOf(uMapIn);
      surface = mix(surface, throughLens(uMap, clamp(mapPlace, 0.0, 1.0), focusOf(uMapIn), vec2(0.1)).rgb * 1.12, mapShare);
    }

    float across = clamp(vPlace.x / uHalfWidth * 0.5 + 0.5, 0.0, 1.0);
    // The canvas leans on the wall: its shadow is close around it in the dark, and falls to the right by day.
    float around = max(outsideBox(vPlace - mix(vec2(0.0, -0.1), vec2(0.42, -0.2), day), uCanvas), 0.0);
    float canvasShadow = 1.0 - mix(0.6, 0.5, day) * exp(-around * mix(2.6, 1.7, day));

    // The wall of the window is seen against its own light: the darkest of the room, and the town does not reach it.
    float isSide = smoothstep(0.03, -0.03, vPlace.x - uCorner);
    float corner = exp(-abs(vPlace.x - uCorner) * 1.4);
    vec3 dark = surface * (vec3(0.066, 0.052, 0.043) + vec3(0.030, 0.034, 0.042) * uGlow);
    if (day < 1.0) dark += surface * projectedLight() * vec3(0.92, 0.95, 1.02) * (1.0 - isSide * 0.93);
    vec3 daylight = mix(vec3(0.92, 0.91, 0.87), vec3(0.50, 0.465, 0.42), smoothstep(0.0, 1.0, across));
    daylight *= mix(1.0, 0.34, isSide);
    vec3 color = mix(dark, surface * daylight, day) * canvasShadow * (1.0 - 0.35 * corner);
    // Finer than one step of color, so a slow passage from light to dark shows no bands.
    color += (texture2D(uNoise, gl_FragCoord.xy / 128.0).r - 0.5) / 160.0;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const MAP_SPOTS: Spots = { portrait: { x: 1.95, y: 6.7, width: 3.3 }, landscape: { x: 10.4, y: 1.1, width: 7.2 } };

export interface WallPictures {
  sky: Texture;
  town: Texture;
  townLight: Texture;
  plaster: Texture;
  map: Texture;
}

/** The plaster wall of the dark room, with the town that a small hole in the shutter draws on it, and the map that hangs there. */
export class ProjectedWall implements SceneModule {
  readonly objects: Object3D[];
  readonly sky: SceneElement;
  readonly town: SceneElement;
  readonly river: SceneElement;
  readonly sunlight: SceneElement;
  readonly cloudShadows: SceneElement;
  readonly map: SceneElement;
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly mapAspect: number;
  private mapMiddle = { x: 0, y: 0 };

  constructor(
    pictures: WallPictures,
    noise: Texture,
    light: RoomLight,
    private readonly projection: Projection,
    private readonly paintingHeight: number,
    private readonly corner: () => number,
  ) {
    pictures.sky.wrapS = RepeatWrapping;
    pictures.plaster.wrapS = pictures.plaster.wrapT = MirroredRepeatWrapping;
    this.mapAspect = aspectOf(pictures.map);
    const material = new ShaderMaterial({
      vertexShader: PLACED_VERTEX,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        ...light.uniforms,
        uSky: { value: pictures.sky },
        uTown: { value: pictures.town },
        uTownLight: { value: pictures.townLight },
        uPlaster: { value: pictures.plaster },
        uMap: { value: pictures.map },
        uNoise: { value: noise },
        uPlace: { value: [0, 0, 1, 1] },
        uProjection: { value: [0, 0, 1, 1] },
        uMapPlace: { value: [0, 0, 1, 1] },
        uCorner: { value: 0 },
        uTopLine: { value: 0 },
        uProjected: { value: 1 },
        uCanvas: { value: [PAINTING_WIDTH / 2, paintingHeight / 2] },
        ...Object.fromEntries(["uSkyIn", "uTownIn", "uRiverIn", "uSunIn", "uShadowsIn", "uMapIn"].map((name) => [name, { value: 0 }])),
      },
      // Not opaque for the renderer, so that everything is drawn in order of depth.
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -WALL_DEPTH;
    drawInDepthOrder(this.mesh);
    this.objects = [this.mesh];

    const element = (seconds: number, across: number, down: number): SceneElement => ({
      entrance: new Entrance(seconds, "power1.inOut"),
      destination: () => {
        const { x, y } = projection.placeOf(across, down);
        return new Vector3(x, y, -WALL_DEPTH);
      },
    });
    this.sky = element(4.5, 0.5, 0.47);
    this.town = element(4, 0.5, 0.64);
    this.river = element(3.5, 0.5, 0.82);
    this.sunlight = element(4, 0.64, 0.6);
    this.cloudShadows = element(5, 0.35, 0.66);
    this.map = { entrance: new Entrance(3.2, "power1.inOut"), destination: () => new Vector3(this.mapMiddle.x, this.mapMiddle.y, -WALL_DEPTH) };
  }

  layout(home: HomeView): void {
    const { uniforms } = this.mesh.material;
    const [width, height] = [home.width * OVERSIZE, home.height * OVERSIZE];
    const scale = scaleAtDepth(home, WALL_DEPTH);
    this.mesh.scale.set(width * scale, height * scale, 1);
    this.mesh.position.y = heightAtDepth(home, WALL_DEPTH, home.centerY);
    uniforms.uPlace!.value = [0, home.centerY, width, height];
    const { centerX, top, topLine } = this.projection;
    uniforms.uTopLine!.value = topLine;
    uniforms.uProjected!.value = mix(PROJECTED_LIGHT.portrait, PROJECTED_LIGHT.landscape, sideShare(home));
    uniforms.uProjection!.value = [centerX, top, this.projection.width, this.projection.height];
    uniforms.uCorner!.value = this.corner();
    const map = spotOnWall(home, MAP_SPOTS, this.paintingHeight / 2);
    const mapHeight = map.width / this.mapAspect;
    this.mapMiddle = { x: map.x, y: map.y + mapHeight / 2 };
    uniforms.uMapPlace!.value = [map.x, map.y, map.width, mapHeight];
  }

  update(_moment: SceneMoment): void {
    const { uniforms } = this.mesh.material;
    uniforms.uSkyIn!.value = this.sky.entrance.presence;
    uniforms.uTownIn!.value = this.town.entrance.presence;
    uniforms.uRiverIn!.value = this.river.entrance.presence;
    uniforms.uSunIn!.value = this.sunlight.entrance.presence;
    uniforms.uShadowsIn!.value = this.cloudShadows.entrance.presence;
    uniforms.uMapIn!.value = this.map.entrance.presence;
  }
}
