import type { Texture } from "three";
import type { SceneBuilder, SceneElement, SceneModule, SceneTools } from "../../scene/sceneModule";
import { Breath } from "./breath";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { GreatHorse } from "./greatHorse";
import { Land, LAND_PICTURES } from "./land";
import { Sky } from "./sky";

const OTHER_PICTURES = ["sky-bare", "sky-rose", "horse-tall", "horse-wide", "great-head"] as const;

/** A country asleep: every hill is an animal, and all of them breathe together. */
export async function loadLand({ loadTexture, noise }: SceneTools): Promise<SceneBuilder> {
  const names = [...OTHER_PICTURES, ...LAND_PICTURES];
  const textures = await Promise.all(names.map((name) => loadTexture(`${name}.webp`)));
  const pictures: Record<string, Texture> = Object.fromEntries(names.map((name, index) => [name, textures[index]!]));
  return (paintingHeight) => {
    const breath = new Breath();
    const sky = new Sky(pictures["sky-bare"]!, pictures["sky-rose"]!, noise);
    const land = new Land(pictures, noise, breath);
    const horse = new GreatHorse({ tall: pictures["horse-tall"]!, wide: pictures["horse-wide"]!, head: pictures["great-head"]! }, noise, breath, paintingHeight);
    const elements: Record<ElementName, SceneElement> = { ...land.elements, ...horse.elements, roseSky: sky };
    // First: every other module reads the breath.
    const clock: SceneModule = { objects: [], layout: () => {}, update: (moment) => breath.update(moment) };
    return { modules: [clock, sky, land, horse], elements: ELEMENT_ORDER.map((name) => elements[name]), finale: [horse.awakening, ...land.finale] };
  };
}
