"""Scenery of The Kiss: the void and the meadow are grown from the painting itself, the ornaments are cut out of Klimt's working drawings.

    python -m scenes.the_kiss [void | meadow | flowers | leaf | ornaments ...]

The trees are not here: their golden branches are drawn by the game (src/levels/the-kiss). The sources are listed in CREDITS.md.
"""

import sys
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

from build_painting import PIPELINE_FOLDER
from scene_files import save_picture, scene_folder

Image.MAX_IMAGE_PIXELS = None
FOLDER = scene_folder("the-kiss")
SEED = 1908
ATLAS_CODE = Path(__file__).parents[3] / "src" / "levels" / "the-kiss" / "ornamentAtlas.ts"


def read(source: str) -> np.ndarray:
    return np.asarray(Image.open(PIPELINE_FOLDER / "source" / f"{source}.jpg").convert("RGB"))


def smooth(start: float, end: float, value: np.ndarray) -> np.ndarray:
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def save(name: str, colors: np.ndarray, alpha: np.ndarray | None = None) -> None:
    bytes_ = (np.clip(colors, 0, 1) * 255).round().astype(np.uint8)
    save_picture(FOLDER / f"{name}.webp", bytes_, None if alpha is None else (np.clip(alpha, 0, 1) * 255).round().astype(np.uint8))


# --- More of the same paint: the painting is sewn together again from pieces of itself (Efros and Freeman, 2001) ---


def cheapest_cut(difference: np.ndarray) -> np.ndarray:
    """For an overlap between an old piece (left) and a new one (right): 1 where the new one shows, along the line where both agree."""
    rows, columns = difference.shape
    cost = difference.copy()
    for row in range(1, rows):
        before = np.pad(cost[row - 1], 1, constant_values=np.inf)
        cost[row] += np.minimum(np.minimum(before[:-2], before[1:-1]), before[2:])
    shows = np.zeros_like(difference)
    column = int(np.argmin(cost[-1]))
    for row in range(rows - 1, -1, -1):
        if row < rows - 1:
            start = max(column - 1, 0)
            column = start + int(np.argmin(cost[row, start : column + 2]))
        shows[row, column:] = 1
    return shows


