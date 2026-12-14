import { Vector3, type Object3D, type Texture } from "three";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { RoomLight } from "./roomLight";
import { RoomPiece } from "./roomPiece";
import { spotOnTable, spotOnWall, tableEdges, type Spots, type TableSpots } from "./roomPlaces";

interface AnyThing {
  texture: string;
  /** Distance behind the canvas. What stands in front of it has a negative one. */
  depth: number;
  seconds: number;
  /** A ribbon may be longer than the painted one. */
  stretch?: number;
  /** Arrives together with another thing. */
  arrivesWith?: string;
}

/** Follows the top of the screen. */
export interface HangingThing extends AnyThing, Spots {
  hangs: true;
  /** Leaves the screen by its side: never smaller on a short screen. */
  keepsSize?: boolean;
}

export interface StandingThing extends AnyThing, TableSpots {
  hangs?: false;
  /** Lies in front of the others, and never goes behind the palette. */
  isSmall?: boolean;
  /** A cloth that falls over the near edge of the table: the part of its picture that still lies on it. */
  lyingShare?: number;
}

export type Thing = HangingThing | StandingThing;

interface Placed {
  thing: Thing;
  piece: RoomPiece;
  entrance: Entrance;
}

/** Everything in the room that can be touched. Nothing here moves: the world passes outside, she stays. */
export class StillLife<Name extends string> implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<Name, SceneElement>;
  private readonly placed: Placed[];

  constructor(
    things: Record<Name, Thing>,
    textures: Record<Name, Texture>,
    light: RoomLight,
    private readonly paintingHeight: number,
  ) {
    const names = Object.keys(things) as Name[];
    const entrances = Object.fromEntries(names.map((name) => [name, new Entrance(things[name].seconds, "power1.inOut")])) as Record<Name, Entrance>;
    this.placed = names.map((name) => {
      const thing = things[name];
      return { thing, piece: new RoomPiece(textures[name], light, { depth: thing.depth, stretch: thing.stretch }), entrance: entrances[(thing.arrivesWith as Name | undefined) ?? name] };
    });
    this.objects = this.placed.map(({ piece }) => piece.mesh);
    this.elements = Object.fromEntries(
      names.map((name, index) => {
        const { piece, entrance } = this.placed[index]!;
        const { position, scale } = piece.mesh;
        return [name, { entrance, destination: () => new Vector3(position.x, position.y + scale.y / 2, position.z) }];
      }),
    ) as Record<Name, SceneElement>;
  }

  layout(home: HomeView): void {
    const halfCanvas = this.paintingHeight / 2;
    for (const { thing, piece } of this.placed) {
      if (thing.hangs) {
        piece.place(home, spotOnWall(home, thing, halfCanvas, thing.keepsSize));
        continue;
      }
      const spot = spotOnTable(home, thing, -halfCanvas, thing.isSmall);
      if (thing.lyingShare !== undefined) spot.y = tableEdges(home, -halfCanvas).front - piece.footBelow(spot.width, thing.lyingShare);
      piece.place(home, spot);
    }
  }

  update(_moment: SceneMoment): void {
    for (const { piece, entrance } of this.placed) piece.show(entrance.presence);
  }
}
