import { Group, Vector2, Vector3, Vector4, type IUniform, type Mesh, type Object3D, type Points } from "three";
import { deviceReducesMotion } from "../../core/comfort";
import { SaveSystem } from "../../core/saveSystem";
import { Entrance } from "../../scene/entrance";
import { scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { OPENINGS, type OpeningName } from "./elements";
import { fitGarden, settle, type GardenFit, type ThingName } from "./gardenPlaces";

/** One swing of the garden, there and back. Everything in it follows this clock. */
export const SWING_SECONDS = 8;
/** The garden rises at both ends of its way, so that it swings instead of sliding. */
const RISE = 0.25;
/** The garden holds still while the player looks closely at the canvas: small regions must be easy to hit. */
const CALM_ZOOM = { start: 1.3, end: 2 };
/** Once finished, the garden swings wider for a moment, then comes back. */
const FINALE_SWING = 0.9;
const OPENING_SECONDS = 1.9;
const FINALE_SECONDS = 5;
const SETTINGS_CHECK_SECONDS = 1;
/** When the player asks for less motion, the garden comes to rest in this time instead of jumping. */
const REST_SECONDS = 1;
/** Half the width of the canvas, in painting units. */
const CANVAS_HALF_WIDTH = 5;
/** Light that stays on the park at the border of the finished canvas. A wide screen shows much more sky around it than a phone. */
const LIGHT_AT_CANVAS = { tall: 0.8, wide: 0.6 };

/** Distance behind the canvas, order of drawing, and how far it swings, in painting units. The canvas and its swing do not move. */
export const LAYERS = {
  park: { depth: 7, order: -90, reach: 0.05 },
  statues: { depth: 5, order: -80, reach: 0.12 },
  thicket: { depth: 2, order: -70, reach: 0.26 },
  sprays: { depth: 1.6, order: -60, reach: 0.31 },
  finds: { depth: 1.3, order: -50, reach: 0.33 },
  light: { depth: 1.1, order: -40, reach: 0.2 },
  frame: { depth: 0.9, order: -30, reach: 0.4 },
  swing: { depth: 0.25, order: -20, reach: 0 },
  // Leans on the upper edge of the canvas: any further back, it would slip along the edge when the view moves.
  tucked: { depth: 0.04, order: -15, reach: 0 },
  petals: { depth: 0.15, order: -10, reach: 0 },
} as const;
export type LayerName = keyof typeof LAYERS;

/** Everything at one depth. Inside of it, places are the ones seen from the framed view, in painting units. */
export class GardenLayer extends Group {
  constructor(private readonly layer: LayerName) {
    super();
    this.position.z = -LAYERS[layer].depth;
  }

  fit(home: HomeView): void {
    const scale = scaleAtDepth(home, LAYERS[this.layer].depth);
    this.scale.setScalar(scale);
    this.position.y = home.centerY * (1 - scale);
  }

  /** Later ones in the same layer are drawn over the first. */
  hold(mesh: Mesh | Points): void {
    mesh.frustumCulled = false;
    mesh.renderOrder = LAYERS[this.layer].order + this.children.length * 0.01;
    this.add(mesh);
  }
}

/** Moves what stands in the garden. Needs `reach`, in painting units. */
export const SWAY = /* glsl */ `
  uniform vec2 uSway;
  vec2 swayed(vec2 place, float reach) {
    return place + uSway * reach;
  }
`;

/** At the end, the canvas is the brightest place: the garden is in its shade, and in full sun far away. Needs `uFinale`, and a place around the canvas. */
export const SHADE = /* glsl */ `
  uniform vec3 uShade;
  const float SHADE_REACH = 8.0;
  float shadeAt(vec2 place) {
    float distance = length(max(abs(place) - uShade.xy, 0.0));
    return mix(1.0, mix(uShade.z, 1.0, smoothstep(0.0, SHADE_REACH, distance)), uFinale);
  }
`;

type SharedName = "uTime" | "uFinale" | "uAwake";

/** The swing of the whole garden, and the holes in its leaves: read by everything else in the scene. */
export class Garden implements SceneModule {
  readonly objects: Object3D[] = [];
  readonly shared: Record<SharedName, IUniform<number>> & { uSway: IUniform<Vector2>; uShade: IUniform<Vector3> } = {
    uTime: { value: 0 },
    uFinale: { value: 0 },
    uAwake: { value: 0 },
    uSway: { value: new Vector2() },
    uShade: { value: new Vector3(CANVAS_HALF_WIDTH, 1, 1) },
  };
  readonly uHoles: IUniform<Vector4[]> = { value: OPENINGS.map(() => new Vector4(0, 0, 1, 1)) };
  readonly uPresence: IUniform<number[]> = { value: OPENINGS.map(() => 0) };
  /** Half the width and height of the window that stays open at the end, and the height of its middle. */
  readonly uWindow: IUniform<Vector3> = { value: new Vector3(1, 1, 0) };
  readonly openings: Record<OpeningName, SceneElement>;
  readonly finale: SceneElement = { entrance: new Entrance(FINALE_SECONDS, "sine.inOut"), destination: () => new Vector3() };
  fit: GardenFit | null = null;
  private readonly saves = SaveSystem.forBrowser();
  private isStill = false;
  /** From 0, at rest, to 1. Unknown until the settings are read: the garden of a player who wants no motion never starts. */
  private liveliness: number | null = null;
  private lastTime = 0;
  private nextCheck = 0;

  constructor(canvasHeight: number) {
    this.shared.uShade.value.y = canvasHeight / 2;
    this.openings = Object.fromEntries(
      OPENINGS.map((name, index): [OpeningName, SceneElement] => [
        name,
        {
          entrance: new Entrance(OPENING_SECONDS, "back.out(1.3)"),
          destination: () => new Vector3(this.uHoles.value[index]!.x, this.uHoles.value[index]!.y, 0),
        },
      ]),
    ) as Record<OpeningName, SceneElement>;
  }

  layout(home: HomeView): void {
    const fit = fitGarden(home);
    this.fit = fit;
    OPENINGS.forEach((name, index) => {
      const { x, y, width, height } = fit.plan.holes[name];
      const place = settle(fit, x, y);
      this.uHoles.value[index]!.set(place.x, place.y, width * fit.scale, height * fit.scale);
    });
    const { width, height, y } = fit.plan.window;
    this.shared.uShade.value.z = fit.isWide ? LIGHT_AT_CANVAS.wide : LIGHT_AT_CANVAS.tall;
    this.uWindow.value.set(width * fit.scale, height * fit.scale, settle(fit, 0, y).y);
  }

  update({ time, awake, zoom }: SceneMoment): void {
    if (time >= this.nextCheck || time < this.nextCheck - SETTINGS_CHECK_SECONDS) {
      this.nextCheck = time + SETTINGS_CHECK_SECONDS;
      this.isStill = this.saves.loadSettings().reducedMotion ?? deviceReducesMotion();
    }
    OPENINGS.forEach((name, index) => (this.uPresence.value[index] = this.openings[name].entrance.presence));
    const finale = this.finale.entrance.presence;
    this.shared.uTime.value = time;
    this.shared.uAwake.value = awake;
    this.shared.uFinale.value = finale;

    const closeness = Math.min(Math.max((zoom - CALM_ZOOM.start) / (CALM_ZOOM.end - CALM_ZOOM.start), 0), 1);
    const wider = 1 + FINALE_SWING * Math.sin(finale * Math.PI);
    const wanted = this.isStill ? 0 : 1;
    const step = Math.max(time - this.lastTime, 0) / REST_SECONDS;
    this.lastTime = time;
    this.liveliness = this.liveliness === null ? wanted : Math.min(Math.max(wanted, this.liveliness - step), this.liveliness + step);
    const strength = this.liveliness * (1 - closeness) * wider;
    const way = Math.sin((time / SWING_SECONDS) * Math.PI * 2);
    this.shared.uSway.value.set(way * strength, way * way * RISE * strength);
  }

  /** The place of the foot and the width of a thing, on this screen. */
  spotOf(name: ThingName): { x: number; y: number; width: number } {
    const fit = this.fit!;
    const { x, y, width, aside = 0 } = fit.plan.things[name];
    return { ...settle(fit, x + aside * fit.drop, y), width: width * fit.scale };
  }
}
