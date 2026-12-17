import { smooth, type Drawing, type IllustrationView } from "../../scene/illustration";
import type { HillElement } from "./elements";

export function hillLayout(view: IllustrationView) {
  const { mid, top, bottom, left, h, mix, target } = view;
  const tall = smooth((h - 780) / 780);
  const floor = bottom + 146;
  const foalX = mid - 70 - 440 * smooth((left - 40) / 174);
  const foalY = floor + 5 + tall * 245;
  const sky = top + 167 - 378 * tall;
  const treeY = top + mix(-17, 361) - 86 * tall;
  const treeLeft = mix(mid - 235, mid - 539);
  const treeRight = mix(mid + 262, mid + 534);
  const edge = mix(mid + 206, mid + 518);
  const panorama = { x: mid, y: sky, width: 1670, anchorX: 0.5, anchorY: 0.5 };
  const targets = {
    body: target(foalX - 60, foalY - 81),
    eye: target(foalX + 80, foalY - 60),
    carmine: target(mid + 180, sky - 31),
    fold: target(mid - 120, sky + 54),
    poplar: target(treeLeft, treeY - 143),
    grove: target(treeLeft + 90, treeY - 39),
    crown: target(treeLeft + 26, treeY - 358),
    hollow: target(mid + 96, sky - 16),
    hoof: target(foalX - 130, foalY - 26),
    secondTree: target(treeRight, treeY - 131),
    nearHill: target(mid - 40, floor - 166),
    smallCrown: target(treeRight - 40, treeY - 313),
    ochre: target(mid - 233, floor - 212),
    leaves: target(edge, foalY - 45),
    pass: target(mid - 149, sky - 69),
    branch: target(treeRight + 64, treeY - 203),
    lily: target(edge + 42, foalY - 146),
    fan: target(edge - 78, foalY - 15),
    treetops: target(treeLeft - 81, treeY - 242),
    violet: target(foalX, foalY + 9),
    pair: target(foalX - 114, foalY - 74),
    tips: target(foalX + 203, foalY - 35),
    flowers: target(foalX + 144, foalY - 28),
    breath: target(foalX + 249, foalY - 62),
  };
  return { ...view, targets, panorama, sky, floor, foalX, foalY, treeY, treeLeft, treeRight, edge };
}

export function compose(
  view: ReturnType<typeof hillLayout>, { sprite, strip, shade, wash }: Drawing, at: Record<HillElement, number>,
) {
  const { mid, mix, sky, floor, foalX, foalY, treeY, treeLeft, treeRight, edge } = view;
  const breath = Math.sin(Math.PI * at.breath);
  function hill(name: string, dx: number, y: number, amount = 1) {
    strip(name, mid + dx, y + 33 * (1 - amount), 1510, amount, 0);
  }
  wash("sunlight", sky - 455, sky - 285, 1, "up");
  hill("red", 180, sky - 71, at.carmine);
  hill("green", -120, sky + 4, at.fold);
  hill("gold", 96, sky - 47, at.hollow);
  hill("red", -149, sky - 89 - 17 * breath, at.pass);
  wash("clay", sky + 155, sky + 284);
  sprite("poplar", treeLeft, treeY + 34 * (1 - at.poplar), 160, at.poplar, 0.09);
  sprite("crown", treeLeft + 26, treeY - 267 - 31 * at.crown, 330, at.crown);
  sprite("poplar", treeRight, treeY + 19 + 35 * (1 - at.secondTree), -150, at.secondTree, -0.11);
  sprite("crown", treeRight - 40, treeY - 211 - 41 * at.smallCrown, -264, at.smallCrown);
  sprite("crown", treeRight + 64, treeY - 142 - 24 * at.branch, 223, at.branch);
  sprite("crown", treeLeft - 81, treeY - 173 - 23 * at.treetops, 205, at.treetops);
  hill("green", 55, treeY - 77 - 22 * breath, at.grove);
  hill("dusk", 0, treeY - 43, at.poplar);
  wash("meadow", treeY, treeY + 95);
  hill("gold", -233, floor - 266 - 11 * breath, at.ochre);
  hill("dusk", -40, floor - 195, at.nearHill);
  wash("plum", floor - 132, floor - 33);
  hill("green", 26, floor - 68);
  hill("dusk", -173, floor - 16);
  hill("gold", mix(204, 0), foalY - 151);
  shade(mid, floor - 7, 461, 28, 0.68);
  sprite("stand", mid, floor, 921);

  // The foal and its contact shadow arrive together. Only the face waits for the next color.
  shade(foalX, foalY - 12, 178, 28, 0.76 * at.body);
  sprite("foal", foalX, foalY - 8 * breath, 285, at.body * (0.93 + 0.07 * at.eye), 0, 0.75 + 0.51 * at.eye);
  hill("green", 121, foalY - 86 + 36 * at.eye - 10 * breath);
  wash("teal", foalY + 21, foalY + 140);
  hill("dusk", -92, foalY - 23 - 17 * breath, at.violet);
  sprite("fan", foalX - 130, foalY + 72 - 33 * at.hoof, 117, at.hoof, 0.4);
  sprite("fan", edge, foalY + 84 - 41 * at.leaves, -237, at.leaves, 0.12);
  sprite("lily", edge + 42, foalY - 52 - 28 * at.lily, 148, at.lily, 0.16);
  sprite("fan", edge - 78, foalY + 127 - 46 * at.fan, 170, at.fan, -0.16);
  sprite("lily", foalX - 114, foalY + 25 - 31 * at.pair, -122, at.pair);
  sprite("fan", foalX + 203, foalY + 89 - 58 * at.tips, -134, at.tips);
  sprite("lily", foalX + 144, foalY + 63 - 55 * at.flowers, 88, at.flowers, -0.36);
  hill("red", 318, foalY + 140 - 56 * at.breath - 25 * breath, at.breath);
  sprite("lily", foalX + 249, foalY + 28 - 36 * at.breath, -118, at.breath, -0.15);
}
