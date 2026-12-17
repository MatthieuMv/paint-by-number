"""The balcony of the tea house in The Great Wave, and the small things drawn for it: clothes-pegs and plovers.

    python -m scenes.great_wave
"""

from pathlib import Path

import numpy as np

from carve import PrintBlock, smooth_curve
from scene_files import save_picture

# Reference prints only. Keep the shared veranda layers intact.
OUTPUT = Path(__file__).resolve().parents[1] / "source" / "great-wave-prints"
OUTPUT.mkdir(parents=True, exist_ok=True)
INK = (27, 46, 84)
PALE = (172, 206, 212)
FOAM = (246, 242, 226)
WOOD, WOOD_SHADE = (238, 208, 142), (218, 182, 116)
STRAW = [(206, 176, 112), (228, 200, 138), (178, 146, 88), (150, 120, 74)]


def box(left: float, top: float, right: float, bottom: float) -> np.ndarray:
    return np.array([(left, top), (right, top), (right, bottom), (left, bottom)], float)


def paint_rail() -> None:
    """One post of the balcony and the bars on both sides. It repeats sideways."""
    width, height = 1180, 580
    block = PrintBlock(width, height, 51, INK, 3)
    for top, bottom in ((142, 190), (348, 386)):
        block.shape(box(-20, top, width + 20, bottom), WOOD)
        block.shape(box(-20, bottom - 15, width + 20, bottom - 3), WOOD_SHADE, 0)
    middle = width / 2
    block.shape(box(middle - 40, 190, middle + 40, 510), WOOD)
    block.shape(box(middle + 18, 193, middle + 38, 510), WOOD_SHADE, 0)
    block.shape(np.array([(middle - 44, 106), (middle - 54, 82), (middle, 34), (middle + 54, 82), (middle + 44, 106)], float), WOOD)
    block.shape(box(middle - 52, 106, middle + 52, 194), WOOD)
    block.shape(box(middle + 26, 109, middle + 50, 192), WOOD_SHADE, 0)
    # The edge of the floor.
    block.shape(box(-20, 510, width + 20, height - 6), WOOD_SHADE)
    save_picture(OUTPUT / "rail.webp", *block.result())


def paint_roof() -> None:
    """Straw above a beam. It repeats sideways."""
    size, beam = 1024, 58
    block = PrintBlock(size, size, 52, INK, 3)
    straw_end = size - beam - 4
    block.shape(box(-20, -20, size + 20, straw_end), STRAW[0], 0)
    random = block.generator
    for _ in range(5200):
        x, y, length, lean = random.uniform(0, size), random.uniform(-60, straw_end), random.uniform(40, 120), random.uniform(-5, 5)
        color = STRAW[random.integers(1, len(STRAW))]
        for copy in (-size, 0, size):
            if -20 < x + copy < size + 20:
                block.cut(np.array([(x + copy + lean * share, min(y + length * share, straw_end)) for share in np.linspace(0, 1, 6)]), 3.2, color)
    block.shape(box(-20, size - beam, size + 20, size - 3), WOOD)
    block.shape(box(-20, size - 21, size + 20, size - 6), WOOD_SHADE, 0)
    save_picture(OUTPUT / "roof.webp", *block.result())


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
    paint_rail()
    paint_roof()
    paint_clip()
    paint_plovers()
