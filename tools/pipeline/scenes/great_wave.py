"""The scenery of The Great Wave: Mount Fuji, rows of sea and waves cut like the wooden waves of a kabuki stage.

The standing waves are traced from the print itself, so their foam has the hand of Hokusai. The rest is drawn here.

    python -m scenes.great_wave
"""

import json
from pathlib import Path

import cv2
import numpy as np

from build_painting import load_source
from carve import PrintBlock, smooth_curve
from scene_files import save_picture, scene_folder
from ink_tracing import cut_from_sky, fill_shapes, print_flat, remove_specks, separate_inks

OUTPUT = scene_folder("great-wave")
SETTINGS = Path(__file__).parent.parent / "paintings" / "great-wave.json"
INK = (27, 46, 84)
DEEP = (24, 74, 124)
BLUE = (56, 122, 168)
PALE = (172, 206, 212)
FOAM = (246, 242, 226)


# Points on the print are written as on a picture 1400 wide.
PRINT_WIDTH = 1400
PRINTED_INKS = [(38, 66, 112), (62, 128, 170), (188, 214, 212), (243, 236, 216)]
RED = (198, 92, 70)
INKS = [INK, BLUE, PALE, FOAM]
BLUE_INK, FOAM_INK = 1, 3
# Its top shows in front of the foot of the great wave.
SECOND_WAVE = [(392, 604), (430, 545), (455, 518), (474, 512), (500, 522), (530, 538), (560, 548), (590, 604)]
# Around the great wave, drawn by hand: the cut then follows the lines of Hokusai.
ROUGH_WAVE = [
    (0, 378), (60, 366), (112, 328), (150, 285), (205, 225), (255, 185), (300, 155), (345, 130), (395, 105), (440, 90), (495, 81), (545, 83),
    (580, 95), (630, 118), (655, 138), (680, 170), (692, 205), (690, 222), (740, 232), (772, 240), (800, 258), (816, 290), (812, 328), (796, 366),
    (770, 394), (745, 390), (732, 362), (700, 352), (680, 352), (655, 332), (640, 316), (616, 328), (584, 356), (568, 386), (562, 440), (574, 490),
    (598, 545), (632, 600), (690, 680), (0, 680),
]  # fmt: skip
TRACED_AREA = (0, 60, 880, 600)
# The waves of the theatre stand alone, so they are taller than on the print, and grow wider towards the water.
STRETCH_FROM, STRETCH_REACH, STRETCH = 330, 80, 2.3
SPREAD_FROM, SPREAD_CENTER = 250, 470
# Distance from the center to the hollow face. Beyond it, the claws of the lip only move aside: they keep their shape.
FACE_DISTANCE = 100
# The long smooth edge of the hollow face, where the print is worn.
FACE_EDGE = (530, 395, 700, 600)
BACK_BAND = 13
OUTLINE = 1.5


def trace_wave() -> tuple[np.ndarray, np.ndarray, float]:
    """Flat inks of the great wave, its shape, and the number of pixels per point of the print."""
    painting = load_source(json.loads(SETTINGS.read_text()))
    scale = painting.width / PRINT_WIDTH
    left, top, right, bottom = TRACED_AREA
    area = np.asarray(painting.crop([round(value * scale) for value in TRACED_AREA]))
    inks = remove_specks(separate_inks(area, PRINTED_INKS, 1.0), 60, FOAM_INK)
    # A second wave hides the foot of the great one: gives the water back.
    hidden = fill_shapes(inks.shape, [(np.array(SECOND_WAVE, float) - (left, top)) * scale])
    inks[hidden & (inks != BLUE_INK)] = 0
    outline = [((x - left) * scale, (y - top) * scale) for x, y in ROUGH_WAVE]
    shape = cut_from_sky(inks == 0, outline, round(15 * scale), 15)
    edge = (slice(round((FACE_EDGE[1] - top) * scale), round((FACE_EDGE[3] - top) * scale)), slice(round((FACE_EDGE[0] - left) * scale), round((FACE_EDGE[2] - left) * scale)))
    shape[edge] = cv2.GaussianBlur(shape[edge].astype(np.float32), (0, 0), 9) > 0.5
    return inks, shape, scale


