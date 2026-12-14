"""Scenery of Girl with a Pearl Earring: things cut out of Vermeer's own interiors, and the town of his View of Delft.

    python -m scenes.girl_with_a_pearl_earring [name ...]

All his windows are on the left, so things taken from several paintings share one light. The sources are listed in CREDITS.md.
Shapes are drawn by hand around each thing, from 0 to 1 across its painting, then the border follows the paint.
"""

import sys
from dataclasses import dataclass, field

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

from build_painting import PIPELINE_FOLDER
from scene_files import save_picture, scene_folder

Image.MAX_IMAGE_PIXELS = None
FOLDER = scene_folder("girl-with-a-pearl-earring")
SEED = 1665
# Empty border around a thing, as a share of its width: it arrives out of focus, and blur needs room.
MARGIN = 0.07
PAINTED = 0.03
Point = tuple[float, float]


@dataclass
class Thing:
    """Something cut out of a painting."""

    source: str
    shape: list[Point]
    # Width of the picture, in pixels.
    width: int
    # How far from the drawn shape the border may be, as a share of the width of the thing. 0 keeps the drawn shape.
    search: float = 0.02
    # Softness of the border, in pixels of the final picture: nothing has a hard edge in these paintings.
    softness: float = 1.3
    # Each painting was photographed under its own light, and darkened with its own varnish.
    brightness: float = 1.0
    gamma: float = 1.0
    saturation: float = 1.0
    # White marks to fill with what is around them: a stream of milk, a hand.
    erased: list[list[Point]] = field(default_factory=list)
    is_mirrored: bool = False
    # Shadow on the carpet, under the thing and to its right.
    shadow: float = 0


THINGS = {
    "bread": Thing("milkmaid", [(.063, .685), (.075, .66), (.09, .64), (.10, .632), (.12, .643), (.145, .655), (.155, .648), (.185, .642), (.21, .643), (.225, .637), (.25, .634), (.27, .638), (.282, .65), (.295, .66), (.315, .664), (.327, .67), (.325, .69), (.315, .705), (.318, .72), (.30, .745), (.27, .765), (.22, .775), (.15, .772), (.11, .76), (.085, .735), (.08, .705), (.07, .70)], 760, shadow=0.75),
    "jug": Thing("milkmaid", [(.180, .561), (.192, .561), (.20, .570), (.235, .570), (.243, .578), (.244, .600), (.258, .615), (.268, .630), (.270, .655), (.162, .655), (.160, .63), (.162, .605), (.170, .592), (.180, .585)], 420),
    "pot": Thing("milkmaid", [(.267, .628), (.272, .612), (.285, .606), (.32, .602), (.38, .603), (.41, .606), (.42, .600), (.43, .603), (.438, .615), (.435, .63), (.425, .64), (.42, .672), (.38, .680), (.33, .675), (.30, .668), (.285, .655), (.272, .645)], 620, erased=[[(.3345, .598), (.3425, .598), (.3425, .6235), (.3345, .6235)]]),
    "rolls": Thing("milkmaid", [(.318, .70), (.325, .68), (.335, .67), (.355, .672), (.37, .663), (.385, .658), (.395, .662), (.412, .655), (.415, .643), (.428, .640), (.445, .652), (.462, .647), (.472, .650), (.473, .668), (.49, .672), (.505, .680), (.508, .690), (.50, .704), (.48, .706), (.455, .715), (.42, .723), (.385, .718), (.345, .718), (.322, .718)], 620, shadow=0.75),
    "cloth": Thing("milkmaid", [(.315, .735), (.335, .721), (.35, .717), (.40, .722), (.43, .724), (.437, .732), (.445, .75), (.455, .78), (.465, .80), (.48, .82), (.478, .86), (.475, .90), (.478, .95), (.48, .985), (.345, .985), (.338, .92), (.332, .86), (.325, .80), (.315, .78)], 520, gamma=0.9),
    "pitcher": Thing("water-pitcher", [(.473, .714), (.49, .7095), (.53, .7068), (.604, .7075), (.606, .69), (.606, .64), (.602, .622), (.592, .60), (.600, .5985), (.613, .603), (.625, .611), (.66, .613), (.668, .606), (.680, .602), (.684, .610), (.687, .618), (.686, .64), (.685, .70), (.687, .711), (.73, .711), (.775, .718), (.802, .7245), (.79, .731), (.765, .736), (.755, .758), (.74, .768), (.68, .774), (.60, .773), (.54, .764), (.515, .752), (.505, .732), (.48, .721)], 760, gamma=0.8, brightness=1.38, saturation=0.85, shadow=0.75),
    "box": Thing("water-pitcher", [(.8005, .72), (.803, .716), (.812, .709), (.85, .7095), (.895, .711), (.898, .704), (.91, .7015), (.926, .703), (.935, .711), (.95, .714), (.958, .716), (.958, .787), (.93, .787), (.87, .783), (.80, .779)], 420, gamma=0.9, brightness=1.6, saturation=1.15, shadow=0.75),
    "fruit": Thing("maid-asleep", [(.018, .665), (.028, .645), (.05, .632), (.085, .626), (.13, .624), (.18, .6245), (.22, .632), (.25, .645), (.268, .658), (.30, .665), (.33, .678), (.352, .70), (.357, .72), (.34, .745), (.31, .765), (.28, .79), (.25, .81), (.228, .82), (.21, .805), (.19, .808), (.14, .812), (.10, .818), (.05, .815), (.03, .79), (.013, .755), (.016, .725), (.032, .712), (.022, .69)], 760, gamma=0.75, brightness=1.15, search=0.01, softness=3, shadow=0.75),
    "curtain": Thing("allegory-of-faith", [(.40, .012), (.387, .10), (.372, .2), (.347, .3), (.312, .42), (.283, .5), (.252, .58), (.217, .68), (.19, .75), (.185, .775), (.014, .775), (.014, .015)], 860, gamma=0.72, brightness=1.1, search=0.0, softness=3, is_mirrored=True),
    "window": Thing("water-pitcher", [(.0215, .0645), (.135, .0965), (.135, .645), (.0215, .663)], 360, erased=[[(.088, .375), (.112, .375), (.112, .435), (.088, .435)]], gamma=0.75, brightness=1.1, search=0.0),
}


