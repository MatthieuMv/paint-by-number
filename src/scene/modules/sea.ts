import { Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { Cutout } from "../cutout";
import { Entrance } from "../entrance";
import { heightAtDepth, landscapeShare, mix, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";

/** One row of water that crosses the whole scene. */
export interface SeaRow {
  texture: string;
  aspect: number;
  depth: number;
  /** Width of one copy of the picture, in painting units. */
  tileWidth: number;
  /** Height of the crests: over a flat calm first, then when the painting is finished. */
  portrait: { calm: number; risen: number };
  landscape: { calm: number; risen: number };
  /** Units per second. Always to the right, where every wave of the scene is going. */
  speed: number;
  /** Size of the circle the row turns on, and seconds for one turn. */
  circle: { radius: number; period: number };
  hidesWhenZoomed?: boolean;
}

const ROW_WIDTH = 46;
const DEEP_EXTENSION = 9;
/** Each row follows the one behind it a little later, like a swell that comes closer. */
const ROW_DELAY = 0.7;
/** The circle is turned by hand: it hesitates a little, several times per turn. */
const HAND_STEPS = 5;
const HAND_STRENGTH = 0.11;
const RISE_SECONDS = 2.6;
/** On a wide screen, the sheet hides the middle of a row: the reward flies to its right side. */
const VISIBLE_SIDE = 7.4;

/** Rows of water cut like the wooden waves of a stage. They rise as the painting advances. */
export class Sea implements SceneModule {
  readonly objects: Object3D[];
  /** One per row. */
  readonly elements: SceneElement[];
  private readonly cutouts: Cutout[];
  private home: HomeView | null = null;
  private time = 0;
  private level = 0;

  constructor(
    private readonly rows: SeaRow[],
    textures: Texture[],
    noise: Texture,
  ) {
    this.cutouts = rows.map(({ aspect, depth }, index) => new Cutout(textures[index]!, noise, { aspect, depth, extension: DEEP_EXTENSION }));
    this.objects = this.cutouts.map((cutout) => cutout.mesh);
    this.elements = rows.map(({ depth }, row) => ({
      entrance: new Entrance(RISE_SECONDS),
      destination: () => {
        const { home } = this;
        return home ? new Vector3(landscapeShare(home) * VISIBLE_SIDE * scaleAtDepth(home, depth), heightAtDepth(home, depth, this.crest(row)), -depth) : new Vector3();
      },
    }));
    // The farthest row is the flat calm the painting starts with.
    this.elements[0]!.entrance.show(true);
  }

  /** Where the circle of a row has turned to. */
  sway(row: number): { x: number; y: number; turn: number } {
    const { radius, period } = this.rows[row]!.circle;
    const even = (this.time / period) * Math.PI * 2 - row * ROW_DELAY;
    const turn = even + HAND_STRENGTH * Math.sin(even * HAND_STEPS);
    const reach = radius * (0.45 + 0.75 * this.level);
    return { x: Math.cos(turn) * reach, y: Math.sin(turn) * reach * 0.6, turn };
  }

  /** Height of the top of a row that is in place. */
  crest(row: number): number {
    const { portrait, landscape } = this.rows[row]!;
    const wide = this.home ? landscapeShare(this.home) : 0;
    return mix(mix(portrait.calm, portrait.risen, this.level), mix(landscape.calm, landscape.risen, this.level), wide) + this.sway(row).y;
  }

  depthOf(row: number): number {
    return this.rows[row]!.depth;
  }

  layout(home: HomeView): void {
    this.home = home;
    this.place(1);
  }

  update({ time, awake, zoom }: SceneMoment): void {
    this.time = time;
    this.level = awake;
    this.place(zoom);
  }

  private place(zoom: number): void {
    const { home } = this;
    if (!home) return;
    const nearOpacity = 1 - Math.min(Math.max((zoom - 1.05) / 0.45, 0), 1);
    const bottom = home.centerY - home.height / 2;
    this.rows.forEach(({ tileWidth, aspect, speed, hidesWhenZoomed }, row) => {
      const cutout = this.cutouts[row]!;
      const { presence, isVisible } = this.elements[row]!.entrance;
      const crest = this.crest(row);
      // It comes up from below the screen.
      const sunk = (1 - presence) * (crest - bottom + 1);
      cutout.repeat(ROW_WIDTH / tileWidth, -(this.time * speed) / tileWidth);
      cutout.place(home, this.sway(row).x, crest - tileWidth / aspect - sunk, ROW_WIDTH, tileWidth);
      cutout.opacity = isVisible ? (hidesWhenZoomed ? nearOpacity : 1) : 0;
    });
  }
}
