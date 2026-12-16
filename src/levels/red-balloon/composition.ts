import { smooth, type Drawing, type IllustrationView } from "../../scene/illustration";
import type { RooftopElement } from "./elements";

function curve(a: number, b: number, c: number, d: number, t: number) {
  const u = 1 - t;
  return a * u ** 3 + 3 * b * t * u ** 2 + 3 * c * u * t ** 2 + d * t ** 3;
}

export function rooftops(view: IllustrationView) {
  const { mid, top, bottom, left, right, target } = view;
  const across = smooth((left - 94) / 57);
  const child = mid + 24 + across * (Math.min(mid - 94, right - mid + 140) - 24);
  // Keep both heads below the ledge until there is room beside it.
  const wide = smooth((child - right - 46) / 26);
  const blend = (small: number, large: number) => small + (large - small) * wide;
  const ridge = bottom + blend(167, 21);
  const slope = blend(-0.027, -0.095);
  const roofY = (x: number) => ridge + (x - mid) * slope;
  const skyline = blend(top + 14, ridge + 55);
  const seat = roofY(child) + 4;
  const cat = child + 66;
  const handX = child + 87 * 0.45;
  const handY = seat - 87 * 1.24;
  const starX = blend(mid + 158, right + left * 0.46);
  const starY = Math.max(78, top * 0.38);
  const panorama = { x: mid, y: ridge + 25, width: Math.max(1420, 2 * mid + 4, (ridge + 25) * 2.12), anchorX: 0.5, anchorY: 0.86 };

  const house = blend(mid - 226, Math.max(-10, mid - 585));
  const pair = blend(mid - 13, Math.max(198, mid - 350));
  const tower = blend(mid - 103, Math.min(left * 0.62, pair - 14));
  const towerY = blend(skyline + 16, skyline - 148);
  const pairY = skyline + 19;
  const houseY = skyline + blend(13, 30);
  const chimneyBase = skyline + blend(20, 33);
  const distant = blend(mid - 96, pair - 134);
  const birds = [blend(mid - 146, left * 0.25), blend(top * 0.18, top + 32)] as const;
  const flock = [blend(mid + 13, left * 0.6), blend(top * 0.23, top + 7)] as const;
  const dust = [blend(child - 80, child + 65), seat - 55] as const;
  const milkyWay = [blend(mid - 108, left * 0.43), blend(top * 0.28, 71)] as const;

  // On phones, take the thread around the edge of the paper before turning up.
  const bend = Math.max(right + left * 0.5, handX + 16);
  const clear = smooth((handX - right) / 44);
  const turnY = bottom - 4 + clear * (handY - 116 - bottom);
  function point(t: number) {
    const arc = curve(handX, handX + Math.min(left * 0.26, 71), starX + 68, starX, t);
    let side = bend + Math.min(20, left * 0.15) * Math.sin(Math.PI * smooth((t - 0.16) / 0.57));
    if (t < 0.16) side = curve(handX, handX + Math.min(47, (bend - handX) * 0.8), bend, bend, t / 0.16);
    if (t > 0.73) side = curve(bend, bend, starX + 42, starX, (t - 0.73) / 0.27);
    const rise = t < 0.16
      ? curve(handY, handY - 49, turnY + 75 - 38 * clear, turnY, t / 0.16)
      : turnY + (starY - turnY) * (t - 0.16) / 0.84;
    return [blend(side, arc), blend(rise, handY - (handY - starY) * t)] as const;
  }
  const thread = Array.from({ length: 81 }, (_, i) => point(i / 80));
  const targets = {
    window: target(house + 41, houseY - 82),
    chimneys: target(distant, chimneyBase - 110),
    neighbors: target(pair, pairY - 160),
    lantern: target(pair - 39, pairY - 101),
    tower: target(tower, towerY - 184),
    belfry: target(tower + 9, towerY - 103),
    smoke: target(pair - 52, pairY - 285),
    swifts: target(...birds),
    sunset: target(child, seat - 78),
    child: target(child, seat - 54),
    thread: target(...point(0.055)),
    cat: target(cat, roofY(cat) - 31),
    wind: target(...point(0.175)),
    flock: target(...flock),
    dust: target(...dust),
    spark: target(...point(0.175)),
    unspool: target(...point(0.385)),
    milkyWay: target(...milkyWay),
    higher: target(...point(0.655)),
    sparks: target(starX, starY + 36),
    above: target(...point(0.845)),
    night: target(mid, top * 0.5),
    taut: target(...point(0.985)),
    star: target(starX, starY),
  };
  return {
    ...view, targets, panorama, wide, ridge, slope, skyline, child, seat, cat, catY: roofY(cat), starX, starY,
    house, houseY, pair, pairY, tower, towerY, distant, chimneyBase, birds, flock, dust, milkyWay, thread,
  };
}