def stand_up(name: str, width: int, traced: tuple[np.ndarray, np.ndarray, float], back: list[tuple[float, float]], bottom: float, spreading: float) -> None:
    """One wave of the theatre: the traced wave, with a new back line that runs down into the water."""
    inks, shape, scale = traced
    left, top = TRACED_AREA[:2]
    count = round((bottom - top) * scale)
    inks, shape = inks[:count].copy(), shape[:count].copy()

    line = (smooth_curve([(x - left, y - top) for x, y in back], 300) * scale).round().astype(np.int32)
    behind = np.zeros(shape.shape, np.uint8)
    cv2.fillPoly(behind, [np.concatenate([line, [[-9, line[-1][1] + 9], [-9, -9], [line[0][0], -9]]])], 1)
    near_back = np.zeros(shape.shape, np.uint8)
    cv2.polylines(near_back, [line], False, 1, round(2 * BACK_BAND * scale))
    # Bare foam along the new back, then its outline: no claw is cut in two.
    inks[(near_back > 0) & shape] = FOAM_INK
    shape &= behind == 0
    # Draws the wave out, row by row.
    print_rows = top + np.arange(len(inks)) / scale
    places = np.cumsum(1 + (STRETCH - 1) * np.clip((print_rows - STRETCH_FROM) / STRETCH_REACH, 0, 1))
    wanted_rows = np.interp(np.arange(places[-1]), places, np.arange(len(inks)))
    depth = np.clip((top + wanted_rows / scale - SPREAD_FROM) / (bottom - SPREAD_FROM), 0, 1)
    spread = 1 + spreading * depth**1.6
    center = (SPREAD_CENTER - left) * scale
    margin = round(center * spreading)
    columns = np.arange(-margin, shape.shape[1] + margin)
    distance = (columns[None] - center) / scale
    beyond_face = distance - FACE_DISTANCE * spread[:, None]
    map_x = (center + scale * np.where(beyond_face > 0, FACE_DISTANCE + beyond_face, distance / spread[:, None])).astype(np.float32)
    map_y = np.repeat(wanted_rows[:, None], len(columns), axis=1).astype(np.float32)
    draw_out = lambda picture, outside: cv2.remap(picture.astype(np.uint8), map_x, map_y, cv2.INTER_NEAREST, borderValue=outside)
    inks, shape = draw_out(inks, FOAM_INK), draw_out(shape, 0) > 0

    rows, columns = np.nonzero(shape)
    window = (slice(max(rows.min() - 4, 0), None), slice(max(columns.min() - 4, 0), columns.max() + 5))
    inks, shape = inks[window], shape[window]
    # One closed outline all around, except under water.
    reach = round(OUTLINE * scale)
    extended = np.pad(shape, ((0, reach), (0, 0)), mode="edge").astype(np.uint8)
    body = cv2.erode(extended, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * reach + 1, 2 * reach + 1)), borderValue=1)[: len(shape)] > 0
    inks = np.where(shape & ~body, 0, inks)

    size = (width, round(width * inks.shape[0] / inks.shape[1]))
    rgb = cv2.resize(print_flat(inks, INKS, 0.8).astype(np.float32), size, interpolation=cv2.INTER_AREA)
    # The edge is always ink: blending it with what was the sky would leave a pale fringe.
    alpha = cv2.resize(shape.astype(np.float32), size, interpolation=cv2.INTER_AREA)
    save_picture(OUTPUT / name, rgb.round().clip(0, 255).astype(np.uint8), (alpha * 255).round().astype(np.uint8))


def paint_great_wave() -> None:
    traced = trace_wave()
    stand_up("wave-great.webp", 1700, traced, [(250, 170), (172, 262), (136, 330), (112, 430), (102, 560)], 535, 0.5)


def paint_sea(name: str, swells: int, height: float, tones: tuple, seed: int) -> None:
    """One row of calm water that repeats sideways: pointed swells, and bands that echo them."""
    width, depth = 1024, 420
    block = PrintBlock(width, depth, seed, INK, 3)
    along = np.linspace(-0.05, 1.05, 900)
    # Cusps lean a little, as if pushed by the wind.
    phase = along * swells + 0.06 * np.sin(2 * np.pi * along * swells)
    crest = (1 - np.abs(np.sin(np.pi * phase)) ** 0.75) * height + 0.12 * height * np.sin(2 * np.pi * along * 2 + 1)

    def contour(drop: float, flattening: float) -> np.ndarray:
        # The crests lean forward: every wave of the scene runs to the right.
        line = np.stack([along * width + crest * flattening * 0.9, 24 + height + drop - crest * flattening], axis=1)
        return np.concatenate([line, [[1.05 * width, depth + 20], [-0.05 * width, depth + 20]]])

    for drop, flattening, tone in zip((0, 11, 34, 70), (1, 0.94, 0.8, 0.6), (FOAM, *tones)):
        block.shape(contour(drop, flattening), tone, block.line if drop == 0 else 0)
    for drop, flattening in ((34, 0.8), (70, 0.6), (112, 0.42), (160, 0.28), (214, 0.18)):
        line = contour(drop, flattening)[: len(along)]
        for swell in range(-1, swells + 1):
            part = (along > (swell + 0.12) / swells) & (along < (swell + 0.88) / swells)
            if part.sum() > 4:
                block.cut(line[part], 3.4, INK if drop < 100 else tones[1])
    save_picture(OUTPUT / name, *block.result())