def read(source: str) -> np.ndarray:
    return np.asarray(Image.open(PIPELINE_FOLDER / "source" / f"vermeer-{source}.jpg").convert("RGB"))


def noise(shape: tuple[int, int], sigma: tuple[float, float], seed: int) -> np.ndarray:
    """Soft noise around 0, with a spread of 1, that repeats by itself in both directions."""
    field_ = ndimage.gaussian_filter(np.random.default_rng(SEED + seed).normal(size=shape), sigma, mode="wrap")
    return field_ / field_.std()


def heal_cracks(image: np.ndarray, reach: int = 7) -> np.ndarray:
    """The age of the paint: thin pale lines. The round points of light that Vermeer painted are wider, and stay."""
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    thin = cv2.morphologyEx(gray, cv2.MORPH_TOPHAT, np.ones((reach, reach), np.uint8))
    return cv2.inpaint(image, cv2.dilate((thin > 26).astype(np.uint8), np.ones((3, 3), np.uint8)), 4, cv2.INPAINT_TELEA)


def graded(rgb: np.ndarray, thing: Thing) -> np.ndarray:
    light = (rgb.astype(np.float32) / 255) ** thing.gamma * thing.brightness
    gray = light.mean(axis=-1, keepdims=True)
    return np.clip(gray + (light - gray) * thing.saturation, 0, 1)


def polygon(shape: list[Point], size: tuple[int, int], offset: Point = (0, 0)) -> np.ndarray:
    """Filled shape in a picture of this height and width. Coordinates are in pixels."""
    mask = np.zeros(size, np.uint8)
    cv2.fillPoly(mask, [np.array([[(x - offset[0]) * 16, (y - offset[1]) * 16] for x, y in shape], np.int32)], 1, cv2.LINE_AA, 4)
    return mask


