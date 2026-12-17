import { buildIllustration } from "../../scene/illustration";
import type { Artwork } from "../../scene/illustrationAtlas";
import type { SceneBuilder, SceneTools } from "../../scene/sceneModule";
import { loadMooring, TILES } from "./art";
import { PANEL_WIDTH } from "./card";
import { compose, riverLayout } from "./composition";
import { ELEMENT_ORDER } from "./elements";

export function buildRiver(art: Artwork, height: number) {
  return buildIllustration(art, height, PANEL_WIDTH, TILES, ELEMENT_ORDER, 3.7, riverLayout, compose);
}

export async function loadRiver(tools: SceneTools): Promise<SceneBuilder> {
  const art = await loadMooring(tools);
  return (height) => buildRiver(art, height);
}
