"""People, boats and landscapes for The Great Wave, cut out of other prints of the same series, "Thirty-six Views of Mount Fuji".

They keep the ink and the paper of the prints. Only their edges are cut again.

    python -m scenes.hokusai_views
"""

import time
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from functools import cache
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from carve import Color, smooth_curve
from scene_files import save_picture, scene_folder

OUTPUT = scene_folder("great-wave")
SOURCES = Path(__file__).parent.parent / "source"
COMMONS = "https://commons.wikimedia.org/wiki/Special:FilePath/"
SERIES = "from the series Thirty-six Views of Mount Fuji (Fugaku sanjūrokkei"
# All scanned by the Metropolitan Museum of Art, which gives them to everyone (CC0).
PRINTS = {
    "sazai": f"冨嶽三十六景 五百らかん寺さざゐどう-Sazai Hall at the Temple of the Five Hundred Arhats (Gohyaku Rakanji Sazaidō), {SERIES}) MET DP141020.jpg",
    "yoshida": f"冨嶽三十六景 東海道吉田-Yoshida on the Tōkaidō (Tōkaidō Yoshida), {SERIES}) MET DP141007.jpg",
    "tago": f"冨嶽三十六景 東海道江尻田子の浦略図-Tago Bay near Ejiri on the Tōkaidō (Tōkaidō Ejiri Tago no ura ryaku zu), {SERIES}) MET DP141037.jpg",
    "umezawa": f"「冨嶽三十六景 相州梅沢左」-“Umezawa Manor in Sagami Province,” {SERIES}, Sōshū Umezawa zai) MET DP140983.jpg",
    "kazusa": f"冨嶽三十六景 上総の海路-At Sea off Kazusa (Kazusa no kairo), {SERIES}) MET DP141056.jpg",
}

INK: Color = (27, 44, 76)
# The paper of every print is brought to this color, so pieces from different prints belong together.
PAPER: Color = (248, 236, 208)
SATURATION = 1.1

# Points on a print are written as on a picture 1920 wide.
PRINT_WIDTH = 1920
Points = list[tuple[float, float]]

# In points of the print.
MARGIN = 16
# How far the cut may move inside the outline drawn by hand, and outside.
LOOSE, TIGHT = (9, 5), (3, 2)
LINE = 1.1


@dataclass
class Piece:
    print: str
    # Drawn by hand, close to the edge of the subject.
    outline: Points
    # What shows between an arm and a body, or between two legs.
    holes: list[Points] = field(default_factory=list)
    reach: tuple[float, float] = LOOSE
    # One of the two, in pixels.
    width: int | None = None
    height: int | None = None


def open_print(name: str) -> Image.Image:
    path = SOURCES / f"{name}.jpg"
    if not path.exists():
        request = urllib.request.Request(COMMONS + urllib.parse.quote(PRINTS[name]), headers={"User-Agent": "painted-atmospheres-pipeline/1.0"})
        path.write_bytes(urllib.request.urlopen(request).read())
        # The server refuses visitors in a hurry.
        time.sleep(6)
    return Image.open(path).convert("RGB")


@cache
def load_print(name: str) -> np.ndarray:
    picture = np.asarray(open_print(name)).astype(np.float32)
    paper = np.array([np.percentile(picture[..., channel], 92) for channel in range(3)])
    picture = np.clip(picture / paper * np.array(PAPER), 0, 255)
    grey = picture.mean(axis=2, keepdims=True)
    return np.clip(grey + (picture - grey) * SATURATION, 0, 255).round().astype(np.uint8)


def crop(name: str, area: tuple[int, int, int, int]) -> np.ndarray:
    """A rectangle of a print: left, top, right, bottom."""
    picture = load_print(name)
    scale = picture.shape[1] / PRINT_WIDTH
    left, top, right, bottom = (round(value * scale) for value in area)
    return picture[top:bottom, left:right]


def ellipse(reach: float) -> np.ndarray:
    size = 2 * round(reach) + 1
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))