def cut_out(thing: Thing) -> tuple[np.ndarray, np.ndarray]:
    """Colors and transparency of a thing, with an empty margin around it."""
    painting = read(thing.source)
    height, width = painting.shape[:2]
    shape = [(x * width, y * height) for x, y in thing.shape]
    left, top = (min(point[axis] for point in shape) for axis in (0, 1))
    right, bottom = (max(point[axis] for point in shape) for axis in (0, 1))
    margin = MARGIN * (right - left)
    box = [round(value) for value in (left - margin, top - margin, right + margin, bottom + margin)]
    columns = np.clip(np.arange(box[0], box[2]), 0, width - 1)
    rows = np.clip(np.arange(box[1], box[3]), 0, height - 1)
    crop = heal_cracks(painting[rows][:, columns])
    for erased in thing.erased:
        hole = polygon([(x * width, y * height) for x, y in erased], crop.shape[:2], (box[0], box[1]))
        crop = cv2.inpaint(crop, cv2.dilate(hole, np.ones((3, 3), np.uint8)), 6, cv2.INPAINT_TELEA)
    size = (thing.width, round(crop.shape[0] * thing.width / crop.shape[1]))
    scale = thing.width / crop.shape[1]
    small = cv2.resize(crop, size, interpolation=cv2.INTER_AREA)
    inside = polygon([((x - box[0]) * scale, (y - box[1]) * scale) for x, y in shape], (size[1], size[0]))
    reach = round(thing.search * thing.width)
    if reach:
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * reach + 1,) * 2)
        certain, possible = cv2.erode(inside, kernel), cv2.dilate(inside, kernel)
        guess = np.where(certain, cv2.GC_FGD, np.where(possible, np.where(inside, cv2.GC_PR_FGD, cv2.GC_PR_BGD), cv2.GC_BGD)).astype(np.uint8)
        cv2.grabCut(small, guess, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
        inside = np.isin(guess, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
        parts, labels, statistics, _ = cv2.connectedComponentsWithStats(inside)
        if parts > 2:
            inside = (labels == 1 + np.argmax(statistics[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    # Soft inside the shape only, so the background of the painting never shows as a halo.
    core = cv2.erode(inside, np.ones((3, 3), np.uint8)).astype(np.float32)
    alpha = np.clip(cv2.GaussianBlur(core, (0, 0), thing.softness) * 1.6 - 0.5, 0, 1)
    return spread_colors(graded(small, thing), alpha), alpha


def with_shadow(colors: np.ndarray, alpha: np.ndarray, strength: float) -> tuple[np.ndarray, np.ndarray]:
    height, width = alpha.shape
    foot = np.nonzero(alpha.max(axis=1) > 0.5)[0].max()
    base = alpha * smooth(foot - 0.22 * width, foot - 0.05 * width, np.arange(height)[:, None])
    moved = cv2.warpAffine(base.astype(np.float32), np.float32([[1, 0, 0.022 * width], [0, 1, 0.008 * width]]), (width, height))
    shadow = np.clip(cv2.GaussianBlur(moved, (0, 0), 0.016 * width) * 1.15, 0, 1) * strength
    total = alpha + (1 - alpha) * shadow
    mixed = colors * alpha[..., None] + np.array([0.05, 0.03, 0.04]) * (total - alpha)[..., None]
    return np.where(total[..., None] > 0.02, mixed / np.maximum(total, 0.02)[..., None], colors), total


def spread_colors(colors: np.ndarray, alpha: np.ndarray, sure: float = 0.9) -> np.ndarray:
    """
    Continues the colors of a thing beyond its border, where a smaller copy of the picture would mix in the old background.
    Colors are trusted where the thing is at least this opaque: less for one that was painted here, with its own shadow.
    """
    solid = (alpha > sure).astype(np.float32)
    average = (colors * solid[..., None]).sum(axis=(0, 1)) / solid.sum()
    result = np.where(solid[..., None] > 0, colors, average)
    known = solid.copy()
    for sigma in (2, 6, 20, 60):
        weight = cv2.GaussianBlur(solid, (0, 0), sigma)
        blurred = cv2.GaussianBlur(colors * solid[..., None], (0, 0), sigma) / np.maximum(weight, 1e-4)[..., None]
        new = (known == 0) & (weight > 0.002)
        result[new], known[new] = blurred[new], 1
    return np.where(alpha[..., None] > sure, colors, result)


def save(name: str, colors: np.ndarray, alpha: np.ndarray | None = None) -> None:
    bytes_ = (np.clip(colors, 0, 1) * 255).round().astype(np.uint8)
    save_picture(FOLDER / f"{name}.webp", bytes_, None if alpha is None else (np.clip(alpha, 0, 1) * 255).round().astype(np.uint8))


def build_thing(name: str) -> None:
    colors, alpha = cut_out(THINGS[name])
    if THINGS[name].shadow:
        colors, alpha = with_shadow(colors, alpha, THINGS[name].shadow)
    if name == "cloth":
        # It hangs into the dark below the table.
        rows = np.linspace(0, 1, len(alpha))[:, None]
        alpha = alpha * smooth(0.93, 0.5, rows)
    if THINGS[name].is_mirrored:
        colors, alpha = colors[:, ::-1], alpha[:, ::-1]
    save(name, colors, alpha)


def crop(source: str, box: tuple[float, float, float, float], width: int, has_cracks: bool = True) -> np.ndarray:
    """Part of a painting, from 0 to 1 across it, without its cracks."""
    painting = read(source)
    height, full = painting.shape[:2]
    left, top, right, bottom = box
    part = painting[round(top * height) : round(bottom * height), round(left * full) : round(right * full)]
    if has_cracks:
        part = heal_cracks(part)
    return cv2.resize(part, (width, round(part.shape[0] * width / part.shape[1])), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def smooth(start: float, end: float, value: np.ndarray) -> np.ndarray:
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


# The town starts at this height of the View of Delft. Above it there is only sky.
TOWN_TOP = 0.5
TOWN_WIDTH = 2048
# The line between the water and the near bank, from left to right.
BANK = [(0, 0.879), (0.1, 0.883), (0.2, 0.889), (0.3, 0.897), (0.4, 0.905), (0.5, 0.918), (0.6, 0.935), (0.7, 0.957), (0.8, 0.995), (0.83, 1.02), (1.01, 1.05)]
QUAY = 0.752
BARGE = [(0.0, 0.858), (0.004, 0.8515), (0.011, 0.8488), (0.034, 0.8485), (0.036, 0.838), (0.042, 0.834), (0.05, 0.836), (0.054, 0.848), (0.065, 0.848), (0.067, 0.838), (0.072, 0.834), (0.078, 0.839), (0.08, 0.843), (0.085, 0.833), (0.09, 0.829), (0.096, 0.834), (0.099, 0.840), (0.104, 0.842), (0.107, 0.8475), (0.135, 0.8465), (0.142, 0.853), (0.17, 0.851), (0.193, 0.844), (0.2, 0.8445), (0.1985, 0.886), (0.17, 0.883), (0.135, 0.8765), (0.107, 0.879), (0.1, 0.883), (0.093, 0.884), (0.079, 0.889), (0.071, 0.889), (0.066, 0.878), (0.053, 0.879), (0.041, 0.879), (0.039, 0.8725), (0.008, 0.873), (0.0, 0.869)]  # prettier-ignore
WOMEN = [(0.2685, 0.879), (0.271, 0.872), (0.273, 0.858), (0.279, 0.851), (0.285, 0.855), (0.288, 0.868), (0.292, 0.88), (0.2945, 0.87), (0.297, 0.86), (0.302, 0.851), (0.308, 0.853), (0.312, 0.875), (0.3135, 0.912), (0.303, 0.916), (0.295, 0.912), (0.289, 0.914), (0.278, 0.916), (0.272, 0.91)]


def build_town() -> None:
    """The View of Delft without its sky, and without the barge and the two women, who arrive by themselves."""
    whole = crop("view-of-delft", (0, TOWN_TOP, 1, 1), TOWN_WIDTH, has_cracks=False)
    height, width = whole.shape[:2]

    def pixels(shape: list[Point]) -> list[Point]:
        return [(x * width, (y - TOWN_TOP) / (1 - TOWN_TOP) * height) for x, y in shape]

    for name, shape, wide in (("barge", BARGE, 512), ("women", WOMEN, 160)):
        build_thing_of_town(name, shape, wide)
    rows = np.linspace(TOWN_TOP, 1, height)[:, None]
    columns = np.linspace(0, 1, width)
    bank = np.interp(columns, *zip(*BANK))
    below = smooth(-0.002, 0.002, rows - bank)
    # What the barge and the women hid: the dark reflections on the left, the pale water, then sand.
    hidden = cv2.dilate(np.maximum(polygon(pixels(BARGE), (height, width)), polygon(pixels(WOMEN), (height, width))), np.ones((13, 13), np.uint8))
    hidden = np.maximum(hidden, polygon(pixels([(0.197, 0.845), (0.238, 0.858), (0.238, 0.915), (0.197, 0.915)]), (height, width)))
    top, bottom = (round((y - TOWN_TOP) / (1 - TOWN_TOP) * height) for y in (0.79, 0.83))
    strip = whole[top:bottom, : round(0.35 * width)]
    water = np.concatenate([strip, strip[::-1]] * 4)[: height - top, :]
    sand_top = round((0.925 - TOWN_TOP) / (1 - TOWN_TOP) * height)
    sand = np.concatenate([whole[sand_top : sand_top + 60], whole[sand_top : sand_top + 60][::-1]] * 4)[: height - top, : water.shape[1]]
    share = smooth(0.19, 0.25, columns[: water.shape[1]])[None, :, None]
    filled = whole.copy()
    beside = whole[top:, round(0.13 * width) : round(0.13 * width) + water.shape[1]]
    water = water * (1 - share) + beside * share
    filled[top:, : water.shape[1]] = water * (1 - below[top:, : water.shape[1], None]) + sand * below[top:, : water.shape[1], None]
    soft = cv2.GaussianBlur(hidden.astype(np.float32), (0, 0), 3)[..., None]
    town = whole * (1 - soft) + filled * soft

    # Sky is pale and joined to the top edge. The spires are darker than it.
    bytes_ = (town * 255).astype(np.uint8)
    blurred = cv2.bilateralFilter(bytes_, 9, 30, 5)
    luminance = cv2.cvtColor(blurred, cv2.COLOR_RGB2GRAY)
    spread = blurred.max(axis=-1).astype(int) - blurred.min(axis=-1)
    likely = ((luminance > 165) & (spread < 45) & (rows < 0.66)).astype(np.uint8)
    _, labels = cv2.connectedComponents(likely, connectivity=4)
    sky = np.isin(labels, np.unique(labels[0][likely[0] > 0])).astype(np.uint8)
    sky = cv2.morphologyEx(sky, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    alpha = np.clip(cv2.GaussianBlur(1.0 - sky, (0, 0), 1.0) * 1.5 - 0.45, 0, 1).astype(np.float32)
    save("town", spread_colors(town, alpha), alpha)

    water_mask = smooth(QUAY - 0.006, QUAY + 0.012, np.broadcast_to(rows, (height, width))) * (1 - below)
    # The sun falls on the roofs behind the wall, on the New Church, and on the bank.
    red, green, blue = np.moveaxis(cv2.GaussianBlur(town, (0, 0), 2), -1, 0)
    warm = smooth(0.1, 0.32, (red + green) / 2 - blue + 0.35 * (red - 0.45)) * smooth(0.35, 0.65, red)
    right = smooth(0.47, 0.56, np.broadcast_to(columns, (height, width)))
    sun = cv2.GaussianBlur((warm * (0.25 + 0.75 * right) * (rows < QUAY) + 0.5 * below).astype(np.float32), (0, 0), 2)
    masks = np.dstack([water_mask, sun, below])
    save("town-light", cv2.resize(masks.astype(np.float32), (TOWN_WIDTH // 2, height // 2), interpolation=cv2.INTER_AREA))


def build_thing_of_town(name: str, shape: list[Point], width: int) -> None:
    colors, alpha = cut_out(Thing("view-of-delft", shape, width, search=0.03 if name == "women" else 0, softness=1.2))
    save(name, colors, alpha)


def build_sky() -> None:
    """Clouds that can pass for ever: the left end continues the right one."""
    sky = crop("view-of-delft", (0.0, 0.02, 1, 0.505), 1400, has_cracks=False)
    sky = cv2.GaussianBlur(sky, (0, 0), 1.2)
    overlap = 376
    share = smooth(0, 1, np.linspace(0, 1, overlap))[None, :, None]
    joined = sky[:, : sky.shape[1] - overlap].copy()
    joined[:, :overlap] = sky[:, -overlap:] * (1 - share) + joined[:, :overlap] * share
    save("sky", joined)


def build_plaster() -> None:
    """The wall of The Milkmaid, with its nail holes, as even as it can be: the light is drawn by the game."""
    wall = crop("milkmaid", (0.70, 0.02, 0.955, 0.30), 768)
    gray = cv2.medianBlur((wall.mean(axis=-1) * 255).astype(np.uint8), 5).astype(np.float32) / 255
    even = cv2.GaussianBlur(gray, (0, 0), 70)
    tone = np.clip(gray / even, 0.4, 1.15)
    save("plaster", np.dstack([tone * 0.80] * 3))


def build_map() -> None:
    source = read("water-pitcher")
    height, width = source.shape[:2]
    corners = np.array([[0.6605, 0.022], [0.962, 0.022], [0.962, 0.3675], [0.6605, 0.3625]], np.float32) * [width, height]
    size = (1000, 1276)
    target = np.array([[0, 0], [size[0], 0], [size[0], size[1]], [0, size[1]]], np.float32)
    sheet = cv2.warpPerspective(source, cv2.getPerspectiveTransform(corners.astype(np.float32), target), size, flags=cv2.INTER_AREA)
    sheet = heal_cracks(sheet).astype(np.float32) / 255
    # Two hundred years of varnish make it almost one color.
    middle = cv2.GaussianBlur(sheet, (0, 0), 60)
    sheet = np.clip(np.maximum(middle + (sheet - middle) * 1.5, 0) ** 0.72 * 1.6, 0, 1)
    # The town has to stay readable on it: closer to the paper it was.
    gray = sheet.mean(axis=-1, keepdims=True)
    save("map", gray + (sheet - gray) * 0.6 + 0.03)


def build_carpet() -> None:
    carpet = crop("water-pitcher", (0.492, 0.802, 0.957, 0.971), 1200)
    gray = cv2.GaussianBlur(carpet.mean(axis=-1), (0, 0), 60)
    carpet = carpet ** 0.62 * (np.median(gray) / gray) [..., None] ** 0.45
    middle = carpet.mean(axis=-1, keepdims=True)
    save("carpet", np.clip((middle + (carpet - middle) * 1.35) * 1.1, 0, 1))


def build_globe() -> None:
    """The glass ball of the Allegory of Faith. It turns the picture on the wall over once more, so the town stands upright in it."""
    size = 512
    town = crop("view-of-delft", (0.1, 0.0, 0.95, 1), 900, has_cracks=False)
    grid = (np.arange(size) + 0.5) / size * 2 - 1
    x, y = np.meshgrid(grid, grid)
    x, y = x / 0.9, y / 0.9
    radius = np.hypot(x, y)
    inside = np.clip((1 - radius) * size * 0.45 / 1.5, 0, 1)
    bend = np.arcsin(np.clip(radius, 0, 1)) / np.maximum(radius, 1e-3) / 1.75
    view = cv2.remap(town, ((x * bend * 0.5 + 0.5) * town.shape[1]).astype(np.float32), ((y * bend * 0.5 + 0.52) * town.shape[0]).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    view = cv2.GaussianBlur(view, (0, 0), 1.2)
    depth = np.sqrt(np.clip(1 - radius**2, 0, 1))
    glass = view * (0.16 + 0.62 * smooth(0.1, 0.85, depth))[..., None]
    rim = np.exp(-(((radius - 0.955) / 0.028) ** 2)) * (0.35 + 0.65 * smooth(-0.2, 1, (x * 0.6 + y * 0.8)))
    glass += (rim * 0.5)[..., None] * np.array([0.8, 0.86, 0.95])
    # The windows of the room, reflected as in the painting: small bright panes that follow the ball.
    angle = np.arctan2(y, x)
    for center, wide, distance, tall in ((-2.62, 0.2, 0.62, 0.10), (-2.28, 0.1, 0.66, 0.08), (1.02, 0.28, 0.78, 0.035)):
        pane = np.exp(-((np.abs((angle - center) / wide)) ** 6)) * np.exp(-((np.abs((radius - distance) / tall)) ** 6))
        glass += (pane * 0.55)[..., None] * np.array([0.95, 0.98, 1.0])
    alpha = inside * np.clip(0.80 + rim * 0.2, 0, 1)
    save("globe", spread_colors(glass.astype(np.float32), inside.astype(np.float32)), alpha)


def build_ribbon() -> None:
    thing = Thing("allegory-of-faith", [(0.7385, 0.061), (0.742, 0.053), (0.751, 0.045), (0.76, 0.0425), (0.778, 0.042), (0.782, 0.047), (0.793, 0.05), (0.8, 0.056), (0.8015, 0.063), (0.798, 0.062), (0.79, 0.054), (0.7835, 0.052), (0.7865, 0.062), (0.7915, 0.074), (0.786, 0.0755), (0.782, 0.066), (0.7795, 0.056), (0.7795, 0.16), (0.776, 0.25), (0.773, 0.25), (0.7735, 0.056), (0.763, 0.05), (0.758, 0.061), (0.752, 0.0615), (0.754, 0.052), (0.744, 0.061)], 200, search=0, softness=1.4, gamma=0.7, brightness=1.15)
    save("ribbon", *cut_out(thing))


def build_pearls() -> None:
    """A string of pearls and its yellow ribbon, as on the table of A Lady Writing: a gray disc, a soft dark side, one drop of white."""
    width, height, scale = 900, 300, 2
    colors = np.zeros((height * scale, width * scale, 3), np.float32)
    alpha = np.zeros((height * scale, width * scale), np.float32)
    rows, columns = np.mgrid[0 : height * scale, 0 : width * scale].astype(np.float32) / scale
    random = np.random.default_rng(SEED)

    def lay(shape: np.ndarray, color: np.ndarray) -> None:
        nonlocal colors, alpha
        colors = colors * (1 - shape[..., None]) + color * shape[..., None]
        alpha = alpha + (1 - alpha) * shape

    turns = np.linspace(0, 1, 400)
    curve = np.stack([120 + 560 * turns + 46 * np.sin(turns * 8.5), 150 + 58 * np.sin(turns * 7.4 + 0.9) * (1 - 0.35 * turns)], axis=1)
    distance = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(curve, axis=0).T))])
    step = 25.5
    centers = [np.array([np.interp(d, distance, curve[:, axis]) for axis in (0, 1)]) for d in np.arange(0, distance[-1], step)]
    shadow = np.zeros_like(alpha)
    for x, y in centers:
        shadow = np.maximum(shadow, np.exp(-(((columns - x - 7) / 18) ** 2 + ((rows - y - 10) / 11) ** 2) ** 1.4))
    lay(shadow * 0.62, np.array([0.05, 0.02, 0.03]))
    # The ribbon that ties the necklace.
    end = centers[-1]
    for start_y, length, wave in ((0, 150, 1.0), (14, 110, -0.8)):
        along = np.clip((columns - end[0] - 4) / length, 0, 1)
        middle = end[1] + start_y * along + 24 * wave * np.sin(along * 5.2) * along**0.5 - 6
        half = 10 * (0.75 + 0.25 * np.cos(along * 9 + wave)) + 2
        ribbon = smooth(1.5, -1.5, np.abs(rows - middle) - half) * smooth(-2, 1, columns - end[0]) * smooth(2, -2, columns - end[0] - 4 - length)
        fold = 0.5 + 0.5 * np.sin(along * 10.4 + wave * 1.3 + (rows - middle) * 0.05)
        tone = np.array([0.42, 0.33, 0.12]) * (1 - fold[..., None]) + np.array([0.98, 0.86, 0.48]) * fold[..., None]
        lay(ribbon, tone)
    for x, y in centers:
        size = 14.2 * random.uniform(0.94, 1.05)
        across, down = (columns - x) / size, (rows - y) / size
        radius = np.hypot(across, down)
        disc = smooth(1.06, 0.94, radius)
        side = np.clip(0.5 - 0.45 * across - 0.5 * down, 0, 1)
        body = np.array([0.36, 0.30, 0.28]) * (1 - side[..., None]) + np.array([0.83, 0.82, 0.78]) * side[..., None]
        # Light that the red carpet and the sky send back from below.
        body += (smooth(0.55, 0.95, radius) * smooth(0.1, 0.9, down) * 0.28)[..., None] * np.array([1.0, 0.72, 0.62])
        drop = np.exp(-(((across + 0.34) / 0.27) ** 2 + ((down + 0.38) / 0.24) ** 2) ** 1.5)
        lay(disc, np.clip(body + drop[..., None] * 0.75, 0, 1))
    size = (width, height)
    colors, alpha = (cv2.resize(picture, size, interpolation=cv2.INTER_AREA) for picture in (colors, alpha))
    save("pearls", spread_colors(colors / np.maximum(alpha, 0.02)[..., None], alpha, PAINTED), alpha)


def build_letter() -> None:
    """A letter folded in three, opened again, with its broken seal: half the women that Vermeer painted read or write one."""
    width, height, scale = 560, 330, 2
    size = (height * scale, width * scale)
    rows, columns = np.mgrid[0 : size[0], 0 : size[1]].astype(np.float32) / scale
    colors, alpha = np.zeros((*size, 3), np.float32), np.zeros(size, np.float32)
    grain = noise(size, (2, 2), 20) * 0.012 + noise(size, (24, 24), 21) * 0.03

    def shape(points: list[Point], softness: float) -> np.ndarray:
        mask = polygon([(x * scale, y * scale) for x, y in points], size).astype(np.float32)
        return cv2.GaussianBlur(mask, (0, 0), softness * scale)

    def lay(mask: np.ndarray, color: np.ndarray) -> None:
        nonlocal colors, alpha
        colors = colors * (1 - mask[..., None]) + color * mask[..., None]
        alpha = alpha + (1 - alpha) * mask

    lay(shape([(70, 190), (250, 285), (520, 215), (330, 120)], 9) * 0.6, np.array([0.05, 0.02, 0.03]))
    # From the far fold to the near one: each panel catches the light in its own way.
    panels = [
        ([(168, 78), (372, 42), (412, 98), (196, 138)], 0.70, (0.06, -0.1)),
        ([(196, 138), (412, 98), (476, 168), (226, 214)], 0.90, (0.05, 0.05)),
        ([(226, 214), (476, 168), (500, 206), (238, 258)], 0.60, (0.02, -0.2)),
    ]
    for points, light, (across_light, down_light) in panels:
        mask = shape(points, 0.8)
        top, bottom = points[0][1], points[2][1]
        tone = light + across_light * (columns - 330) / 130 + down_light * (rows - (top + bottom) / 2) / (bottom - top) + grain
        lay(mask, np.clip(tone, 0, 1)[..., None] * np.array([1.0, 0.95, 0.84]))
    # Lines of writing, lighter and darker as the ink runs out.
    random = np.random.default_rng(SEED + 5)
    ink = np.zeros(size, np.uint8)
    for (points, _, _), count in zip(panels[:2], (3, 5)):
        corners = np.array(points, np.float32)
        for line in range(count):
            down = (line + 0.8) / (count + 0.6)
            start, end = corners[0] + (corners[3] - corners[0]) * down, corners[1] + (corners[2] - corners[1]) * down
            x = 0.09
            while x < 0.88:
                word = random.uniform(0.035, 0.11)
                steps = np.linspace(x, min(x + word, 0.9), 14)
                path = start + (end - start) * steps[:, None] + np.stack([np.zeros(14), random.normal(0, 1.9, 14)], axis=1)
                cv2.polylines(ink, [np.round(path * scale * 16).astype(np.int32)], False, int(random.uniform(120, 220)), 2, cv2.LINE_AA, 4)
                x += word + 0.022
    lay(cv2.GaussianBlur(ink.astype(np.float32) / 255, (0, 0), 1.0) * 0.75, np.array([0.22, 0.15, 0.12]))
    # Red wax, with one drop of light.
    radius = np.hypot((columns - 372) / 17, (rows - 205) / 11) * (1 + 0.09 * np.sin(np.arctan2(rows - 205, columns - 372) * 5 + 1))
    wax = smooth(1.06, 0.92, radius)
    body = np.array([0.62, 0.10, 0.07]) * np.clip(1.0 - 0.35 * (columns - 372)[..., None] / 17 - 0.35 * (rows - 205)[..., None] / 11, 0.3, 1.6)
    shine = np.exp(-(((columns - 366) / 4.2) ** 2 + ((rows - 200.5) / 2.6) ** 2))
    lay(wax, np.clip(body + shine[..., None] * 0.7, 0, 1))
    final = (width, height)
    colors, alpha = (cv2.resize(picture, final, interpolation=cv2.INTER_AREA) for picture in (colors, alpha))
    save("letter", spread_colors(colors / np.maximum(alpha, 0.02)[..., None], alpha, PAINTED), alpha)


def build_window() -> None:
    """The open window of the Young Woman with a Water Pitcher, and the same one behind closed shutters."""
    colors, alpha = cut_out(THINGS["window"])
    height, width = alpha.shape
    save("window", colors, alpha)
    rows, columns = np.mgrid[0:height, 0:width].astype(np.float32)
    inner = width / (1 + 2 * MARGIN)
    left = width * MARGIN / (1 + 2 * MARGIN)
    across = (columns - left) / inner
    # Two leaves of three boards each, in the perspective of the window: the lines climb towards the player.
    slope = (0.0345 * 3866) / (0.1195 * 3437) * inner / width
    level = rows - (1 - across) * -slope * inner * 0.5
    board = across * 5.0
    grain = noise((height, width), (70, 1.6), 1) * 0.5 + noise((height, width), (160, 6), 2)
    tone = 0.26 + 0.035 * grain + 0.03 * noise((height, width), (90, 40), 3)
    seam = np.exp(-(((board - np.round(board)) / 0.035) ** 2))
    tone *= 1 - 0.55 * seam
    tone *= 1 - 0.35 * np.exp(-(((level / height - 0.30) / 0.006) ** 2)) - 0.35 * np.exp(-(((level / height - 0.69) / 0.006) ** 2))
    wood = np.clip(tone, 0, 1)[..., None] * np.array([1.0, 0.80, 0.58])
    save("shutter", spread_colors(wood.astype(np.float32), alpha), alpha)
    # Daylight that finds its way between the boards.
    cracks = np.zeros_like(alpha)
    for place, start, end, strength in ((0.2, 0.06, 0.95, 0.35), (0.4, 0.04, 0.97, 1.0), (0.6, 0.55, 0.9, 0.3), (0.985, 0.05, 0.95, 0.75)):
        line = np.exp(-(((across - place) * inner / 2.1) ** 2)) + 0.22 * np.exp(-(((across - place) * inner / 11) ** 2))
        uneven = np.clip(0.75 + 0.35 * noise((height, 1), (60, 0), 4 + int(place * 10)), 0.2, 1)
        cracks = np.maximum(cracks, line * uneven * strength * smooth(start, start + 0.08, rows / height) * smooth(end, end - 0.08, rows / height))
    save("cracks", np.dstack([cracks] * 3).astype(np.float32))


PICTURES = {"town": build_town, "sky": build_sky, "plaster": build_plaster, "map": build_map, "carpet": build_carpet, "globe": build_globe, "ribbon": build_ribbon, "pearls": build_pearls, "letter": build_letter, "window": build_window}


if __name__ == "__main__":
    for name in sys.argv[1:] or [*PICTURES, *(name for name in THINGS if name not in PICTURES)]:
        if name in PICTURES:
            PICTURES[name]()
        else:
            build_thing(name)
