import type { Texture } from "three";
import type { LayerSettings } from "../../config/sceneConfig";
import { Easel } from "../../scene/modules/easel";
import { Fireflies } from "../../scene/modules/fireflies";
import { Landscape } from "../../scene/modules/landscape";
import { LitWindows } from "../../scene/modules/litWindows";
import { Meteors } from "../../scene/modules/meteors";
import { Mist } from "../../scene/modules/mist";
import { Sky } from "../../scene/modules/sky";
import { Stars } from "../../scene/modules/stars";
import type { SceneBuilder, SceneElement, SceneTools } from "../../scene/sceneModule";

type LayerName =
  | "dawn" | "swirl" | "smallSwirl" | "mountains" | "hills" | "grove" | "village" | "church" | "smoke" | "smallCypress"
  | "wheat" | "haystacks" | "cypress" | "chair" | "meadow" | "poppies" | "foreground" | "irises"; // prettier-ignore

const STILL = { sway: 0, swayFrequency: 0 };
const IN_THE_SKY = { ...STILL, hasGround: false, groundLine: 0.5 };

/** From the farthest to the closest. On a phone the land is seen below the canvas, on a wide screen on both sides. */
const LAYERS: Record<LayerName, LayerSettings> = {
  dawn: { texture: "dawn.webp", depth: 89, aspect: 2048 / 420, ...IN_THE_SKY, isEndless: true, portrait: { x: 0, y: -4.3, width: 16 }, landscape: { x: 0, y: 0.7, width: 24 }, tint: [0.62, 0.66, 0.7] },
  swirl: { texture: "swirl.webp", depth: 88, aspect: 1, ...IN_THE_SKY, portrait: { x: -2, y: 6.9, width: 6.4 }, landscape: { x: -7.6, y: 2.5, width: 4.6 }, tint: [0.66, 0.72, 0.82], spinPeriod: 300 },
  smallSwirl: { texture: "small-swirl.webp", depth: 87, aspect: 1, ...IN_THE_SKY, portrait: { x: 2.9, y: 5, width: 3 }, landscape: { x: 6.4, y: 0.9, width: 2.5 }, tint: [0.62, 0.7, 0.82], spinPeriod: -240 },
  mountains: { texture: "mountains.webp", depth: 64, aspect: 2048 / 480, ...STILL, groundLine: 0.39, hasGround: true, portrait: { x: 0, y: -4.7, width: 17 }, landscape: { x: 0, y: -0.5, width: 30 }, tint: [0.42, 0.48, 0.68] },
  hills: { texture: "hills.webp", depth: 58, aspect: 2048 / 420, ...STILL, groundLine: 0.26, hasGround: true, portrait: { x: 0, y: -5.1, width: 17 }, landscape: { x: 0, y: -1.2, width: 30 }, tint: [0.46, 0.54, 0.72] },
  grove: { texture: "grove.webp", depth: 48, aspect: 2048 / 460, ...STILL, groundLine: 0.41, hasGround: true, portrait: { x: 0, y: -5.8, width: 14 }, landscape: { x: 0, y: -2.1, width: 25 }, tint: [0.7, 0.76, 0.84] },
  village: { texture: "village.webp", depth: 36, aspect: 2048 / 720, ...STILL, groundLine: 0.46, hasGround: true, portrait: { x: -0.6, y: -6, width: 17.5 }, landscape: { x: 4.2, y: -2.5, width: 27 }, tint: [0.68, 0.74, 0.86] },
  church: { texture: "church.webp", depth: 35.5, aspect: 300 / 320, ...STILL, groundLine: 0.93, hasGround: false, portrait: { x: 0.9, y: -6.15, width: 2.6 }, landscape: { x: 8.3, y: -2.75, width: 3.8 }, tint: [0.72, 0.78, 0.9] },
  smoke: { texture: "smoke.webp", depth: 35, aspect: 260 / 520, sway: 0.05, swayFrequency: 0.5, groundLine: 0.97, hasGround: false, portrait: { x: 2.7, y: -6.1, width: 0.7 }, landscape: { x: 7.2, y: -2.6, width: 0.9 }, tint: [0.7, 0.76, 0.86] },
  smallCypress: { texture: "cypress.webp", depth: 30, aspect: 640 / 1600, sway: 0.01, swayFrequency: 0.8, groundLine: 0.97, hasGround: false, portrait: { x: 4.5, y: -6.9, width: 1.1 }, landscape: { x: 9.3, y: -3.6, width: 1.5 }, tint: [0.78, 0.84, 0.92] },
  wheat: { texture: "wheat.webp", depth: 24, aspect: 2048 / 420, sway: 0.003, swayFrequency: 1.1, groundLine: 0.22, hasGround: true, portrait: { x: 0, y: -6.6, width: 16 }, landscape: { x: 0, y: -3.6, width: 25 }, tint: [0.72, 0.72, 0.74] },
  haystacks: { texture: "haystacks.webp", depth: 20, aspect: 900 / 480, ...STILL, groundLine: 0.94, hasGround: false, portrait: { x: 1.9, y: -7.2, width: 3.6 }, landscape: { x: -5.5, y: -3.95, width: 4 }, tint: [0.96, 0.9, 0.84] },
  cypress: { texture: "cypress.webp", depth: 15, aspect: 640 / 1600, sway: 0.012, swayFrequency: 0.75, groundLine: 0.97, hasGround: false, portrait: { x: -4.15, y: -7, width: 5.6 }, landscape: { x: -8.2, y: -4.7, width: 3.8 }, tint: [0.78, 0.82, 0.9] },
  meadow: { texture: "meadow.webp", depth: 2.4, aspect: 2048 / 640, sway: 0.0035, swayFrequency: 1.3, groundLine: 0.15, hasGround: true, portrait: { x: 0, y: -7.7, width: 18 }, landscape: { x: 0, y: -4.75, width: 27 }, tint: [0.8, 0.86, 0.86], hidesWhenZoomed: true },
  poppies: { texture: "poppies.webp", depth: 1.8, aspect: 2048 / 300, sway: 0.002, swayFrequency: 1.4, groundLine: 0.3, hasGround: false, isEndless: true, portrait: { x: 0.6, y: -8.1, width: 15 }, landscape: { x: 0, y: -4.8, width: 24 }, tint: [0.78, 0.74, 0.8], hidesWhenZoomed: true },
  chair: { texture: "chair.webp", depth: 1, aspect: 560 / 860, ...STILL, groundLine: 0.97, hasGround: false, portrait: { x: 3.7, y: -8.7, width: 2.1 }, landscape: { x: 6.1, y: -5, width: 1.8 }, tint: [0.72, 0.74, 0.82], hidesWhenZoomed: true },
  foreground: { texture: "foreground.webp", depth: -2.6, aspect: 2048 / 560, sway: 0.008, swayFrequency: 1.7, groundLine: 0.48, hasGround: true, portrait: { x: 0.4, y: -10.3, width: 15 }, landscape: { x: 0.4, y: -6.7, width: 21 }, tint: [0.75, 0.82, 0.86], hidesWhenZoomed: true },
  irises: { texture: "irises.webp", depth: 0.8, aspect: 1100 / 760, sway: 0.01, swayFrequency: 1.2, groundLine: 1, hasGround: false, portrait: { x: -3.3, y: -9.8, width: 3.8 }, landscape: { x: -6.7, y: -5.9, width: 3.2 }, tint: [0.78, 0.8, 0.9], hidesWhenZoomed: true },
}; // prettier-ignore

