import type { Object3D, Texture, Vector3 } from "three";
import type { HomeView } from "./cameraRig";

/** What a module may need to know to draw one frame. */
export interface SceneMoment {
  /** Scene clock, in seconds. It stands still when the player wants less movement. */
  time: number;
  /** True when the player wants less movement: changes happen at once. */
  isStill: boolean;
  /** From 0 (asleep) to 1 (fully awake): follows the progress of the painting. */
  awake: number;
  zoom: number;
  pixelRatio: number;
  /** CSS pixels covered by one world unit at the canvas. */
  pixelsPerUnit: number;
}

/** One ingredient of a scene. Each level picks the ones its brief asks for. */
export interface SceneModule {
  readonly objects: Object3D[];
  layout(home: HomeView): void | Promise<void>;
  update(moment: SceneMoment): void;
}

/** The signature idea of a painting: what finishing a color wakes up. */
export interface Awakening extends SceneModule {
  /** Shows what was already earned, without animation. */
  restore(finishedColors: readonly number[], isPaintingFinished: boolean): void;
  /** Where the reward of a color flies to. */
  destination(color: number): Vector3;
  awaken(color: number): void;
  paintingFinished(): void;
}

export interface SceneTools {
  /** Paths are relative to the scene folder of the level. */
  loadTexture(path: string): Promise<Texture>;
  loadData<Data>(path: string): Promise<Data>;
  noise: Texture;
}

export interface LevelScene {
  /** Updated in this order. */
  modules: SceneModule[];
  /** Each cut has its own number of colors, so each cut gets its own awakening. */
  createAwakening(colorCount: number): Awakening;
}

/** Called once the size of the canvas is known. */
export type SceneBuilder = (paintingHeight: number) => LevelScene;
