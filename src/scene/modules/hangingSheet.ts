import { Mesh, MeshBasicMaterial, PlaneGeometry, Shape, ShapeGeometry, type Object3D, type Texture } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../cameraRig";
import { Cutout, drawInDepthOrder } from "../cutout";
import type { SceneModule, SceneMoment } from "../sceneModule";

const MARGIN = 0.34;
const POLE = { x: 6.35, width: 0.46, aspect: 96 / 2048, depth: 0.7 };
const CLIP = { x: 3.1, width: 0.34, aspect: 72 / 220, overlap: 0.42 };
/** Height of the cord above the sheet: at the clips, and at the poles. */
const CORD = { low: 0.42, high: 1.15, thickness: 0.055, depth: 0.1, steps: 48 };
const OUTLINE = 0.035;

/** A fresh print left to dry: two clips on a cord, between bamboo poles. It hangs still, because the player aims at it. */
export class HangingSheet implements SceneModule {
  readonly objects: Object3D[];
  private readonly poles: Cutout[];
  private readonly clips: Cutout[];

  constructor(
    private readonly paintingHeight: number,
    pictures: { bamboo: Texture; clip: Texture },
    noise: Texture,
  ) {
    this.poles = [-1, 1].map(() => new Cutout(pictures.bamboo, noise, { aspect: POLE.aspect, depth: POLE.depth, extension: 0.6 }));
    this.clips = [-1, 1].map(() => new Cutout(pictures.clip, noise, { aspect: CLIP.aspect, depth: -0.04 }));
    const [width, height] = [PAINTING_WIDTH + MARGIN * 2, paintingHeight + MARGIN * 2];
    this.objects = [
      ...this.poles.map((pole) => pole.mesh),
      // One flat shadow with a hard edge, like another color block.
      this.createRectangle(width, height, "#1d3658", -0.5, 0.16, 0.24, -0.3),
      this.createCord(),
      this.createRectangle(width + OUTLINE * 2, height + OUTLINE * 2, "#1b2e54", -0.06),
      this.createRectangle(width, height, "#f5edd9", -0.04),
      ...this.clips.map((clip) => clip.mesh),
    ];
  }

  private createRectangle(width: number, height: number, color: string, z: number, opacity = 1, x = 0, y = 0): Mesh {
    // Transparent even when it is opaque, so all the cut-outs are drawn in order of depth.
    const material = new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const rectangle = new Mesh(new PlaneGeometry(width, height), material);
    rectangle.position.set(x, y, z);
    drawInDepthOrder(rectangle);
    return rectangle;
  }

  /** The cord hangs from the poles, and the weight of the sheet pulls it straight between the clips. */
  private createCord(): Mesh {
    const top = this.paintingHeight / 2 + MARGIN;
    const heightAt = (x: number): number => {
      const beyond = Math.max(Math.abs(x) - CLIP.x, 0) / (POLE.x - CLIP.x);
      return top + CORD.low + (CORD.high - CORD.low) * beyond ** 1.15;
    };
    const points = Array.from({ length: CORD.steps + 1 }, (_, step) => {
      const x = -POLE.x + (2 * POLE.x * step) / CORD.steps;
      return { x, y: heightAt(x) };
    });
    const shape = new Shape();
    shape.moveTo(points[0]!.x, points[0]!.y);
    for (const { x, y } of points) shape.lineTo(x, y + CORD.thickness / 2);
    for (const { x, y } of [...points].reverse()) shape.lineTo(x, y - CORD.thickness / 2);
    const cord = new Mesh(new ShapeGeometry(shape), new MeshBasicMaterial({ color: "#1b2e54", transparent: true, depthWrite: false }));
    cord.position.z = -CORD.depth;
    drawInDepthOrder(cord);
    return cord;
  }

  layout(home: HomeView): void {
    const top = this.paintingHeight / 2 + MARGIN;
    const poleHeight = POLE.width / POLE.aspect;
    this.poles.forEach((pole, index) => pole.place(home, POLE.x * (index * 2 - 1), top + CORD.high + 0.9 - poleHeight, POLE.width));
    this.clips.forEach((clip, index) => clip.place(home, CLIP.x * (index * 2 - 1), top - CLIP.overlap, CLIP.width));
  }

  update(_moment: SceneMoment): void {}
}
