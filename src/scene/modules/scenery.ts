import { Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { Cutout } from "../cutout";
import { Entrance } from "../entrance";
import { heightAtDepth, landscapeShare, mix, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";
import type { Sea } from "./sea";

export interface PiecePlace {
  x: number;
  /** Height of its foot: above the crests of the row that hides it, or above the middle of the canvas. */
  y: number;
  width: number;
  isMirrored?: boolean;
}

export interface SceneryPiece {
  texture: string;
  aspect: number;
  /** Where it stands: just behind a row of the sea that hides its foot and carries it, or at its own depth. */
  stands: { behindRow: number; order: number } | { depth: number };
  /** Continues below its picture by this many times its height. */
  extension?: number;
  portrait: PiecePlace;
  landscape: PiecePlace;
  /** Scenery moves like on a stage: up from below, down from above, or in from one side. */
  comesFrom: "below" | "above" | "left" | "right";
  seconds: number;
  /** How much of the movement of its row it follows. Land does not move. */
  floats?: number;
  /** Largest angle it rolls by, in radians. */
  roll?: number;
  /** Sideways travel, and seconds for one trip there and back. */
  drift?: { reach: number; period: number };
}

/** Depth between two pieces that stand behind the same row. */
const ORDER_STEP = 0.4;
const MARGIN = 0.6;

/** Flat pieces of scenery. Each one is an element that a color brings on stage. */
export class Scenery<Name extends string> implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<Name, SceneElement>;
  private readonly stands: { piece: SceneryPiece; cutout: Cutout; depth: number; entrance: Entrance }[];
  private home: HomeView | null = null;
  private time = 0;

  constructor(
    pieces: Record<Name, SceneryPiece>,
    textures: Record<Name, Texture>,
    noise: Texture,
    private readonly sea: Sea,
  ) {
    const names = Object.keys(pieces) as Name[];
    this.stands = names.map((name) => {
      const piece = pieces[name];
      const { stands, aspect, extension } = piece;
      const depth = "depth" in stands ? stands.depth : sea.depthOf(stands.behindRow) + ORDER_STEP * (1 + stands.order);
      // Standing scenery overshoots a little, as if pushed up by hand.
      const ease = piece.comesFrom === "below" ? "back.out(1.25)" : "power2.out";
      return { piece, depth, entrance: new Entrance(piece.seconds, ease), cutout: new Cutout(textures[name], noise, { aspect, depth, extension }) };
    });
    this.objects = this.stands.map(({ cutout }) => cutout.mesh);
    this.elements = Object.fromEntries(
      names.map((name, index) => [name, { entrance: this.stands[index]!.entrance, destination: () => this.middleOf(index) }]),
    ) as Record<Name, SceneElement>;
  }

  layout(home: HomeView): void {
    this.home = home;
    this.place();
  }

  update({ time }: SceneMoment): void {
    this.time = time;
    this.place();
  }

  /** Place in painting units, once it has arrived. */
  private placeOf({ portrait, landscape, stands, aspect }: SceneryPiece, home: HomeView): PiecePlace & { height: number } {
    const wide = landscapeShare(home);
    const width = mix(portrait.width, landscape.width, wide);
    const ground = "behindRow" in stands ? this.sea.crest(stands.behindRow) - this.sea.sway(stands.behindRow).y : 0;
    return { x: mix(portrait.x, landscape.x, wide), y: ground + mix(portrait.y, landscape.y, wide), width, height: width / aspect, isMirrored: (wide > 0.5 ? landscape : portrait).isMirrored };
  }

  private middleOf(index: number): Vector3 {
    const { piece, depth } = this.stands[index]!;
    const { home } = this;
    if (!home) return new Vector3(0, 0, -depth);
    const { x, y, height } = this.placeOf(piece, home);
    return new Vector3(x * scaleAtDepth(home, depth), heightAtDepth(home, depth, y + height * 0.6), -depth);
  }

  private place(): void {
    const { home } = this;
    if (!home) return;
    this.stands.forEach(({ piece, cutout, entrance }, index) => {
      cutout.mesh.visible = entrance.isVisible;
      if (!entrance.isVisible) return;
      const { x, y, width, height, isMirrored } = this.placeOf(piece, home);
      const missing = 1 - entrance.presence;
      let offsetX = 0;
      let offsetY = 0;
      if (piece.comesFrom === "left") offsetX = -missing * (home.width / 2 + x + width / 2 + MARGIN);
      else if (piece.comesFrom === "right") offsetX = missing * (home.width / 2 - x + width / 2 + MARGIN);
      else if (piece.comesFrom === "above") offsetY = missing * (home.centerY + home.height / 2 - y + MARGIN);
      // Down to where a row of the sea hides it.
      else offsetY = -missing * (y + height - this.sea.crest("behindRow" in piece.stands ? piece.stands.behindRow : 0) + MARGIN);

      const { drift, floats = 0, roll = 0 } = piece;
      if (drift) offsetX += Math.sin((this.time / drift.period) * Math.PI * 2 + index) * drift.reach;
      let angle = 0;
      if ("behindRow" in piece.stands) {
        const { x: swayX, y: swayY, turn } = this.sea.sway(piece.stands.behindRow);
        offsetX += swayX * 1.6 * floats;
        offsetY += (swayY + Math.sin(turn - index * 0.8) * 0.06) * floats;
        angle = Math.sin(turn + index) * roll;
      } else if (roll) angle = Math.sin(this.time * 0.7 + index) * roll;
      cutout.isMirrored = isMirrored === true;
      cutout.place(home, x + offsetX, y + offsetY, width);
      cutout.mesh.rotation.z = angle;
    });
  }
}