def quilt(source: np.ndarray, usable: np.ndarray, size: tuple[int, int], piece: int, overlap: int, seed: int, is_mirrored: bool = False) -> np.ndarray:
    """
    A picture of this height and width, sewn from pieces of the source that fit their neighbors. Pieces come only from where the source is usable.
    With `is_mirrored`, the right half of the source is the mirror image of the left one. Each row of pieces keeps to one half:
    a piece next to its own reflection would look like a mask.
    """
    random = np.random.default_rng(seed)
    step = piece - overlap
    rows, columns = (int(np.ceil((length - overlap) / step)) for length in size)
    result = np.zeros((rows * step + overlap, columns * step + overlap, 3), np.float32)
    source = source.astype(np.float32)
    # A corner is allowed when its whole piece is usable.
    allowed = cv2.erode(usable.astype(np.uint8), np.ones((piece, piece), np.uint8), anchor=(0, 0), borderValue=0)[: source.shape[0] - piece + 1, : source.shape[1] - piece + 1]
    used = np.zeros(allowed.shape, np.float32)
    for row in range(rows):
        here = allowed.copy()
        if is_mirrored:
            half = source.shape[1] // 2
            here[:, half:] = here[:, half:] * (row % 2)
            here[:, :half] = here[:, :half] * (1 - row % 2)
        for column in range(columns):
            top, left = row * step, column * step
            mask = np.zeros((piece, piece), np.float32)
            if column:
                mask[:, :overlap] = 1
            if row:
                mask[:overlap] = 1
            old = result[top : top + piece, left : left + piece]
            if mask.any():
                cost = cv2.matchTemplate(source, old, cv2.TM_SQDIFF, mask=np.repeat(mask[..., None], 3, 2)) / mask.sum()
            else:
                cost = random.random(allowed.shape).astype(np.float32)
            cost = cost + used
            cost[here == 0] = np.inf
            best = np.partition(cost[here > 0].ravel(), 12)[12]
            choices = np.argwhere(cost <= best)
            y, x = choices[random.integers(len(choices))]
            # The same flower twice side by side would show the trick.
            cv2.circle(used, (int(x), int(y)), piece // 2, float(np.median(cost[here > 0])) * 2, -1)
            new = source[y : y + piece, x : x + piece]
            difference = ((new - old) ** 2).sum(-1)
            shows = np.ones((piece, piece), np.float32)
            if column:
                shows[:, :overlap] *= cheapest_cut(difference[:, :overlap])
            if row:
                shows[:overlap] *= cheapest_cut(difference[:overlap].T).T
            soft = cv2.GaussianBlur(shows, (0, 0), 1.2)[..., None]
            soft[shows == 0] = np.minimum(soft[shows == 0], 0.5) * (1 if mask.any() else 0)
            result[top : top + piece, left : left + piece] = old * (1 - soft) + new * soft
    return result[: size[0], : size[1]]


def joined(picture: np.ndarray, seam: int) -> np.ndarray:
    """Cuts the last columns over the first ones, so that the picture repeats from left to right."""
    first, last = picture[:, :seam], picture[:, -seam:]
    soft = cv2.GaussianBlur(cheapest_cut(((first - last) ** 2).sum(-1)), (0, 0), 1.2)[..., None]
    return np.concatenate([last * (1 - soft) + first * soft, picture[:, seam:-seam]], axis=1)


# --- The void behind the lovers: tarnished leaf in squares, and a spray of gold ---

VOID_SIZE = 2048
VOID_SCALE = 0.56
VOID_PART = (2900, 10, 3832, 2450)


VOID_WIDTH = 1448


def build_void() -> None:
    left, top, right, bottom = VOID_PART
    part = read("the-kiss")[top:bottom, left:right]
    part = cv2.resize(part, None, fx=VOID_SCALE, fy=VOID_SCALE, interpolation=cv2.INTER_AREA).astype(np.float32)
    # The photograph is lighter on one side. Only the paint should vary.
    wide = cv2.GaussianBlur(part, (0, 0), 150)
    part = np.clip(part / wide * wide.mean(axis=(0, 1)), 0, 255)
    seam = 90
    void = quilt(part, np.ones(part.shape[:2], bool), (VOID_SIZE + seam, VOID_SIZE + seam), 230, 70, SEED)
    void = joined(joined(void, seam).transpose(1, 0, 2), seam).transpose(1, 0, 2)
    # It stays in the dark behind everything, so it needs neither all its pixels nor a careful compression.
    Image.fromarray(np.clip(void, 0, 255).round().astype(np.uint8)).resize((VOID_WIDTH, VOID_WIDTH), Image.LANCZOS).save(FOLDER / "void.webp", quality=62, method=6)


# --- The meadow ---

# Pixels of the painting in one unit of the scene: the flowers are twice as large as in the painting, because they are closer.
MEADOW_SOURCE = (0, 2960, 2010, 3834)
MEADOW_SCALE = 0.66
MEADOW_SIZE = (720, 2048)
MEADOW_SEAM = 80


def build_meadow() -> None:
    left, top, right, bottom = MEADOW_SOURCE
    part = read("the-kiss")[top:bottom, left:right]
    usable = np.ones(part.shape[:2], np.uint8)
    # The hem of the robe, and the gold of the ivy.
    cv2.fillPoly(usable, [np.array([(1080, 0), (1180, 60), (1290, 130), (1500, 205), (1720, 210), (1790, 120), (1850, 0)])], 0)
    cv2.fillPoly(usable, [np.array([(1780, 0), (1780, 170), (1860, 260), (1900, 874), (2010, 874), (2010, 0)])], 0)
    part, usable = (cv2.resize(picture, None, fx=MEADOW_SCALE, fy=MEADOW_SCALE, interpolation=cv2.INTER_AREA) for picture in (part, usable))
    # With its mirror image, twice as many flowers to choose from.
    usable[:, -2:] = 0
    part, usable = np.concatenate([part, part[:, ::-1]], axis=1), np.concatenate([usable, usable[:, ::-1]], axis=1)
    meadow = quilt(part, usable > 0, (MEADOW_SIZE[0], MEADOW_SIZE[1] + MEADOW_SEAM), 170, 60, SEED + 1, is_mirrored=True)
    meadow = joined(meadow, MEADOW_SEAM)
    save("meadow", meadow / 255)


def build_flowers() -> None:
    """The same meadow before its flowers, and where each flower is. Red holds the blue ones, green the yellow and white ones, blue the violet ones."""
    meadow = np.asarray(Image.open(FOLDER / "meadow.webp").convert("RGB")).astype(np.float32)
    soft = cv2.GaussianBlur(meadow, (0, 0), 1.0)
    red, green, blue = np.moveaxis(soft, -1, 0)
    violet = (blue > green + 12) & (red > green + 8)
    blues = (blue > green + 4) & ~violet
    warm = (red > green + 25) & (red > blue + 15) & ~violet | (red > green + 2) & (green > blue + 30) | ((np.minimum(red, green) > 175) & (np.abs(red - green) < 32) & (blue < green - 8) & (red > green - 8))
    kinds = []
    for mask in (blues, warm, violet):
        mask = cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        kinds.append(mask)
    # The yellow heart of a violet star belongs to the star.
    violet_closed = cv2.morphologyEx(kinds[2], cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    kinds[2] = violet_closed
    kinds[0], kinds[1] = kinds[0] & ~violet_closed & 1, kinds[1] & ~violet_closed & 1

    # Grass where the flowers were: the same meadow, moved sideways to where it is green.
    covered = cv2.dilate(np.maximum.reduce(kinds), np.ones((9, 9), np.uint8)) > 0
    random = np.random.default_rng(SEED + 2)
    grass, left = meadow.copy(), covered.copy()
    for _ in range(400):
        move = (int(random.integers(-60, 60)), int(random.integers(60, MEADOW_SIZE[1] - 60)))
        free = left & ~np.roll(covered, move, axis=(0, 1))
        # Whole patches look like grass, crumbs look like noise.
        free = cv2.morphologyEx(free.astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)) > 0 if left.mean() > 0.02 else free
        grass[free] = np.roll(meadow, move, axis=(0, 1))[free]
        left &= ~free
    save("grass", grass / 255)

    orders = []
    for mask in kinds:
        count, labels = cv2.connectedComponents(cv2.dilate(mask, np.ones((5, 5), np.uint8)))
        when = 0.25 + 0.75 * random.random(count).astype(np.float32)
        when[0] = 0
        orders.append(when[labels])
    small = cv2.resize(np.dstack(orders), (MEADOW_SIZE[1] // 2, MEADOW_SIZE[0] // 2), interpolation=cv2.INTER_AREA)
    Image.fromarray((small * 255).round().astype(np.uint8)).save(FOLDER / "flowers.webp", lossless=True, method=6)
    print("flowers.webp", (FOLDER / "flowers.webp").stat().st_size // 1024, "KB")


# --- Gold ---

LEAF_SIZE = 512


def build_leaf() -> None:
    """
    How a leaf of beaten gold lies: small flat facets with sharp folds between them. Red and green hold the slope of each facet, blue its wear.
    It repeats by itself in both directions.
    """
    random = np.random.default_rng(SEED)
    rows, columns = np.mgrid[:LEAF_SIZE, :LEAF_SIZE].astype(np.float32)
    slope = np.zeros((LEAF_SIZE, LEAF_SIZE, 2), np.float32)
    folds = np.zeros((LEAF_SIZE, LEAF_SIZE), np.float32)
    for count, strength in ((60, 0.5), (420, 0.42), (2600, 0.3)):
        centers = random.random((count, 2)) * LEAF_SIZE
        tilts = random.normal(size=(count, 2)) * strength
        around = np.concatenate([centers + np.array([x, y]) * LEAF_SIZE for x in (-1, 0, 1) for y in (-1, 0, 1)])
        # Long facets: gold folds along the brush that presses it.
        stretch = np.array([1.0, 1.6])
        distances, nearest = cKDTree(around * stretch).query(np.dstack([rows, columns]).reshape(-1, 2) * stretch, k=2)
        slope += tilts[nearest[:, 0] % count].reshape(LEAF_SIZE, LEAF_SIZE, 2)
        edge = (distances[:, 1] - distances[:, 0]).reshape(LEAF_SIZE, LEAF_SIZE)
        folds += strength * np.exp(-edge / 1.2)
    grain = ndimage.gaussian_filter(random.normal(size=(LEAF_SIZE, LEAF_SIZE)), 1.0, mode="wrap")
    wear = 0.75 - 0.5 * folds + 0.5 * grain
    Image.fromarray((np.clip(np.dstack([slope * 0.3 + 0.5, wear]), 0, 1) * 255).round().astype(np.uint8)).save(FOLDER / "leaf.webp", lossless=True, method=6)
    print("leaf.webp", (FOLDER / "leaf.webp").stat().st_size // 1024, "KB")


# --- Ornaments, cut out of the working drawings for the Stoclet dining room ---

ATLAS_WIDTH = 2048
# Every ornament gets the same thin line as the branches, so nothing shows that it was cut out.
LINE = 3.2
LINE_COLOR = np.array([0.105, 0.055, 0.022], np.float32)
EMPTY_BORDER = 10
Point = tuple[float, float]
PAPER = (224, 190, 145)
BRONZE = (168, 128, 72)
GILDED = (0.62, 0.45, 0.19)
# Its head and the end of its body, in the drawing of the rosebush.
BUTTERFLY_BODY = ((0.7523, 0.1591), (0.7800, 0.1661))


@dataclass
class Ornament:
    """A part of a drawing. Places are shares of its width and height."""

    source: str
    # Left, top, right, bottom.
    box: tuple[float, float, float, float]
    # Width in the atlas, in pixels.
    width: int
    # "box", "oval", or the corners of the shape.
    shape: str | list[Point] = "box"
    # How far the border may move to follow the paint, as a share of the width. 0 keeps the drawn shape.
    search: float = 0
    # Removes what has the color of the paper inside the shape.
    has_paper: bool = False
    # Removes crumbs of this background along the border.
    ground: tuple[int, int, int] | None = None
    # Black things get a line of gold instead of brown, or the void would swallow them.
    line: tuple[float, float, float] | None = None


def triangle(*corners: Point) -> dict:
    xs, ys = zip(*corners)
    return {"box": (min(xs) - 0.002, min(ys) - 0.001, max(xs) + 0.002, max(ys) + 0.001), "shape": list(corners)}


# fmt: off
ORNAMENTS = {
    # His: squares, black, white and silver.
    "block1": Ornament("fulfilment", (.645, .6695, .690, .7085), 90),
    "block2": Ornament("fulfilment", (.715, .669, .744, .706), 70),
    "block3": Ornament("fulfilment", (.770, .687, .800, .7065), 80),
    "block4": Ornament("fulfilment", (.672, .7165, .706, .7515), 80),
    "block5": Ornament("fulfilment", (.743, .7395, .822, .7925), 150),
    "block6": Ornament("fulfilment", (.743, .8035, .799, .8335), 110),
    "block7": Ornament("fulfilment", (.665, .7575, .697, .7885), 76),
    "block8": Ornament("fulfilment", (.7735, .7145, .822, .7315), 110),
    "silver1": Ornament("fulfilment", (.7085, .782, .735, .7965), 70),
    "silver2": Ornament("fulfilment", (.641, .762, .658, .788), 46),
    "gold1": Ornament("fulfilment", (.713, .715, .735, .7355), 60),
    "seal": Ornament("knight", (.2965, .8115, .6995, .9965), 400),
    "moonBlack": Ornament("knight", (.1185, .2225, .1785, .2475), 110, "oval"),
    "moonWhite": Ornament("knight", (.1278, .3135, .1695, .3335), 100, "oval"),
    "falcon": Ornament("tree-of-life", (.738, .4395, .836, .598), 300, [(.757, .4485), (.763, .4455), (.777, .4428), (.805, .4432), (.822, .449), (.826, .460), (.822, .472), (.8225, .49), (.825, .51), (.827, .54), (.8305, .5735), (.812, .5755), (.800, .580), (.796, .5885), (.787, .5955), (.770, .5915), (.756, .587), (.751, .574), (.752, .563), (.758, .5555), (.7595, .54), (.759, .52), (.756, .498), (.751, .483), (.747, .470), (.748, .4605), (.755, .455), (.768, .4535)], search=0.02, ground=PAPER, line=GILDED),
    "eye": Ornament("tree-of-life", (.877, .679, .978, .7175), 190, [(.8805, .7168), (.8800, .7005), (.8850, .6925), (.8960, .6850), (.9120, .6813), (.9290, .6805), (.9460, .6820), (.9600, .6862), (.9710, .6935), (.9755, .7015), (.9755, .7168), (.928, .7165)]),
    # Hers: rings, flowers and eyes.
    "ring1": Ornament("fulfilment", (.5830, .5560, .6135, .5765), 90, "oval"),
    "ring2": Ornament("fulfilment", (.6610, .3372, .6930, .3560), 90, "oval"),
    "ring3": Ornament("fulfilment", (.5705, .3115, .6045, .3305), 90, "oval"),
    "ring4": Ornament("fulfilment", (.8350, .6475, .8705, .6640), 90, "oval"),
    "ring5": Ornament("fulfilment", (.6400, .2795, .6840, .3010), 100, "oval"),
    "ring6": Ornament("fulfilment", (.6445, .6415, .6995, .6635), 120, "oval"),
    "ring7": Ornament("fulfilment", (.6725, .5235, .7185, .5435), 100, "oval"),
    "ring8": Ornament("fulfilment", (.4520, .8755, .4975, .8930), 110, "oval"),
    "redDisc": Ornament("tree-of-life", (.6270, .9138, .6712, .9352), 240, "oval"),
    "oval1": Ornament("fulfilment", (.6330, .3585, .8225, .4280), 300, "oval"),
    "oval2": Ornament("fulfilment", (.4300, .7185, .6300, .7985), 300, "oval"),
    "oval3": Ornament("fulfilment", (.7315, .6170, .8345, .6645), 210, "oval"),
    "oval4": Ornament("fulfilment", (.4300, .5805, .5170, .6335), 170, "oval"),
    "rose1": Ornament("rosebush", (.5440, .2412, .5940, .2720), 120, "oval"),
    "rose2": Ornament("rosebush", (.5960, .2465, .6445, .2765), 120, "oval"),
    "rose3": Ornament("rosebush", (.2395, .3275, .2890, .3575), 120, "oval"),
    "leaf1": Ornament("rosebush", width=110, **triangle((.174, .3935), (.2175, .3895), (.1955, .4155))),
    "leaf2": Ornament("rosebush", width=110, **triangle((.2715, .3865), (.3185, .3865), (.2945, .4125))),
    "leaf3": Ornament("rosebush", width=110, **triangle((.3770, .3905), (.4205, .3945), (.4010, .4155))),
    "leaf4": Ornament("rosebush", width=110, **triangle((.4270, .3960), (.4700, .3945), (.4475, .4170))),
    "leaf5": Ornament("rosebush", width=110, **triangle((.6040, .4900), (.6540, .4910), (.6330, .5195))),
    "leaf6": Ornament("rosebush", width=110, **triangle((.6580, .4915), (.7090, .4930), (.6860, .5185))),
    "butterflyBlue": Ornament("rosebush", (.052, .3165, .1195, .3575), 190, has_paper=True),
    # The meadow.
    "bell1": Ornament("tree-of-life", (.0500, .8765, .0900, .9055), 130, [(.0525, .903), (.056, .897), (.0565, .885), (.061, .879), (.0675, .8775), (.0745, .879), (.0785, .885), (.0795, .897), (.0865, .9015), (.083, .9045), (.076, .9025), (.072, .904), (.067, .901), (.062, .904), (.057, .902)], search=.05),
    "bell2": Ornament("tree-of-life", (.0165, .8905, .0595, .9200), 130, [(.0165, .9175), (.0225, .913), (.0215, .902), (.0245, .8945), (.033, .8915), (.042, .8935), (.0465, .900), (.0495, .912), (.056, .913), (.0555, .917), (.048, .917), (.0415, .9155), (.036, .9185), (.029, .916), (.022, .919)], search=.05),
    "bell3": Ornament("tree-of-life", (.1030, .8995, .1535, .9300), 140, [(.106, .920), (.114, .919), (.1195, .907), (.1265, .9015), (.136, .9005), (.147, .9025), (.1505, .908), (.1475, .919), (.1475, .925), (.1495, .928), (.1445, .9285), (.1385, .925), (.131, .9255), (.124, .922), (.1165, .9235), (.108, .922)], search=.05),
    "bell4": Ornament("tree-of-life", (.1555, .8930, .2000, .9245), 140, [(.1575, .9145), (.160, .918), (.166, .916), (.167, .903), (.171, .897), (.179, .8945), (.1895, .896), (.195, .902), (.196, .914), (.1985, .9195), (.1905, .920), (.184, .9195), (.180, .923), (.175, .9195), (.168, .9195), (.160, .919)], search=.05),
    "bell5": Ornament("tree-of-life", (.1855, .9055, .2315, .9355), 140, [(.187, .9265), (.190, .9295), (.1965, .9275), (.200, .918), (.202, .910), (.209, .907), (.219, .9065), (.226, .910), (.227, .922), (.2265, .930), (.2305, .9335), (.225, .934), (.218, .931), (.210, .933), (.205, .930), (.195, .931), (.188, .929)], search=.05),
    "star1": Ornament("tree-of-life", (.1640, .8505, .2210, .8790), 180, [(.1655, .8585), (.178, .8595), (.1985, .8515), (.2025, .861), (.2195, .863), (.2085, .868), (.2085, .8768), (.1955, .872), (.1765, .8762), (.1790, .868)], search=.04, ground=BRONZE),
    "star2": Ornament("expectation", (.3895, .9395, .4400, .9705), 170, [(.3915, .9500), (.4050, .9505), (.4120, .9415), (.4190, .9500), (.4385, .9490), (.4275, .9580), (.4330, .9665), (.4200, .9640), (.4110, .9690), (.4085, .9625), (.3950, .9600), (.4010, .9555)], search=.04, ground=BRONZE),
    "star4": Ornament("expectation", (.5945, .9325, .6430, .9645), 170, [(.5975, .9440), (.6090, .9435), (.6135, .9345), (.6220, .9420), (.6395, .9400), (.6325, .9490), (.6400, .9590), (.6250, .9575), (.6125, .9630), (.6110, .9555), (.5990, .9530), (.6060, .9490)], search=.04, ground=BRONZE),
    "roseBush": Ornament("tree-of-life", (.6950, .8430, .8170, .8955), 330, [(.704, .849), (.716, .8455), (.737, .8445), (.765, .8460), (.785, .8520), (.802, .8600), (.812, .8710), (.8125, .8800), (.808, .8855), (.785, .8890), (.765, .8935), (.745, .8935), (.725, .8930), (.710, .8870), (.703, .8780), (.7005, .8630)], search=.03),
    "violetBush": Ornament("expectation", (.6480, .8930, .8000, .9960), 330, [(.661, .9090), (.675, .9050), (.695, .9080), (.712, .9020), (.728, .8970), (.745, .8945), (.760, .8975), (.765, .9055), (.784, .9090), (.789, .9250), (.7925, .9500), (.7940, .9700), (.7915, .9945), (.660, .9945), (.657, .9700), (.656, .9450), (.661, .9280)], search=.015),
    "daisy1": Ornament("tree-of-life", (.2800, .8880, .3250, .9125), 150, "oval"),
    "daisy2": Ornament("tree-of-life", (.3270, .8825, .3720, .9070), 150, "oval"),
    "daisy3": Ornament("tree-of-life", (.1240, .8810, .1610, .8990), 130, "oval"),
    "daisy4": Ornament("tree-of-life", (.0855, .8798, .1195, .8955), 130, "oval"),
    "goldTriangle": Ornament("knight", width=80, **triangle((.2005, .1968), (.2440, .1968), (.2225, .2125))),
    "goldLeaf": Ornament("fulfilment", (.612, .5185, .6460, .5440), 70),
}
# fmt: on


def shape_of(ornament: Ornament, crop: np.ndarray) -> np.ndarray:
    """1 inside the ornament, 0 outside."""
    height, width = crop.shape[:2]
    left, top, right, bottom = ornament.box
    mask = np.zeros((height, width), np.uint8)
    if ornament.shape == "box":
        # Cut by hand: never quite straight.
        random = np.random.default_rng(round(left * 10000))
        inset = np.array([width, height]) * 0.015
        corners = np.array([[0, 0], [width, 0], [width, height], [0, height]]) + np.array([[1, 1], [-1, 1], [-1, -1], [1, -1]]) * inset * (1 + random.random((4, 2)))
    elif ornament.shape == "oval":
        turn = np.linspace(0, 2 * np.pi, 60, endpoint=False)
        corners = np.stack([np.cos(turn), np.sin(turn)], 1) * np.array([width, height]) * 0.492 + np.array([width, height]) / 2
    else:
        corners = np.array([[(x - left) / (right - left) * width, (y - top) / (bottom - top) * height] for x, y in ornament.shape])
    cv2.fillPoly(mask, [np.round(corners * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
    if ornament.has_paper:
        colors = cv2.cvtColor(cv2.GaussianBlur(crop, (0, 0), 1.2), cv2.COLOR_RGB2LAB).astype(np.float32)
        paper = np.median(np.concatenate([colors[0], colors[-1], colors[:, 0], colors[:, -1]]), axis=0)
        difference = np.abs(colors - paper) * np.array([0.35, 1.6, 1.0])
        # Paint is red, blue or black. The olive branches behind it are only a little darker than the paper.
        mask &= (np.sqrt((difference**2).sum(-1)) > 46).astype(np.uint8)
        mask = closed(mask, 23)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        mask = largest_part(mask)
    reach = round(ornament.search * width)
    if reach:
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * reach + 1,) * 2)
        certain, possible = cv2.erode(mask, kernel), cv2.dilate(mask, kernel)
        guess = np.where(certain, cv2.GC_FGD, np.where(possible, np.where(mask, cv2.GC_PR_FGD, cv2.GC_PR_BGD), cv2.GC_BGD)).astype(np.uint8)
        cv2.grabCut(crop, guess, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
        mask = np.isin(guess, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
        mask = largest_part(cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)))
    if ornament.ground:
        wanted = cv2.cvtColor(np.uint8([[ornament.ground]]), cv2.COLOR_RGB2LAB).astype(np.float32)
        colors = cv2.cvtColor(cv2.GaussianBlur(crop, (0, 0), 1.5), cv2.COLOR_RGB2LAB).astype(np.float32)
        similar = (np.sqrt((((colors - wanted) * np.array([0.5, 1, 1])) ** 2).sum(-1)) < 21) | (mask == 0)
        # Only what touches the outside: the same color in the middle of a flower stays.
        _, labels = cv2.connectedComponents(cv2.morphologyEx(similar.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), connectivity=4)
        outside = np.unique(labels[mask == 0])
        mask = largest_part(mask & ~np.isin(labels, outside[outside > 0]).astype(np.uint8) & 1)
        mask = largest_part(cv2.morphologyEx(closed(mask, 31), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)))
    return mask


def closed(mask: np.ndarray, size: int) -> np.ndarray:
    """Fills the gaps that are narrower than this. The room around the picture keeps its edges from counting as paint."""
    room = cv2.copyMakeBorder(mask, size, size, size, size, cv2.BORDER_CONSTANT, value=0)
    filled = cv2.morphologyEx(room, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size)))
    return filled[size:-size, size:-size]


def largest_part(mask: np.ndarray) -> np.ndarray:
    _, labels, statistics, _ = cv2.connectedComponentsWithStats(mask)
    part = (labels == 1 + np.argmax(statistics[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    # Holes belong to the ornament.
    outlines, _ = cv2.findContours(part, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    return cv2.fillPoly(np.zeros_like(part), outlines, 1)


def cut_out(ornament: Ornament) -> tuple[np.ndarray, np.ndarray]:
    drawing = read(f"klimt-{ornament.source}")
    height, width = drawing.shape[:2]
    left, top, right, bottom = ornament.box
    crop = drawing[round(top * height) : round(bottom * height), round(left * width) : round(right * width)]
    scale = ornament.width / crop.shape[1]
    size = (ornament.width, round(crop.shape[0] * scale))
    colors = cv2.resize(crop, size, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    if ornament.source == "rosebush" and ornament.shape == "oval":
        # Klimt wrote numbers for the workshop in pencil on the white petals.
        low, high = colors.min(axis=-1), colors.max(axis=-1)
        pencil = cv2.dilate(((high - low < 0.16) & (high < 0.83)).astype(np.uint8), np.ones((3, 3), np.uint8))
        colors = cv2.inpaint((colors * 255).astype(np.uint8), pencil, 3, cv2.INPAINT_TELEA).astype(np.float32) / 255
    inside = cv2.resize(shape_of(ornament, crop).astype(np.float32), size, interpolation=cv2.INTER_AREA)
    border = EMPTY_BORDER
    inside = cv2.copyMakeBorder(inside, border, border, border, border, cv2.BORDER_CONSTANT, value=0)
    colors = cv2.copyMakeBorder(colors, border, border, border, border, cv2.BORDER_REPLICATE)
    # Distance to the shape gives an even line, with round corners.
    outside = cv2.distanceTransform((inside < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    alpha = np.clip(LINE + 0.5 - outside, 0, 1)
    paint = cv2.GaussianBlur(np.clip(inside, 0, 1), (0, 0), 0.6)[..., None]
    return colors * paint + np.float32(ornament.line or LINE_COLOR) * (1 - paint), alpha


def open_butterfly() -> tuple[np.ndarray, np.ndarray]:
    """The red butterfly sits sideways, and only one half of it can be read. That half is turned upright and joined to its reflection, around a body."""
    drawing = read("klimt-rosebush")
    height, width = drawing.shape[:2]
    head, tail = (np.array(place) * (width, height) for place in BUTTERFLY_BODY)
    size, half = 260, 130
    scale = 62 / np.linalg.norm(tail - head)
    along = (tail - head) / np.linalg.norm(tail - head)
    across = np.array([along[1], -along[0]])
    # Rows of the matrix: right and down in the new picture, for a butterfly that looks up.
    turn = np.stack([across, along]) * scale
    turned = cv2.warpAffine(drawing, np.column_stack([turn, np.array([half, 84]) - turn @ head]), (size, size), flags=cv2.INTER_AREA)
    lab = cv2.cvtColor(cv2.GaussianBlur(turned, (0, 0), 1.0), cv2.COLOR_RGB2LAB).astype(np.float32)
    wing = ((lab[..., 1] > 158) & (lab[..., 0] < 190)).astype(np.uint8)
    wing[:, half:] = 0
    wing = closed(largest_part(cv2.morphologyEx(wing, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))), 9)
    wing[:, half - 8 : half] = wing[:, half - 9 : half - 8]
    colors = turned.astype(np.float32) / 255
    inside, colors = np.maximum(wing, wing[:, ::-1]), np.where(np.arange(size)[None, :, None] < half, colors, colors[:, ::-1])
    body = cv2.ellipse(np.zeros((size, size), np.uint8), (half, 122), (6, 42), 0, 0, 360, 1, -1)
    body = cv2.circle(body, (half, 78), 9, 1, -1)
    colors[body > 0] = (0.20, 0.07, 0.05)
    feelers = np.zeros((size, size), np.uint8)
    for side in (-1, 1):
        curl = [(half + side * (3 + 34 * t - 10 * np.sin(t * 6) * t), 72 - 44 * t + 9 * np.cos(t * 6) * t) for t in np.linspace(0, 1, 24)]
        cv2.polylines(feelers, [np.round(np.array(curl) * 16).astype(np.int32)], False, 1, 4, cv2.LINE_8, 4)
    inside = np.maximum(inside, body).astype(np.float32)
    outside = cv2.distanceTransform((inside < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    paint = cv2.GaussianBlur(inside, (0, 0), 0.8)[..., None]
    colors = colors * paint + LINE_COLOR * (1 - paint)
    feelers = cv2.GaussianBlur(feelers.astype(np.float32), (0, 0), 0.7) * (inside < 0.5)
    colors = colors * (1 - feelers[..., None]) + np.float32(GILDED) * feelers[..., None]
    return colors, np.maximum(np.clip(LINE + 0.5 - outside, 0, 1), feelers)


def painted_stem() -> tuple[np.ndarray, np.ndarray]:
    """One long dab of green, for the flowers that stand alone."""
    random = np.random.default_rng(SEED + 4)
    height, width = 300, 14
    shade = ndimage.gaussian_filter(random.normal(size=(height, width)), (14, 1.2))
    shade = shade / shade.std() * 0.035
    inside = np.zeros((height + 2 * EMPTY_BORDER, width + 2 * EMPTY_BORDER), np.float32)
    inside[EMPTY_BORDER:-EMPTY_BORDER, EMPTY_BORDER:-EMPTY_BORDER] = 1
    colors = np.zeros((*inside.shape, 3), np.float32) + LINE_COLOR
    colors[EMPTY_BORDER:-EMPTY_BORDER, EMPTY_BORDER:-EMPTY_BORDER] = np.array([0.27, 0.42, 0.20]) + shade[..., None]
    return colors, cv2.GaussianBlur(cv2.dilate(inside, np.ones((3, 3), np.uint8)), (0, 0), 0.7)


def build_ornaments() -> None:
    """All ornaments in one picture, with their places in it."""
    cut = {name: cut_out(ornament) for name, ornament in ORNAMENTS.items()}
    cut["stem"] = painted_stem()
    cut["butterflyRed"] = open_butterfly()
    places: dict[str, tuple[int, int]] = {}
    x = y = row = 0
    for name in sorted(cut, key=lambda name: -cut[name][1].shape[0]):
        height, width = cut[name][1].shape
        if x + width > ATLAS_WIDTH:
            x, y, row = 0, y + row, 0
        places[name] = (x, y)
        x, row = x + width, max(row, height)
    total = int(np.ceil((y + row) / 4) * 4)
    colors = np.full((total, ATLAS_WIDTH, 3), LINE_COLOR, np.float32)
    alpha = np.zeros((total, ATLAS_WIDTH), np.float32)
    lines = []
    for name, (left, top) in places.items():
        part, opacity = cut[name]
        height, width = opacity.shape
        colors[top : top + height, left : left + width] = part
        alpha[top : top + height, left : left + width] = opacity
        box = [left / ATLAS_WIDTH, 1 - (top + height) / total, (left + width) / ATLAS_WIDTH, 1 - top / total]
        inner = [width - 2 * EMPTY_BORDER, height - 2 * EMPTY_BORDER]
        lines.append(f'  {name}: {{ box: [{", ".join(f"{value:.5f}" for value in box)}], width: {inner[0]}, height: {inner[1]} }},')
    save("ornaments", colors, alpha)
    order = {name: index for index, name in enumerate(cut)}
    lines.sort(key=lambda line: order[line.split(":")[0].strip()])
    ATLAS_CODE.write_text(
        "/** Written by tools/pipeline/scenes/the_kiss.py. Places of the ornaments in their picture (left, bottom, right, top, from 0 to 1), and their sizes in pixels. */\n"
        f"export const ATLAS_BORDER = {EMPTY_BORDER};\n"
        "export const ATLAS = {\n" + "\n".join(lines) + "\n} as const satisfies Record<string, { box: readonly [number, number, number, number]; width: number; height: number }>;\n"
    )


BUILDERS = {"void": build_void, "meadow": build_meadow, "flowers": build_flowers, "leaf": build_leaf, "ornaments": build_ornaments}


if __name__ == "__main__":
    for name in sys.argv[1:] or BUILDERS:
        BUILDERS[name]()