/** Great stars that light up together. */
const STAR_GROUPS = [1, 2, 2, 3, 2, 3];

/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 30 colors.
 * Land, sky and close things take turns, so no two colors in a row feel the same.
 */
export const NIGHT_ORDER = [
  "dawn", "mountains", "morningStar", "wheat", "village", "dust", "cypress", "windows", "firstStars", "irises", "hills",
  "fireflies", "church", "swirl", "haystacks", "secondStars", "poppies", "grove", "moreWindows", "chair", "thirdStars",
  "smoke", "foreground", "fourthStars", "smallCypress", "mist", "shootingStar", "smallSwirl", "lastStars", "moon",
] as const; // prettier-ignore

/** A field at night, almost empty. Each color paints a piece of it, until the sky of the painting is all around. */
export async function loadStarryScene(tools: SceneTools): Promise<SceneBuilder> {
  const names = Object.keys(LAYERS) as LayerName[];
  const [wood, lights, pictures] = await Promise.all([
    tools.loadTexture("wood.webp"),
    tools.loadData<Record<"village" | "church", [number, number][]>>("village.json"),
    Promise.all(names.map((name) => tools.loadTexture(LAYERS[name].texture))),
  ]);
  return (paintingHeight) => {
    const easel = new Easel(paintingHeight, wood);
    const textures = Object.fromEntries(names.map((name, index) => [name, pictures[index]!])) as Record<LayerName, Texture>;
    const landscape = new Landscape(LAYERS, textures, tools.noise, easel.flame);
    const { meadow, village, church } = landscape.elements;
    // The only ground there is at first.
    meadow.entrance.show(true);
    const isEarly = (_: unknown, index: number): boolean => index % 2 === 0;
    const windows = new LitWindows(lights.village.filter(isEarly), village.mesh);
    const moreWindows = new LitWindows(
      lights.village.filter((place, index) => !isEarly(place, index)),
      village.mesh,
    );
    const churchWindows = new LitWindows(lights.church, church.mesh);
    const stars = new Stars(STAR_GROUPS, paintingHeight);
    const [morningStar, firstStars, secondStars, thirdStars, fourthStars, lastStars] = stars.groups as [SceneElement, SceneElement, SceneElement, SceneElement, SceneElement, SceneElement];
    const [mist, fireflies, shootingStar, starShower] = [new Mist(tools.noise), new Fireflies(), new Meteors(1, 16, 7), new Meteors(5, 9, 19)];
    const elements: Record<(typeof NIGHT_ORDER)[number], SceneElement> = {
      ...landscape.elements,
      ...{ morningStar, firstStars, secondStars, thirdStars, fourthStars, lastStars, windows, moreWindows, mist, fireflies, shootingStar },
      dust: stars.dust,
      moon: stars.moon,
    };
    return {
      modules: [new Sky(tools), easel, landscape, windows, moreWindows, churchWindows, mist, fireflies, stars, shootingStar, starShower],
      elements: NIGHT_ORDER.map((name) => elements[name]),
      finale: [starShower, churchWindows],
    };
  };
}
