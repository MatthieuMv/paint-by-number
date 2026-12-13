import type { Mesh, Texture } from "three";
import type { Cut, Level } from "../levels/level";
import { Stars } from "../scene/stars";
import { loadPainting, type PaintingData } from "./loadPainting";
import { NumberLabels } from "./numberLabels";
import { PaintingSurface } from "./paintingSurface";

const LABEL_ORDER = 5;

/** Everything on stage that depends on how the painting is cut: canvas, numbers, and one star per color. */
export class Board {
  readonly labels: NumberLabels;
  readonly stars: Stars;

  private constructor(
    readonly data: PaintingData,
    readonly surface: PaintingSurface,
  ) {
    this.labels = new NumberLabels(data.regionMap.layout.regions, data.palette.length, surface);
    this.labels.mesh.renderOrder = LABEL_ORDER;
    this.stars = new Stars(data.palette.length);
  }

  static async load(level: Level, cut: Cut, textures: { painting: Texture; flow: Texture; noise: Texture }): Promise<Board> {
    const [data] = await Promise.all([loadPainting(`${level.folder}/${cut}`), NumberLabels.loadFont()]);
    return new Board(data, new PaintingSurface(data, textures));
  }

  get meshes(): Mesh[] {
    return [this.stars.mesh, this.surface.mesh, this.labels.mesh];
  }
}
