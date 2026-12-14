import { Group, type Object3D } from "three";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";

/** A sheet of the scene, at one distance. What it holds is placed in painting units, as it looks from the framed view. */
export class FlatLayer {
  readonly group = new Group();

  constructor(private readonly depth: number) {
    this.group.position.z = -depth;
  }

  /** Draws this in the order of the sheets. Among things of the same sheet, a higher step is drawn later. */
  add(object: Object3D, step = 0): void {
    object.frustumCulled = false;
    object.renderOrder = -this.depth + step * STEP;
    this.group.add(object);
  }

  layout(home: HomeView): void {
    const scale = scaleAtDepth(home, this.depth);
    this.group.scale.set(scale, scale, 1);
    this.group.position.y = heightAtDepth(home, this.depth, 0);
  }
}

const STEP = 0.001;
