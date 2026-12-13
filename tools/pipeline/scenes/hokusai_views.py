"""Scenery for The Great Wave taken from other prints of the same series, "Thirty-six Views of Mount Fuji".

Each piece is cut out of its print and printed again in the few inks of the scene.

    python -m scenes.hokusai_views
"""

import time
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from carve import PrintBlock, smooth_curve
from ink_tracing import Color, fill_shapes, keep_large, print_flat, remove_specks, separate_inks, wash_away
from scene_files import save_picture, scene_folder

OUTPUT = scene_folder("great-wave")
SOURCES = Path(__file__).parent.parent / "source"
COMMONS = "https://commons.wikimedia.org/wiki/Special:FilePath/"
SERIES = ", from the series Thirty-six Views of Mount Fuji (Fugaku sanjūrokkei) MET "
# All scanned by the Metropolitan Museum of Art, which gives them to everyone (CC0).
PRINTS = {
    "enoshima": f"冨嶽三十六景 相州江の島-Enoshima in Sagami Province (Sōshū Enoshima){SERIES}DP141035.jpg",
    "kazusa": f"冨嶽三十六景 上総の海路-At Sea off Kazusa (Kazusa no kairo){SERIES}DP141056.jpg",
    "kajikazawa": f"冨嶽三十六景 甲州石班沢-Kajikazawa in Kai Province (Kōshū Kajikazawa){SERIES}DP141013.jpg",
    "hodogaya": f"冨嶽三十六景 東海道保土ケ谷-Hodogaya on the Tōkaidō (Tōkaidō Hodogaya){SERIES}DP141038.jpg",
    "tsukuda": f"冨嶽三十六景 武陽佃島-Tsukudajima in Musashi Province (Buyō Tsukudajima){SERIES}DP141039.jpg",
    "redfuji": f"冨嶽三十六景 凱風快晴-South Wind, Clear Sky (Gaifū kaisei), also known as Red Fuji{SERIES}DP141053.jpg",
}

INK, BLUE, PALE, FOAM = (27, 46, 84), (56, 122, 168), (172, 206, 212), (246, 242, 226)
RED, BROWN, GREEN, MOSS, OCHRE, STONE = (198, 92, 70), (142, 88, 78), (58, 108, 106), (146, 174, 132), (226, 196, 138), (196, 186, 164)
CLOUD = (250, 244, 226)

# Points on a print are written as on a picture 1400 wide.
PRINT_WIDTH = 1400
Points = list[tuple[float, float]]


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


def load_print(name: str) -> Image.Image:
    path = SOURCES / f"{name}.jpg"
    if not path.exists():
        request = urllib.request.Request(COMMONS + urllib.parse.quote(PRINTS[name]), headers={"User-Agent": "painted-atmospheres-pipeline/1.0"})
        path.write_bytes(urllib.request.urlopen(request).read())
        # The server refuses visitors in a hurry.
        time.sleep(6)
    return Image.open(path).convert("RGB")


def trace(piece: Piece) -> tuple[np.ndarray, np.ndarray]:
    source = load_print(piece.print)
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
BOAT_INKS = [((70, 84, 104), INK), ((99, 132, 139), BLUE), ((229, 208, 170), FOAM), ((200, 188, 152), STONE), ((158, 160, 136), PALE)]

PINES = Piece(
    print="hodogaya",
    area=(255, 62, 625, 552),
    inks=[((56, 72, 82), INK), ((78, 108, 100), GREEN), ((211, 152, 127), RED), ((38, 76, 112), BLUE), ((100, 136, 156), BLUE), ((167, 183, 164), PALE), ((205, 200, 170), PALE), ((241, 213, 173), FOAM), ((180, 189, 118), MOSS)],
    outlines=[
        [(275, 66), (560, 66), (612, 130), (612, 172), (565, 182), (618, 200), (612, 232), (545, 228), (536, 305), (482, 312), (492, 340), (522, 345), (558, 386), (574, 404), (562, 426), (505, 412), (478, 385), (446, 432), (300, 432), (322, 350), (318, 285), (322, 215), (312, 172), (312, 145), (275, 130)],
        [(318, 428), (362, 428), (364, 520), (340, 575), (322, 655), (282, 655), (288, 590), (320, 505)],
        [(412, 428), (446, 428), (442, 500), (406, 565), (388, 655), (346, 655), (362, 580), (392, 530), (410, 490)],
    ],
    see_through=[3, 4, 5, 6, 7, 8],
    width=640,
    smallest=1500,
)

