import gsap from "gsap";
import { Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { Cutout } from "../cutout";
import { landscapeShare, mix } from "../placement";
import type { Awakening, SceneMoment } from "../sceneModule";
import type { Plovers } from "./plovers";

/** One row of water that crosses the whole scene. */
export interface SeaRow {
  texture: string;
  aspect: number;
  depth: number;
  /** Width of one copy of the picture, in painting units. */
  tileWidth: number;
  /** Height of the foot of the picture: flat calm first, then once every color is finished. */
  portrait: { calm: number; risen: number };
  landscape: { calm: number; risen: number };
  /** Size of the circle the row slides on, and seconds for one turn. Negative periods turn the other way. */
  circle: { radius: number; period: number };
  hidesWhenZoomed?: boolean;
}

export type WaveShape = "great" | "steep" | "swell";

interface WavePlace {
  x: number;
  width: number;
  /** Index of the row it rises from. Never the last one: the row in front hides its foot. */
  row: number;
  isMirrored?: boolean;
}

export interface WaveSpot {
  shape: WaveShape;
  portrait: WavePlace;
  landscape: WavePlace;
}

export interface SeaSettings {
  rows: SeaRow[];
  /** In the order in which they rise. The last one is the great wave. */
  waves: WaveSpot[];
  boat: { texture: string; aspect: number; portrait: WavePlace; landscape: WavePlace };
}

export interface SeaPictures {
  rows: Texture[];
  waves: Record<WaveShape, Texture>;
  boat: Texture;
}

const WAVE_ASPECTS: Record<WaveShape, number> = { great: 1700 / 1248, steep: 1100 / 1148, swell: 1400 / 741 };
/** How far the foot of a wave goes below the crests of the next row, in painting units, so it is never seen. */
const SUNKEN_DEPTH = 1.15;
/** Far enough down to be hidden by the rows in front. */
const HIDDEN_SHARE = 1.25;
/** With more waves than this, each one is smaller, so a new one can still be noticed. The great wave keeps its size. */
const AIRY_COUNT = 11;
const RISE_SECONDS = 2.6;
const LEVEL_SECONDS = 3.2;
const ROW_WIDTH = 46;
const DEEP_EXTENSION = 9;
/** Depth between two things standing on the same row. */
const DEPTH_STEP = 0.35;
/** The circle is turned by hand: it hesitates a little, several times per turn. */
const HAND_STEPS = 5;
const HAND_STRENGTH = 0.11;

interface Wave {
  spot: WaveSpot;
  /** One cut-out per orientation, because each one stands on its own row and faces its own side. */
  portrait: Cutout;
  landscape: Cutout;
  /** From 0, under the water, to 1. */
  rise: number;
}

/** The signature of The Great Wave: each finished color raises the sea, and one more wave with it. */
export class RisingSea implements Awakening {
  readonly objects: Object3D[];
  private readonly rows: Cutout[];
  private readonly waves: Wave[];
  private readonly boats: { portrait: Cutout; landscape: Cutout };
  /** Colors in the order in which they were finished: the nth one raises the nth wave. */
  private order: number[] = [];
  private readonly sea = { level: 0, swell: 0 };
  private home: HomeView | null = null;
  private time = 0;
  private isStill = false;

  constructor(
    private readonly colorCount: number,
    private readonly settings: SeaSettings,
    pictures: SeaPictures,
    noise: Texture,
    private readonly plovers: Plovers,
  ) {
    const { rows, waves, boat } = settings;
    this.rows = rows.map(({ aspect, depth }, index) => new Cutout(pictures.rows[index]!, noise, { aspect, depth, extension: DEEP_EXTENSION }));
    const standing = (picture: Texture, aspect: number, place: WavePlace, step: number): Cutout =>
      new Cutout(picture, noise, { aspect, depth: rows[place.row]!.depth - DEPTH_STEP * step, isMirrored: place.isMirrored });
    // With fewer colors, waves are skipped evenly, and the great wave always stays.
    const chosen = Array.from({ length: colorCount }, (_, index) => waves[Math.round((index * (waves.length - 1)) / Math.max(colorCount - 1, 1))]!);
    this.waves = chosen.map((spot, index) => {
      // Later waves are larger: they stand behind the earlier ones.
      const step = colorCount - index + 1;
      const create = (place: WavePlace): Cutout => standing(pictures.waves[spot.shape], WAVE_ASPECTS[spot.shape], place, step);
      return { spot, portrait: create(spot.portrait), landscape: create(spot.landscape), rise: 0 };
    });
    const createBoat = (place: WavePlace): Cutout => standing(pictures.boat, boat.aspect, place, colorCount + 2);
    this.boats = { portrait: createBoat(boat.portrait), landscape: createBoat(boat.landscape) };
    this.objects = [...this.rows, ...this.waves.flatMap((wave) => [wave.portrait, wave.landscape]), this.boats.portrait, this.boats.landscape].map((cutout) => cutout.mesh);
  }

  restore(finishedColors: readonly number[], isPaintingFinished: boolean): void {
    gsap.killTweensOf([this.sea, ...this.waves]);
    this.order = [...finishedColors];
    this.sea.level = this.order.length / this.colorCount;
    this.sea.swell = isPaintingFinished ? 1 : 0;
    this.waves.forEach((wave, index) => (wave.rise = index < this.order.length ? 1 : 0));
    this.plovers.setFlying(isPaintingFinished);
  }

  private waveOf(color: number): Wave {
    if (!this.order.includes(color)) this.order.push(color);
    return this.waves[this.order.indexOf(color)]!;
  }

  destination(color: number): Vector3 {
    const wave = this.waveOf(color);
    const cutout = this.isWide ? wave.landscape : wave.portrait;
    const { position, scale } = cutout.mesh;
    // The crest, where it will stand once it is up.
    const raised = position.y + (1 - wave.rise) * HIDDEN_SHARE * scale.y;
    return new Vector3(position.x, raised + scale.y * 0.8, position.z);
  }

  awaken(color: number): void {
    const wave = this.waveOf(color);
    gsap.to(wave, { rise: 1, duration: this.isStill ? 0 : RISE_SECONDS, ease: "back.out(1.5)" });
    gsap.to(this.sea, { level: this.order.length / this.colorCount, duration: this.isStill ? 0 : LEVEL_SECONDS, ease: "sine.inOut" });
  }

  paintingFinished(): void {
    gsap.to(this.sea, { swell: 1, duration: this.isStill ? 0 : LEVEL_SECONDS * 1.6, ease: "sine.inOut" });
    this.plovers.takeOff();
  }

  layout(home: HomeView): void {
    this.home = home;
    this.rows.forEach((row, index) => row.repeat(ROW_WIDTH / this.settings.rows[index]!.tileWidth));
    this.place(1);
  }

  update({ time, zoom, isStill }: SceneMoment): void {
    this.time = time;
    this.isStill = isStill;
    this.place(zoom);
  }

  private get isWide(): boolean {
    return this.home !== null && landscapeShare(this.home) > 0.5;
  }

  /** Where the circle of a row has slid to. */
  private slide(row: number): { x: number; y: number; turn: number } {
    const { radius, period } = this.settings.rows[row]!.circle;
    const even = (this.time / period) * Math.PI * 2 + row * 1.9;
    const turn = even + HAND_STRENGTH * Math.sin(even * HAND_STEPS);
    const reach = radius * (0.45 + 0.55 * this.sea.level + 0.35 * this.sea.swell);
    return { x: Math.cos(turn) * reach, y: Math.sin(turn) * reach * 0.6, turn };
  }

  private place(zoom: number): void {
    const { home } = this;
    if (!home) return;
    const wide = landscapeShare(home);
    const { isWide } = this;
    const nearOpacity = 1 - Math.min(Math.max((zoom - 1.05) / 0.45, 0), 1);
    const slides = this.settings.rows.map((_, row) => this.slide(row));
    const feet = this.settings.rows.map(({ portrait, landscape }, row) => mix(mix(portrait.calm, portrait.risen, this.sea.level), mix(landscape.calm, landscape.risen, this.sea.level), wide) + slides[row]!.y);
    this.settings.rows.forEach(({ tileWidth, hidesWhenZoomed }, row) => {
      this.rows[row]!.place(home, slides[row]!.x, feet[row]!, ROW_WIDTH, tileWidth);
      if (hidesWhenZoomed) this.rows[row]!.opacity = nearOpacity;
    });
    const crestOf = (row: number): number => feet[row]! + this.settings.rows[row]!.tileWidth / this.settings.rows[row]!.aspect;

    const crowding = Math.min(Math.sqrt(AIRY_COUNT / this.colorCount), 1);
    this.waves.forEach((wave, index) => {
      wave.portrait.mesh.visible = wave.rise > 0 && !isWide;
      wave.landscape.mesh.visible = wave.rise > 0 && isWide;
      const spot = isWide ? wave.spot.landscape : wave.spot.portrait;
      const isGreat = index === this.waves.length - 1;
      const width = spot.width * (isGreat ? 1 + 0.1 * this.sea.swell : crowding);
      const height = width / WAVE_ASPECTS[wave.spot.shape];
      const { x, y, turn } = slides[spot.row]!;
      // Each wave is a little late on its row, so they do not move as one block.
      const own = Math.sin(turn - index * 0.8) * 0.06 * height * 0.4;
      const foot = crestOf(spot.row + 1) - SUNKEN_DEPTH - (1 - wave.rise) * HIDDEN_SHARE * height + own + y * 0.5;
      (isWide ? wave.landscape : wave.portrait).place(home, spot.x + x * 1.4, foot, width);
    });

    this.boats.portrait.mesh.visible = !isWide;
    this.boats.landscape.mesh.visible = isWide;
    const boat = isWide ? this.boats.landscape : this.boats.portrait;
    const spot = isWide ? this.settings.boat.landscape : this.settings.boat.portrait;
    const { x, turn } = slides[spot.row]!;
    boat.place(home, spot.x + x * 2.2, crestOf(spot.row) - (spot.width / this.settings.boat.aspect) * 0.5 + Math.sin(turn - 0.6) * 0.1, spot.width);
    boat.mesh.rotation.z = Math.sin(turn + 0.8) * (0.035 + 0.06 * this.sea.level);
  }
}
