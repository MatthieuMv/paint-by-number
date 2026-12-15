import type { Texture } from "three";
import { Entrance } from "../../scene/entrance";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { IMAGES, prepareArt } from "./art";
import { compose } from "./composition";
import { ELEMENT_ORDER, type MeadowElement } from "./elements";
import { meadowLayout, type Meadow } from "./meadowLayout";
import { gardenLayer, skyLayer } from "./meadowShader";

export function buildMeadow(art: { sky: Texture; atlas: Texture }, height: number) {
  const sky = skyLayer(art.sky),
    garden = gardenLayer(art.atlas);
  const elements = ELEMENT_ORDER.map((name) => ({
    name,
    entrance: new Entrance(0.88, "power1.inOut"),
    destination: () => view.targets[name].clone(),
  }));
  // The glass recording starts with paintingFinished, independently of spark travel.
  const moon = new Entrance(3, "none");
  const values = {} as Record<MeadowElement, number>;
  let view: Meadow,
    finale = -1,
    dirty = true;
  const module: SceneModule = {
    objects: [sky.mesh, garden.mesh],
    layout(home) {
      view = meadowLayout(home, height);
      sky.layout(view);
      dirty = true;
    },
    update({ reducedMotion }) {
      const amount = (entry: Entrance) => (reducedMotion && entry.isVisible ? 1 : entry.presence);
      for (const { name, entrance } of elements) {
        const value = amount(entrance);
        if (values[name] !== value) dirty = true;
        values[name] = value;
      }
      if (!dirty && finale === amount(moon)) return;
      finale = amount(moon);
      compose(garden.begin(view), view, (name) => values[name], finale);
      garden.finish();
      dirty = false;
    },
  };
  return { modules: [module], elements, finale: [{ entrance: moon, destination: () => view.targets.crescent.clone() }] };
}

export async function loadHangingMeadow(tools: SceneTools): Promise<SceneBuilder> {
  const entries = await Promise.all(IMAGES.map(async (name) => [name, await tools.loadTexture(name + ".webp")] as const));
  const art = prepareArt(Object.fromEntries(entries) as Parameters<typeof prepareArt>[0]);
  return (height) => buildMeadow(art, height);
}