PIECES = {
    "island": Piece(
        print="enoshima",
        area=(0, 220, 1180, 690),
        inks=[((80, 76, 68), INK), ((120, 156, 133), GREEN), ((168, 183, 134), MOSS), ((241, 208, 146), OCHRE), ((105, 158, 165), BLUE), ((250, 228, 195), FOAM), ((196, 180, 152), STONE)],
        outlines=[[
            (14, 300), (40, 282), (62, 290), (75, 246), (105, 244), (130, 275), (165, 320), (205, 345), (245, 375), (262, 378), (275, 340), (310, 332), (350, 350), (362, 328), (372, 328),
            (385, 345), (400, 290), (425, 290), (440, 340), (470, 345), (485, 395), (515, 405), (530, 420), (618, 418), (640, 370), (680, 360), (755, 400), (755, 440), (775, 450), (790, 415),
            (890, 435), (900, 452), (930, 455), (960, 495), (975, 560), (950, 590), (1000, 610), (1085, 632), (1120, 630), (1130, 645), (1100, 655), (14, 655),
        ]],
        background=[3, 5],
        width=1400,
    ),
    "cargo-ship": Piece(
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
    ),
    "fisherman": Piece(
        print="kajikazawa",
        area=(30, 300, 1200, 900),
        inks=[((64, 84, 102), INK), ((85, 126, 138), STONE), ((192, 105, 88), RED), ((128, 154, 152), MOSS), ((185, 184, 164), MOSS), ((240, 216, 182), FOAM)],
        outlines=[
            [
                (36, 860), (90, 800), (170, 745), (262, 682), (300, 640), (412, 552), (510, 528), (548, 505), (560, 494), (582, 466), (600, 452), (632, 460), (652, 500), (690, 492), (722, 476), (738, 470), (735, 440),
                (700, 412), (694, 372), (730, 334), (770, 318), (812, 320), (832, 350), (850, 388), (862, 402), (848, 412), (822, 400), (790, 390), (775, 392), (766, 420), (768, 480), (775, 494),
                (812, 500), (838, 520), (834, 545), (788, 552), (738, 588), (700, 640), (655, 690), (600, 705), (520, 735), (492, 770), (545, 800), (600, 860),
            ],
        ],
        background=[5],
        lines=[smooth_curve([(772, 400), (778, 430), (802, 442), (832, 430), (850, 402)], 40).tolist(), [(850, 400), (1070, 850)], [(850, 400), (1100, 850)], [(852, 400), (1150, 850)]],
        width=1100,
    ),
    "fishing-boat": Piece(
        print="tsukuda",
        area=(915, 690, 1310, 860),
        inks=BOAT_INKS,
        outlines=[[
            (924, 730), (942, 726), (1000, 752), (986, 735), (990, 704), (1030, 692), (1042, 712), (1062, 760), (1094, 782), (1098, 754), (1130, 748), (1184, 768), (1188, 800), (1292, 783), (1300, 790),
            (1292, 816), (1182, 846), (1100, 842), (1020, 812), (972, 790), (942, 766),
        ]],
        background=[2, 3, 4],
        width=800,
    ),
    "barge": Piece(
        print="tsukuda",
        area=(365, 585, 800, 865),
        inks=BOAT_INKS,
        outlines=[[
            (377, 628), (466, 618), (470, 640), (500, 668), (500, 625), (522, 598), (556, 604), (560, 640), (592, 636), (612, 648), (736, 736), (752, 690), (762, 648), (780, 650), (776, 730), (796, 770),
            (790, 800), (744, 856), (700, 836), (600, 846), (540, 838), (470, 808), (420, 772), (392, 700),
        ]],
        background=[2, 3, 4],
        width=900,
    ),
    "ferry": Piece(
        print="tsukuda",
        area=(795, 570, 1150, 712),
        inks=BOAT_INKS,
        outlines=[[(806, 652), (852, 656), (856, 624), (884, 617), (900, 640), (908, 672), (925, 662), (960, 641), (1050, 646), (1112, 668), (1128, 578), (1142, 578), (1134, 668), (1141, 678), (1122, 692), (1050, 704), (950, 704), (880, 692), (822, 680)]],
        background=[2, 3, 4],
        width=800,
    ),
}


