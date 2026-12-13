"""The red cargo ship of The Great Wave, traced from the print "At Sea off Kazusa" and printed again in flat inks.

Its sail has the color of the paper behind it, so it cannot simply be cut out like the pieces of `hokusai_views.py`.

    python -m scenes.cargo_ship
"""

from dataclasses import dataclass, field

import cv2
import numpy as np
from PIL import Image

from carve import Color, smooth_curve
from ink_tracing import fill_shapes, keep_large, print_flat, remove_specks, separate_inks, wash_away
from scene_files import save_picture
from scenes.hokusai_views import OUTPUT, Points, open_print

INK, BLUE, PALE, FOAM = (27, 46, 84), (56, 122, 168), (172, 206, 212), (246, 242, 226)
RED, BROWN, GREEN, MOSS = (198, 92, 70), (142, 88, 78), (58, 108, 106), (146, 174, 132)

# Points on the print are written as on a picture 1400 wide.
PRINT_WIDTH = 1400


@dataclass
class Piece:
    print: str
    area: tuple[int, int, int, int]
    # Ink as scanned, and ink of the scene. The first one is also the ink of the lines.
    inks: list[tuple[Color, Color]]
    # Drawn by hand, a little outside of the subject.
    outlines: list[Points]
    # Inks that are washed away from the outline inwards.
    background: list[int] = field(default_factory=list)
    # Inks that are never part of the subject, even when it surrounds them.
    see_through: list[int] = field(default_factory=list)
    # Shapes that keep the color of the paper, such as a sail.
    papers: list[Points] = field(default_factory=list)
    paper_ink: int = 0
    # Fine lines that the scan lost, drawn again.
    lines: list[Points] = field(default_factory=list)
    width: int = 1024
    smallest: int = 600


def trace(piece: Piece) -> tuple[np.ndarray, np.ndarray]:
    source = open_print(piece.print)
    scale = source.width / PRINT_WIDTH
    # The tracing is tuned for prints of this size.
    enlarging = max(round(2.7 / scale), 1)
    area = source.crop([round(value * scale) for value in piece.area])
    if enlarging > 1:
        area = area.resize((area.width * enlarging, area.height * enlarging), Image.LANCZOS)
        scale *= enlarging
    rgb = np.asarray(area)
    place = lambda points: (np.array(points, float) - piece.area[:2]) * scale

    inks = remove_specks(separate_inks(rgb, [scanned for scanned, _ in piece.inks], 1.0), 60, -1)
    papers = fill_shapes(inks.shape, [place(paper) for paper in piece.papers])
    inks[papers & (inks != 0)] = piece.paper_ink
    outline = fill_shapes(inks.shape, [place(points) for points in piece.outlines]) | papers
    shape = wash_away(inks, outline, piece.background, 9) | papers
    shape &= ~np.isin(inks, piece.see_through)
    shape = keep_large(shape, piece.smallest)

    # A line all around holds the piece together on the new background.
    edge = np.zeros(inks.shape, np.uint8)
    if not piece.see_through:
        edge = shape.astype(np.uint8) - cv2.erode(np.pad(shape, ((0, 9), (0, 0)), mode="edge").astype(np.uint8), np.ones((5, 5), np.uint8), borderValue=1)[: len(shape)]
    inks[edge > 0] = 0
    for points in piece.lines:
        drawn = np.zeros(inks.shape, np.uint8)
        cv2.polylines(drawn, [np.round(place(points)).astype(np.int32)], False, 1, round(1.5 * scale), cv2.LINE_AA)
        inks[drawn > 0] = 0
        shape |= drawn > 0

    rows, columns = np.nonzero(shape)
    window = (slice(rows.min(), rows.max() + 1), slice(columns.min(), columns.max() + 1))
    inks, shape = np.pad(inks[window], 4, mode="edge"), np.pad(shape[window], 4)
    shape[-4:] = shape[-5]
    size = (piece.width, round(piece.width * inks.shape[0] / inks.shape[1]))
    flat = cv2.resize(print_flat(inks, [color for _, color in piece.inks], 0.8).astype(np.float32), size, interpolation=cv2.INTER_AREA)
    alpha = cv2.resize(shape.astype(np.float32), size, interpolation=cv2.INTER_AREA)
    return flat.round().clip(0, 255).astype(np.uint8), (alpha * 255).round().astype(np.uint8)


SAIL = [
    *smooth_curve([(632, 142), (611, 195), (606, 250), (590, 300), (584, 350), (594, 405), (622, 462), (658, 522), (702, 575), (775, 612)], 40).tolist(),
    *smooth_curve([(800, 604), (742, 572), (702, 530), (688, 480), (687, 420), (700, 370), (732, 325), (782, 280), (850, 222), (910, 180), (975, 142)], 40).tolist(),
]

SHIP = Piece(
    print="kazusa",
    area=(100, 70, 1230, 830),
    inks=[((56, 80, 98), INK), ((220, 141, 116), RED), ((158, 121, 106), BROWN), ((100, 132, 118), GREEN), ((189, 191, 111), MOSS), ((250, 230, 197), FOAM), ((110, 155, 170), BLUE), ((178, 192, 168), PALE)],
    outlines=[
        [
            (120, 512), (136, 480), (172, 478), (203, 520), (210, 580), (326, 608), (330, 598), (345, 608), (378, 608), (385, 600), (410, 600), (414, 612), (490, 615), (500, 618), (520, 608), (620, 622), (700, 622),
            (775, 612), (800, 586), (850, 556), (900, 544), (1010, 498), (1020, 484), (1032, 484), (1052, 474), (1055, 472), (1080, 472), (1100, 458), (1132, 438), (1196, 455), (1197, 560),
            (1085, 690), (1005, 778), (900, 792), (760, 808), (560, 812), (490, 787), (400, 792), (340, 782), (288, 762), (228, 682), (196, 620), (180, 557), (140, 550),
        ],
        [(612, 131), (800, 118), (1000, 134), (998, 146), (800, 137), (614, 148)],
        [(796, 84), (816, 84), (819, 610), (799, 610)],
    ],
    background=[5, 6, 7],
    papers=[SAIL],
    paper_ink=5,
    lines=[SAIL[:40], SAIL[40:], [(606, 252), (682, 300), (880, 560)], [(586, 312), (330, 560), (314, 615)], [(812, 100), (940, 285), (1020, 500)], [(975, 142), (940, 285), (1070, 470)]],
    width=1200,
)  # fmt: skip


if __name__ == "__main__":
    save_picture(OUTPUT / "cargo-ship.webp", *trace(SHIP))
