import type { IUniform, Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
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
  "paper", "range", "crag", "mountains", "bridge", "valley", "strata", "willows", "boat", "sitting-cat", "writing",
  "oak", "blackberry", "marigold", "sedge", "post", "beam", "flume", "toothed-wheel", "paddle-wheel", "cage", "birds",
] as const; // prettier-ignore
type Picture = (typeof PICTURES)[number];

const PICTURE_OF: Partial<Record<LandName, Picture>> = { rangeRight: "range", rangeLeft: "range", hillsRight: "mountains", meadow: "valley", sittingCat: "sitting-cat" };

/** Beside a canvas the bridge has to meet the river: it follows the valley, and not the screen. */
function bridgeOver(valley: Drawing): Spot {
  return { ...valley.pointAt(BRIDGE.across, BRIDGE.down), width: valley.spot.width * BRIDGE.width };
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
      { course: [0, 0.1], depth: 13.5, ...STREAMS.spring, braid: 0.7, speed: 0.14, far: 0.14, strong: 1 },
      { course: [0.1, 0.24], depth: 10.9, on: land.crag, points: BEDS.highLake, portrait: STREAMS.phoneLake, far: 0.28 },
      { course: [0.24, 0.39], depth: 6.9, on: land.strata, points: BEDS.fall, swell: 2.9, braid: 1, speed: 0.22 },
      { course: [0.39, 0.46], depth: 6.92, on: land.strata, points: BEDS.pool, swell: 1.5, braid: 0.15 },
      { course: [0.46, 0.54], depth: 9.9, on: land.mountains, points: BEDS.tarn, portrait: STREAMS.phoneTarn, far: 0.16 },
      { course: [0.54, 0.72], depth: 7.4, on: land.valley, points: BEDS.river, portrait: STREAMS.phoneRiver, isAtMachine: true, braid: 0.8, far: 0.08 },
      { course: [0.72, 0.84], depth: 5, ...STREAMS.broadWater, isAtMachine: true, braid: 0.45, speed: 0.03 },
      { course: [0.84, 0.92], depth: 0.68, ...STREAMS.canal, isAtMachine: true, braid: 0.6, speed: 0.12 },
      { course: [0.92, 0.96], depth: 0.5, ...STREAMS.ditch, isAtMachine: true, braid: 1, speed: 0.26 },
      { course: [0.96, 1], depth: 0.49, ...STREAMS.race, isAtMachine: true, braid: 0.7, speed: 0.06 },
    ];
    const stages = {
      spring: { until: 0.1, reach: 0 },
      highLake: { until: 0.24, reach: 1 },
      fall: { until: 0.46, reach: 2 },
      tarn: { until: 0.54, reach: 4 },
      river: { until: 0.72, reach: 5 },
      broadWater: { until: 0.84, reach: 6 },
      canal: { until: 0.92, reach: 7 },
      ditch: { until: 1, reach: 8 },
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
        if (frame.sideShare > 0.5) land.bridge.place(home, frame, bridgeOver(land.valley));
      },
      update: ({ time }) => {
        for (const name of ["rangeLeft", "rangeRight"] as const) land[name].entrance.presence = land.range.entrance.presence;
        land.hillsRight.entrance.presence = land.mountains.entrance.presence;
        // The water brings its own shore on a phone, and the green under the rock beside a canvas.
        land.meadow.entrance.presence = elementOf(frame.sideShare > 0.5 ? "fall" : "highLake").entrance.presence;
        for (const drawing of Object.values(land)) drawing.show();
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
