"""Scenery of Autumn: the harvest that becomes a giant, cut fruit by fruit out of two other heads painted by Arcimboldo.

    python -m scenes.autumn [head|harvest ...]

Shapes are drawn by hand around each thing, in hundredths of the width and of the height of its painting. Then the border
follows the paint. What a thing hides of another one is painted again from what is around it, so that each can arrive alone.
The sources are listed in CREDITS.md.
"""

import json
import sys
from dataclasses import dataclass, field

import cv2
import numpy as np
from PIL import Image

from build_painting import PIPELINE_FOLDER
from scene_files import save_picture
from scenes.autumn_shapes import PIECES, Piece, Point

Image.MAX_IMAGE_PIXELS = None
# Historical cellar studies stay separate from the shared vineyard artwork.
FOLDER = PIPELINE_FOLDER / "source" / "autumn-cellar"
FOLDER.mkdir(parents=True, exist_ok=True)
SEED = 1573
ATLAS_WIDTH = 2048
GAP = 4
# Lees of wine: the color of every shadow.
SHADOW_COLOR = np.array([20, 8, 10], np.float32)
# The shadow of a piece on its neighbors, in shares of the width of its painting: the light comes from the upper left.
SHADOW_SHIFT = (0.0045, 0.0065)
SHADOW_BLUR = 0.006
SHADOW_STRENGTH = 0.62
MARGIN = 0.022
# How much greener than gray the brown ground can be, and the size of a leaf, in pixels.
GREENEST_GROUND = 11
SMALLEST_LEAF = 500


def calm_turquoise(rgb: np.ndarray) -> np.ndarray:
    """The yellow of some leaves has faded, or was lost, and left turquoise stains. Gives these leaves their green again."""
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    stained = cv2.GaussianBlur(np.clip((green - red - 14) / 26, 0, 1), (0, 0), 1.5)
    healthy = np.dstack([np.maximum(red, green * 0.74), green * 0.94, np.minimum(blue, green * 0.5)])
    return rgb * (1 - stained[..., None]) + healthy * stained[..., None]


@dataclass
class Source:
    file: str
    # Width used for the cuts, in pixels.
    width: int
    # Gray of the varnish over the darkest paint, taken away so that the blacks are the ones of the scene.
    veil: tuple[float, float, float]
    gain: tuple[float, float, float]
    picture: np.ndarray = field(init=False)

    def load(self) -> None:
        image = Image.open(PIPELINE_FOLDER / "source" / self.file).convert("RGB")
        image = image.resize((self.width, round(self.width * image.height / image.width)), Image.LANCZOS)
        raw = np.asarray(image).astype(np.float32)
        veil, gain = np.array(self.veil, np.float32), np.array(self.gain, np.float32)
        self.picture = calm_turquoise(np.clip((raw - veil) * 255 / (255 - veil) * gain, 0, 255))


SOURCES = {
    "vertumnus": Source("arcimboldo-vertumnus.jpg", 1800, (24, 23, 25), (1.06, 1.0, 0.9)),
    "seasons": Source("arcimboldo-four-seasons.jpg", 2200, (18, 14, 22), (1.08, 1.02, 0.94)),
}


def smooth_outline(shape: list[Point], width: int, height: int) -> np.ndarray:
    """A round curve through the points: fruits have no corners. A point given twice keeps its corner."""
    points = np.array(shape, np.float32) * [width / 100, height / 100]
    count = len(points)
    curve = []
    for index in range(count):
        before, start, end, after = (points[(index + shift) % count] for shift in (-1, 0, 1, 2))
        for step in np.linspace(0, 1, 8, endpoint=False):
            curve.append(0.5 * (2 * start + (end - before) * step + (2 * before - 5 * start + 4 * end - after) * step**2 + (3 * start - before - 3 * end + after) * step**3))
    return np.array(curve, np.float32)


