import type { IUniform, Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { mix } from "../../scene/placement";
import type { SceneBuilder, SceneElement, SceneModule, SceneTools } from "../../scene/sceneModule";
import { Birds } from "./birds";
import { Drawing, type DrawingSettings } from "./drawing";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { Frame, type Spot } from "./frame";
import { Machine } from "./machine";
import { BEDS, BRIDGE, LAND, ROUND, STREAMS, type LandName } from "./places";
import { RedPaper } from "./redPaper";
import { Water, type Reach, type Stage } from "./water";

const PICTURES = [
  "paper", "range", "crag", "mountains", "bridge", "valley", "strata", "willows", "boat", "sitting-cat", "sleeping-cat", "writing",
  "oak", "blackberry", "marigold", "sedge", "post", "beam", "flume", "toothed-wheel", "paddle-wheel", "cage", "birds",
] as const; // prettier-ignore
type Picture = (typeof PICTURES)[number];

const PICTURE_OF: Partial<Record<LandName, Picture>> = { rangeRight: "range", sittingCat: "sitting-cat", sleepingCat: "sleeping-cat" };

/** The bridge has to meet the river: it follows the valley, and not the screen. */
function bridgeOver(valley: Drawing, { sideShare }: Frame): Spot {
  const between = (name: keyof typeof BRIDGE.portrait): number => mix(BRIDGE.portrait[name], BRIDGE.landscape[name], sideShare);
  return { ...valley.pointAt(between("across"), between("down")), width: valley.spot.width * between("width") };
}

/** A valley that exists only as a drawing, until the water comes back. */
export async function loadDryValley(tools: SceneTools): Promise<SceneBuilder> {
  const textures = await Promise.all(PICTURES.map((name) => tools.loadTexture(`${name}.webp`)));
  const pictures = Object.fromEntries(PICTURES.map((name, index) => [name, textures[index]!])) as Record<Picture, Texture>;
  return (paintingHeight) => {
    let frame: Frame;
    const frameNow = (): Frame => frame;
    const melting: IUniform<number> = { value: 0 };
    const paper = new RedPaper(pictures.paper, frameNow, () => land.range.entrance.presence);
    const land = Object.fromEntries(
      (Object.entries(LAND) as [LandName, DrawingSettings][]).map(([name, settings]) => [name, new Drawing(pictures[PICTURE_OF[name] ?? (name as Picture)], paper, melting, settings)]),
    ) as Record<LandName, Drawing>;

    const reaches: Reach[] = [
      { course: [0, 0.1], depth: 13.5, ...STREAMS.spring, rush: 0.45, far: 0.12 },
      { course: [0.1, 0.24], depth: 10.9, on: land.crag, points: BEDS.highLake, portrait: STREAMS.phoneLake.portrait, far: 0.06 },
      { course: [0.24, 0.34], depth: 6.95, on: land.strata, points: BEDS.fallTop, swell: 2.6, rush: 0.5 },
      { course: [0.34, 0.39], depth: 6.9, on: land.strata, points: BEDS.fall, swell: 2.4, rush: 1 },
      { course: [0.39, 0.46], depth: 6.92, on: land.strata, points: BEDS.pool, swell: 1.5 },
      { course: [0.46, 0.54], depth: 9.9, on: land.mountains, points: BEDS.tarn, swell: 1.3, far: 0.08 },
      { course: [0.54, 0.72], depth: 7.9, on: land.valley, points: BEDS.river },
      { course: [0.72, 0.84], depth: 5, ...STREAMS.broadWater, isAtMachine: true },
      { course: [0.84, 0.92], depth: 0.68, ...STREAMS.canal, rush: 0.2, isAtMachine: true },
      { course: [0.92, 0.96], depth: 0.5, ...STREAMS.ditch, rush: 0.8, isAtMachine: true },
      { course: [0.96, 1], depth: 0.49, ...STREAMS.race, isAtMachine: true },
    ];
    const stages = {
      spring: { until: 0.1, reach: 0 },
      highLake: { until: 0.24, reach: 1 },
      fall: { until: 0.46, reach: 3 },
      tarn: { until: 0.54, reach: 5 },
      river: { until: 0.72, reach: 6 },
      broadWater: { until: 0.84, reach: 7 },
      canal: { until: 0.92, reach: 8 },
      ditch: { until: 1, reach: 9 },
    } satisfies Partial<Record<ElementName, Stage>>;
    const water = new Water(paper, tools.noise, reaches, Object.values(stages), frameNow);
    const machine = new Machine(pictures, paper, melting, frameNow);
    const birds = new Birds(pictures.birds, paper, land.cage, LAND.cage.depth - 0.05, ROUND, frameNow);

    // First: everything else is placed in the frame.
    const places: SceneModule = {
      objects: Object.values(land).map(({ mesh }) => mesh),
      layout: (home: HomeView) => {
        frame = new Frame(home, paintingHeight / 2);
        for (const drawing of Object.values(land)) drawing.place(home, frame);
        land.bridge.place(home, frame, bridgeOver(land.valley, frame));
        // Over a phone the bramble hangs into the view. Beside the canvas it grows from the ground: half a turn keeps the direction of his hatching.
        land.blackberry.angle = frame.sideShare > 0.5 ? Math.PI : 0;
      },
      update: ({ time }) => {
        land.rangeRight.entrance.presence = land.range.entrance.presence;
        for (const drawing of Object.values(land)) drawing.show();
        land.sleepingCat.breathe(time);
        land.sedge.lean(time);
        // Sfumato: in the end the lines in the distance melt into the air.
        melting.value = birds.freedom.entrance.presence;
      },
    };
    const stageNames = Object.keys(stages);
    const elementOf = (name: ElementName): SceneElement => water.stages[stageNames.indexOf(name)] ?? land[name as LandName];
    return {
      modules: [places, paper, water, machine, birds],
      elements: ELEMENT_ORDER.map(elementOf),
      finale: [machine.turning, birds.freedom],
    };
  };
}
