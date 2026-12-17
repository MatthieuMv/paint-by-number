import { buildIllustration } from "../../scene/illustration";
import { atlasTiles, loadIllustration, type Artwork, type Cutouts } from "../../scene/illustrationAtlas";
import type { SceneBuilder, SceneTools } from "../../scene/sceneModule";
import { PANEL_WIDTH } from "./card";
import { compose, hillLayout } from "./composition";
import { ELEMENT_ORDER } from "./elements";

const cutouts = {
  red: [16, 16, 1580, 207],
  green: [16, 252, 1590, 186],
  gold: [16, 466, 1520, 181],
  dusk: [16, 675, 1470, 165],
  stand: [16, 865, 1102, 264],
  foal: [16, 1158, 939, 517],
  crown: [986, 1260, 545, 425],
  fan: [1586, 1260, 405, 431],
  lily: [1146, 864, 420, 363],
  poplar: [1740, 16, 257, 641],
} as const satisfies Cutouts;
const hills = ["red", "green", "gold", "dusk"];
const washes = {
  sunlight: ["#f7d8a4", "#f7d8a400"],
  clay: ["#ca714000", "#b45042"],
  meadow: ["#343e2e00", "#354938"],
  plum: ["#41213400", "#402436"],
  teal: ["#1a3b3800", "#183332"],
};
export const TILES = atlasTiles(cutouts, washes);

export function buildLand(art: Artwork, height: number) {
  return buildIllustration(art, height, PANEL_WIDTH, TILES, ELEMENT_ORDER, 2.45, hillLayout, compose);
}

export async function loadLand(tools: SceneTools): Promise<SceneBuilder> {
  const art = await loadIllustration(tools, PANEL_WIDTH, "alps", cutouts, washes, hills,
    (context, name, width, rows) => {
      if (!hills.includes(name)) return;
      // Lose the buried edge while keeping the ridgeline sharp.
      const fade = context.createLinearGradient(0, 0.64 * rows, 0, rows);
      fade.addColorStop(0, "#000");
      fade.addColorStop(1, "#0000");
      context.globalCompositeOperation = "destination-in";
      context.fillStyle = fade;
      context.beginPath();
      context.rect(0, 0, width, rows);
      context.clip();
      context.fillRect(0, 0, width, rows);
    });
  return (height) => buildLand(art, height);
}