def find_edge(rgb: np.ndarray, rough: np.ndarray, reach: tuple[float, float], scale: float) -> np.ndarray:
    """Moves the outline drawn by hand onto the real edge of the subject."""
    surely_inside = cv2.erode(rough, ellipse(reach[0] * scale)) > 0
    surely_outside = cv2.dilate(rough, ellipse(reach[1] * scale)) == 0
    guess = np.where(rough > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    guess[surely_inside], guess[surely_outside] = cv2.GC_FGD, cv2.GC_BGD
    cv2.grabCut(rgb[..., ::-1].copy(), guess, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    shape = np.isin(guess, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8) * 255
    shape = cv2.morphologyEx(cv2.morphologyEx(shape, cv2.MORPH_CLOSE, ellipse(2.4 * scale)), cv2.MORPH_OPEN, ellipse(1.1 * scale))
    contours, _ = cv2.findContours(shape, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    shape[:] = 0
    cv2.drawContours(shape, [contour for contour in contours if cv2.contourArea(contour) > 220 * scale**2], -1, 255, -1)
    return shape


def cut_out(piece: Piece) -> tuple[np.ndarray, np.ndarray]:
    scale = load_print(piece.print).shape[1] / PRINT_WIDTH
    points = np.array(piece.outline, float)
    left, top = np.maximum(points.min(axis=0) - MARGIN, 0).astype(int)
    right, bottom = (points.max(axis=0) + MARGIN).astype(int)
    rgb = crop(piece.print, (left, top, right, bottom)).copy()

    def cover(shape: Points) -> np.ndarray:
        covered = np.zeros(rgb.shape[:2], np.uint8)
        cv2.fillPoly(covered, [np.round((np.array(shape, float) - (left, top)) * scale).astype(np.int32)], 255)
        return covered

    shape = find_edge(rgb, cover(piece.outline), piece.reach, scale)
    for hole in piece.holes:
        shape[cover(hole) > 0] = 0
    shape = (cv2.GaussianBlur(shape, (0, 0), 1.1 * scale) > 127).astype(np.uint8) * 255
    # A cut line all around, like the ones of the print, so no trace of the old background shows.
    line = cv2.subtract(cv2.dilate(shape, ellipse(0.5)), cv2.erode(shape, ellipse(LINE * scale)))
    share = cv2.GaussianBlur(line, (0, 0), 0.8)[..., None] / 255
    colors = rgb * (1 - share) + np.array(INK) * share
    # The ink continues outside of the edge: no pale fringe once the picture is reduced.
    colors = np.where(shape[..., None] > 0, colors, np.array(INK)).astype(np.float32)

    rows, columns = np.nonzero(shape)
    window = (slice(max(rows.min() - 2, 0), rows.max() + 1), slice(max(columns.min() - 2, 0), columns.max() + 3))
    colors, shape = colors[window], shape[window]
    height, width = shape.shape
    size = (piece.width, round(piece.width * height / width)) if piece.width else (round(piece.height * width / height), piece.height)
    reduce = lambda picture: cv2.resize(picture, size, interpolation=cv2.INTER_AREA if size[0] < width else cv2.INTER_CUBIC)
    return reduce(colors).round().clip(0, 255).astype(np.uint8), reduce(shape)


def draw_edge(rgb: np.ndarray, points: np.ndarray, thickness: int, is_closed: bool = True) -> None:
    cv2.polylines(rgb, [np.round(points).astype(np.int32)], is_closed, INK, thickness, cv2.LINE_AA)


def cut_curtain() -> None:
    """The blue curtain of the tea house. It repeats sideways, in a mirror each time."""
    rgb = cv2.resize(crop("yoshida", (205, 116, 1500, 217)), (2048, 160), interpolation=cv2.INTER_AREA)
    draw_edge(rgb, np.array([(0, 158), (2048, 158)]), 4, is_closed=False)
    # Free space below, so the hem can ripple in the wind.
    free = 24
    alpha = np.full((160 + free, 2048), 255, np.uint8)
    alpha[160:] = 0
    save_picture(OUTPUT / "curtain.webp", np.pad(rgb, ((0, free), (0, 0), (0, 0)), mode="edge"), alpha)


# The sign of the tea house says "Fuji-view tea house". On the print, the curtain covers its top.
SIGN = [(492, 217), (1045, 217), (1045, 345), (988, 399), (492, 391)]
CURTAIN_HEM = [
    (480, 230), (530, 229), (550, 227), (640, 229), (652, 226), (700, 226), (750, 227), (770, 225), (785, 222), (795, 221), (800, 221), (812, 224), (855, 227), (863, 233), (900, 235),
    (960, 234), (1000, 237), (1060, 238), (1060, 200), (480, 200),
]  # fmt: skip


def cut_sign() -> None:
    left, top, right, bottom = 488, 213, 1049, 403
    rgb = crop("yoshida", (left, top, right, bottom)).copy()
    scale = rgb.shape[1] / (right - left)
    place = lambda points: (np.array(points, float) - (left, top)) * scale
    hidden = np.zeros(rgb.shape[:2], np.uint8)
    cv2.fillPoly(hidden, [np.round(place(CURTAIN_HEM)).astype(np.int32)], 1)
    bare = np.median(crop("yoshida", (714, 240, 730, 320)).reshape(-1, 3), axis=0)
    rgb[hidden > 0] = bare
    alpha = np.zeros(rgb.shape[:2], np.uint8)
    cv2.fillPoly(alpha, [np.round(place(SIGN)).astype(np.int32)], 255)
    thickness = round(3 * scale)
    draw_edge(rgb, place(SIGN), thickness)
    cv2.polylines(alpha, [np.round(place(SIGN)).astype(np.int32)], True, 255, thickness)
    size = (900, round(900 * rgb.shape[0] / rgb.shape[1]))
    picture, shape = hang_up(cv2.resize(rgb, size, interpolation=cv2.INTER_AREA), cv2.resize(alpha, size, interpolation=cv2.INTER_AREA), 200, (60, 830), 7)
    save_picture(OUTPUT / "sign.webp", picture, shape)


def hang_up(rgb: np.ndarray, alpha: np.ndarray, length: int, columns: tuple[int, ...], thickness: int) -> tuple[np.ndarray, np.ndarray]:
    """Adds cords above a picture."""
    rgb, alpha = np.pad(rgb, ((length, 0), (0, 0), (0, 0)), constant_values=0), np.pad(alpha, ((length, 0), (0, 0)))
    rgb[:length] = INK
    for column in columns:
        # Down to the first thing it meets.
        end = length + int(np.argmax(alpha[length:, column] > 200)) + 4
        rgb[length:end, column - thickness // 2 : column + thickness // 2 + 1] = INK
        alpha[:end, column - thickness // 2 : column + thickness // 2 + 1] = 255
    return rgb, alpha


# The waves that end the bay of Tago, from their crests down to the edge of the print.
CRESTS = [
    (32, 1229), (70, 1226), (100, 1214), (130, 1195), (150, 1182), (172, 1172), (195, 1167), (215, 1168), (235, 1178), (250, 1195), (265, 1209), (290, 1221), (325, 1229), (350, 1227),
    (366, 1208), (392, 1192), (420, 1180), (450, 1165), (500, 1140), (545, 1120), (575, 1112), (610, 1113), (650, 1119), (685, 1127), (706, 1138), (722, 1158), (738, 1176), (755, 1190),
    (772, 1198), (800, 1203), (835, 1198), (866, 1189),
]  # fmt: skip


def cut_waves() -> None:
    """The waves against the foot of the balcony. They repeat sideways, in a mirror each time."""
    left, top, right, bottom = 32, 1106, 866, 1278
    rgb = cv2.resize(crop("tago", (left, top, right, bottom)), (1400, round(1400 * (bottom - top) / (right - left))), interpolation=cv2.INTER_AREA).copy()
    scale = 1400 / (right - left)
    line = (smooth_curve(CRESTS, 240) - (left, top)) * scale
    alpha = np.zeros(rgb.shape[:2], np.uint8)
    cv2.fillPoly(alpha, [np.round(np.concatenate([line, [[1400, 999], [0, 999]]])).astype(np.int32)], 255, cv2.LINE_AA)
    draw_edge(rgb, line, 5, is_closed=False)
    save_picture(OUTPUT / "waves.webp", rgb, alpha)


PIECES = {
    "boy": Piece(
        print="sazai",
        outline=[
            (143, 800), (165, 785), (200, 778), (222, 762), (255, 758), (270, 762), (285, 735), (318, 705), (325, 712), (305, 735), (292, 762), (285, 790), (312, 796),
            (318, 812), (300, 835), (268, 855), (240, 868), (232, 890), (252, 910), (272, 935), (262, 960), (250, 985), (238, 1010), (255, 1025), (258, 1040),
            (240, 1048), (225, 1055), (210, 1052), (206, 1020), (212, 980), (205, 940), (195, 930), (165, 942), (148, 938), (146, 900), (152, 860), (160, 840),
        ],
        height=525,
    ),
    "mother": Piece(
        print="sazai",
        outline=[
            (475, 748), (474, 735), (480, 722), (488, 716), (487, 705), (500, 701), (520, 702), (532, 710), (540, 718), (546, 728), (549, 745), (546, 758), (540, 766),
            (534, 772), (548, 777), (560, 787), (565, 805), (564, 840), (567, 865), (576, 882), (562, 886), (548, 893), (548, 915), (541, 930), (542, 943), (549, 946),
            (545, 957), (536, 960), (536, 976), (522, 981), (512, 990), (510, 1010), (511, 1045), (530, 1070), (545, 1095), (555, 1115), (560, 1140), (566, 1165),
            (565, 1175), (540, 1183), (520, 1180), (505, 1172), (500, 1183), (490, 1187), (490, 1178), (497, 1168), (472, 1162), (475, 1145), (478, 1132), (462, 1136),
            (459, 1140), (471, 1172), (458, 1178), (457, 1183), (462, 1200), (467, 1215), (462, 1228), (440, 1234), (436, 1230), (450, 1215), (452, 1207), (440, 1190),
            (430, 1170), (425, 1180), (432, 1190), (430, 1197), (420, 1195), (397, 1188), (400, 1182), (415, 1180), (413, 1170), (405, 1160), (398, 1165), (395, 1175),
            (388, 1160), (375, 1170), (362, 1165), (368, 1150), (378, 1145), (385, 1115), (378, 1095), (380, 1085), (378, 1060), (375, 1045), (380, 1030), (385, 1018),
            (376, 1005), (380, 985), (395, 975), (410, 973), (410, 965), (411, 930), (414, 905), (425, 875), (437, 860), (428, 868), (412, 850), (415, 838),
            (425, 825), (455, 808), (470, 790), (480, 780), (495, 775), (500, 770), (485, 762), (477, 755),
        ],
        reach=TIGHT,
        height=728,
    ),
    "lady": Piece(
        print="sazai",
        outline=[
            (588, 732), (605, 728), (612, 705), (632, 690), (655, 690), (672, 704), (694, 700), (694, 708), (680, 718), (684, 734), (674, 752), (668, 766), (690, 775),
            (705, 790), (725, 805), (738, 812), (728, 822), (706, 824), (708, 845), (712, 870), (690, 884), (672, 880), (670, 905), (666, 930), (650, 945), (660, 985),
            (682, 1030), (696, 1060), (690, 1080), (680, 1105), (660, 1108), (640, 1110), (632, 1135), (612, 1150), (585, 1142), (565, 1135), (562, 1110), (585, 1060),
            (605, 1010), (612, 970), (610, 945), (580, 935), (565, 920), (570, 880), (580, 850), (605, 840), (590, 815), (592, 780), (625, 770), (632, 755),
            (615, 745), (590, 742),
        ],
        height=644,
    ),
    "master": Piece(
        print="sazai",
        outline=[
            (822, 735), (822, 715), (830, 706), (845, 702), (862, 706), (871, 720), (868, 735), (880, 734), (888, 738), (900, 738), (908, 750), (913, 762), (910, 775),
            (914, 795), (918, 820), (916, 838), (908, 850), (900, 855), (897, 868), (890, 880), (882, 895), (876, 900), (876, 915), (871, 932), (865, 948), (863, 965),
            (863, 990), (868, 1015), (872, 1030), (880, 1040), (886, 1060), (889, 1085), (885, 1100), (870, 1110), (850, 1114), (830, 1110), (815, 1103), (805, 1097),
            (788, 1097), (775, 1093), (774, 1086), (783, 1060), (791, 1020), (795, 980), (797, 950), (800, 920), (803, 905), (790, 897), (785, 887), (795, 885),
            (783, 870), (775, 850), (757, 843), (756, 835), (762, 820), (755, 815), (758, 800), (763, 790), (758, 780), (765, 775), (780, 755), (795, 748), (800, 740),
            (812, 735),
        ],
        reach=TIGHT,
        height=595,
    ),
    "apprentice": Piece(
        print="sazai",
        outline=[
            (922, 820), (922, 800), (930, 787), (945, 781), (960, 785), (970, 797), (973, 815), (970, 830), (968, 842), (975, 848), (990, 850), (1000, 858),
            (1005, 875), (1012, 890), (1014, 905), (1010, 915), (1012, 935), (1015, 950), (1010, 975), (1000, 990), (992, 1001), (985, 1008), (976, 1006), (975, 1018),
            (970, 1026), (978, 1037), (974, 1042), (966, 1036), (960, 1040), (958, 1055), (956, 1070), (958, 1090), (962, 1110), (968, 1128), (976, 1145), (980, 1160),
            (978, 1172), (973, 1180), (980, 1190), (987, 1198), (983, 1205), (982, 1225), (970, 1228), (955, 1232), (948, 1228), (955, 1220), (962, 1210), (964, 1195),
            (962, 1183), (950, 1178), (942, 1166), (943, 1180), (948, 1190), (948, 1205), (940, 1207), (930, 1200), (908, 1202), (900, 1198), (903, 1190), (920, 1187),
            (932, 1180), (931, 1170), (920, 1170), (915, 1155), (905, 1145), (900, 1140), (903, 1120), (892, 1135), (892, 1120), (898, 1105), (890, 1098), (888, 1080),
            (889, 1040), (890, 1025), (895, 1010), (893, 985), (885, 970), (876, 960), (874, 945), (876, 925), (885, 905), (886, 890), (890, 880), (898, 865),
            (908, 850), (920, 842), (932, 840), (926, 832),
        ],
        reach=TIGHT,
        height=651,
    ),
    "amazed-man": Piece(
        print="sazai",
        outline=[
            (1078, 740), (1077, 720), (1081, 704), (1090, 694), (1112, 690), (1140, 692), (1165, 700), (1185, 710), (1194, 720), (1194, 728), (1210, 742), (1214, 755),
            (1211, 765), (1218, 790), (1218, 815), (1195, 835), (1205, 870), (1218, 910), (1215, 940), (1190, 950), (1165, 950), (1165, 1000), (1172, 1040),
            (1188, 1085), (1186, 1100), (1165, 1108), (1140, 1112), (1110, 1105), (1082, 1098), (1080, 1085), (1092, 1030), (1106, 992), (1114, 975), (1114, 954),
            (1106, 957), (1100, 955), (1105, 940), (1108, 920), (1113, 900), (1114, 872), (1108, 868), (1100, 862), (1097, 848), (1075, 845), (1045, 835), (1032, 815),
            (1045, 795), (1070, 785), (1078, 772), (1087, 763), (1081, 755),
        ],
        holes=[
            [
                (1122, 704), (1134, 706), (1144, 713), (1143, 729), (1138, 725), (1133, 718), (1129, 711),
            ],
        ],
        reach=TIGHT,
        height=609,
    ),
    "waitress": Piece(
        print="yoshida",
        outline=[
            (892, 715), (905, 712), (925, 722), (932, 770), (942, 785), (945, 735), (955, 710), (985, 700), (1005, 698), (1030, 710), (1025, 740), (1030, 755),
            (1052, 775), (1048, 800), (1055, 835), (1090, 840), (1115, 880), (1118, 920), (1105, 945), (1083, 952), (1083, 965), (1071, 969), (1070, 981), (1055, 980),
            (1056, 967), (1050, 976), (1043, 985), (1042, 1005), (1042, 1020), (1065, 1050), (1065, 1100), (1060, 1140), (1040, 1160), (1005, 1165), (965, 1155),
            (925, 1150), (920, 1125), (940, 1060), (950, 1035), (958, 1008), (966, 975), (976, 945), (984, 925), (991, 922), (989, 908), (976, 888), (966, 878),
            (948, 868), (955, 830), (935, 830), (915, 800), (915, 745),
        ],
        reach=TIGHT,
        height=672,
    ),
    "pilgrims": Piece(
        print="sazai",
        outline=[
            (1220, 1040), (1235, 1025), (1290, 1022), (1335, 1040), (1365, 1045), (1362, 1015), (1380, 1002), (1405, 1002), (1425, 1015), (1428, 1045), (1405, 1065),
            (1415, 1120), (1412, 1150), (1435, 1165), (1450, 1185), (1432, 1165), (1445, 1095), (1470, 1090), (1480, 1070), (1500, 1060), (1515, 1045), (1505, 1030),
            (1510, 1000), (1506, 985), (1515, 970), (1545, 965), (1565, 980), (1585, 965), (1630, 970), (1640, 1000), (1640, 1150), (1620, 1160), (1590, 1155),
            (1560, 1155), (1555, 1205), (1530, 1222), (1500, 1215), (1480, 1215), (1465, 1232), (1440, 1235), (1415, 1225), (1390, 1232), (1350, 1248), (1330, 1250),
            (1300, 1235), (1262, 1228), (1225, 1208), (1222, 1075),
        ],
        height=336,
    ),
    "resting-ladies": Piece(
        print="yoshida",
        outline=[
            (492, 620), (494, 605), (505, 595), (520, 590), (545, 592), (560, 597), (575, 607), (586, 612), (587, 622), (586, 636), (578, 628), (580, 640), (572, 655),
            (561, 663), (575, 668), (583, 675), (600, 675), (615, 685), (622, 692), (632, 690), (632, 672), (645, 658), (665, 648), (690, 635), (695, 600), (715, 582),
            (745, 582), (760, 600), (765, 630), (780, 640), (760, 652), (745, 675), (748, 705), (780, 725), (778, 790), (810, 805), (850, 820), (865, 850), (868, 880),
            (890, 882), (915, 890), (920, 915), (900, 925), (870, 925), (830, 930), (790, 920), (720, 905), (670, 912), (625, 900), (600, 905), (560, 915), (510, 905),
            (470, 920), (380, 930), (345, 915), (328, 890), (340, 845), (360, 825), (405, 810), (400, 760), (405, 720), (425, 700), (440, 697), (455, 703), (468, 690),
            (482, 683), (484, 674), (494, 666), (506, 662), (496, 650), (491, 635),
        ],
        holes=[
            [
                (592, 735), (600, 745), (625, 752), (640, 757), (641, 765), (637, 780), (634, 793), (615, 797), (600, 805), (592, 815), (588, 830), (588, 836),
                (578, 832), (565, 820), (578, 815), (585, 805), (580, 790), (568, 782), (578, 770), (588, 755),
            ],
            [
                (586, 836), (594, 846), (612, 856), (618, 863), (630, 858), (637, 867), (627, 880), (620, 892), (628, 902), (640, 909), (600, 914), (590, 909),
                (603, 890), (613, 872), (611, 860), (592, 850),
            ],
        ],
        reach=TIGHT,
        height=322,
    ),
    "cranes": Piece(
        print="umezawa",
        outline=[
            (660, 322), (690, 315), (745, 325), (745, 345), (775, 345), (790, 325), (770, 300), (765, 290), (800, 288), (840, 295), (850, 305), (870, 280), (890, 268),
            (912, 265), (912, 278), (890, 288), (875, 300), (870, 315), (905, 318), (950, 335), (950, 345), (905, 335), (870, 345), (845, 358), (850, 365), (872, 380),
            (870, 388), (820, 380), (780, 385), (745, 395), (725, 410), (705, 445), (690, 465), (685, 460), (700, 430), (670, 438), (655, 435), (680, 405), (690, 380),
            (710, 368), (702, 340), (690, 330), (662, 330),
        ],
        width=340,
    ),
    "fuji": Piece(
        print="tago",
        outline=[
            (150, 512), (200, 492), (300, 464), (500, 425), (700, 370), (850, 330), (1000, 270), (1120, 210), (1200, 155), (1265, 95), (1320, 93), (1380, 150), (1460, 205),
            (1520, 232), (1600, 243), (1665, 255), (1660, 265), (1560, 290), (1545, 315), (1620, 320), (1690, 330), (1680, 345), (1440, 360), (1380, 375), (1400, 390),
            (1330, 400), (1180, 410), (1090, 395), (960, 410), (1040, 430), (1180, 440), (1270, 455), (1290, 470), (1160, 475), (800, 490), (860, 510), (640, 520),
            (300, 525), (200, 521),
        ],
        width=1500,
    ),
    "shore": Piece(
        print="tago",
        outline=[
            (240, 655), (330, 625), (420, 612), (520, 625), (650, 620), (670, 580), (715, 560), (760, 570), (850, 585), (930, 600), (1100, 610), (1160, 600),
            (1230, 620), (1300, 605), (1400, 620), (1440, 620), (1450, 580), (1500, 555), (1505, 510), (1540, 490), (1590, 505), (1635, 520), (1620, 580), (1680, 595),
            (1750, 600), (1800, 590), (1840, 565), (1885, 560), (1885, 820), (1840, 815), (1700, 790), (1690, 765), (1500, 760), (1250, 770), (1000, 745), (850, 735),
            (780, 765), (560, 745), (400, 735), (460, 700), (400, 680), (240, 665),
        ],
        width=1500,
    ),
    "boat": Piece(
        print="tago",
        outline=[
            (150, 590), (165, 592), (250, 760), (262, 700), (280, 695), (310, 705), (340, 760), (320, 830), (420, 880), (600, 970), (800, 1050), (950, 1080),
            (1010, 1085), (1030, 1060), (1080, 1060), (1130, 1080), (1150, 1040), (1200, 1010), (1270, 1000), (1380, 1010), (1440, 960), (1450, 925), (1530, 955),
            (1515, 1005), (1530, 1010), (1515, 1050), (1450, 1100), (1380, 1150), (1200, 1172), (1000, 1178), (950, 1170), (900, 1130), (820, 1135), (760, 1155),
            (700, 1125), (560, 1095), (430, 1085), (360, 1030), (290, 900),
        ],
        width=800,
    ),
}  # fmt: skip

BELL = Piece(
    print="sazai",
    outline=[
        (1130, 290), (1148, 290), (1150, 330), (1162, 360), (1168, 372), (1158, 378), (1155, 398), (1130, 398), (1120, 378), (1112, 372), (1125, 345),
    ],
    width=110,
)  # fmt: skip


def cut_bell() -> None:
    save_picture(OUTPUT / "bell.webp", *hang_up(*cut_out(BELL), 110, (44,), 4))


if __name__ == "__main__":
    for name, piece in PIECES.items():
        save_picture(OUTPUT / f"{name}.webp", *cut_out(piece))
    cut_bell()
    cut_curtain()
    cut_sign()
    cut_waves()
