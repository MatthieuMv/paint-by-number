import type { spriteLayer } from "../../scene/spriteLayer";
import type { Piece } from "./art";
import type { Presence } from "./elements";
import type { Vintage } from "./vintageLayout";

type Group = ReturnType<ReturnType<typeof spriteLayer<Piece>>["begin"]>;

/** The archway has depth. The sill, trestle and fruit stay in contact with the sheet. */
export function compose(group: Group, view: Vintage, amount: Presence) {
  const { mid, width, h, top, table, points } = view;
  const arcade = group(0, 0, 0.045);
  const stand = group(0, 0, 0.0005);
  const bays = Math.ceil(width / 850);
  for (let bay = -bays; bay <= bays; bay++) arcade("arch", mid + bay * 447, table, 550, 1, 0, 0.5, 1);

  function plant(name: Piece, [x, y]: readonly [number, number], size: number, opacity: number, angle = 0, drop = 0) {
    arcade(name, x, y + drop * (1 - opacity), Math.abs(size), opacity, angle, 0.5, 1, size < 0);
  }
  plant("vine", points.vine, 314, amount.vine, -0.09);
  plant("spray", points.leaves, 195, amount.leaves, 0.15, 18);
  plant("spray", points.lowerLeaves, -155, amount.lowerLeaves, -0.45, 20);
  plant("grapes", points.firstBunch, 98, amount.firstBunch, 0.2, -14);
  plant("spray", points.spray, 170, amount.spray, -0.2);
  plant("grapes", points.secondBunch, -90, amount.secondBunch, 0, -15);
  plant("spray", points.crown, 161, amount.crown, 0.19);
  plant("spray", points.tendril, -206, amount.tendril, 0.45);
  plant("grapes", points.lastBunch, -84, amount.lastBunch, 0, -18);

  const first = amount.distantSwallow;
  const last = amount.swallow;
  arcade("swallow", points.distantSwallow[0] - 38 * (1 - first), points.distantSwallow[1], 41, first, -0.18, 0.5, 1);
  arcade("swallow", points.swallow[0] - 350 * (1 - last), points.swallow[1] - 85 * Math.sin(last * Math.PI),
    55, last, -0.36 + last * 0.42, 0.5, 1);

  const span = 1630;
  const slabs = Math.ceil(mid / span);
  for (let slab = -slabs; slab <= slabs; slab++) {
    const center = mid + slab * span;
    stand("base", center, table + 90, span + 1, 1, 0, 0.5, 0, false, 1, 0, h);
    stand("sill", center, table - 30, span + 1, 1, 0, 0.5, 0, slab % 2 !== 0);
    stand("tableEdge", center, table + 44, span + 1, 1, 0, 0.5, 0, false, 1, 0, 69);
  }
  function shadow(x: number, y: number, radius: number, depth: number, opacity: number) {
    stand("shade", x, y, 2 * radius, opacity, 0, 0.5, 0.5, false, 1, 0, 2 * depth);
  }
  shadow(mid, table + 14, 244, 20, 0.55);
  stand("stand", mid, table + 19, 466, 1, 0, 0.5, 1);
  stand("knot", mid, top + 41, 162, 1, 0, 0.5, 1);
  stand("panelShadow", mid, top - 30, 461, 1, 0, 0.5);

  const [basketX, basketY] = points.wicker;
  shadow(basketX, basketY - 5, 145, 22, 0.86 * amount.wicker);
  stand("empty", basketX, basketY - 30 * (1 - amount.wicker), 242, amount.wicker * (1 - amount.harvest), 0, 0.5, 1);
  stand("basket", basketX, basketY, 244, amount.harvest, 0, 0.5, 1);
  stand("leaf", ...points.basketLeaf, 93, amount.basketLeaf, -0.3, 0.5, 1);
  const [jugX, jugY] = points.ewer;
  shadow(jugX, jugY - 6, 124, 20, 0.89 * amount.ewer);
  stand("ewer", jugX, jugY - 32 * (1 - amount.ewer), 159, amount.ewer, 0, 0.5, 1);
  for (const name of ["firstSpill", "lastSpill"] as const) {
    const x = points[name][0] - 46 * (1 - amount[name]);
    const y = points[name][1];
    shadow(x, y - 3, 46, 9, 0.9 * amount[name]);
    stand("loose", x, y, 75, amount[name], -0.32 * (1 - amount[name]), 0.5, 1);
  }
  const leaf = amount.fallingLeaf;
  stand("leaf", points.fallingLeaf[0] + 30 * (1 - leaf), points.fallingLeaf[1] - 96 * (1 - leaf), 101, leaf, 0.55 * leaf, 0.5, 1);
}
