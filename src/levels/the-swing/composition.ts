import type { Drawing, IllustrationView } from "../../scene/illustration";
import { PANEL_WIDTH } from "./card";
import type { GardenElement } from "./elements";

const HANGER = PANEL_WIDTH / 2 + 35;

export function gardenLayout(view: IllustrationView) {
  const { mid, right, top, bottom, mix, target } = view;
  const crown = top - mix(233, 98);
  const ground = bottom + mix(220, 130);
  const post = mix(right + 38, mid + 428);
  const bank = mix(mid - 209, mid - 504);
  const branch = mix(mid - 117, mid - 448);
  const buds = top + mix(-81, 173);
  const panorama = { x: mix(mid - 51, mid - 351), y: mix(top - 134, top + 105), width: 1390, anchorX: 0.2, anchorY: 0.3 };
  const targets = {
    mist: target(panorama.x, panorama.y),
    pool: target(mid, bottom + 45),
    buds: target(mid + HANGER, crown + 120),
    canopy: target(mid - 117, crown + 70),
    garden: target(bank, ground - 30),
    dove: target(post, ground - 245),
    whiteFlowers: target(post, ground - 114),
    sun: target(panorama.x + 37, panorama.y - 20),
    garland: target(mid - HANGER, crown + 113),
    thorn: target(bank, ground - 113),
    climber: target(bank + 61, ground - 81),
    blush: target(bank - 13, ground - 209),
    plinth: target(post - 13, ground - 193),
    opening: target(panorama.x - 52, panorama.y + 32),
    stem: target(mid + mix(107, 314), ground + mix(8, -82)),
    cluster: target(mid + mix(103, 301), ground - mix(55, 75)),
    trailing: target(mid + HANGER + 24, crown + 220),
    bank: target(mid + 145, ground - 23),
    spray: target(mid - mix(120, 302), ground + mix(17, -48)),
    tangle: target(mid + mix(161, 391), ground - 16),
    ring: target(mid + mix(205, 266), bottom + 24),
    curl: target(branch - 58, buds + 43),
    roses: target(branch - 67, buds + 28),
    clearing: target(panorama.x, panorama.y + 45),
  };
  return { ...view, crown, ground, post, bank, branch, buds, panorama, targets };
}

export function compose(
  view: ReturnType<typeof gardenLayout>,
  { sprite, place, strip, wash, shade }: Drawing,
  at: Record<GardenElement, number>,
) {
  const { mid, top, bottom, mix, ground, crown, post, bank, branch, buds } = view;
  wash("pool", bottom - 90 - 185 * (1 - at.pool), ground);
  const veil = 0.23 * (1 - at.mist) + 0.15 * (1 - at.sun) + 0.1 * (1 - at.opening) + 0.09 * (1 - at.clearing);
  wash("mist", top - 150, bottom + 30, veil, "both");
  shade(post, ground - 41, 152, 34, 0.5 * at.dove);
  sprite("dove", post, ground - 45 + 18 * (1 - at.dove), -221, at.dove);
  strip("bough", mid, crown + 64, 1450, 1);
  // Crop the rope to the height of the bough, keeping its twist at the same scale.
  const length = 745;
  const visible = Math.min(1, (bottom - crown + 11) / length);
  for (const side of [-1, 1]) {
    place("rope", mid + side * HANGER, bottom - 5, length, 1, -Math.PI / 2, 0, 0.5, false, 1, 0, undefined, 0, visible);
  }
  sprite("seat", mid, bottom + 32, 468);
  strip("canopy", mid, crown + 103 + 16 * at.canopy, 1520, at.canopy);
  sprite("trail", mid + HANGER + 5, crown + 132 + 33 * at.buds, 105, at.buds, -0.12);
  sprite("trail", mid - HANGER - 18, crown + 107 + 31 * at.garland, -89, at.garland, 0.17);
  sprite("trail", mid + HANGER + 24, crown + 243 + 30 * at.trailing, 93, at.trailing, 0.18);
  sprite("spray", post + 6, ground - 54, -248, at.whiteFlowers);
  sprite("roses", post - 13, ground - 160, 81, at.plinth, 0.27);
  sprite("spray", bank, ground - 44 - 35 * at.thorn, 266, at.thorn, -0.27);
  sprite("spray", bank + 61, ground - 10 - 25 * at.climber, 176, at.climber, 0.26);
  sprite("roses", bank - 13, ground - 167, 96, at.blush);
  sprite("spray", mid + mix(107, 314), ground + mix(95, 21) - 23 * at.stem, -168, at.stem, 0.17);
  sprite("roses", mid + mix(103, 301), ground - mix(15, 35), 94, at.cluster, -0.47);
  strip("bed", mid, ground + 109 - 30 * at.garden, 1490, at.garden);
  strip("bed", mid - 55, ground + 128 - 42 * at.bank, 1240, at.bank);
  wash("floor", ground + 24, ground + 78);
  sprite("spray", mid - mix(120, 302), ground + mix(97, 33) - 17 * at.spray, 177, at.spray, 0.14);
  sprite("spray", mid + mix(161, 391), ground + 85 - 35 * at.tangle, -207, at.tangle, -0.22);
  sprite("roses", mid + mix(205, 266), bottom + 47, 72, at.ring, 0.34);
  sprite("spray", branch - 58, buds + mix(158, 191) - 32 * at.curl, 190, at.curl, -0.4);
  sprite("roses", branch - 67, buds + 62, 69, at.roses, 0.24);
}
