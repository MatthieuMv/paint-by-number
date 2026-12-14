import type { Texture } from "three";
import type { SceneBuilder, SceneElement, SceneModule, SceneTools } from "../../scene/sceneModule";
import { Entrance } from "../../scene/entrance";
import { Vector3 } from "three";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { Evening } from "./evening";
import { Fleet, SHIPS, type ShipName } from "./fleet";
import { GhostShip } from "./ghostShip";
import { Gulls } from "./gulls";
import { Lights } from "./lights";
import { Mooring } from "./mooring";
import { River } from "./river";

const PICTURES = [
  ...(["sky-pale", "sky-gold", "sky-dusk", "water", "bank", "crimson", "clouds-blue", "clouds-gold", "mist"] as const),
  ...(["spar-top", "spar-bottom", "pile-head", "pile-foot", "gull", "white-ship"] as const),
] as const;

/** The mist of a whole evening on the Thames, and what it gives back. */
export async function loadRiver(tools: SceneTools): Promise<SceneBuilder> {
  const load = async <Name extends string>(wanted: readonly Name[], fileOf: (name: Name) => string): Promise<Record<Name, Texture>> => {
    const textures = await Promise.all(wanted.map((name) => tools.loadTexture(`${fileOf(name)}.webp`)));
    return Object.fromEntries(wanted.map((name, index) => [name, textures[index]!])) as Record<Name, Texture>;
  };
  const [pictures, ships] = await Promise.all([load(PICTURES, (name) => name), load(Object.keys(SHIPS) as ShipName[], (name) => SHIPS[name].texture)]);
  return (paintingHeight) => {
    const inTheAir = (seconds: number, place: () => Vector3): SceneElement => ({ entrance: new Entrance(seconds, "sine.inOut"), destination: place });
    const glow = inTheAir(6, () => new Vector3(evening.sun.x, evening.sun.y, 0));
    const mist = inTheAir(7, () => new Vector3(0, evening.uniforms.uHorizon.value + 0.2, 0));
    const evening = new Evening(pictures.mist, () => arrivals, glow, mist);
    const river = new River(pictures, evening);
    const fleet = new Fleet(ships, evening);
    const lights = new Lights(fleet, evening);
    const gulls = new Gulls(pictures.gull, evening);
    const ghostShip = new GhostShip(pictures["white-ship"], evening);
    const elements: Record<ElementName, SceneElement> = { ...river.elements, ...fleet.elements, ...lights.elements, glow, mist, gulls };
    const arrivals = ELEMENT_ORDER.map((name) => elements[name]);
    // First: the others read the hour and the place of the sun.
    const time: SceneModule = { objects: [], layout: (home) => evening.layout(home), update: (moment) => evening.update(moment) };
    return {
      modules: [time, river, fleet, lights, gulls, ghostShip, new Mooring(pictures, evening, paintingHeight)],
      elements: arrivals,
      finale: [evening.sunset, ghostShip],
    };
  };
}
