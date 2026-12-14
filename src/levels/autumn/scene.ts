import type { SceneBuilder, SceneTools } from "../../scene/sceneModule";
import { Cellar } from "./cellar";
import { ELEMENT_ORDER } from "./elements";
import type { PieceData } from "./fruitPiece";
import { Giant } from "./giant";
import { VineLeaves } from "./vineLeaves";

/** A dark cellar after the harvest, where the fruits put themselves together into somebody. */
export async function loadCellar({ loadTexture, loadData }: SceneTools): Promise<SceneBuilder> {
  const [pieces, head, harvest, ground, vat, inside, plank] = await Promise.all([
    loadData<Record<string, PieceData>>("pieces.json"),
    ...["head", "harvest", "ground", "vat", "vat-inside", "plank"].map((name) => loadTexture(`${name}.webp`)),
  ] as const);
  return (paintingHeight) => {
    const cellar = new Cellar({ ground: ground!, vat: vat!, inside: inside!, plank: plank! }, paintingHeight);
    const giant = new Giant(pieces, { head: head!, harvest: harvest! }, paintingHeight);
    const leaves = new VineLeaves(pieces, head!, giant.awakening.entrance);
    return {
      modules: [cellar, leaves, giant],
      elements: ELEMENT_ORDER.map((name) => giant.elements[name]),
      finale: [giant.awakening],
    };
  };
}
