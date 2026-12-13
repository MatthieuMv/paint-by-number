import { Mesh, MeshBasicMaterial, PlaneGeometry, type Object3D, type Texture } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../cameraRig";
import { Cutout, drawInDepthOrder } from "../cutout";
import { heightAtDepth } from "../placement";
import type { SceneModule, SceneMoment } from "../sceneModule";
import { heightAround, type ByScreen } from "../sheetSurroundings";

const MARGIN = 0.34;
const CLIP = { x: 3.6, width: 0.34, overlap: 0.42 };
const CORD = { thickness: 0.055, depth: 0.5 };
const SHADOW = { x: 0.16, y: -0.22, depth: 0.55, opacity: 0.22 };
const OUTLINE = 0.035;
const INK = "#1b2e54";

/** A fresh print on show: two cords from the beam of the balcony, and two clothes-pegs. It hangs still, because the player aims at it. */
export class HangingSheet implements SceneModule {
  readonly objects: Object3D[];
  private readonly cords: Mesh[];
  private readonly clips: Cutout[];

  constructor(
    private readonly paintingHeight: number,
    clip: Texture,
    noise: Texture,
    private readonly beam: ByScreen,
  ) {
    this.cords = [-1, 1].map(() => this.createRectangle(1, 1, INK, -CORD.depth));
    this.clips = [-1, 1].map(() => new Cutout(clip, noise, { depth: -0.04 }));
    const [width, height] = [PAINTING_WIDTH + MARGIN * 2, paintingHeight + MARGIN * 2];
    this.objects = [
      // One flat shadow with a hard edge, like another color block.
      this.createRectangle(width, height, "#1d3658", -SHADOW.depth, SHADOW.opacity, SHADOW.x, SHADOW.y),
      ...this.cords,
      this.createRectangle(width + OUTLINE * 2, height + OUTLINE * 2, INK, -0.06),
      this.createRectangle(width, height, "#f5edd9", -0.04),
      ...this.clips.map(({ mesh }) => mesh),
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

  layout(home: HomeView): void {
    const top = this.paintingHeight / 2 + MARGIN;
    // The beam hides the upper end of the cords, and the sheet the lower one.
    const [start, end] = [top - MARGIN, heightAtDepth(home, CORD.depth, heightAround(home, this.beam) + 0.2)];
    this.cords.forEach((cord, index) => {
      cord.position.set(CLIP.x * (index * 2 - 1), (start + end) / 2, -CORD.depth);
      cord.scale.set(CORD.thickness, end - start, 1);
    });
    this.clips.forEach((clip, index) => clip.place(home, CLIP.x * (index * 2 - 1), top - CLIP.overlap, CLIP.width));
  }

  update(_moment: SceneMoment): void {}
}
