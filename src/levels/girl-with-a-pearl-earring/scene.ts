import type { Texture } from "three";
import type { SceneBuilder, SceneElement, SceneModule, SceneTools } from "../../scene/sceneModule";
import { Dust } from "./dust";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { OutsideLife } from "./outsideLife";
import { ProjectedWall } from "./projectedWall";
import { Projection } from "./projection";
import { RoomLight } from "./roomLight";
import { Shutters } from "./shutters";
import { StillLife, type Thing } from "./stillLife";
import { Table } from "./table";

type ThingName = "curtain" | "ribbon" | "globe" | "jug" | "pot" | "bread" | "cloth" | "rolls" | "fruit" | "pitcher" | "letter" | "box" | "pearls";

/** On a phone the things stand below the canvas, on a wide screen on both sides. On both, the bread, the jug, the pot, the rolls and the cloth stand together as in The Milkmaid. */
const THINGS: Record<ThingName, Thing> = {
  curtain: { texture: "curtain.webp", depth: 0.5, portrait: { x: 6.9, y: -5.4, width: 6.1 }, landscape: { x: 17, y: -4.7, width: 7.6 }, stretch: 1.35, seconds: 3.6, hangs: true, keepsSize: true },
  ribbon: { texture: "ribbon.webp", depth: 0.72, portrait: { x: -2.75, y: 8.0, width: 0.9 }, landscape: { x: -8.8, y: 3.85, width: 1.5 }, stretch: 1.9, seconds: 3, hangs: true, arrivesWith: "globe" },
  globe: { texture: "globe.webp", depth: 0.7, portrait: { x: -2.75, y: 6.5, width: 1.66 }, landscape: { x: -8.8, y: 1.2, width: 2.9 }, seconds: 3, hangs: true },

  jug: { texture: "jug.webp", depth: -0.1, portrait: { x: 2.28, y: -7.2, width: 1.12 }, landscape: { x: 8.9, y: -4.45, width: 2.24 }, seconds: 2.8 },
  pot: { texture: "pot.webp", depth: -0.12, portrait: { x: 3.64, y: -7.46, width: 1.7 }, landscape: { x: 11.6, y: -4.97, width: 3.4 }, seconds: 2.8 },
  cloth: { texture: "cloth.webp", depth: -0.14, portrait: { x: 4.05, y: -10.9, width: 1.66 }, landscape: { x: 12.4, y: -11.6, width: 3.3 }, seconds: 3 },
  bread: { texture: "bread.webp", depth: -0.2, portrait: { x: 2.05, y: -8.42, width: 2.62 }, landscape: { x: 8.45, y: -6.9, width: 5.24 }, seconds: 3.2 },
  rolls: { texture: "rolls.webp", depth: -0.18, portrait: { x: 4.2, y: -7.86, width: 1.88 }, landscape: { x: 12.75, y: -5.78, width: 3.76 }, seconds: 2.6 },

  fruit: { texture: "fruit.webp", depth: -0.16, portrait: { x: -3.85, y: -8.3, width: 2.9 }, landscape: { x: -8.7, y: -6.7, width: 6.2 }, seconds: 3.2 },
  pitcher: { texture: "pitcher.webp", depth: -0.15, portrait: { x: -0.75, y: -7.75, width: 2.6 }, landscape: { x: -13.4, y: -6.3, width: 4.6 }, seconds: 3 },
  letter: { texture: "letter.webp", depth: -0.3, portrait: { x: -1.75, y: -8.85, width: 1.75 }, landscape: { x: -12.2, y: -7.7, width: 3 }, seconds: 2.6 },
  box: { texture: "box.webp", depth: -0.32, portrait: { x: 0.15, y: -8.62, width: 1.1 }, landscape: { x: 14.6, y: -7.1, width: 1.9 }, seconds: 2.6 },
  pearls: { texture: "pearls.webp", depth: -0.34, portrait: { x: 0.3, y: -9.2, width: 2.2 }, landscape: { x: -7.6, y: -7.95, width: 3.6 }, seconds: 2.4 },
}; // prettier-ignore

const PICTURES = ["sky", "town", "town-light", "plaster", "map", "carpet", "window", "shutter", "cracks", "barge", "women"] as const;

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
    const dust = new Dust(light);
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
