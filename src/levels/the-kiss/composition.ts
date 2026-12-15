import { TILES } from "./art";
import type { MeadowElement } from "./elements";
import { smooth, type Meadow } from "./meadowLayout";
import type { Group, Place } from "./meadowShader";

type Amount = (name: MeadowElement) => number;
const SUPPORT = 0.0005;

function canopy(group: Group, view: Meadow, at: Amount, east: boolean) {
  const { w, boughX, hook, side, top, close } = view;
  const place = group(east ? w : 0, 0, SUPPORT, east);
  const y = view.boughY + (east ? 4 : 0);
  place("bough", boughX, y, 620);
  const emerge = at(east ? "eastBough" : "bough"),
    crown = at(east ? "crown" : "leaves"),
    fruit = at(east ? "crown" : "olives"),
    reach = at(east ? "lastBranch" : "branch");
  function twig(x: number, dy: number, size: number, angle: number, amount: number, flip = false) {
    place("leaves", boughX + x, y + dy, size, amount, angle + 0.23 * (1 - amount), 0.03, 0.96, flip);
  }
  // Coordinates on the painted bough at the reference width of 620.
  twig(92, 118, 126, -0.25, 1);
  twig(175, 99, 148, -0.12, emerge);
  twig(280, 76, 108, 0.16, crown);
  twig(410, 59, 126, east ? -0.19 : -0.07, 1);
  twig(208, 93, 105, 0.83, 1, true);
  twig(431, 61, 112, 0.82 + close * (east ? 0.45 : 0.22), emerge);
  twig(484, 46, 114, east ? 0.09 : -0.16, crown);
  twig(526, 46, 99, 0.58, reach);
  twig(570 - 24 * close, 49, 78, east ? 0.79 : 0.61, reach);
  twig(326, 76, 101, 1.08, reach, true);
  function olives(x: number, dy: number, size: number, amount: number, angle: number) {
    place("olives", boughX + x, y + dy, size, amount, angle - 0.18 * (1 - amount), 0.975, 0.61);
  }
  olives(225, 91, 97, emerge, -0.22);
  olives(386, 59, 86, crown, 0.24);
  olives(509, 47, 96, fruit, -0.39);
  olives(576, 49, 73, reach, 0.03);

  // Add links rather than stretching them as the crown rises above the sheet.
  const dx = side + 20 - hook,
    dy = top - y - 45;
  const links = Math.max(2, Math.min(192, Math.round(Math.hypot(dx, dy) / 7)));
  const angle = Math.atan2(-dx, dy);
  for (let index = 0; index < links; index++) {
    const t = (index + 0.5) / links;
    place(index % 2 ? "link" : "narrow", hook + t * dx, y + 45 + t * dy, 10, 1, angle, 0.5, 0.5);
  }
  place("pin", hook, y + 45, 9, 1, 0, 0.5, 0.5);
  place("clasp", side + 20, top - 6, 26, 1, 0, 0.5, 0.5);
}

function strand(
  place: Place,
  name: "loop" | "arc" | "echo" | "garland" | "swag" | "inner" | "drop" | "thread" | "long",
  x: number,
  y: number,
  t: number,
) {
  const [, , width, height] = TILES[name];
  if (width === 20) {
    // For a vertical thread the lower bead travels with the falling end.
    const hidden = (1 - t) * (height - 20);
    place(name, x - 5, y - 5 - hidden / 2, width / 2, t, 0, 0, 0, false, 1, 0, undefined, hidden / height);
  } else place(name, x - 5, y - 5, width / 2, t, 0, 0, 0, false, t === 1 ? 1 : t * 15, t === 1 ? 0 : 14);
}

function hanging(place: Place, x: number, y: number, t: number, size: number, flip: boolean) {
  place("bells", x, y - 18 * (1 - t), size, t, 0.15 * (1 - t), 0.46, 0, flip);
}

// Follow the top of the ribbon in the moss so every spray meets the bank.
const PROFILE = [23, 27, 42, 44, 55, 62, 54, 49, 34, 21, 22];
function level(x: number) {
  const position = Math.max(0, Math.min(9.999, 10 + x / 90)),
    section = Math.floor(position);
  return PROFILE[section]! + (PROFILE[section + 1]! - PROFILE[section]!) * (position - section);
}

