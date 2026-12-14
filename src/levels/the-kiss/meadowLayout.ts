import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../../scene/cameraRig";
import type { MeadowElement } from "./elements";

/** Locations in the two paintings, wide first. The last spark lands below
 * the hanging flowers while the glass chord draws the moon above. */
const LANDMARKS: Record<MeadowElement, [number, number, number, number]> = {
  moss: [184, 651, 115, 1330],
  thread: [143, 796, 80, 1485],
  wildflowers: [165, 491, 97, 1244],
  ledge: [1510, 633, 736, 1344],
  bells: [1466, 780, 757, 1508],
  bough: [112, 165, 109, 173],
  eastFlowers: [1552, 496, 755, 1253],
  leaves: [64, 87, 67, 93],
  ribbon: [471, 742, 347, 1374],
  cornflowers: [425, 635, 252, 1305],
  petals: [382, 801, 224, 1483],
  chains: [1318, 756, 666, 1491],
  eastBough: [1586, 165, 756, 184],
  olives: [164, 193, 176, 202],
  joining: [1060, 771, 577, 1361],
  branch: [385, 68, 267, 100],
  highMeadow: [1240, 590, 598, 1293],
  crown: [1546, 74, 721, 90],
  wisteria: [697, 805, 362, 1508],
  lastBranch: [1198, 58, 556, 122],
  cascade: [934, 841, 435, 1557],
  crescent: [1186, 790, 558, 1532],
};

export function meadowLayout(home: HomeView, paintingHeight: number) {
  const phone = home.aspect < .84;
  const panelTop = .5 + (home.centerY - paintingHeight / 2) / home.height;
  const panelBottom = panelTop + paintingHeight / home.height;
  const width = phone ? 1.05 : 1;
  // Preserve the canopy and the hanging garden. Fit the quiet teal between
  // them to the panel, including on short phones and near-square tablets.
  const studyTop = phone ? .2 : .14;
  const studyBottom = phone ? .662 : .79;
  const top = phone ? Math.min(.21, panelTop) : Math.max(.15, panelTop);
  const bottom = phone ? Math.max(.695, panelBottom) : Math.max(.79, panelBottom);

  function point(name: MeadowElement) {
    const [wideX, wideY, phoneX, phoneY] = LANDMARKS[name];
    const down = phone ? phoneY / 1846 : wideY / 941;
    const offset = ((phone ? phoneX / 852 : wideX / 1672) - .5) * width;
    const y = down < studyTop ? top * down / studyTop
      : down > studyBottom ? bottom + (1 - bottom) * (down - studyBottom) / (1 - studyBottom)
      : top + (bottom - top) * (down - studyTop) / (studyBottom - studyTop);
    const clearance = PAINTING_WIDTH / (2 * home.width) + .015;
    const x = y > panelTop && y < panelBottom ? Math.sign(offset) * Math.max(Math.abs(offset), clearance) : offset;
    return { x, y };
  }
  return { phone, width, borders: [top, bottom, studyTop, studyBottom], point };
}