def paint_fuji() -> None:
    width, height = 1200, 480
    block = PrintBlock(width, height, 21, INK, 2.6)
    left = smooth_curve([(0, 470), (190, 412), (350, 318), (470, 190), (545, 70), (566, 44)])
    right = smooth_curve([(650, 44), (672, 72), (760, 200), (890, 322), (1040, 414), (1200, 470)])
    summit = np.array([(566, 44), (584, 54), (600, 42), (618, 56), (634, 44), (650, 44)], float)
    mountain = np.concatenate([left, summit, right, [[1200, 500], [0, 500]]])
    block.shape(mountain, BLUE)
    # Snow: white down to a line of long teeth.
    teeth = []
    for index, share in enumerate(np.linspace(0, 1, 23)):
        x = 408 + share * 424
        teeth.append((x, (236 if index % 2 else 172) + 34 * np.sin(index * 2.3) * (0.4 + index % 2)))
    snow = np.concatenate([[(408, 0), (832, 0)], np.array(teeth, float)[::-1]])
    block.shape_within(mountain, snow, FOAM, 1.6)
    for start, end in (((560, 78), (500, 178)), ((604, 72), (596, 176)), ((650, 84), (716, 190))):
        block.cut(smooth_curve([start, ((start[0] + end[0]) / 2 + 6, (start[1] + end[1]) / 2), end]), 3.4, PALE)
    save_picture(OUTPUT / "fuji.webp", *block.result())


def paint_clouds() -> None:
    """Flat bands with round ends, as printers leave them in the paper."""
    width, height = 1400, 420
    block = PrintBlock(width, height, 31, INK, 0)
    for x, y, length, thickness in ((300, 120, 620, 74), (120, 196, 900, 60), (560, 258, 760, 66), (820, 176, 420, 70)):
        half = thickness / 2
        turn = np.linspace(np.pi / 2, 3 * np.pi / 2, 40)
        left = np.stack([x + half * np.cos(turn), y - half * np.sin(turn)], axis=1)
        right = np.stack([x + length - half * np.cos(turn), y + half * np.sin(turn)], axis=1)
        block.shape(np.concatenate([left, right]), (250, 244, 226), 0)
    save_picture(OUTPUT / "clouds.webp", *block.result())


def paint_kites() -> None:
    """The kites of Edo at new year, as in the print of the Mitsui shop: one large with two tails, one small."""
    width, height = 900, 1100
    block = PrintBlock(width, height, 41, INK, 3)
    for points, thickness in (([(330, 250), (430, 560), (640, 860), (880, 1090)], 4.0), ([(690, 400), (760, 640), (840, 900), (884, 1090)], 3.2)):
        string = smooth_curve(points, 120)
        block.shape(np.concatenate([string, string[::-1] + [thickness, 0]]), INK, 0)
    for start, sway in ((188, 0), (306, 26)):
        tail = smooth_curve([(start, 270), (start - 44, 420), (start - 8 + sway, 600), (start - 60, 800), (start - 34 + sway, 980)], 160)
        share = np.linspace(0, 1, 160)[:, None]
        block.shape(np.concatenate([tail, (tail + [20, 0] * (1 - share * 0.5))[::-1]]), FOAM, 2)
    turned = lambda points, x, y, angle: np.array(points, float) @ np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]]) + [x, y]
    large = [(-105, -135), (105, -135), (105, 135), (-105, 135)]
    sheet = turned(large, 250, 160, 0.16)
    block.shape(sheet, FOAM, 4)
    for low, high, tone in ((-135, -92, BLUE), (92, 135, BLUE)):
        block.shape(turned([(-105, low), (105, low), (105, high), (-105, high)], 250, 160, 0.16), tone, 2)
    for center in (-62, 0, 62):
        block.shape(turned([(center - 15, -70), (center + 13, -74), (center + 16, 66), (center - 12, 70)], 250, 160, 0.16), INK, 0)
    block.shape(turned([(0, -96), (70, -14), (0, 84), (-70, -14)], 690, 350, -0.2), RED, 3.4)
    for end in ((0, 84), (70, -14)):
        block.cut(turned([(-end[0], -96 if end[0] == 0 else -14), (0, -14), end], 690, 350, -0.2), 4)
    save_picture(OUTPUT / "kites.webp", *block.result())


