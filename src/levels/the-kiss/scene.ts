import type { SceneBuilder, SceneElement, SceneModule, SceneTools } from "../../scene/sceneModule";
import { Decor } from "./decorModule";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { GoldFlakes } from "./goldFlakes";
import { GoldLight } from "./goldLight";
import { JewelSetting } from "./jewelSetting";
import { Meadow } from "./meadow";
import { Trees } from "./trees";
import { VoidWall } from "./voidWall";

/** Dust that hangs in the void all the time, and the leaves that come loose once the trees touch. */
const DUST = { count: 70, size: [0.05, 0.13], speed: 0.07, depth: 1.5, seconds: 5, seed: 1908 } as const;
const LOOSE_LEAVES = { count: 34, size: [0.12, 0.27], speed: 0.32, depth: 1.1, seconds: 14, seed: 1862 } as const;

/** A meadow at the edge of nothing. Two golden trees, his and hers, lean over the canvas until they touch. */
export async function loadGoldenTrees(tools: SceneTools): Promise<SceneBuilder> {
  const names = ["void", "leaf", "meadow", "grass", "flowers", "ornaments"];
  const [voidPicture, leaf, meadow, grass, flowers, ornaments] = await Promise.all(names.map((name) => tools.loadTexture(`${name}.webp`)));
  return (paintingHeight) => {
    const light = new GoldLight(leaf!);
    const wall = new VoidWall(voidPicture!, light);
    const trees = new Trees(light);
    const ground = new Meadow({ meadow: meadow!, grass: grass!, flowers: flowers! });
    const decor = new Decor(ornaments!, light, trees);
    const dust = new GoldFlakes(light, DUST);
    const looseLeaves = new GoldFlakes(light, LOOSE_LEAVES);
    // First: everything else reads the light.
    const lamp: SceneModule = {
      objects: [],
      layout: (home) => light.layout(home, Trees.kissPoint(home)),
      update: (moment) => {
        light.update(moment, trees.elements.kiss.entrance.presence);
        dust.entrance.presence = wall.spray.entrance.presence;
        trees.rooted = ground.elements.meadow.entrance.presence;
      },
    };
    const elements: Record<ElementName, SceneElement> = { ...trees.elements, ...ground.elements, ...decor.elements, spray: wall.spray };
    return {
      modules: [lamp, wall, dust, looseLeaves, trees, ground, decor, new JewelSetting(light, paintingHeight)],
      elements: ELEMENT_ORDER.map((name) => elements[name]),
      finale: [trees.elements.kiss, looseLeaves],
    };
  };
}
