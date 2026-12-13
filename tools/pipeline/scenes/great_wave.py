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
from ink_tracing import cut_from_sky, print_flat, remove_specks, separate_inks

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
INKS = [INK, BLUE, PALE, FOAM]
FOAM_INK = 3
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


def paint_waves() -> None:
    traced = trace_wave()
    stand_up("wave-great.webp", 1700, traced, [(250, 170), (172, 262), (136, 330), (112, 430), (102, 560)], 535, 0.5)
    stand_up("wave-steep.webp", 1100, traced, [(470, 70), (392, 112), (340, 172), (312, 250), (298, 350), (290, 560)], 535, 0.55)
    stand_up("wave-swell.webp", 1400, traced, [(225, 180), (152, 290), (112, 336), (60, 372), (-10, 396)], 445, 0.1)


def paint_sea(name: str, swells: int, height: float, tones: tuple, seed: int) -> None:
    """One row of calm water that repeats sideways: pointed swells, and bands that echo them."""
    width, depth = 1024, 420
    block = PrintBlock(width, depth, seed, INK, 3)
    along = np.linspace(-0.05, 1.05, 900)
    # Cusps lean a little, as if pushed by the wind.
    phase = along * swells + 0.06 * np.sin(2 * np.pi * along * swells)
    crest = (1 - np.abs(np.sin(np.pi * phase)) ** 0.75) * height + 0.12 * height * np.sin(2 * np.pi * along * 2 + 1)

    def contour(drop: float, flattening: float) -> np.ndarray:
        line = np.stack([along * width, 24 + height + drop - crest * flattening], axis=1)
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


def paint_boat() -> None:
    """The long fast boat that carried fish to the market of Edo."""
    block = PrintBlock(900, 300, 41, INK, 3)
    rim = smooth_curve([(20, 40), (120, 130), (300, 176), (560, 182), (760, 150), (880, 92)])
    keel = smooth_curve([(880, 92), (790, 214), (600, 262), (330, 258), (130, 190), (20, 40)])
    block.shape(np.concatenate([rim, keel]), (221, 178, 132))
    inner = smooth_curve([(120, 130), (320, 204), (580, 210), (770, 160)])
    block.cut(inner, 5)
    for x in range(330, 720, 52):
        y = 168 - abs(x - 500) * 0.05
        robe = np.array([x, y - 16]) + np.stack([27 * np.cos(np.linspace(0, 2 * np.pi, 40)), 25 * np.sin(np.linspace(0, 2 * np.pi, 40))], axis=1)
        block.shape(robe, DEEP)
        block.blob(np.array([[x + 20, y - 36]]), np.array([11.0]), (240, 220, 190))
    front = np.concatenate([smooth_curve([(250, 172), (430, 196), (620, 196), (770, 160)]), smooth_curve([(770, 160), (700, 222), (560, 244), (380, 240), (250, 172)])])
    block.shape(front, (221, 178, 132), 2.4)
    save_picture(OUTPUT / "boat.webp", *block.result())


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
    paint_waves()
    paint_sea("sea-far.webp", 7, 34, (PALE, BLUE, BLUE), 11)
    paint_sea("sea-middle.webp", 5, 54, (PALE, BLUE, DEEP), 12)
    paint_sea("sea-near.webp", 4, 76, (PALE, BLUE, DEEP), 13)
    paint_fuji()
    paint_clouds()
    paint_boat()
    paint_bamboo()
    paint_clip()
    paint_plovers()
