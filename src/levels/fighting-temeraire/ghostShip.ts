import { Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import { mix } from "../../scene/placement";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { Evening } from "./evening";
import { FloatingPiece } from "./floatingPiece";
import { spotOnRiver, type Spot, type Spots } from "./riverPlaces";

const CROSSING_SECONDS = 44;

interface Step extends Spots {
  /** Share of the crossing. */
  at: number;
}

/**
 * On the canvas she is towed to her end. Here she leaves the other way, all sails set, and thins out in the sun.
 * On a phone she crosses the whole river above the canvas. On a wide screen she comes out from behind the canvas itself, and stays large beside it.
 */
const COURSE: readonly Step[] = [
  { at: 0, portrait: { x: -2.9, y: 4.5, height: 5.1 }, landscape: { x: 3.4, y: -0.3, height: 4.5 } },
  { at: 0.3, portrait: { x: -1.5, y: 4.5, height: 5.1 }, landscape: { x: 8.2, y: -0.3, height: 4.5 } },
  { at: 0.76, portrait: { x: 1.3, y: 4.6, height: 4.7 }, landscape: { x: 8.6, y: -0.1, height: 4.3 } },
  { at: 1, portrait: { x: 2.35, y: 4.9, height: 1.7 }, landscape: { x: 7.5, y: 0.7, height: 1.7 } },
];
/** In front of every ship, and behind what floats near the viewer. */
const DEPTH = 2.4;
/** Shares of the crossing: the mist takes the others back first, and lets them go again when she is gone. */
const RETREAT = { done: 0.1, over: 0.86 };
const APPEARING = { from: 0.03, to: 0.16 };
const THINNING = 0.78;

const smooth = (from: number, to: number, value: number): number => {
  const share = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return share * share * (3 - 2 * share);
};

/** A three-master made of nothing but light, from the Whalers of Turner. Only a finished painting brings her. */
export class GhostShip implements SceneModule, SceneElement {
  readonly entrance = new Entrance(CROSSING_SECONDS, "none");
  readonly objects: Object3D[];
  private readonly piece: FloatingPiece;
  private home: HomeView | null = null;
  private course: Spot[] = [];

  constructor(
    picture: Texture,
    private readonly evening: Evening,
  ) {
    this.piece = new FloatingPiece(picture, evening, { veil: 0.05, brightness: 1.75, isNear: true });
    this.objects = [this.piece.mesh];
  }

  destination(): Vector3 {
    const { x, y } = this.course[0]!;
    return new Vector3(x, y, -DEPTH);
  }

  layout(home: HomeView): void {
    this.home = home;
    this.course = COURSE.map((step) => spotOnRiver(home, step));
  }

  update(_moment: SceneMoment): void {
    const { presence } = this.entrance;
    this.evening.uniforms.uRetreat.value = smooth(0, RETREAT.done, presence) * (1 - smooth(RETREAT.over, 1, presence));
    const isThere = presence > 0 && presence < 1;
    this.piece.show(isThere ? smooth(APPEARING.from, APPEARING.to, presence) * (1 - smooth(THINNING, 1, presence)) : 0);
    if (!isThere || !this.home) return;
    const next = Math.max(COURSE.findIndex(({ at }) => at > presence), 1);
    const [from, to] = [this.course[next - 1]!, this.course[next]!];
    const share = (presence - COURSE[next - 1]!.at) / (COURSE[next]!.at - COURSE[next - 1]!.at);
    this.piece.place(this.home, { x: mix(from.x, to.x, share), y: mix(from.y, to.y, share), height: mix(from.height, to.height, share) }, DEPTH);
  }
}
