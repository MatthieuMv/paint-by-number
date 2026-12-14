import type { IUniform, Object3D, Texture } from "three";
import { Entrance } from "../../scene/entrance";
import { mix } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { Drawing } from "./drawing";
import type { Frame, Spot } from "./frame";
import { MACHINE } from "./places";
import type { RedPaper } from "./redPaper";

/** Radians per second, once the water pushes. */
const PADDLE_SPEED = 0.24;
/** The large wheel has twice as many teeth as its neighbor has boards, and they turn against each other. */
const TOOTHED_SHARE = -14 / 30;
const START_SECONDS = 6;
const LONGEST_STEP = 0.1;

export interface MachinePictures {
  post: Texture;
  beam: Texture;
  flume: Texture;
  "toothed-wheel": Texture;
  "paddle-wheel": Texture;
}

/** Two notched posts, a sill, and wheels that wait for the water. */
export class Machine implements SceneModule {
  readonly objects: Object3D[];
  /** The wheels start to turn. */
  readonly turning: SceneElement;
  private readonly parts: Drawing[];
  private readonly paddles: Drawing;
  private readonly teeth: Drawing;
  private angle = 0;
  private before: number | null = null;

  constructor(
    pictures: MachinePictures,
    paper: RedPaper,
    melting: IUniform<number>,
    private readonly frame: () => Frame,
  ) {
    this.paddles = new Drawing(pictures["paddle-wheel"], paper, melting, MACHINE.paddleWheel);
    this.teeth = new Drawing(pictures["toothed-wheel"], paper, melting, MACHINE.toothedWheel);
    this.parts = [
      new Drawing(pictures.flume, paper, melting, MACHINE.flume),
      this.teeth,
      this.paddles,
      new Drawing(pictures.post, paper, melting, MACHINE.leftPost),
      new Drawing(pictures.post, paper, melting, MACHINE.rightPost),
      new Drawing(pictures.beam, paper, melting, MACHINE.beam),
    ];
    this.objects = this.parts.map(({ mesh }) => mesh);
    this.turning = { entrance: new Entrance(START_SECONDS, "power1.in"), destination: () => this.paddles.destination() };
  }

  layout(home: HomeView): void {
    // It touches the canvas: it keeps its size on every screen.
    const { sideShare } = this.frame();
    for (const part of this.parts) {
      const { portrait, landscape } = part.settings;
      const between = (name: keyof Spot): number => mix(portrait[name], landscape[name], sideShare);
      part.place(home, this.frame(), { x: between("x"), y: between("y"), width: between("width") });
    }
  }

  update({ time }: SceneMoment): void {
    const elapsed = Math.min(Math.max(time - (this.before ?? time), 0), LONGEST_STEP);
    this.before = time;
    this.angle += elapsed * PADDLE_SPEED * this.turning.entrance.presence;
    this.paddles.angle = this.angle;
    this.teeth.angle = this.angle * TOOTHED_SHARE;
    for (const part of this.parts) part.show(1);
  }
}