function bank(group: Group, view: Meadow, at: Amount, edge: Meadow["west"]) {
  const { end, rise, high } = view;
  const { east, outer, inner } = edge;
  const place = group(edge.x, edge.y, 0.035, east, rise);
  const thread = at(east ? "ribbon" : "thread"),
    chains = at("chains");
  strand(place, "thread", outer, level(outer), thread);
  strand(place, "garland", outer - 40, level(outer - 40), thread);
  strand(place, "swag", inner - 58, level(inner - 58), chains);
  strand(place, "long", inner + 9, level(inner) - 5, chains);
  strand(place, "inner", inner - 28, level(inner), chains);
  for (const x of [outer - 50, outer + 32, inner - 29])
    place("trail", x, level(x) - 5, 53, thread, -0.09, 0.52, 0, x === outer + 32);
  const bells = at(east ? "wisteria" : "bells");
  hanging(place, outer + 22, level(outer), bells, east ? 72 : 87, east);
  hanging(place, outer - 59, level(outer - 59), bells, east ? 65 : 53, !east);
  hanging(place, inner, level(inner), at("wisteria"), east ? 82 : 65, east);
  hanging(place, inner + 47, level(inner + 47), at("wisteria"), east ? 45 : 59, !east);

  function grow(name: "moss" | "flowers" | "blue", t: number, x: number, y: number, size: number, angle = 0) {
    // Feather the advancing edge across 156 source pixels, as in the study.
    const slope = t === 1 ? 0 : TILES[name][2] / 156;
    const start = (-end - x - 49 + (end + 124) * t) / size;
    place(name, x, y, size, Math.min(1, t * 3), angle, 0, 0, false, t === 1 ? 1 : start * slope + 48 / 156, slope);
  }
  const moss = at(east ? "ledge" : "moss"),
    flowers = at(east ? "eastFlowers" : "wildflowers"),
    blue = at(east ? "highMeadow" : "cornflowers");
  grow("moss", moss, -900, 0, 900);
  grow("flowers", at("highMeadow"), -997, -116, 900, 0.014);
  grow("flowers", flowers, east ? -936 : -900, east ? -86 : -95, 900);
  grow("blue", blue, east ? -943 : -882, -48 + high * 14, 845, 0.004);
  grow("blue", blue, outer - (east ? 376 : 405), -55 + high * 9, 702, -0.012);
  for (let x = -1657; x + 795 > -end; x -= 750) {
    grow("moss", moss, x, 0, 900);
    grow("flowers", flowers, x, -94, 900);
    grow("blue", blue, x, -53, 809);
  }
}

const PETALS = [
  [-189, 12, 0.32, 0],
  [151, 16, -0.28, 0.1],
  [184, 9, -0.3, 0.28],
  [-156, 19, 0.25, 0.2],
  [-128, 24, 0.16, 0.38],
] as const;

export function compose(group: Group, view: Meadow, at: Amount, finale: number) {
  const { mid, w, bottom, moonY, bridgeY, high } = view;
  const sky = group(0, 0, 0.16);
  let seed = 1931;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let index = 0; index < 460; index++) {
    const x = mid + (random() - 0.5) * 2300,
      y = random() * 490 - 64,
      size = 0.35 + 1.65 * random() ** 4;
    if (x >= -w * 0.25 && x <= w * 1.25) sky("pin", x, y, size * 1.4, index % 4 ? 0.56 : 1);
  }
  canopy(group, view, at, false);
  canopy(group, view, at, true);
  const meeting = smooth((finale * 3000) / 2050);
  const gleam = smooth((finale - 0.42) / 0.26) * smooth((1 - finale) / 0.32);
  const place = group(0, 0, SUPPORT);
  const joining = at("joining");
  strand(place, "loop", mid - 144, bridgeY, joining);
  strand(place, "arc", mid + 39, bridgeY, meeting);
  strand(place, "echo", mid + 60, bridgeY, meeting);
  strand(place, "drop", mid - 82, bridgeY, joining);
  for (const offset of [-166, -26, 153]) {
    place("trail", mid + offset, bridgeY - 7, 65, joining, offset * 0.001, 0.51, 0);
    const shift = offset === -26 ? 49 * (1 - high) : 0;
    hanging(place, mid + offset + 20 - shift, bridgeY - 8, at("cascade"), offset === -26 ? 86 : 65, offset > 0);
  }
  place("moss", mid, bridgeY - 15, 534, joining, 0, 0.5, 0.5);
  bank(group, view, at, view.west);
  bank(group, view, at, view.east);
  sky("halo", mid, moonY, 160, (68 * meeting + 95 * gleam) / 255, 0, 0.5, 0.5);
  // Expose the crescent from both tips so they meet on the glass chord.
  const edge = meeting * 35 + 6;
  sky("moonLeft", mid, moonY, 40, Math.min(1, meeting * 12), -0.55, 1, 0.5, false, edge, 40);
  sky("moonRight", mid, moonY, 40, Math.min(1, meeting * 12), -0.55, 0, 0.5, false, edge - 40, -40);
  place("shelf", mid, bottom - 3, 530, 1, 0, 0.5, 0);
  place("brush", mid - 110, bottom + 6, 214);
  for (const [offset, dy, angle, delay] of PETALS) {
    const t = smooth((at("petals") - delay) / 0.6);
    place(
      "petal",
      mid + offset,
      bottom + dy - 23 * (1 - t),
      (100 / 3) * (offset === -156 ? 0.72 : 1),
      t,
      angle + 1.5 * (1 - t),
      0.5,
      0.5,
      false,
      1,
      0,
      (70 / 3) * 0.71,
    );
  }
}
