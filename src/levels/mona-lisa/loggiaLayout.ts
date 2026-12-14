import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../../scene/cameraRig";
import type { LoggiaElement } from "./elements";

/** Points in the two original oil studies, measured from the upper left.
 * Aim for exposed parts of the silhouettes, especially above the phone panel. */
const LANDMARKS: Record<LoggiaElement, [number, number, number, number]> = {
  ridge: [1240, 232, 424, 117],
  spring: [1262, 418, 591, 192],
  pool: [1227, 462, 567, 231],
  bluff: [189, 221, 137, 154],
  fields: [466, 332, 322, 158],
  highRoad: [280, 380, 175, 253],
  cypresses: [428, 385, 243, 234],
  lowerRoad: [255, 482, 222, 285],
  bank: [1448, 456, 694, 221],
  bend: [1242, 574, 609, 285],
  woods: [240, 623, 156, 1491],
  grove: [533, 714, 419, 1510],
  slope: [139, 417, 102, 207],
  leftBase: [81, 749, 84, 1508],
  leftColumn: [61, 305, 46, 234],
  stem: [196, 826, 158, 1595],
  needles: [269, 803, 242, 1559],
  crags: [1437, 321, 732, 153],
  eastBank: [1584, 755, 767, 1506],
  rightColumn: [1611, 362, 806, 222],
  piers: [1264, 522, 603, 272],
  flowers: [333, 818, 323, 1585],
  bridge: [1285, 498, 619, 255],
};

export function loggiaLayout(home: HomeView, paintingHeight: number) {
  const phone = home.aspect < 0.84;
  const panelTop = 0.5 + (home.centerY - paintingHeight / 2) / home.height;
  const panelBottom = panelTop + paintingHeight / home.height;
  // Keep the crossing above the canvas and the rosemary between panel and pots.
  // Only the quiet middle distance behind the portrait takes up the extra space.
  const top = phone ? Math.min(panelTop, 0.168) : 0.16;
  const bottom = Math.max(0.79, panelBottom);
  const studyTop = phone ? 0.176 : 0.16;
  const studyBottom = 0.8;
  const width = phone ? 1.05 : 1;
  function point(name: LoggiaElement) {
    const [wideX, wideY, phoneX, phoneY] = LANDMARKS[name];
    const across = phone ? phoneX / 852 : wideX / 1672;
    const down = phone ? phoneY / 1846 : wideY / 941;
    const screenY = down < studyTop ? top * down / studyTop
      : down > studyBottom ? bottom + (1 - bottom) * (down - studyBottom) / (1 - studyBottom)
      : top + (bottom - top) * (down - studyTop) / (studyBottom - studyTop);
    // On square tablets the paper covers more of each slope. Aim for its exposed end.
    const offset = (across - 0.5) * width;
    const clearance = PAINTING_WIDTH / (2 * home.width) + 0.025;
    const besidePanel = screenY > panelTop && screenY < panelBottom;
    const x = besidePanel ? Math.sign(offset) * Math.max(Math.abs(offset), clearance) : offset;
    return { x, y: screenY };
  }
  return { phone, width, borders: [top, bottom, studyTop, studyBottom], point };
}
