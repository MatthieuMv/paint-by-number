import { buildIllustration } from "../../scene/illustration";
import { atlasTiles, loadIllustration, type Artwork, type Cutouts } from "../../scene/illustrationAtlas";
import type { SceneBuilder, SceneTools } from "../../scene/sceneModule";
import { PANEL_WIDTH } from "./card";
import { compose, gardenLayout } from "./composition";
import { ELEMENT_ORDER } from "./elements";

const cutouts = {
  canopy: [16, 16, 1640, 385],
  bed: [16, 430, 1650, 298],
  bough: [16, 756, 1660, 196],
  rope: [16, 980, 1540, 44],
  seat: [16, 1052, 1050, 105],
  dove: [16, 1185, 352, 646],
  trail: [393, 1185, 330, 636],
  spray: [750, 1185, 625, 579],
  roses: [1400, 1185, 500, 507],
} as const satisfies Cutouts;

const washes = {
  pool: ["#0a1c2000", "#122022"],
  mist: ["#26322c", "#7a9993", "#1b3337"],
  floor: ["#111e1b00", "#111e1b"],
};
export const TILES = atlasTiles(cutouts, washes);

export function buildGarden(art: Artwork, height: number) {
  return buildIllustration(art, height, PANEL_WIDTH, TILES, ELEMENT_ORDER, 1.8, gardenLayout, compose);
}

export async function loadGarden(tools: SceneTools): Promise<SceneBuilder> {
  const art = await loadIllustration(tools, PANEL_WIDTH, "vista", cutouts, washes, ["canopy", "bed", "bough"],
    (context, name, width, rows) => {
      // Remove the stray bank at the lower left of the original canopy sheet.
      if (name === "canopy") context.clearRect(0, rows * 0.83, width * 0.26, rows * 0.17 + 1);
    });
  return (height) => buildGarden(art, height);
}
