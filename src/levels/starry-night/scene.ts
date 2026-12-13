import type { LayerSettings } from "../../config/sceneConfig";
import { Easel } from "../../scene/modules/easel";
import { Fireflies } from "../../scene/modules/fireflies";
import { Landscape } from "../../scene/modules/landscape";
import { LitWindows } from "../../scene/modules/litWindows";
import { Mist } from "../../scene/modules/mist";
import { Sky } from "../../scene/modules/sky";
import { Stars } from "../../scene/modules/stars";
import type { SceneBuilder, SceneTools } from "../../scene/sceneModule";

/** Index of the layer that carries the lit windows. */
const VILLAGE = 1;

const LAYERS: LayerSettings[] = [
  {
    texture: "hills.webp",
    depth: 60,
    aspect: 2048 / 620,
    groundLine: 0.3,
    portrait: { x: 0, y: -3.6, width: 19 },
    landscape: { x: 0, y: -0.9, width: 30 },
    sway: 0,
    swayFrequency: 0,
    hasGround: true,
    tint: [0.62, 0.68, 0.84],
  },
  {
    texture: "village.webp",
    depth: 36,
    aspect: 2048 / 720,
    groundLine: 0.46,
    portrait: { x: -0.6, y: -4.75, width: 17.5 },
    landscape: { x: 4.2, y: -2.2, width: 27 },
    sway: 0,
    swayFrequency: 0,
    hasGround: true,
    tint: [0.68, 0.74, 0.86],
  },
  {
    texture: "cypress.webp",
    depth: 15,
    aspect: 640 / 1600,
    groundLine: 0.97,
    portrait: { x: -4.15, y: -6.4, width: 5.6 },
    landscape: { x: -7.2, y: -4.6, width: 4.2 },
    sway: 0.012,
    swayFrequency: 0.75,
    hasGround: false,
    tint: [0.78, 0.82, 0.9],
  },
  {
    texture: "meadow.webp",
    depth: 2.4,
    aspect: 2048 / 640,
    groundLine: 0.15,
    portrait: { x: 0, y: -7.3, width: 18 },
    landscape: { x: 0, y: -4.75, width: 27 },
    sway: 0.0035,
    swayFrequency: 1.3,
    hasGround: true,
    tint: [0.8, 0.86, 0.86],
    hidesWhenZoomed: true,
  },
  {
    texture: "foreground.webp",
    depth: -2.6,
    aspect: 2048 / 560,
    groundLine: 0.48,
    portrait: { x: 0.4, y: -9.9, width: 15 },
    landscape: { x: 0.4, y: -6.7, width: 21 },
    sway: 0.008,
    swayFrequency: 1.7,
    hasGround: true,
    tint: [0.75, 0.82, 0.86],
    hidesWhenZoomed: true,
  },
];

/** A field at night. Each color lights a star, the village wakes up, and the fireflies come out. */
export async function loadStarryScene(tools: SceneTools): Promise<SceneBuilder> {
  const [wood, village, layers] = await Promise.all([
    tools.loadTexture("wood.webp"),
    tools.loadData<{ windows: [number, number][] }>("village.json"),
    Promise.all(LAYERS.map((layer) => tools.loadTexture(layer.texture))),
  ]);
  return (paintingHeight) => {
    const easel = new Easel(paintingHeight, wood);
    const landscape = new Landscape(LAYERS, layers, easel.flame);
    return {
      modules: [new Sky(tools), easel, landscape, new LitWindows(village.windows, landscape.objects[VILLAGE]!), new Mist(tools.noise), new Fireflies()],
      createAwakening: (colorCount) => new Stars(colorCount, paintingHeight),
    };
  };
}
