import type { Texture } from "three";
import type { SceneBuilder, SceneElement, SceneModule, SceneTools } from "../../scene/sceneModule";
import { Dust } from "./dust";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { OutsideLife } from "./outsideLife";
import { ProjectedWall } from "./projectedWall";
import { Projection } from "./projection";
import { RoomLight } from "./roomLight";
import { Shutters } from "./shutters";
import { StillLife } from "./stillLife";
import { Table } from "./table";
import { THINGS, type ThingName } from "./things";

const PICTURES = ["sky", "town", "town-light", "plaster", "map", "carpet", "window", "shutter", "cracks", "boat", "mill", "mill-sails"] as const;

/** A room in Delft, closed like a camera obscura: the town outside appears upside down on its wall. */
export async function loadDarkRoom(tools: SceneTools): Promise<SceneBuilder> {
  const names = Object.keys(THINGS) as ThingName[];
  const load = async <Name extends string>(wanted: readonly Name[], fileOf: (name: Name) => string): Promise<Record<Name, Texture>> => {
    const textures = await Promise.all(wanted.map((name) => tools.loadTexture(fileOf(name))));
    return Object.fromEntries(wanted.map((name, index) => [name, textures[index]!])) as Record<Name, Texture>;
  };
  const [things, pictures] = await Promise.all([load(names, (name) => THINGS[name].texture), load(PICTURES, (name) => `${name}.webp`)]);
  return (paintingHeight) => {
    const light = new RoomLight();
    const projection = new Projection(paintingHeight);
    const shutters = new Shutters(pictures, light, paintingHeight);
    const wall = new ProjectedWall({ ...pictures, townLight: pictures["town-light"] }, tools.noise, light, projection, paintingHeight, () => shutters.corner);
    const outside = new OutsideLife(pictures, light, projection);
    const table = new Table(pictures.carpet, tools.noise, light, paintingHeight);
    const stillLife = new StillLife(THINGS, things, light, paintingHeight);
    const dust = new Dust(light, tools.noise, () => shutters.hole);
    // First: the others read the light and the place of the town.
    const room: SceneModule = {
      objects: [],
      layout: (home) => {
        light.layout(home);
        projection.layout(home);
      },
      update: (moment) => light.update(moment, wall.sky.entrance.presence),
    };
    const elements: Record<ElementName, SceneElement> = {
      ...stillLife.elements,
      ...outside.elements,
      dust,
      sky: wall.sky,
      town: wall.town,
      river: wall.river,
      sunlight: wall.sunlight,
      cloudShadows: wall.cloudShadows,
      map: wall.map,
      carpet: table.carpet,
      shutters: shutters.cracks,
    };
    return {
      modules: [room, shutters, wall, outside, table, stillLife, dust],
      elements: ELEMENT_ORDER.map((name) => elements[name]),
      finale: [light.daylight],
    };
  };
}
