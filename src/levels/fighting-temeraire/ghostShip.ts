import { Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { Evening } from "./evening";
import { FloatingPiece } from "./floatingPiece";
import { spotOnRiver, type Spot, type Spots } from "./riverPlaces";

/** On the canvas she is towed to her end. Here she leaves the other way, all sails set, and thins out in the sun. */
const CROSSING_SECONDS = 44;
const START: Spots = { portrait: { x: -4.4, y: 4.7, height: 3.4 }, landscape: { x: -8.6, y: 0.42, height: 3.6 } };
const SIZE_AT_END = 0.5;
const HORIZON_AT_END = 0.06;
const DEPTH = 7.5;

/** A three-master made of nothing but light, from the Whalers of Turner. Only a finished painting brings her. */
export class GhostShip implements SceneModule, SceneElement {
  readonly entrance = new Entrance(CROSSING_SECONDS, "none");
  readonly objects: Object3D[];
  private readonly piece: FloatingPiece;
  private home: HomeView | null = null;
  private start: Spot = { x: 0, y: 0, height: 1 };

  constructor(
    picture: Texture,
    private readonly evening: Evening,
  ) {
    this.piece = new FloatingPiece(picture, evening, { veil: 0.16, brightness: 1.75 });
    this.objects = [this.piece.mesh];
  }

  destination(): Vector3 {
    return new Vector3(this.start.x, this.start.y, -DEPTH);
  }

  layout(home: HomeView): void {
    this.home = home;
    this.start = spotOnRiver(home, START);
  }

  update(_moment: SceneMoment): void {
    const { presence } = this.entrance;
    const isThere = presence > 0 && presence < 1;
    this.piece.show(isThere ? Math.min(presence / 0.16, (1 - presence) / 0.2, 1) * 0.85 : 0);
    if (!isThere || !this.home) return;
    const { x: sunX } = this.evening.sun;
    const waterline = this.evening.uniforms.uHorizon.value - HORIZON_AT_END;
    const along = presence;
    this.piece.place(
      this.home,
      {
        x: this.start.x + (sunX - this.start.x) * along,
        y: this.start.y + (waterline - this.start.y) * along,
        height: this.start.height * (1 + (SIZE_AT_END - 1) * along),
      },
      DEPTH,
    );
  }
}