def trace_small_clouds() -> None:
    """The flock of small clouds above the red Fuji. Only whole clouds are taken."""
    source = load_print("redfuji")
    scale = source.width / PRINT_WIDTH
    area = np.asarray(source.crop([round(value * scale) for value in (196, 148, 800, 425)]))
    lab = cv2.cvtColor(cv2.medianBlur(area, 9).astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    white = cv2.GaussianBlur((lab[..., 2] > -2).astype(np.float32), (0, 0), 3) > 0.5
    _, pieces, boxes, _ = cv2.connectedComponentsWithStats(white.astype(np.uint8))
    height, width = white.shape
    whole = [index for index, (x, y, w, h, size) in enumerate(boxes) if index and size > 2500 and x > 2 and y > 2 and x + w < width - 2 and y + h < height - 2]
    shape = np.isin(pieces, whole).astype(np.float32)
    size = (1400, round(1400 * height / width))
    alpha = cv2.resize(shape, size, interpolation=cv2.INTER_AREA)
    save_picture(OUTPUT / "small-clouds.webp", np.full((size[1], size[0], 3), CLOUD, np.uint8), (alpha * 255).round().astype(np.uint8))


def plant_pines() -> None:
    """The pines of Hodogaya, on a headland drawn for them."""
    colors, opacity = trace(PINES)
    width, height, ground = 1000, 1120, 250
    block = PrintBlock(width, height, 81, INK, 2.6)
    top = height - ground
    slope = smooth_curve([(0, height), (60, top + 120), (170, top + 46), (360, top + 8), (560, top), (760, top + 34), (900, top + 110), (960, height)], 160)
    block.shape(np.concatenate([slope, [[960, height + 20], [0, height + 20]]]), STONE)
    grass = [(x, y + 34 + 16 * np.sin(x / 31) + 9 * np.sin(x / 11)) for x, y in slope[::-1]]
    block.shape_within(np.concatenate([slope, [[960, height + 20], [0, height + 20]]]), np.concatenate([slope - [0, 6], np.array(grass)]), MOSS, 1.6)
    for x, y, length in ((210, 120, 90), (330, 92, 120), (470, 104, 100), (610, 88, 130), (740, 112, 90), (840, 150, 60), (140, 176, 60), (400, 170, 80), (560, 186, 80), (690, 180, 70)):
        block.cut(smooth_curve([(x, top + y), (x - 8, top + y + length * 0.4), (x + 10, top + y + length)], 30), 4)
    for _ in range(150):
        x, y = slope[block.generator.integers(14, 146)]
        block.blob(np.array([[x, y + block.generator.uniform(4, 34)]]), np.array([block.generator.uniform(1.4, 3.2)]), GREEN, 0)
    land, land_opacity = block.result()
    tree = Image.fromarray(np.dstack([colors, opacity]), "RGBA")
    tree = tree.resize((round(tree.width * 900 / tree.height), 900), Image.LANCZOS)
    picture = Image.new("RGBA", (width, height), (*INK, 0))
    picture.alpha_composite(tree, (150, 0))
    picture.alpha_composite(Image.fromarray(np.dstack([land, land_opacity]), "RGBA"))
    result = np.asarray(picture)
    save_picture(OUTPUT / "pines.webp", result[..., :3], result[..., 3])


if __name__ == "__main__":
    for name, piece in PIECES.items():
        save_picture(OUTPUT / f"{name}.webp", *trace(piece))
    plant_pines()
    trace_small_clouds()
