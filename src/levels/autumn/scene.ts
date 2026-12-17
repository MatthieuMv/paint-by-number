import type { Texture } from "three";
import { Entrance } from "../../scene/entrance";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { spriteLayer } from "../../scene/spriteLayer";
import { HEIGHT, IMAGES, prepareArt, TILES, WIDTH, type Pictures } from "./art";
import { compose } from "./composition";
import { ELEMENT_ORDER, type Presence } from "./elements";
import { UNIT, vintageLayout, type Vintage } from "./vintageLayout";
import { vineyardLayer } from "./vintageShader";

export function buildVintage(art: { vista: Texture; atlas: Texture }, height: number) {
  const vineyard = vineyardLayer(art.vista);
  const harvest = spriteLayer(art.atlas, TILES, WIDTH, HEIGHT, UNIT, "old vine", 128);
  const elements = ELEMENT_ORDER.map((name) => ({
    name,
    entrance: new Entrance(name === "swallow" ? 2.8 : 0.72, "power1.inOut"),
    destination: () => view.destination(name),
  }));
  const amount = {} as Presence;
  let view: Vintage;
  let dirty = true;
  const module: SceneModule = {
    objects: [vineyard.mesh, harvest.mesh],
    layout(home) {
      view = vintageLayout(home, height);
      vineyard.layout(view);
      dirty = true;
    },
    update({ reducedMotion }) {
      for (const { name, entrance } of elements) {
        const value = reducedMotion && entrance.isVisible ? 1 : entrance.presence;
        if (amount[name] !== value) dirty = true;
        amount[name] = value;
      }
      if (!dirty) return;
      vineyard.update(amount);
      compose(harvest.begin(view), view, amount);
      harvest.finish();
      dirty = false;
    },
  };
  return { modules: [module], elements, finale: [] };
}

export async function loadLastVintage(tools: SceneTools): Promise<SceneBuilder> {
  const entries = await Promise.all(IMAGES.map(async (name) => [name, await tools.loadTexture(name + ".webp")] as const));
  const art = prepareArt(Object.fromEntries(entries) as Pictures);
  return (height) => buildVintage(art, height);
}
