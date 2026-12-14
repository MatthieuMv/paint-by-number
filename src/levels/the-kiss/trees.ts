import { Vector3, type IUniform, type Object3D } from "three";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule } from "../../scene/sceneModule";
import { FlatLayer } from "./flatLayer";
import type { GoldLight } from "./goldLight";
import { GoldRibbon } from "./goldRibbon";
import { layoutFor, placerFor } from "./scenePlacer";
import { pointOn, type Point } from "./tendril";
import { growTrees, KISS_POINT, type BranchName, type GrownRibbon } from "./treePlan";

export const TREE_DEPTH = 0.6;
const GILDING_SECONDS: Record<BranchName, number> = { hisFirst: 5, herFirst: 5, hisSecond: 4, herSecond: 4, hisArm: 4, herArm: 4, kiss: 4.5 };

/** His tree on the left, hers on the right. They lean over the canvas, and touch when it is finished. */
export class Trees implements SceneModule {
  readonly layer = new FlatLayer(TREE_DEPTH);
  readonly objects: Object3D[] = [this.layer.group];
  readonly elements: Record<BranchName, SceneElement>;
  private readonly root: IUniform<number> = { value: 0 };
  private readonly branches: Record<BranchName, GoldRibbon>;
  private ribbons = new Map<string, GrownRibbon>();

  constructor(light: GoldLight) {
    const names = Object.keys(GILDING_SECONDS) as BranchName[];
    this.branches = Object.fromEntries(names.map((name) => [name, new GoldRibbon(light, this.root, name === "kiss" ? 1 : 0)])) as Record<BranchName, GoldRibbon>;
    this.elements = Object.fromEntries(
      names.map((name) => [name, { entrance: new Entrance(GILDING_SECONDS[name], "none"), destination: () => this.middleOf(name) }]),
    ) as Record<BranchName, SceneElement>;
    // Every contour lies under all the gold, so branches grow out of each other without a line across them.
    for (const { contour, gold } of Object.values(this.branches)) {
      this.layer.add(contour);
      this.layer.add(gold, 1);
    }
  }

  /** From 0, no ground under the trees, to 1, the meadow is there. */
  set rooted(presence: number) {
    this.root.value = presence;
  }

  static kissPoint(home: HomeView): Point {
    const [x, y] = KISS_POINT[layoutFor(home)];
    return placerFor(home).point(x, y);
  }

  layout(home: HomeView): void {
    this.layer.layout(home);
    const grown = growTrees(layoutFor(home), placerFor(home));
    this.ribbons = new Map(grown.map((ribbon) => [ribbon.name, ribbon]));
    for (const [name, branch] of Object.entries(this.branches)) branch.shape(grown.filter((ribbon) => ribbon.branch === name));
  }

  update(): void {
    for (const [name, branch] of Object.entries(this.branches)) branch.show(this.elements[name as BranchName].entrance.presence);
  }

  /** A place on a ribbon, from its root (0) to its tip (1). */
  at(ribbon: string, share: number): ReturnType<typeof pointOn> {
    return pointOn(this.ribbons.get(ribbon)!.line, share);
  }

  /** The highest place of a ribbon: where a bird would sit. */
  topOf(ribbon: string): ReturnType<typeof pointOn> {
    const { points } = this.ribbons.get(ribbon)!.line;
    const highest = points.reduce((best, { y }, index) => (y > points[best]!.y ? index : best), 0);
    return this.at(ribbon, this.ribbons.get(ribbon)!.line.distances[highest]! / this.ribbons.get(ribbon)!.line.length);
  }

  private middleOf(name: BranchName): Vector3 {
    const main = [...this.ribbons.values()].find(({ branch }) => branch === name)!;
    const { x, y } = pointOn(main.line, 0.6);
    return new Vector3(x, y, -TREE_DEPTH);
  }
}
