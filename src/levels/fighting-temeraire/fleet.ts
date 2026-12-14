import { Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { Evening } from "./evening";
import { FloatingPiece, type PieceLook } from "./floatingPiece";
import { depthOf, spotOnRiver, type Spots } from "./riverPlaces";

export type ShipName = "farShip" | "buoy" | "brownSail" | "loading" | "tug" | "hull" | "raft" | "barge" | "masts" | "smack" | "greatShip";

interface Ship extends PieceLook, Spots {
  texture: string;
  /** How far it drifts, in painting units, and how many seconds it takes to come back. Nothing for what lies on the mud. */
  drift?: { reach: number; seconds: number };
  /** Where it touches the water, as a share of its height, when its own reflection is in the picture. */
  waterline?: number;
}

/** On a phone the far ships stand above the canvas, and near things lie below it. On a wide screen the river is seen on both sides. */
export const SHIPS: Record<ShipName, Ship> = {
  farShip: { texture: "far-ship", veil: 0.32, portrait: { x: 0, y: 4.72, height: 2.3 }, landscape: { x: 8.85, y: 0.5, height: 2.4 }, drift: { reach: 0.03, seconds: 14 } },
  greatShip: { texture: "great-ship", veil: 0.4, portrait: { x: -4.75, y: 4.6, height: 5 }, landscape: { x: -9.6, y: 0.2, height: 4.9 }, drift: { reach: 0.03, seconds: 13.2 } },
  tug: { texture: "tug", veil: 0.2, portrait: { x: 1.15, y: 4.55, height: 1.15 }, landscape: { x: 6, y: 0.42, height: 1.15 }, drift: { reach: 0.05, seconds: 12.4 } },
  masts: { texture: "masts", veil: 0.34, portrait: { x: 4.75, y: 4.6, height: 4.4 }, landscape: { x: 10.9, y: 0.42, height: 4.1 } },
  brownSail: { texture: "brown-sail", veil: 0.22, portrait: { x: -1.05, y: 4.4, height: 1.6 }, landscape: { x: -8.5, y: 0.35, height: 1.5 }, drift: { reach: 0.05, seconds: 10.6 } },
  barge: { texture: "barge", veil: 0.16, portrait: { x: -3.2, y: 4.3, height: 4.1 }, landscape: { x: -6.9, y: 0.05, height: 3.9 }, drift: { reach: 0.04, seconds: 12.8 } },
  smack: { texture: "smack", veil: 0.12, portrait: { x: 3.5, y: 4.5, height: 1.45 }, landscape: { x: 9.6, y: -0.8, height: 1.5 }, drift: { reach: 0.06, seconds: 9.4 } },

  // One large thing, cut by the edge of the screen, and small ones that obey its size: a man is as tall on her mud as in the boat.
  hull: { texture: "hull", veil: 0.24, isMirrored: true, portrait: { x: -2.3, y: -9.25, height: 5.75 }, landscape: { x: -8.6, y: -5.4, height: 4.75 }, hasOwnWater: true, waterline: 0.235, isNear: true, holdsToEdge: true },
  buoy: { texture: "buoy", veil: 0.1, portrait: { x: 2.85, y: -7.75, height: 2.4 }, landscape: { x: 6.15, y: -3, height: 2.3 }, hasOwnWater: true, isNear: true, drift: { reach: 0.05, seconds: 9 } },
  raft: { texture: "raft", veil: 0.08, portrait: { x: -2.9, y: -9, height: 1.8 }, landscape: { x: -7.3, y: -5.75, height: 1.7 }, hasOwnWater: true, isNear: true, drift: { reach: 0.07, seconds: 13.6 } },
  loading: { texture: "loading", veil: 0.08, portrait: { x: 3.1, y: -8.5, height: 1.15 }, landscape: { x: 9.4, y: -3.7, height: 1.15 }, isNear: true, drift: { reach: 0.03, seconds: 12 } },
}; // prettier-ignore

/** Nothing slides in and nothing grows: the mist lets go of what was there. */
const CONDENSING_SECONDS = 5.5;
const LEAN_PER_REACH = 0.1;

/** Ships, boats and things on the river. Each one drifts in its own time. */
export class Fleet implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<ShipName, SceneElement>;
  readonly pieces: Record<ShipName, FloatingPiece>;

  constructor(textures: Record<ShipName, Texture>, evening: Evening) {
    const names = Object.keys(SHIPS) as ShipName[];
    this.pieces = Object.fromEntries(names.map((name) => [name, new FloatingPiece(textures[name], evening, SHIPS[name])])) as Record<ShipName, FloatingPiece>;
    this.elements = Object.fromEntries(
      names.map((name) => [name, { entrance: new Entrance(CONDENSING_SECONDS, "sine.inOut"), destination: () => this.middleOf(name) }]),
    ) as Record<ShipName, SceneElement>;
    this.objects = names.map((name) => this.pieces[name].mesh);
  }

  private middleOf(name: ShipName): Vector3 {
    const { mesh } = this.pieces[name];
    return new Vector3(mesh.position.x, mesh.position.y + mesh.scale.y * 0.4, mesh.position.z);
  }

  layout(home: HomeView): void {
    for (const name of Object.keys(SHIPS) as ShipName[]) {
      const spot = spotOnRiver(home, SHIPS[name]);
      this.pieces[name].place(home, spot, depthOf(home, spot.y + (SHIPS[name].waterline ?? 0) * spot.height));
    }
  }

  update({ time }: SceneMoment): void {
    for (const name of Object.keys(SHIPS) as ShipName[]) {
      const piece = this.pieces[name];
      piece.show(this.elements[name].entrance.presence);
      const { drift } = SHIPS[name];
      if (!drift) continue;
      const turn = (time * Math.PI * 2) / drift.seconds;
      piece.drift(Math.sin(turn) * drift.reach, Math.sin(turn * 0.83 + 1) * drift.reach * LEAN_PER_REACH);
    }
  }
}