def paint_cranes() -> None:
    """Five cranes on their way, necks stretched, wing tips dipped in ink."""
    block = PrintBlock(1400, 620, 43, INK, 2.8)
    for x, y, size, lift in ((1080, 190, 1.1, 1), (830, 110, 0.95, -0.5), (780, 330, 1.0, 0.7), (520, 210, 0.86, 1), (440, 440, 0.9, -0.4)):
        at = lambda points: smooth_curve([(x + px * size, y + py * size) for px, py in points], 80)
        wing = lambda side, reach: [(34, 0), (14, -46 * side), (-20, -reach * side), (-78, -(reach + 34) * side), (-52, -reach * 0.62 * side), (-40, -8 * side)]
        for side, reach, tone in ((-lift, 78, PALE), (lift, 118, FOAM)):
            outline = at(wing(side, reach))
            block.shape(outline, tone)
            tip = at([(-20, -reach * side), (-78, -(reach + 34) * side), (-58, -reach * 0.72 * side), (-30, -reach * 0.86 * side)])
            block.shape(tip, INK, 0)
        for drop in (6, 12):
            leg = at([(-70, drop), (-120, drop + 4), (-168, drop + 2)])
            block.shape(np.concatenate([leg, leg[::-1] + [0, 3]]), INK, 0)
        block.shape(at([(-84, 4), (-30, -16), (30, -12), (80, -8), (132, -14), (150, -12), (134, -4), (84, 4), (36, 14), (-30, 16), (-84, 4)]), FOAM)
        block.shape(at([(148, -14), (190, -9), (148, -6)]), INK, 0)
        block.blob(np.array([[x + 140 * size, y - 14 * size]]), np.array([4.6 * size]), RED, 0)
    save_picture(OUTPUT / "cranes.webp", *block.result())


def paint_spray() -> None:
    """Drops thrown off by the great wave. On the print, they fall on Mount Fuji like snow."""
    block = PrintBlock(1024, 1024, 45, INK, 1.4)
    random = block.generator
    for _ in range(170):
        # Thicker towards the upper left, where the crest is.
        x, y = random.beta(1.2, 2.2) * 1000 + 12, random.beta(1.1, 1.9) * 1000 + 12
        block.blob(np.array([[x, y]]), np.array([random.uniform(2.6, 9.5)]), FOAM)
    save_picture(OUTPUT / "spray.webp", *block.result())


def paint_bamboo() -> None:
    block = PrintBlock(96, 2048, 51, INK, 3)
    joints = [-40, 250, 560, 880, 1190, 1520, 1830, 2100]
    for top, bottom in zip(joints, joints[1:]):
        block.shape(np.array([(20, top + 5), (14, top + 16), (18, (top + bottom) / 2), (14, bottom - 16), (20, bottom - 5), (76, bottom - 5), (82, bottom - 16), (78, (top + bottom) / 2), (82, top + 16), (76, top + 5)], float), (196, 178, 112))
        block.shape(np.array([(58, top + 18), (74, top + 18), (70, (top + bottom) / 2), (74, bottom - 18), (58, bottom - 18)], float), (160, 146, 92), 0)
    save_picture(OUTPUT / "bamboo.webp", *block.result())


def paint_clip() -> None:
    block = PrintBlock(72, 220, 71, INK, 4)
    for left in (14, 37):
        block.shape(np.array([(left, 14), (left + 21, 14), (left + 21, 206), (left + (4 if left < 30 else 17), 206), (left, 190)], float), (214, 190, 140))
    block.shape(np.array([(8, 96), (64, 96), (64, 112), (8, 112)], float), PALE)
    save_picture(OUTPUT / "clip.webp", *block.result())


def paint_plovers() -> None:
    """Two wing positions side by side."""
    block = PrintBlock(512, 256, 61, INK, 4.5)
    for left, lift in ((0, -1), (256, 1)):
        at = lambda points: smooth_curve([(left + x, y) for x, y in points], 80)
        far_wing = at([(120, 130), (98, 130 + lift * 62), (62, 130 + lift * 92), (112, 130 + lift * 76), (148, 126)])
        block.shape(far_wing, PALE)
        block.shape(at([(42, 138), (88, 112), (150, 100), (196, 108), (206, 122), (184, 142), (136, 160), (84, 154), (42, 138)]), FOAM)
        block.shape(at([(206, 118), (230, 124), (206, 128)]), INK, 0)
        block.shape(at([(108, 132), (116, 132 + lift * 70), (96, 132 + lift * 108), (150, 132 + lift * 80), (162, 130)]), FOAM)
        block.blob(np.array([[left + 188.0, 116.0]]), np.array([3.4]), INK, 0)
    save_picture(OUTPUT / "plovers.webp", *block.result())


if __name__ == "__main__":
    paint_great_wave()
    paint_sea("sea-far.webp", 7, 34, (PALE, BLUE, BLUE), 11)
    paint_sea("sea-middle.webp", 5, 54, (PALE, BLUE, DEEP), 12)
    paint_sea("sea-near.webp", 4, 76, (PALE, BLUE, DEEP), 13)
    paint_fuji()
    paint_clouds()
    paint_kites()
    paint_cranes()
    paint_spray()
    paint_bamboo()
    paint_clip()
    paint_plovers()
