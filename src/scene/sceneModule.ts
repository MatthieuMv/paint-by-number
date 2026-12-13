import type { Object3D, Texture, Vector3 } from "three";
import type { HomeView } from "./cameraRig";
import type { Entrance } from "./entrance";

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

/** Something a finished color brings into the scene. */
export interface SceneElement {
  entrance: Entrance;
  /** Where the reward of the color flies to: the place of the element once it has arrived. */
  destination(): Vector3;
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
  /** In the order in which they join the scene. At least as many as the largest palette, so every color brings something. */
  elements: SceneElement[];
  /** Joins once the painting is finished. */
  finale: SceneElement[];
}

/** Called once the size of the canvas is known. */
export type SceneBuilder = (paintingHeight: number) => LevelScene;
