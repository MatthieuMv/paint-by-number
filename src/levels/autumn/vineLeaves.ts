import type { Mesh, Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import type { Entrance } from "../../scene/entrance";
import type { SceneModule, SceneMoment } from "../../scene/sceneModule";
import { FruitPiece, type PieceData } from "./fruitPiece";

const DEPTH = 2.6;
/** Painting units for each second. */
const SPEED = 0.42;
const SWING = { width: 0.8, angle: 0.55, speed: 0.75 };
/** Where each one falls, as a share of the width of the screen, and how far it is behind the first one, as a share of its way. */
const LEAVES = [
  { across: -0.44, behind: 0.1, width: 1.25, picture: "green_leaf", isMirrored: false },
  { across: 0.41, behind: 0.42, width: 1.35, picture: "brown_leaf", isMirrored: false },
  { across: 0.27, behind: 0.8, width: 1, picture: "green_leaf", isMirrored: true },
  { across: -0.3, behind: 0.6, width: 1.1, picture: "brown_leaf", isMirrored: true },
]; // prettier-ignore
const MARGIN = 3;

/** Once he is awake, a few leaves come down behind him, one by one. */
export class VineLeaves implements SceneModule {
  readonly objects: Mesh[];
  private readonly leaves: FruitPiece[];
  private home: HomeView | null = null;
  private startedAt: number | null = null;

  constructor(
    data: Record<string, PieceData>,
    atlas: Texture,
    private readonly awakening: Entrance,
  ) {
    this.leaves = LEAVES.map(({ picture, isMirrored }, index) => new FruitPiece(atlas, data[picture]!, DEPTH + index * 0.1, isMirrored));
    this.objects = this.leaves.map(({ mesh }) => mesh);
  }

  layout(home: HomeView): void {
    this.home = home;
  }

  update({ time }: SceneMoment): void {
    const { home } = this;
    const isFalling = home !== null && this.awakening.presence === 1;
    if (isFalling) this.startedAt ??= time;
    else this.startedAt = null;
    this.leaves.forEach((leaf, index) => {
      leaf.mesh.visible = isFalling;
      if (!home || !isFalling) return;
      const { across, behind, width } = LEAVES[index]!;
      const way = home.height + 2 * MARGIN;
      const fallen = (time - this.startedAt!) * SPEED - behind * way;
      // The first time, each one waits for its turn above the screen.
      leaf.mesh.visible = fallen > 0;
      const phase = time * SWING.speed + index * 2.1;
      leaf.put(home, {
        x: across * home.width + Math.sin(phase) * SWING.width,
        y: home.centerY + home.height / 2 + MARGIN - (((fallen % way) + way) % way),
        width,
        turn: Math.cos(phase) * SWING.angle + index,
      });
    });
  }
}
