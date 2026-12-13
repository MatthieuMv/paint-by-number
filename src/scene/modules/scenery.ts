import { CircleGeometry, Mesh, MeshBasicMaterial, Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { Cutout, drawInDepthOrder } from "../cutout";
import { Entrance } from "../entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";
import { heightAround, sideRoomShare, sizeAround } from "../sheetSurroundings";

export interface PiecePlace {
  x: number;
  /** Of its foot, above the middle of the canvas. */
  y: number;
  height: number;
}

export interface SceneryPiece {
  texture: string;
  /** Pieces at the same place are drawn in order of depth, so no two have the same. */
  depth: number;
  portrait: PiecePlace;
  landscape: PiecePlace;
  /** Scenery moves like on a stage: up from below, down from above, or in from one side. */
  comesFrom: "below" | "above" | "left" | "right";
  seconds: number;
  /** Arrives together with another piece, as part of the same element. */
  arrivesWith?: string;
  isMirrored?: boolean;
  /** Comes in step by step, like a paper puppet, and jumps for joy at the end. */
  walks?: boolean;
  /** Has a shadow on the floor. */
  hasShadow?: boolean;
  /** How far it goes up and down on the water, and seconds for one wave. */
  floats?: { reach: number; period: number };
  /** Largest angle it rolls by around its foot, in radians. */
  roll?: number;
  /** Largest angle it swings by around its top, in radians. */
  swing?: number;
  /** Sideways travel, and seconds for one trip there and back. */
  drift?: { reach: number; period: number };
}

const MARGIN = 0.6;
const STEP = { length: 0.75, height: 0.13, lean: 0.022 };
const JOY = { seconds: 3.4, height: 0.32, jumps: 3, /** Share of the time between the first and the last to jump. */ spread: 0.45 };
const SHADOW = { color: "#3c3246", opacity: 0.26, width: 0.96, height: 0.2, x: 0.05, /** Just behind the one who stands on it. */ gap: 0.005 };

interface Stand {
  piece: SceneryPiece;
  cutout: Cutout;
  shadow: Mesh | null;
  entrance: Entrance;
}

/** Flat pieces of scenery and paper people. Each one is an element that a color brings on stage. */
export class Scenery<Name extends string> implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<Name, SceneElement>;
  /** Everybody who walked in jumps for joy, one after the other. */
  readonly joy: SceneElement;
  private readonly stands: Stand[];
  private home: HomeView | null = null;
  private time = 0;

  constructor(pieces: Record<Name, SceneryPiece>, textures: Record<Name, Texture>, noise: Texture) {
    const names = Object.keys(pieces) as Name[];
    this.stands = names.map((name) => {
      const piece = pieces[name];
      return {
        piece,
        cutout: new Cutout(textures[name], noise, { depth: piece.depth }),
        shadow: piece.hasShadow ? this.createShadow(piece.depth) : null,
        // Walking has an even pace. Standing scenery overshoots a little, as if pushed up by hand.
        entrance: new Entrance(piece.seconds, piece.walks ? "sine.out" : piece.comesFrom === "below" ? "back.out(1.25)" : "power2.out"),
      };
    });
    this.stands.forEach((stand) => {
      const companion = names.findIndex((name) => name === stand.piece.arrivesWith);
      if (companion >= 0) stand.entrance = this.stands[companion]!.entrance;
    });
    this.stands.forEach(({ cutout, piece }) => (cutout.isMirrored = piece.isMirrored === true));
    this.objects = this.stands.flatMap(({ cutout, shadow }) => (shadow ? [shadow, cutout.mesh] : [cutout.mesh]));
    this.elements = Object.fromEntries(names.map((name, index) => [name, { entrance: this.stands[index]!.entrance, destination: () => this.middleOf(index) }])) as Record<Name, SceneElement>;
    const firstVisitor = Math.max(this.stands.findIndex(({ piece }) => piece.walks), 0);
    this.joy = { entrance: new Entrance(JOY.seconds, "none"), destination: () => this.middleOf(firstVisitor) };
  }

  private createShadow(depth: number): Mesh {
    const material = new MeshBasicMaterial({ color: SHADOW.color, transparent: true, opacity: SHADOW.opacity, depthWrite: false });
    const shadow = new Mesh(new CircleGeometry(0.5, 40), material);
    shadow.position.z = -depth - SHADOW.gap;
    drawInDepthOrder(shadow);
    return shadow;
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
  private placeOf({ piece, cutout }: Stand, home: HomeView): PiecePlace & { width: number } {
    const { portrait, landscape } = piece;
    const height = sizeAround(home, { portrait: portrait.height, landscape: landscape.height }, portrait.y > 0 ? "above" : "below");
    const y = heightAround(home, { portrait: portrait.y, landscape: landscape.y });
    return { x: mix(portrait.x, landscape.x, sideRoomShare(home)), y, height, width: height * cutout.aspect };
  }

  private middleOf(index: number): Vector3 {
    const stand = this.stands[index]!;
    const { depth } = stand.piece;
    const { home } = this;
    if (!home) return new Vector3(0, 0, -depth);
    const { x, y, height } = this.placeOf(stand, home);
    return new Vector3(x * scaleAtDepth(home, depth), heightAtDepth(home, depth, y + height * 0.6), -depth);
  }

  /** Height of one person's jumps. They start one after the other. */
  private jumpOf(index: number): number {
    const { presence } = this.joy.entrance;
    if (presence <= 0 || presence >= 1) return 0;
    const start = (index / this.stands.length) * JOY.spread;
    const share = Math.min(Math.max((presence - start) / (1 - JOY.spread), 0), 1);
    return Math.abs(Math.sin(share * Math.PI * JOY.jumps)) * JOY.height * (1 - share * 0.5);
  }

  private place(): void {
    const { home, time } = this;
    if (!home) return;
    this.stands.forEach((stand, index) => {
      const { piece, cutout, shadow, entrance } = stand;
      cutout.mesh.visible = entrance.isVisible;
      if (shadow) shadow.visible = entrance.isVisible;
      if (!entrance.isVisible) return;
      const { x, y, width, height } = this.placeOf(stand, home);
      const missing = 1 - entrance.presence;
      let offsetX = 0;
      let offsetY = 0;
      let angle = 0;
      if (piece.comesFrom === "left") offsetX = -missing * (home.width / 2 + x + width / 2 + MARGIN);
      else if (piece.comesFrom === "right") offsetX = missing * (home.width / 2 - x + width / 2 + MARGIN);
      else if (piece.comesFrom === "above") offsetY = missing * (home.centerY + home.height / 2 - y + MARGIN);
      // Down to where the water hides it.
      else offsetY = -missing * (height + MARGIN);
      const groundY = y + offsetY;

      if (piece.walks) {
        const steps = (offsetX / STEP.length) * Math.PI;
        offsetY += Math.abs(Math.sin(steps)) * STEP.height + this.jumpOf(index);
        angle += Math.sin(steps) * STEP.lean;
      }
      const { drift, floats, roll, swing } = piece;
      if (drift) offsetX += Math.sin((time / drift.period) * Math.PI * 2 + index) * drift.reach;
      if (floats) offsetY += Math.sin((time / floats.period) * Math.PI * 2 + index) * floats.reach;
      if (roll) angle += Math.sin(time * 0.7 + index) * roll;
      if (swing) {
        const swinging = Math.sin(time * 1.1 + index) * (0.65 + 0.35 * Math.sin(time * 0.23)) * swing;
        angle += swinging;
        // The picture turns around its foot: moves it back, so its top stays in place.
        offsetX += Math.sin(swinging) * height;
      }
      cutout.place(home, x + offsetX, y + offsetY, width);
      cutout.mesh.rotation.z = angle;
      if (shadow) {
        const scale = scaleAtDepth(home, piece.depth);
        shadow.position.x = (x + offsetX + width * SHADOW.x) * scale;
        shadow.position.y = heightAtDepth(home, piece.depth, groundY + SHADOW.height * 0.4);
        shadow.scale.set(width * SHADOW.width * scale, SHADOW.height * scale, 1);
      }
    });
  }
}
