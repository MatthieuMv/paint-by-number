import type { Object3D, Texture } from "three";
import type { HomeView } from "../cameraRig";
import { Cutout } from "../cutout";
import { landscapeShare, mix } from "../placement";
import type { SceneModule, SceneMoment } from "../sceneModule";

export interface BackdropPlace {
  x: number;
  /** Height of the foot of the picture. */
  y: number;
  width: number;
}

export interface BackdropPiece {
  texture: string;
  aspect: number;
  depth: number;
  /** Continues below its picture by this many times its height. */
  extension?: number;
  portrait: BackdropPlace;
  landscape: BackdropPlace;
  /** Sideways travel and seconds for one trip there and back. Without it, the piece never moves. */
  drift?: { reach: number; period: number };
}

/** Distant pictures that stand behind everything. */
export class Backdrop implements SceneModule {
  readonly objects: Object3D[];
  private readonly cutouts: Cutout[];
  private home: HomeView | null = null;

  constructor(
    private readonly pieces: BackdropPiece[],
    textures: Texture[],
    noise: Texture,
  ) {
    this.cutouts = pieces.map(({ aspect, depth, extension }, index) => new Cutout(textures[index]!, noise, { aspect, depth, extension }));
    this.objects = this.cutouts.map((cutout) => cutout.mesh);
  }

  layout(home: HomeView): void {
    this.home = home;
    this.place(0);
  }

  update({ time }: SceneMoment): void {
    this.place(time);
  }

  private place(time: number): void {
    const { home } = this;
    if (!home) return;
    const wide = landscapeShare(home);
    this.pieces.forEach(({ portrait, landscape, drift }, index) => {
      const travel = drift ? Math.sin((time / drift.period) * Math.PI * 2) * drift.reach : 0;
      this.cutouts[index]!.place(home, mix(portrait.x, landscape.x, wide) + travel, mix(portrait.y, landscape.y, wide), mix(portrait.width, landscape.width, wide));
    });
  }
}
