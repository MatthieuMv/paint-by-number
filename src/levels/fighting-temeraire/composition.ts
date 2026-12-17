import { smooth, type Drawing, type IllustrationView } from "../../scene/illustration";
import { DOCK_HEIGHT, DOCK_WIDTH, LAMP_WIDTH, reflectionWidth, type Reflection } from "./art";
import type { RiverElement } from "./elements";

export function riverLayout(view: IllustrationView) {
  const { mid, h, top, bottom, left, right, mix, target } = view;
  const tall = smooth((h - 759) / 312);
  const tight = smooth((184 - left) / 149);
  const sun = right + left * 0.44 - tall * 216;
  const horizon = top + 221 - tall * (221 + top * 0.55);
  const air = Math.min(1, horizon / 172);
  const waterline = horizon + 18;
  const deck = bottom + 25;
  const panorama = { x: sun, y: horizon, width: 1620, anchorX: 0.786, anchorY: 0.605 };
  const shore = mix(mid - 212, mid - 485);
  const wharf = mix(mid + 303, mid + 658);
  const sail = mix(mid - 143, mid - 394);
  const boat = mix(mid - 191, mid - 466);
  const nearPost = left * 0.27 + 52 * tight;
  const postY = deck + 18 + tight * Math.max(0, h - deck - 6);
  const rightPost = right + left * 0.81 - 32 * tight;
  const hookY = postY - 215;
  const ropeX = mix(mid - 111, mid - 468);
  const ropeY = deck + mix(174, 67);
  const lampX = mix(mid + 154, mid + 461);
  const lampFoot = deck + mix(246, 75);
  const coilX = lampX - 112;
  const coilFoot = lampFoot - 17;
  const targets = {
    mist: target(sun, horizon - 72),
    shore: target(shore, waterline - 42),
    piling: target(nearPost, postY - 114),
    marks: target(mix(mid - 148, mid - 460), horizon + 57),
    sail: target(sail, waterline - 27),
    light: target(sun, horizon - 42),
    rope: target(ropeX, ropeY - 62),
    wharf: target(wharf, waterline - 26),
    gulls: target(mix(mid - 112, mid - 485), horizon - 102 * air - 20),
    mooring: target(rightPost, postY - 98),
    tide: target(mix(mid + 79, mid + 445), horizon + 120),
    bell: target(nearPost, hookY + 58),
    gold: target(sun, horizon + 32),
    tender: target(boat, waterline + 54),
    coil: target(coilX, coilFoot - 34),
    inland: target(mix(mid + 199, mid + 522), horizon - 144 * air - 16),
    lamp: target(lampX, lampFoot - 94),
    passage: target(sail + 49, waterline - 27),
    ripples: target(boat - 69, waterline + 80),
    departure: target(boat + 37, waterline + 54),
    wick: target(lampX - 3, lampFoot - 48),
    veil: target(sun, horizon - 100),
    flock: target(mix(mid + 29, mid + 355), horizon - 59 * air - 12),
    bells: target(nearPost, hookY + 58),
  };
  return {
    ...view, targets, panorama, sun, horizon, air, waterline, deck, shore, wharf, sail, boat,
    nearPost, postY, rightPost, hookY, ropeX, ropeY, lampX, lampFoot, coilX, coilFoot,
  };
}

export function compose(
  view: ReturnType<typeof riverLayout>,
  { sprite, place, strip, wash, shade }: Drawing,
  at: Record<RiverElement, number>,
) {
  const { mid, mix, bottom, h, sun, horizon, air, waterline, deck, shore, wharf, sail } = view;
  const { nearPost, postY, rightPost, hookY, ropeX, ropeY, lampX, lampFoot, coilX, coilFoot } = view;
  const end = at.bells;
  wash("distance", horizon + 233, horizon + 470);
  const mist = 0.21 * (1 - at.mist) + 0.18 * (1 - at.light) + 0.16 * (1 - at.gold) + 0.15 * (1 - at.veil);
  wash("mist", horizon - 328, horizon + 262, mist, "both");
  sprite("port", shore, waterline + 6, 341, 0.54 * at.shore);
  sprite("port", wharf, waterline + 2, -216, 0.46 * at.wharf);
  sprite("sail", sail + 49 * at.passage, waterline + 26, 82, at.sail * 0.81);
  sprite("gulls", mix(mid - 112, mid - 485) + 95 * (1 - at.gulls), horizon - 102 * air, 71, 0.84 * at.gulls, -0.04);
  sprite("gulls", mix(mid + 199, mid + 522) - 76 * (1 - at.inland), horizon - 144 * air, -61, at.inland * 0.79, 0.15);
  sprite("gulls", mix(mid + 29, mid + 355) + 72 * (1 - at.flock), horizon - 59 * air, 44, at.flock, -0.16);

  function glints(name: Reflection, x: number, y: number, amount: number) {
    place(name, x, y - 4, reflectionWidth(name), amount, 0, 0.5);
  }
  glints("marks", mix(mid - 148, mid - 460), horizon + 36, at.marks);
  glints("tide", mix(mid + 79, mid + 445), horizon + 97, at.tide);
  glints("gold", sun, horizon + 14, at.gold);
  const boat = view.boat + 37 * at.departure + mix(105, 41) * end;
  const by = waterline + 80 - 21 * end;
  glints("ripples", boat - 69, by - 17, at.ripples);
  glints("wake", boat - 130, by - 12, end);
  sprite("tender", boat, by, 144, at.tender);

  // Mirror the boards down the screen without stretching the grain on phones.
  for (let row = 0; deck + row * DOCK_HEIGHT < 1.5 * h; row++) {
    const flip = row % 2;
    const y = deck + (row + flip) * DOCK_HEIGHT;
    strip("dock", mid, y, DOCK_WIDTH, 1, 0, (flip ? -1 : 1) * (DOCK_HEIGHT + 0.8));
  }
  wash("boards", deck + 134, deck + 344);
  shade(mid, bottom + 64, 427, 25, 0.86);
  sprite("trestle", mid, bottom + 61, 738);
  shade(nearPost, postY - 6, 104, 17, 0.96 * at.piling);
  shade(rightPost, postY - 9, 79, 12, 0.95 * at.mooring);
  // Overlapping rewards can reach the bell before the piling has settled.
  const lift = 21 * (1 - at.piling);
  const brass = Math.min(at.bell, at.piling);
  sprite("post", nearPost, postY + lift, 183, at.piling);
  sprite("post", rightPost, postY, -127, at.mooring);
  place("hook", nearPost - 4, hookY + lift - 15, 8, brass);
  const swing = Math.sin(8 * Math.PI * end) * 0.24 * (1 - end);
  place("bell", nearPost, hookY + lift, 71, brass, swing, 0.5, 0.04);
  shade(ropeX, ropeY - 14, 172, 26, at.rope * 0.89);
  sprite("coil", ropeX, ropeY - 18 * (1 - at.rope), 260, at.rope);

  // Account for transparent padding below the coil and the lantern feet.
  shade(coilX + 16, coilFoot - 2, 102, 14, 0.95 * at.coil);
  shade(coilX - 59, coilFoot + 3, 42, 6, 0.76 * at.coil);
  sprite("coil", coilX, coilFoot + 12, -192, at.coil);
  shade(lampX - 5, lampFoot - 4, 88, 14, 0.9 * at.lamp);
  if (at.wick < 1) sprite("lamp", lampX, lampFoot + 6, LAMP_WIDTH, at.lamp);
  sprite("litLamp", lampX, lampFoot + 6, LAMP_WIDTH, at.wick);
}