export function compose(
  view: ReturnType<typeof rooftops>,
  { place, sprite, strip, shade, wash }: Drawing,
  at: Record<RooftopElement, number>,
) {
  const { mid, h, bottom, left, wide, ridge, slope, skyline, child, seat, cat, catY, starX, starY } = view;
  const { house, houseY, pair, pairY, tower, towerY, distant, chimneyBase, thread } = view;
  function halo(x: number, y: number, radius: number, opacity: number) {
    place("halo", x, y, radius * 2, opacity, 0, 0.5, 0.5);
  }
  wash("dusk", 0, ridge, 0.25 * (1 - at.sunset), "both");
  wash("night", 0, ridge, at.night * 0.42, "both");

  sprite("chimneys", distant, chimneyBase - 87 * at.neighbors, 436, at.chimneys * 0.88);
  function belfry() {
    sprite("tower", tower, towerY + 22 * (1 - at.tower), 91, at.tower);
    halo(tower + 9, towerY - 103, 55, 0.74 * at.belfry);
  }
  if (wide > 0.5) belfry();
  const base = pairY + 15 * (1 - at.neighbors);
  sprite("pair", pair, base, 287, at.neighbors);
  place("near", pair - 39, base - 101, 27, at.neighbors * (1 - at.lantern), 0, 0.5, 0.5);
  place("far", pair + 97, base - 70, 19, at.neighbors * (1 - at.dust), 0, 0.5, 0.5);
  halo(pair - 39, base - 101, 55, at.lantern * 0.45);
  halo(pair + 97, base - 70, 38, at.dust * 0.45);
  sprite("house", house, houseY, 316);
  place("unlit", house + 41, houseY - 82, 52, 1 - at.window, 0, 0.5, 0.5);
  halo(house + 41, houseY - 82, 105, at.window * 0.45);
  if (wide <= 0.5) belfry();
  if (wide < 1) {
    // Crop the street at the left edge of the paper, retaining the scale of the tiles.
    const edge = left + 6;
    for (let y = skyline - 10; y < ridge + 45; y += 180) {
      place("tiles", mid - 750, y, 1500, 1, 0, 0, 0, false, 1, 0, undefined, 0, (edge - mid + 750) / 1500);
    }
    place("street", edge, skyline, mid * 2, 1, 0, 1, 0, false, 1, 0, bottom - skyline);
    place("streetBelow", edge, bottom, mid * 2, 1, 0, 1, 0, false, 1, 0, h);
  }
  place("plume", pair - 52, pairY - 268, 128 + 18 * at.flock, at.smoke * 0.23, 0, 36 / 384, 342 / 352,
    false, 1, 0, 352 / 3, 1 - at.smoke);
  function swifts(x: number, y: number, count: number, amount: number) {
    for (let i = 0; i < count; i++) {
      const wing = 7 + 4 * Math.cos(13 * amount + i);
      place("swift", x + i * 36 - 127 * (1 - amount), y + 14 * Math.sin(i * 9) - 6 * i,
        30, amount * 0.85, -0.27 + i * 0.16, 0.5, 0.6, false, 1, 0, wing * 3);
    }
  }
  swifts(...view.birds, 2, at.swifts);
  swifts(...view.flock, 3, at.flock);

  // The roof, both figures and their shadows share one sloping contact line.
  const angle = Math.atan(slope);
  const width = 1670;
  for (let row = -9; ridge + row < h * 1.5 + mid * Math.abs(slope); row += width * 224 / 1754) {
    const y = ridge + row * Math.cos(angle);
    const x = mid - row * Math.sin(angle);
    const dx = width * Math.cos(angle);
    for (let i = Math.floor((-mid - x) / dx + 0.5); x + (i - 0.5) * dx < mid * 3; i++) {
      const flip = i % 2 !== 0;
      place("tiles", x + i * dx, y + i * dx * slope, width + 0.8, 1, flip ? -angle : angle, 0.5, 0, flip);
    }
  }
  place("easel", mid, bottom - 6, 515, 1, 0, 0.5);
  if (bottom + 166 < h) strip("tiles", mid, bottom + 156, 1690, 1, 0);
  wash("roof", bottom + 116, bottom + 349);
  shade(child - 3, seat - 1, 50, 7, 0.84 * at.child);
  shade(cat + 3, catY + 2, 26, 5, 0.9 * at.cat);
  sprite("cat", cat, catY + 4, 45, at.cat);
  sprite("child", child, seat, 87, at.child);

  const reach = 0.055 * at.thread + 0.12 * at.wind + 0.21 * at.unspool + 0.27 * at.higher
    + 0.19 * at.above + 0.14 * at.taut + 0.015 * at.star;
  const end = (thread.length - 1) * reach;
  let [x, y] = thread[0]!;
  for (let i = 1; i <= Math.ceil(end) && i < thread.length; i++) {
    const [nextX, nextY] = thread[i]!;
    const part = Math.min(1, end - i + 1);
    const dx = (nextX - x) * part;
    const dy = (nextY - y) * part;
    place("thread", x, y, Math.hypot(dx, dy) + 0.35, 1, Math.atan2(dy, dx), 0, 0.5, false, 1, 0, 2.4);
    x += dx;
    y += dy;
  }
  halo(x, y, 16, at.spark * 0.94);
  function dust(cx: number, cy: number, count: number, amount: number, radius = 128) {
    if (!amount) return;
    for (let i = 0; i < count; i++) {
      const dx = Math.sin(31 * i) * radius;
      const dy = 52 * Math.cos(i * 13.7) - 0.29 * dx;
      place("speck", cx + dx, cy + dy, 1 + (i % 7) * 0.36, amount * (0.65 + 0.32 * Math.cos(i)), 0, 0.5, 0.5);
    }
  }
  dust(...view.dust, 13, at.dust, 46);
  dust(...view.milkyWay, 32, at.milkyWay);
  dust(starX, starY + 36, 27, at.sparks);
  halo(starX, starY, 86, 0.56 * at.star + 0.39 * Math.sin(at.star * Math.PI));
  place("star", starX, starY, 49, at.star, -0.48 * (1 - at.star), 0.5, 0.47);
}
