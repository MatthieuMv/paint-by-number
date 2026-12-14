import type { Object3D } from "three";
import type { PaintingData } from "./loadPainting";
import { NumberLabels } from "./numberLabels";
import { PaintingSurface } from "./paintingSurface";

const LABEL_ORDER = 5;

/** Everything on stage that depends on how the painting is cut: canvas and numbers. */
export class Board {
  readonly labels: NumberLabels;

  constructor(
    readonly data: PaintingData,
    readonly surface: PaintingSurface,
  ) {
    this.labels = new NumberLabels(data.regionMap.layout.regions, data.palette.length, surface);
    this.labels.mesh.renderOrder = LABEL_ORDER;
  }

  get objects(): Object3D[] {
    return [this.surface.mesh, this.labels.mesh];
  }
}
