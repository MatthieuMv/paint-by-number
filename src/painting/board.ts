import type { Object3D } from "three";
import type { Cut, Level } from "../levels/level";
import type { Awakening } from "../scene/sceneModule";
import { loadPainting, type PaintingData } from "./loadPainting";
import { NumberLabels } from "./numberLabels";
import { PaintingSurface } from "./paintingSurface";

const LABEL_ORDER = 5;

/** Everything on stage that depends on how the painting is cut: canvas, numbers, and what each color awakens. */
export class Board {
  readonly labels: NumberLabels;
  readonly awakening: Awakening;

  constructor(
    readonly data: PaintingData,
    readonly surface: PaintingSurface,
    createAwakening: (colorCount: number) => Awakening,
  ) {
    this.labels = new NumberLabels(data.regionMap.layout.regions, data.palette.length, surface);
    this.labels.mesh.renderOrder = LABEL_ORDER;
    this.awakening = createAwakening(data.palette.length);
  }

  static async loadData(level: Level, cut: Cut): Promise<PaintingData> {
    const [data] = await Promise.all([loadPainting(`${level.folder}/${cut}`), NumberLabels.loadFont()]);
    return data;
  }

  get objects(): Object3D[] {
    return [...this.awakening.objects, this.surface.mesh, this.labels.mesh];
  }
}