def fill(outline: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    mask = np.zeros(size, np.uint8)
    cv2.fillPoly(mask, [np.round(outline * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return mask


def follow_paint(picture: np.ndarray, drawn: np.ndarray, search: int) -> np.ndarray:
    """Moves the drawn border, by a few pixels at most, to the one that the paint shows."""
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * search + 1, 2 * search + 1))
    labels = np.where(drawn > 127, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    labels[cv2.erode(drawn, kernel) > 127] = cv2.GC_FGD
    labels[cv2.dilate(drawn, kernel) < 128] = cv2.GC_BGD
    cv2.setRNGSeed(SEED)
    cv2.grabCut(np.clip(picture, 0, 255).astype(np.uint8), labels, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    mask = np.where((labels == cv2.GC_FGD) | (labels == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    # Rounds what the grain of the canvas has torn.
    smooth = cv2.GaussianBlur(mask, (0, 0), 2.6)
    return np.clip((smooth.astype(np.float32) - 127) * 2.2 + 127, 0, 255).astype(np.uint8)


def keep_bright(picture: np.ndarray, drawn: np.ndarray, darkest: float, lightest: float) -> np.ndarray:
    """Straw on a dark ground: every hair that catches the light is kept."""
    light = picture @ np.array([0.5, 0.42, 0.08], np.float32)
    light = np.maximum(light, cv2.GaussianBlur(light, (0, 0), 2.2) * 0.96)
    share = np.clip((light - darkest) / (lightest - darkest), 0, 1)
    return (drawn * share * share * (3 - 2 * share)).astype(np.uint8)


def keep_green(picture: np.ndarray, drawn: np.ndarray) -> np.ndarray:
    green = cv2.GaussianBlur(picture[..., 1] - (picture[..., 0] + picture[..., 2]) / 2, (0, 0), 1.2)
    leaves = cv2.morphologyEx((green > GREENEST_GROUND).astype(np.uint8) * drawn, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    leaves = cv2.morphologyEx(leaves, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    count, parts, sizes, _ = cv2.connectedComponentsWithStats((leaves > 127).astype(np.uint8))
    for part in range(1, count):
        if sizes[part, cv2.CC_STAT_AREA] < SMALLEST_LEAF:
            leaves[parts == part] = 0
    return cv2.GaussianBlur(leaves, (0, 0), 1)


def dye(rgb: np.ndarray, colors: list[tuple[int, int, int]]) -> np.ndarray:
    light = np.clip(rgb @ np.array([0.4, 0.5, 0.1], np.float32) / 255, 0, 1)
    stops = [0.08, 0.5, 0.86]
    return np.dstack([np.interp(light, stops, [color[channel] for color in colors]) for channel in range(3)]).astype(np.float32)


def repaint(picture: np.ndarray, hidden: np.ndarray, generator: np.random.Generator) -> np.ndarray:
    """Fills what another piece hides with the colors around, then gives it the grain of the canvas again."""
    small = 0.5
    size = (max(round(picture.shape[1] * small), 1), max(round(picture.shape[0] * small), 1))
    reduced = cv2.resize(np.clip(picture, 0, 255).astype(np.uint8), size, interpolation=cv2.INTER_AREA)
    filled = cv2.inpaint(reduced, (cv2.resize(hidden, size) > 8).astype(np.uint8), 7, cv2.INPAINT_TELEA)
    filled = cv2.resize(filled, (picture.shape[1], picture.shape[0]), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    grain = cv2.GaussianBlur(generator.normal(0, 1, picture.shape[:2]).astype(np.float32), (0, 0), 1.1)
    filled = cv2.GaussianBlur(filled, (0, 0), 4) * (1 + 0.16 * grain[..., None])
    share = cv2.GaussianBlur(hidden, (0, 0), 2)[..., None].astype(np.float32) / 255
    return picture * (1 - share) + filled * share


# Turns in degrees, then the share of the distance to the middle: the outer end of a rib looks like its inner part, wider.
RIB_TURNS = [(turn, stretch) for turn in (0, 33, -33, 66, -66, 99, -99, 132, -132, 165) for stretch in (1, 0.8, 0.64, 0.5)]


def turn_ribs(rgb: np.ndarray, own: np.ndarray, visible: np.ndarray, middle: tuple[float, float]) -> np.ndarray:
    """Paints hidden ribs with the marks of the visible ones. The light stays where it is: only the marks turn."""
    size = (rgb.shape[1], rgb.shape[0])
    seen = cv2.erode(visible, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype(np.float32) / 255
    light = cv2.GaussianBlur(own * seen[..., None], (0, 0), 22) / np.maximum(cv2.GaussianBlur(seen, (0, 0), 22), 1e-3)[..., None]
    marks = np.clip(own / np.maximum(light, 4), 0.35, 2.2)
    missing, painted = 1 - seen, np.ones_like(rgb)
    for turn, stretch in RIB_TURNS:
        move = cv2.getRotationMatrix2D(middle, turn, 1 / stretch)
        there = cv2.warpAffine(seen, move, size, flags=cv2.INTER_LINEAR)
        share = (cv2.GaussianBlur((there > 0.98).astype(np.float32), (0, 0), 3) * 2 - 1).clip(0, 1) * missing
        painted = painted * (1 - share[..., None]) + cv2.warpAffine(marks, move, size, flags=cv2.INTER_LINEAR) * share[..., None]
        missing = missing * (1 - share)
    base = cv2.GaussianBlur(rgb, (0, 0), 9)
    unseen = cv2.GaussianBlur(1 - seen, (0, 0), 2)[..., None]
    return rgb * (1 - unseen) + base * painted * unseen


def shade_below(rgb: np.ndarray, alpha: np.ndarray, start: int) -> np.ndarray:
    above = (alpha > 200) & (np.arange(len(rgb))[:, None] < start)
    foot = np.where(alpha > 200)[0].max()
    share = np.clip((np.arange(len(rgb)) - start) / (foot - start), 0, 1)[:, None, None]
    # The ribs go on in the shade, down to the foot.
    light = rgb.mean(2, keepdims=True)
    marks = (light / np.maximum(cv2.GaussianBlur(light, (0, 0), 25)[..., None], 4)).clip(0.45, 1.7)
    shaded = np.median(rgb[above], axis=0) * (0.72 - 0.5 * share) * marks
    blend = np.clip(share * 5, 0, 1)
    return rgb * (1 - blend) + shaded * blend


def fray(alpha: np.ndarray, share: float, generator: np.random.Generator) -> np.ndarray:
    """Straws of different lengths at the foot of a sheaf."""
    rows = np.where(alpha.max(1) > 8)[0]
    depth = (rows.max() - rows.min()) * share
    lengths = cv2.GaussianBlur(generator.uniform(0, 1, (1, alpha.shape[1])).astype(np.float32), (0, 0), 1.6)
    lengths = (lengths - lengths.min()) / (lengths.max() - lengths.min())
    ends = rows.max() - depth * lengths
    return (alpha * np.clip((ends - np.arange(len(alpha))[:, None]) / 6, 0, 1)).astype(np.uint8)


def paint_stalk(rgb: np.ndarray, alpha: np.ndarray, points: np.ndarray, width: float) -> tuple[np.ndarray, np.ndarray]:
    """Thicker at its end, dark on the right, with the light of the upper left."""
    for color, size, shift in (((58, 62, 26), 1.0, 0.0), ((112, 112, 50), 0.6, -0.16), ((164, 158, 88), 0.2, -0.28)):
        layer = np.zeros(alpha.shape, np.uint8)
        outline = cv2.polylines(layer, [np.round((points + shift * width) * 16).astype(np.int32)], False, 255, max(round(size * width), 1), cv2.LINE_AA, 4)
        stalk = cv2.GaussianBlur(outline, (0, 0), 0.7)[..., None].astype(np.float32) / 255
        rgb = rgb * (1 - stalk) + np.array(color, np.float32) * stalk
        alpha = np.maximum(alpha, (stalk[..., 0] * 255).astype(np.uint8))
    return rgb, alpha


def spread_colors(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Continues the colors outside the piece, or its small copies would get a dark border."""
    weight = (alpha > 200).astype(np.float32)
    total, amount = rgb * weight[..., None] * 1e-6, weight * 1e-6
    for blur in (2, 5, 12, 30):
        total += cv2.GaussianBlur(rgb * weight[..., None], (0, 0), blur) * 10.0 ** -(blur / 6)
        amount += cv2.GaussianBlur(weight, (0, 0), blur) * 10.0 ** -(blur / 6)
    outside = total / np.maximum(amount, 1e-9)[..., None]
    inside = np.clip((alpha.astype(np.float32) - 160) / 80, 0, 1)[..., None]
    return rgb * inside + outside * (1 - inside)


@dataclass
class Cut:
    name: str
    rgba: np.ndarray
    # Place in the painting it comes from, in shares of its width.
    box: tuple[float, float, float, float]


def mask_of(piece: Piece, box: tuple[int, int, int, int]) -> np.ndarray:
    source = SOURCES[piece.source]
    left, top, right, bottom = box
    height, width = source.picture.shape[:2]
    area = source.picture[top:bottom, left:right]
    mask = np.zeros(area.shape[:2], np.uint8)
    for shape in [piece.shape, *piece.more]:
        outline = smooth_outline(shape, width, height) - [left, top]
        drawn = fill(outline, area.shape[:2])
        if piece.border == "paint":
            drawn = follow_paint(area, drawn, max(round(piece.search * width), 1))
        elif piece.border == "bright":
            drawn = keep_bright(area, cv2.GaussianBlur(drawn, (0, 0), 2), *piece.light)
        elif piece.border == "green":
            drawn = keep_green(area, drawn)
        mask = np.maximum(mask, drawn)
    return mask


def cut_out(piece: Piece, pieces: dict[str, Piece]) -> Cut:
    source = SOURCES[piece.source]
    height, width = source.picture.shape[:2]
    points = np.array([point for shape in [piece.shape, *piece.more, piece.stalk] for point in shape]) * [width / 100, height / 100]
    margin = round(MARGIN * width)
    left, top = np.maximum(np.floor(points.min(0)).astype(int) - margin, 0)
    right, bottom = np.minimum(np.ceil(points.max(0)).astype(int) + margin, [width, height])
    box = (left, top, right, bottom)
    generator = np.random.default_rng(SEED)
    rgb = source.picture[top:bottom, left:right].copy()
    alpha = mask_of(piece, box)

    hidden = np.zeros(alpha.shape, np.uint8)
    for name in piece.hidden_by:
        hidden = np.maximum(hidden, mask_of(pieces[name], box))
    for shape in piece.repainted:
        hidden = np.maximum(hidden, fill(smooth_outline(shape, width, height) - [left, top], alpha.shape))
    if hidden.any():
        wide = cv2.dilate(hidden, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        # Colors come from the piece only, never from what is beside it.
        own = spread_colors(rgb, np.where(wide > 8, 0, alpha))
        rgb = repaint(own, wide, generator)
        if piece.ribs_around:
            middle = (piece.ribs_around[0] * width / 100 - left, piece.ribs_around[1] * height / 100 - top)
            rgb = turn_ribs(rgb, own, np.where(wide > 8, 0, alpha).astype(np.uint8), middle)
    if piece.shade_from:
        rgb = shade_below(rgb, alpha, round(piece.shade_from * height / 100) - top)
    if piece.frayed:
        alpha = fray(alpha, piece.frayed, generator)
    rgb = spread_colors(rgb, alpha)
    if piece.stalk:
        stalk = np.array(piece.stalk) * [width / 100, height / 100] - [left, top]
        rgb, alpha = paint_stalk(rgb, alpha, stalk, 0.0085 * width)
    rgb = 255 * (np.clip(rgb, 0, 255) / 255) ** (1 / piece.gamma) * np.array(piece.tint, np.float32)
    gray = rgb.mean(2, keepdims=True)
    rgb = gray + (rgb - gray) * piece.saturation
    if piece.dye:
        rgb = dye(rgb, piece.dye)
    for x, y, radius in piece.glints:
        center = (round((x * width / 100 - left) * 16), round((y * height / 100 - top) * 16))
        glint = cv2.circle(np.zeros(alpha.shape, np.uint8), center, round(radius * width / 100 * 16), 255, -1, cv2.LINE_AA, 4)
        share = cv2.GaussianBlur(glint, (0, 0), radius * width / 300)[..., None].astype(np.float32) / 255
        rgb = rgb * (1 - share) + np.array([255, 248, 230], np.float32) * share
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.8).astype(np.float32) / 255

    pad = margin
    rgb = cv2.copyMakeBorder(rgb, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    alpha = cv2.copyMakeBorder(alpha, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
    move = np.array([[1, 0, SHADOW_SHIFT[0] * width], [0, 1, SHADOW_SHIFT[1] * width]], np.float32)
    shadow = cv2.GaussianBlur(cv2.warpAffine(alpha, move, (alpha.shape[1], alpha.shape[0])), (0, 0), SHADOW_BLUR * width) * SHADOW_STRENGTH * piece.shadow
    total = alpha + shadow * (1 - alpha)
    mixed = (rgb * alpha[..., None] + SHADOW_COLOR * (shadow * (1 - alpha))[..., None]) / np.maximum(total, 1e-4)[..., None]
    mixed = np.where(total[..., None] > 0.004, mixed, SHADOW_COLOR)

    rows, columns = np.where(total > 0.012)
    crop = (columns.min(), rows.min(), columns.max() + 1, rows.max() + 1)
    picture = np.dstack([mixed, total * 255])[crop[1] : crop[3], crop[0] : crop[2]]
    place = ((left - pad + crop[0]) / width, (top - pad + crop[1]) / width, (crop[2] - crop[0]) / width, (crop[3] - crop[1]) / width)
    if piece.size != 1:
        picture = cv2.resize(picture, None, fx=piece.size, fy=piece.size, interpolation=cv2.INTER_AREA)
    return Cut(piece.name, np.clip(picture, 0, 255).astype(np.uint8), place)


def pack(cuts: list[Cut], name: str) -> dict[str, dict[str, object]]:
    """Puts the pieces side by side on one picture: one texture for the whole giant."""
    places, x, y, row = {}, GAP, GAP, 0
    ordered = sorted(cuts, key=lambda cut: -cut.rgba.shape[0])
    for cut in ordered:
        height, width = cut.rgba.shape[:2]
        if x + width + GAP > ATLAS_WIDTH:
            x, y, row = GAP, y + row + GAP, 0
        places[cut.name] = (x, y)
        x += width + GAP
        row = max(row, height)
    atlas_height = y + row + GAP
    atlas_height += -atlas_height % 4
    atlas = np.zeros((atlas_height, ATLAS_WIDTH, 4), np.uint8)
    atlas[..., :3] = SHADOW_COLOR.astype(np.uint8)
    data = {}
    for cut in ordered:
        x, y = places[cut.name]
        height, width = cut.rgba.shape[:2]
        atlas[y : y + height, x : x + width] = cut.rgba
        data[cut.name] = {
            "atlas": name,
            "cell": [round(value, 5) for value in (x / ATLAS_WIDTH, 1 - (y + height) / atlas_height, width / ATLAS_WIDTH, height / atlas_height)],
            "box": [round(value, 5) for value in cut.box],
        }
    print(name, "atlas", ATLAS_WIDTH, "x", atlas_height)
    assert atlas_height <= ATLAS_WIDTH, "too high for one texture"
    save_picture(FOLDER / f"{name}.webp", atlas[..., :3], atlas[..., 3])
    return data


def main() -> None:
    for source in SOURCES.values():
        source.load()
    pieces = {piece.name: piece for piece in PIECES}
    wanted = sys.argv[1:] or list(dict.fromkeys(piece.atlas for piece in PIECES))
    index = FOLDER / "pieces.json"
    data = json.loads(index.read_text()) if index.exists() else {}
    data = {name: cut for name, cut in data.items() if name in pieces and cut["atlas"] not in wanted}
    for atlas in wanted:
        data |= pack([cut_out(piece, pieces) for piece in PIECES if piece.atlas == atlas], atlas)
    index.write_text(json.dumps(data, indent=1))


if __name__ == "__main__":
    main()
