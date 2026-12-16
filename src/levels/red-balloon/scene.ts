import { buildIllustration } from "../../scene/illustration";
import type { Artwork } from "../../scene/illustrationAtlas";
import type { SceneBuilder, SceneTools } from "../../scene/sceneModule";
import { loadArtwork, TILES } from "./art";
import { PANEL_WIDTH } from "./card";
import { compose, rooftops } from "./composition";
import { ELEMENT_ORDER } from "./elements";

export function buildRooftops(art: Artwork, height: number) {
  const scene = buildIllustration(art, height, PANEL_WIDTH, TILES, ELEMENT_ORDER, 2.75, rooftops, compose);
  const elements = scene.elements.map((element) => ({ ...element, chime: element.name === "thread" }));
  return { ...scene, elements };
}

export async function loadRooftops(tools: SceneTools): Promise<SceneBuilder> {
  const art = await loadArtwork(tools);
  return (height) => buildRooftops(art, height);
}
