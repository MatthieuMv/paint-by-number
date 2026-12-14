"""Scenery of The Kiss: the void and the meadow are grown from the painting itself, the ornaments are cut out of Klimt's working drawings.

    python -m scenes.the_kiss [void | meadow | ornaments | ornament name ...]

The trees are not here: their golden branches are drawn by the game (src/levels/the-kiss). The sources are listed in CREDITS.md.
"""

import sys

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


def quilt(source: np.ndarray, usable: np.ndarray, size: tuple[int, int], piece: int, overlap: int, seed: int, keeps_row: float = 0) -> np.ndarray:
    """
    A picture of this height and width, sewn from pieces of the source that fit their neighbors. Pieces come only from where the source is usable.
    With `keeps_row`, pieces prefer the height they had in the source: 1 means not further than one piece away.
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
            if keeps_row:
                wanted = top / max(result.shape[0] - piece, 1) * (allowed.shape[0] - 1)
                away = np.abs(np.arange(allowed.shape[0]) - wanted)[:, None] / (piece * keeps_row)
                cost = cost + np.maximum(away - 1, 0) * 4000
            cost[allowed == 0] = np.inf
            best = np.partition(cost[allowed > 0].ravel(), 12)[12]
            choices = np.argwhere(cost <= best)
            y, x = choices[random.integers(len(choices))]
            # The same flower twice side by side would show the trick.
            cv2.circle(used, (int(x), int(y)), piece // 2, float(np.median(cost[allowed > 0])) * 2, -1)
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
    save("void", void / 255)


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
    # No piece may lie across the fold: it would look like a mask.
    usable[:, -2:] = 0
    part, usable = np.concatenate([part, part[:, ::-1]], axis=1), np.concatenate([usable, usable[:, ::-1]], axis=1)
    meadow = quilt(part, usable > 0, (MEADOW_SIZE[0], MEADOW_SIZE[1] + MEADOW_SEAM), 170, 60, SEED + 1)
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


BUILDERS = {"void": build_void, "meadow": build_meadow, "flowers": build_flowers, "leaf": build_leaf}


if __name__ == "__main__":
    for name in sys.argv[1:] or BUILDERS:
        BUILDERS[name]()
