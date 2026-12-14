import { Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { Evening } from "./evening";
import { FloatingPiece, type PieceLook } from "./floatingPiece";
import { spotOnRiver, type Spots } from "./riverPlaces";

export type ShipName = "farShip" | "buoy" | "brownSail" | "loading" | "tug" | "hull" | "raft" | "barge" | "masts" | "baskets" | "smack" | "greatShip" | "rowers" | "anchor";

interface Ship extends PieceLook, Spots {
  texture: string;
  /** How far it drifts, in painting units, and how many seconds it takes to come back. Nothing for what lies on the mud. */
  drift?: { reach: number; seconds: number };
}

/** On a phone the far ships stand above the canvas, and near things lie below it. On a wide screen the river is seen on both sides. */
export const SHIPS: Record<ShipName, Ship> = {
  farShip: { texture: "far-ship", veil: 0.46, portrait: { x: 0, y: 4.72, height: 2.3 }, landscape: { x: 8.85, y: 0.5, height: 2.4 }, drift: { reach: 0.03, seconds: 14 } },
  greatShip: { texture: "great-ship", veil: 0.4, portrait: { x: -4.75, y: 4.6, height: 5 }, landscape: { x: -9.6, y: 0.2, height: 4.9 }, drift: { reach: 0.03, seconds: 13.2 } },
  tug: { texture: "tug", veil: 0.2, portrait: { x: 1.15, y: 4.55, height: 1.15 }, landscape: { x: 6, y: 0.42, height: 1.15 }, drift: { reach: 0.05, seconds: 12.4 } },
  masts: { texture: "masts", veil: 0.34, portrait: { x: 4.75, y: 4.6, height: 4.4 }, landscape: { x: 10.9, y: 0.42, height: 4.1 } },
  brownSail: { texture: "brown-sail", veil: 0.22, portrait: { x: -1.05, y: 4.4, height: 1.6 }, landscape: { x: -5.9, y: 0, height: 2 }, drift: { reach: 0.05, seconds: 10.6 } },
  barge: { texture: "barge", veil: 0.16, portrait: { x: -3.2, y: 4.3, height: 4.1 }, landscape: { x: -7.9, y: -0.6, height: 4.4 }, drift: { reach: 0.04, seconds: 12.8 } },
  smack: { texture: "smack", veil: 0.12, portrait: { x: 3.95, y: 4.25, height: 1.25 }, landscape: { x: 6.4, y: -0.8, height: 1.5 }, drift: { reach: 0.06, seconds: 9.4 } },
  rowers: { texture: "rowing-boat", veil: 0.1, portrait: { x: 1.3, y: 4.22, height: 0.36 }, landscape: { x: 7.1, y: -2.35, height: 0.44 }, drift: { reach: 0.08, seconds: 11.6 } },

  hull: { texture: "hull", veil: 0.12, portrait: { x: -1.2, y: -7.05, height: 3.05 }, landscape: { x: -8.9, y: -4.35, height: 3.7 }, hasOwnWater: true },
  buoy: { texture: "buoy", veil: 0.05, portrait: { x: 2.75, y: -7.3, height: 2.5 }, landscape: { x: 9.1, y: -3.2, height: 2.2 }, hasOwnWater: true, drift: { reach: 0.05, seconds: 9 } },
  raft: { texture: "raft", veil: 0.04, portrait: { x: -3, y: -8.1, height: 1.6 }, landscape: { x: 8.6, y: -6, height: 1.6 }, hasOwnWater: true, drift: { reach: 0.07, seconds: 13.6 } },
  loading: { texture: "loading", veil: 0.02, portrait: { x: 2, y: -9.1, height: 2.25 }, landscape: { x: 7.7, y: -4.6, height: 2 }, hasOwnWater: true, drift: { reach: 0.03, seconds: 12 } },
  baskets: { texture: "baskets", veil: 0.02, portrait: { x: -2.7, y: -9.6, height: 1.15 }, landscape: { x: -8.4, y: -6, height: 1.25 }, hasOwnWater: true },
  anchor: { texture: "anchor", veil: 0, portrait: { x: -0.7, y: -9.75, height: 1.1 }, landscape: { x: -6.3, y: -6.15, height: 1.15 }, hasOwnWater: true },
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
    for (const name of Object.keys(SHIPS) as ShipName[]) this.pieces[name].place(home, spotOnRiver(home, SHIPS[name]));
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
