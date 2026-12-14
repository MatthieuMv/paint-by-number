import type { Object3D, Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneModule } from "../../scene/sceneModule";
import { decorate, DECOR_SHEETS, type DecorName } from "./decor";
import { FlatLayer } from "./flatLayer";
import type { GoldLight } from "./goldLight";
import { OrnamentSet } from "./ornaments";
import { layoutFor, placerFor } from "./scenePlacer";
import { TREE_DEPTH, type Trees } from "./trees";

/** The trees are further than the meadow in front of them. The bushes and the ivy are the closest. */
const DEPTHS = { trees: TREE_DEPTH - 0.02, meadow: 0.42, front: 0.3 } as const;

/** Everything cut out of Klimt's drawings, in its place in the trees and in the grass. */
export class Decor implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<DecorName, OrnamentSet>;
  private readonly sheets: Record<keyof typeof DEPTHS, FlatLayer>;

  /** The trees must be laid out before this module: ornaments are set in their branches. */
  constructor(
    picture: Texture,
    light: GoldLight,
    private readonly trees: Trees,
  ) {
    this.sheets = { trees: new FlatLayer(DEPTHS.trees), meadow: new FlatLayer(DEPTHS.meadow), front: new FlatLayer(DEPTHS.front) };
    const names = Object.keys(DECOR_SHEETS) as DecorName[];
    this.elements = Object.fromEntries(
      names.map((name, index) => {
        const sheet = DECOR_SHEETS[name];
        const ornaments = new OrnamentSet(picture, light, DEPTHS[sheet]);
        this.sheets[sheet].add(ornaments.mesh, index);
        return [name, ornaments];
      }),
    ) as Record<DecorName, OrnamentSet>;
    this.objects = Object.values(this.sheets).map(({ group }) => group);
  }

  layout(home: HomeView): void {
    for (const sheet of Object.values(this.sheets)) sheet.layout(home);
    const placed = decorate(layoutFor(home), this.trees, placerFor(home));
    for (const name of Object.keys(placed) as DecorName[]) this.elements[name].arrange(placed[name]);
  }

  update(): void {
    for (const ornaments of Object.values(this.elements)) ornaments.update();
  }
}
