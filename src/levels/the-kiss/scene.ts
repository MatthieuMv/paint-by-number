import type { SceneBuilder, SceneElement, SceneModule, SceneTools } from "../../scene/sceneModule";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { GoldLight } from "./goldLight";
import { JewelSetting } from "./jewelSetting";
import { Meadow } from "./meadow";
import { Trees } from "./trees";
import { VoidWall } from "./voidWall";

/** A meadow at the edge of nothing. Two golden trees, his and hers, lean over the canvas until they touch. */
export async function loadGoldenTrees(tools: SceneTools): Promise<SceneBuilder> {
  const [voidPicture, leaf, meadow, grass, flowers] = await Promise.all(["void", "leaf", "meadow", "grass", "flowers"].map((name) => tools.loadTexture(`${name}.webp`)));
  return (paintingHeight) => {
    const light = new GoldLight(leaf!);
    const trees = new Trees(light);
    const ground = new Meadow({ meadow: meadow!, grass: grass!, flowers: flowers! });
    // First: everything else reads the light.
    const lamp: SceneModule = {
      objects: [],
      layout: (home) => light.layout(home, Trees.kissPoint(home)),
      update: (moment) => light.update(moment, trees.elements.kiss.entrance.presence === 1),
    };
    const elements: Record<ElementName, SceneElement> = { ...trees.elements, ...ground.elements };
    return {
      modules: [lamp, new VoidWall(voidPicture!, light), trees, ground, new JewelSetting(light, paintingHeight)],
      elements: ELEMENT_ORDER.map((name) => elements[name]),
      finale: [trees.elements.kiss],
    };
  };
}
