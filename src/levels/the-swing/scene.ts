import type { Texture } from "three";
import type { SceneBuilder, SceneElement, SceneTools } from "../../scene/sceneModule";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { FarLady } from "./farLady";
import { Garden } from "./garden";
import type { ThingName } from "./gardenPlaces";
import { Park } from "./park";
import { growSprays } from "./sprays";
import { Sunlight } from "./sunlight";
import { Swing } from "./swing";
import { Thicket } from "./thicket";
import { Things, THINGS } from "./things";

const PICTURES = ["park-tall", "park-wide", "thicket", "thicket-turn", "sprays", "lady", "rope", "ribbon", "seat", "fringe"] as const;

/** The canvas sits on a swing in a park. It does not move: the garden swings around it, and its leaves turn aside on what they hide. */
export async function loadGarden(tools: SceneTools): Promise<SceneBuilder> {
  const load = async <Name extends string>(names: readonly Name[], fileOf: (name: Name) => string): Promise<Record<Name, Texture>> => {
    const textures = await Promise.all(names.map((name) => tools.loadTexture(fileOf(name))));
    return Object.fromEntries(names.map((name, index) => [name, textures[index]!])) as Record<Name, Texture>;
  };
  const [pictures, things] = await Promise.all([
    load(PICTURES, (name) => `${name}.webp`),
    load(Object.keys(THINGS) as ThingName[], (name) => THINGS[name].texture),
  ]);
  return (paintingHeight) => {
    const garden = new Garden(paintingHeight);
    const park = new Park({ tall: pictures["park-tall"], wide: pictures["park-wide"] }, tools.noise, garden);
    const stood = new Things(things, pictures["thicket-turn"], garden, paintingHeight);
    const lady = new FarLady(pictures.lady, garden);
    const thicket = new Thicket(pictures.thicket, pictures["thicket-turn"], garden);
    const sunlight = new Sunlight(tools.noise, garden);
    const swing = new Swing({ ...pictures, roses: things["pink-roses"] }, garden, paintingHeight);
    const elements: Record<ElementName, SceneElement> = {
      ...garden.openings,
      ...stood.elements,
      ribbon: swing.ribbon,
      fringe: swing.fringe,
      garland: swing.garland,
      sunbeam: sunlight,
    };
    return {
      // The garden comes first: the others read its places and its clock.
      modules: [garden, park, stood, lady, thicket, ...growSprays(pictures.sprays, garden), sunlight, swing],
      elements: ELEMENT_ORDER.map((name) => elements[name]),
      finale: [garden.finale],
    };
  };
}
