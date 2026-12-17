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
from scipy.interpolate import CubicSpline

from build_painting import PIPELINE_FOLDER
from scene_files import save_picture

Image.MAX_IMAGE_PIXELS = None
# Archive the old camera obscura separately from the approved shared artwork.
FOLDER = PIPELINE_FOLDER / "source" / "vermeer-interiors"
FOLDER.mkdir(parents=True, exist_ok=True)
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
    # An opening to look through, as between a jug and its handle.
    hole: list[Point] = field(default_factory=list)
    # Takes the corners off the drawn shape, in pixels of the final picture.
    roundness: float = 0
    is_mirrored: bool = False
    # Shadow on the carpet, under the thing and to its right.
    shadow: float = 0


THINGS = {
    "bread": Thing("milkmaid", [(.063, .685), (.075, .66), (.09, .64), (.10, .632), (.12, .643), (.145, .655), (.155, .648), (.185, .642), (.21, .643), (.225, .637), (.25, .634), (.27, .638), (.282, .65), (.295, .66), (.315, .664), (.327, .67), (.325, .69), (.315, .705), (.318, .72), (.30, .745), (.27, .765), (.22, .775), (.15, .772), (.11, .76), (.085, .735), (.08, .705), (.07, .70)], 760, shadow=0.75),
    "jug": Thing("milkmaid", [(0.1811, 0.5645), (0.1834, 0.5625), (0.1911, 0.5621), (0.1950, 0.5645), (0.1965, 0.5708), (0.2058, 0.5694), (0.2193, 0.5697), (0.2328, 0.5708), (0.2405, 0.5735), (0.2443, 0.5863), (0.2474, 0.5985), (0.2482, 0.6116), (0.2582, 0.6192), (0.2651, 0.6268), (0.2690, 0.6358), (0.2690, 0.6442), (0.2628, 0.6511), (0.2482, 0.6552), (0.2135, 0.6566), (0.1865, 0.6556), (0.1691, 0.6525), (0.1626, 0.6455), (0.1618, 0.6365), (0.1657, 0.6289), (0.1742, 0.6217), (0.1672, 0.6199), (0.1634, 0.6158), (0.1626, 0.6071), (0.1664, 0.5978), (0.1734, 0.5915), (0.1811, 0.5891), (0.1796, 0.5794), (0.1796, 0.5708)], 420, hole=[(0.1722, 0.6047), (0.1772, 0.5995), (0.1819, 0.5992), (0.1834, 0.6054), (0.1811, 0.6158), (0.1765, 0.6206), (0.1703, 0.6178), (0.1691, 0.6106)], search=0, roundness=3, shadow=0.75),  # prettier-ignore
    "pot": Thing("milkmaid", [(0.2701, 0.6210), (0.2759, 0.6123), (0.2867, 0.6095), (0.3060, 0.6061), (0.3484, 0.6040), (0.3947, 0.6047), (0.4120, 0.6071), (0.4216, 0.6016), (0.4313, 0.6023), (0.4371, 0.6140), (0.4363, 0.6255), (0.4286, 0.6341), (0.4232, 0.6435), (0.4147, 0.6538), (0.4004, 0.6628), (0.3792, 0.6691), (0.3484, 0.6712), (0.3214, 0.6684), (0.3021, 0.6601), (0.2887, 0.6487), (0.2782, 0.6383), (0.2713, 0.6296)], 620, erased=[[(.3345, .598), (.3425, .598), (.3425, .6235), (.3345, .6235)]], search=0, roundness=5, shadow=0.75),  # prettier-ignore
    "rolls": Thing("milkmaid", [(.318, .70), (.325, .68), (.335, .67), (.355, .672), (.37, .663), (.385, .658), (.395, .662), (.412, .655), (.415, .643), (.428, .640), (.445, .652), (.462, .647), (.472, .650), (.473, .668), (.49, .672), (.505, .680), (.508, .690), (.50, .704), (.48, .706), (.455, .715), (.42, .723), (.385, .718), (.345, .718), (.322, .718)], 620, shadow=0.75),
    "cloth": Thing("milkmaid", [(0.2964, 0.7577), (0.3041, 0.7387), (0.3233, 0.7248), (0.3445, 0.7168), (0.3754, 0.7189), (0.4101, 0.7245), (0.4294, 0.7245), (0.4378, 0.7307), (0.4448, 0.7508), (0.4544, 0.7715), (0.4641, 0.7923), (0.4710, 0.8165), (0.4748, 0.8442), (0.4764, 0.8962), (0.4795, 0.9827), (0.3465, 0.9827), (0.3407, 0.9135), (0.3349, 0.8442), (0.3311, 0.7992), (0.3245, 0.7767), (0.3099, 0.7688)], 520, gamma=0.85, brightness=1.1, search=0, shadow=0),  # prettier-ignore
    # Its handle and its lid are in the hand of the woman: both are painted again, see build_pitcher.
    "pitcher": Thing("water-pitcher", [(0.4720, 0.7141), (0.4829, 0.7093), (0.5375, 0.7075), (0.6058, 0.7082), (0.6061, 0.6663), (0.6042, 0.6317), (0.5991, 0.6126), (0.5901, 0.5987), (0.5952, 0.5991), (0.6077, 0.6102), (0.6331, 0.6140), (0.6662, 0.6130), (0.6838, 0.6130), (0.6849, 0.6386), (0.6845, 0.6940), (0.6795, 0.7079), (0.6763, 0.7138), (0.7130, 0.7138), (0.7520, 0.7176), (0.8008, 0.7252), (0.7852, 0.7297), (0.7656, 0.7356), (0.7578, 0.7536), (0.7364, 0.7644), (0.6896, 0.7720), (0.6272, 0.7727), (0.5687, 0.7685), (0.5336, 0.7571), (0.5141, 0.7418), (0.5063, 0.7269), (0.4829, 0.7207)], 760, gamma=0.8, brightness=1.38, saturation=0.85, search=0, shadow=0.75),  # prettier-ignore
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
    if thing.hole:
        inside = inside * (1 - polygon([((x * width - box[0]) * scale, (y * height - box[1]) * scale) for x, y in thing.hole], (size[1], size[0])))
    if thing.roundness:
        inside = (cv2.GaussianBlur(inside.astype(np.float32), (0, 0), thing.roundness) > 0.5).astype(np.uint8)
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
    if name in ("pot", "jug"):
        # The crusts of bread that stand in front of them in the painting: the dark side of the clay goes on there.
        height = len(alpha)
        soft = cv2.GaussianBlur(colors, (0, 0), 1.5)
        is_crust = smooth(0.20, 0.30, soft.mean(axis=-1)) if name == "pot" else smooth(0.02, 0.08, soft[..., 0] - soft[..., 2])
        crust = is_crust * smooth(0.50, 0.58, np.arange(height) / height)[:, None]
        crust = cv2.dilate(crust.astype(np.float32), np.ones((7, 7), np.uint8))
        colors = spread_colors(colors, alpha * (1 - crust))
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


# Width of the View of Delft, compared to its height.
SOURCE_ASPECT = 6000 / 5002
# The town starts at this height of the View of Delft. Above it there is only sky.
TOWN_TOP = 0.5
TOWN_WIDTH = 2048
# The line between the water and the near bank, from left to right.
BANK = [(0, 0.879), (0.1, 0.883), (0.2, 0.889), (0.3, 0.897), (0.4, 0.905), (0.5, 0.918), (0.6, 0.935), (0.7, 0.957), (0.8, 0.995), (0.83, 1.02), (1.01, 1.05)]
QUAY = 0.752
BARGE = [(0.0, 0.858), (0.004, 0.8515), (0.011, 0.8488), (0.034, 0.8485), (0.036, 0.838), (0.042, 0.834), (0.05, 0.836), (0.054, 0.848), (0.065, 0.848), (0.067, 0.838), (0.072, 0.834), (0.078, 0.839), (0.08, 0.843), (0.085, 0.833), (0.09, 0.829), (0.096, 0.834), (0.099, 0.840), (0.104, 0.842), (0.107, 0.8475), (0.135, 0.8465), (0.142, 0.853), (0.17, 0.851), (0.193, 0.844), (0.2, 0.8445), (0.1985, 0.886), (0.17, 0.883), (0.135, 0.8765), (0.107, 0.879), (0.1, 0.883), (0.093, 0.884), (0.079, 0.889), (0.071, 0.889), (0.066, 0.878), (0.053, 0.879), (0.041, 0.879), (0.039, 0.8725), (0.008, 0.873), (0.0, 0.869)]  # prettier-ignore
WOMEN = [(0.2685, 0.879), (0.271, 0.872), (0.273, 0.858), (0.279, 0.851), (0.285, 0.855), (0.288, 0.868), (0.292, 0.88), (0.2945, 0.87), (0.297, 0.86), (0.302, 0.851), (0.308, 0.853), (0.312, 0.875), (0.3135, 0.912), (0.303, 0.916), (0.295, 0.912), (0.289, 0.914), (0.278, 0.916), (0.272, 0.91)]


def build_town() -> None:
    """The View of Delft without its sky, and without the moored barge and the people on the bank: upside down, such small figures cannot be recognised."""
    whole = crop("view-of-delft", (0, TOWN_TOP, 1, 1), TOWN_WIDTH, has_cracks=False)
    height, width = whole.shape[:2]

    def pixels(shape: list[Point]) -> list[Point]:
        return [(x * width, (y - TOWN_TOP) / (1 - TOWN_TOP) * height) for x, y in shape]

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


# Where the mill stands behind the roofs of the View of Delft: its middle, its foot, and its width with the gallery. Same values as in the game.
MILL = {"across": 0.272, "ground": 0.632, "width": 0.06}


def build_mill() -> None:
    """A mill on the ramparts of Delft, painted here: the town had several. The roofs of Vermeer hide its foot. Its sails turn by themselves."""
    inner = 300
    margin = MARGIN * inner
    width, height = round(inner + 2 * margin), 520
    rows, columns = np.mgrid[0:height, 0:width].astype(np.float32)
    foot, middle = height - margin, width / 2
    colors, alpha = np.zeros((height, width, 3), np.float32), np.zeros((height, width), np.float32)
    grain = noise((height, width), (3, 3), 50) * 0.03 + noise((height, width), (14, 5), 51) * 0.03

    def lay(points: list[Point], color: tuple[float, float, float], round_: float = 0) -> None:
        """A shape, lighter on its left. Points are counted from the middle of the foot."""
        nonlocal colors, alpha
        mask = cv2.GaussianBlur(polygon([(middle + x, foot - y) for x, y in points], (height, width)).astype(np.float32), (0, 0), 1.6)
        light = 1.22 - 0.62 * smooth(-70, 60, columns - middle) * round_ + grain
        colors = colors * (1 - mask[..., None]) + light[..., None] * np.array(color) * mask[..., None]
        alpha = alpha + (1 - alpha) * mask

    lay([(-86, 0), (-76, 150), (76, 150), (86, 0)], (0.50, 0.33, 0.25), 1)
    lay([(-70, 160), (-40, 388), (40, 388), (70, 160)], (0.42, 0.34, 0.27), 1)
    lay([(-112, 146), (-112, 156), (112, 156), (112, 146)], (0.24, 0.19, 0.15))
    for post in range(-108, 109, 24):
        lay([(post - 2, 154), (post - 2, 180), (post + 2, 180), (post + 2, 154)], (0.26, 0.20, 0.16))
    lay([(-112, 178), (-112, 182), (112, 182), (112, 178)], (0.26, 0.20, 0.16))
    lay([(-50, 384), (-50, 408), (-34, 440), (4, 456), (38, 440), (50, 408), (50, 384)], (0.36, 0.27, 0.20), 1)
    for x, y in ((-16, 240), (8, 320)):
        lay([(x, y), (x, y + 30), (x + 16, y + 30), (x + 16, y)], (0.15, 0.12, 0.11))
    # The roofs in front of it.
    town = np.asarray(Image.open(FOLDER / "town.webp"))[..., 3].astype(np.float32) / 255
    unit = MILL["width"] / inner
    across = MILL["across"] + (columns - middle) * unit
    down = MILL["ground"] + (rows - foot) * unit * SOURCE_ASPECT
    roofs = cv2.remap(town, across * town.shape[1], (down - TOWN_TOP) / (1 - TOWN_TOP) * town.shape[0], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    save("mill", spread_colors(colors / np.maximum(alpha, 0.02)[..., None], alpha, PAINTED), alpha * (1 - roofs))

    # Four sails: a pole, the lattice on one side of it, and the cloth that catches the light.
    size = 384
    scale = 2
    grid = (np.arange(size * scale) + 0.5) / scale - size / 2
    x, y = np.meshgrid(grid, grid)
    colors, alpha = np.zeros((size * scale, size * scale, 3), np.float32), np.zeros((size * scale, size * scale), np.float32)

    def cover(mask: np.ndarray, color: np.ndarray) -> None:
        nonlocal colors, alpha
        colors = colors * (1 - mask[..., None]) + color * mask[..., None]
        alpha = alpha + (1 - alpha) * mask

    def bar(value: np.ndarray, start: float, end: float) -> np.ndarray:
        return smooth(start - 0.7, start + 0.7, value) * smooth(end + 0.7, end - 0.7, value)

    for turn in range(4):
        angle = turn * np.pi / 2
        out, side = x * np.cos(angle) + y * np.sin(angle), -x * np.sin(angle) + y * np.cos(angle)
        cloth = bar(out, 38, 164) * bar(side, 2, 33)
        shade = 0.86 + 0.10 * np.sin(side / 5) - 0.12 * turn / 3
        cover(cloth, shade[..., None] * np.array([0.90, 0.80, 0.64]))
        lattice = np.maximum.reduce([bar(side, line - 1, line + 1) * bar(out, 36, 166) for line in (18, 34)] + [bar(out, line - 1, line + 1) * bar(side, -10, 35) for line in range(38, 167, 16)])
        cover(lattice * 0.85, np.array([0.27, 0.19, 0.14]))
        cover(bar(out, 0, 168) * bar(side, -3.2, 3.2), np.array([0.24, 0.16, 0.11]))
    cover(smooth(10, 8, np.hypot(x, y)), np.array([0.2, 0.14, 0.1]))
    colors, alpha = (cv2.resize(picture.astype(np.float32), (size, size), interpolation=cv2.INTER_AREA) for picture in (colors, alpha))
    save("mill-sails", spread_colors(colors / np.maximum(alpha, 0.02)[..., None], alpha, PAINTED), alpha)


HULL = [(0.8114, 0.7303), (0.815, 0.7275), (0.8267, 0.7282), (0.8354, 0.7397), (0.8512, 0.7421), (0.8844, 0.7362), (0.9133, 0.723), (0.9206, 0.7154), (0.9263, 0.7154), (0.9278, 0.724), (0.9263, 0.7518), (0.9237, 0.7788), (0.9018, 0.7778), (0.87, 0.7754), (0.8353, 0.7709), (0.8238, 0.7674), (0.8157, 0.7605), (0.8116, 0.7483)]  # prettier-ignore


def build_boat() -> None:
    """One of the herring boats moored on the right of the View of Delft, under sail: known by its outline, even upside down."""
    width, height, water = 720, 1000, 800
    colors, alpha = np.zeros((height, width, 3), np.float32), np.zeros((height, width), np.float32)
    rows, columns = np.mgrid[0:height, 0:width].astype(np.float32)
    weave = noise((height, width), (4, 7), 30) * 0.010 + noise((height, width), (40, 40), 31) * 0.03

    def shape(points: list[Point], softness: float = 1.2) -> np.ndarray:
        return cv2.GaussianBlur(polygon(points, (height, width)).astype(np.float32), (0, 0), softness)

    def lay(mask: np.ndarray, color: np.ndarray) -> None:
        nonlocal colors, alpha
        colors = colors * (1 - mask[..., None]) + color * mask[..., None]
        alpha = alpha + (1 - alpha) * mask

    def rope(start: Point, end: Point, thickness: float, color: tuple[float, float, float]) -> None:
        across = np.array([end[1] - start[1], start[0] - end[0]]) / np.hypot(end[0] - start[0], end[1] - start[1]) * thickness / 2
        lay(shape([(start[0] + across[0], start[1] + across[1]), (end[0] + across[0], end[1] + across[1]), (end[0] - across[0], end[1] - across[1]), (start[0] - across[0], start[1] - across[1])], 0.9), np.array(color))

    def curved(corners: list[Point], bellies: list[float]) -> list[Point]:
        """Edges of a sail that the wind fills: each one leaves its straight line by this much."""
        points: list[Point] = []
        for (start, end, belly) in zip(corners, [*corners[1:], corners[0]], bellies):
            steps = np.linspace(0, 1, 16)[:-1]
            normal = (end[1] - start[1], start[0] - end[0])
            points += [(start[0] + (end[0] - start[0]) * t + normal[0] * belly * np.sin(np.pi * t), start[1] + (end[1] - start[1]) * t + normal[1] * belly * np.sin(np.pi * t)) for t in steps]
        return points

    canvas = np.array([0.86, 0.74, 0.54])
    mast = 400
    # The spritsail behind the mast, the foresail in front of it.
    main = shape(curved([(mast - 6, 250), (mast - 6, 640), (116, 618), (150, 130)], [0, 0.05, -0.04, 0.05]))
    light = 0.80 + 0.26 * np.sin((columns - 100) / 300 * np.pi * 0.9) + 0.10 * np.sin((columns + rows * 0.25) / 23) * smooth(330, 640, rows) + weave
    lay(main, light[..., None] * canvas)
    fore = shape(curved([(mast + 8, 235), (668, 640), (mast + 26, 640)], [0.03, 0.04, 0.05]))
    light = 0.64 + 0.30 * smooth(mast, 640, columns) + weave
    lay(fore, light[..., None] * canvas * np.array([0.96, 0.97, 1.0]))
    for row in (548, 590):
        lay(main * np.exp(-(((rows - row - (columns - 260) * 0.03) / 2.4) ** 2)) * 0.45, np.array([0.35, 0.26, 0.17]))
    rope((mast - 4, 560), (152, 128), 7, (0.24, 0.16, 0.10))
    rope((mast, 150), (mast, 700), 13, (0.26, 0.17, 0.11))
    rope((mast + 2, 160), (676, 648), 3, (0.2, 0.15, 0.11))
    # The streamer at the top of the mast.
    lay(shape(curved([(mast, 152), (mast, 178), (250, 190)], [0, 0.1, -0.1])), np.array([0.62, 0.16, 0.10]))
    hull, cover = cut_out(Thing("view-of-delft", HULL, 720, softness=1.4, search=0, gamma=0.85))
    foot = np.nonzero(cover.max(axis=1) > 0.5)[0].max()
    # The lowest part of the hull is under water: the line of the water is straight.
    top = water - foot + 30
    strip = slice(top, min(top + len(cover), height))
    shown = np.zeros_like(alpha)
    shown[strip] = cover[: strip.stop - top]
    painted = np.zeros_like(colors)
    painted[strip] = hull[: strip.stop - top]
    lay(shown * smooth(water + 2, water - 4, rows), painted)

    # Its reflection: lower, softer, and broken by the waves.
    under = np.arange(height - water)
    source = np.clip(water - 1 - under / 0.62, 0, height - 1).astype(np.float32)
    sway = 7 * noise((height - water, 1), (3, 0), 32)[:, 0] * smooth(0, 60, under)
    at_x = np.arange(width, dtype=np.float32)[None, :] + sway[:, None].astype(np.float32)
    at_y = np.repeat(source[:, None], width, axis=1)
    clean = colors / np.maximum(alpha, 0.02)[..., None]
    mirrored, mirrored_alpha = (cv2.remap(picture.astype(np.float32), at_x, at_y, cv2.INTER_LINEAR) for picture in (clean, alpha))
    mirrored_alpha = cv2.GaussianBlur(mirrored_alpha, (0, 0), sigmaX=7, sigmaY=2) * (smooth(190, 10, under) * 0.62)[:, None]
    colors[water:] = colors[water:] + (1 - alpha[water:, :, None]) * mirrored * 0.62 * mirrored_alpha[..., None]
    alpha[water:] = alpha[water:] + (1 - alpha[water:]) * mirrored_alpha
    size = (360, 500)
    colors, alpha = (cv2.resize(cv2.GaussianBlur(picture, (0, 0), 1.2), size, interpolation=cv2.INTER_AREA) for picture in (colors, alpha))
    save("boat", spread_colors(colors / np.maximum(alpha, 0.02)[..., None], alpha, PAINTED), alpha)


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
    # Without the rod at its foot: on the wall it would be a blue bar across the town.
    corners = np.array([[0.6605, 0.022], [0.962, 0.022], [0.962, 0.3560], [0.6605, 0.3512]], np.float32) * [width, height]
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

    # A loop, seen from low: wide and flat.
    turns = np.linspace(0, 1, 600)
    angle = 0.35 - 1.72 * np.pi * turns
    curve = np.stack([325 + 232 * np.cos(angle) + 250 * smooth(0.62, 1, turns), 140 + 84 * np.sin(angle) + 26 * smooth(0.62, 1, turns)], axis=1)
    distance = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(curve, axis=0).T))])
    step = 35
    centers = [np.array([np.interp(d, distance, curve[:, axis]) for axis in (0, 1)]) for d in np.arange(0, distance[-1], step)]
    shadow = np.zeros_like(alpha)
    for x, y in centers:
        shadow = np.maximum(shadow, np.exp(-(((columns - x - 10) / 25) ** 2 + ((rows - y - 14) / 14) ** 2) ** 1.4))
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
        size = 19.5 * random.uniform(0.93, 1.05)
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

    # The window is on the left: the shadow falls to the right, where the far fold lifts the paper.
    lay(shape([(176, 92), (394, 56), (446, 100), (528, 206), (258, 266)], 7) * 0.62, np.array([0.05, 0.02, 0.03]))
    # From the far fold to the near one: each panel catches the light in its own way.
    panels = [
        ([(168, 78), (372, 42), (412, 98), (196, 138)], 0.76, (0.05, -0.05)),
        ([(196, 138), (412, 98), (476, 168), (226, 214)], 0.92, (0.04, 0.03)),
        ([(226, 214), (476, 168), (500, 206), (238, 258)], 0.84, (0.03, -0.04)),
    ]
    for points, light, (across_light, down_light) in panels:
        mask = shape(points, 0.8)
        top, bottom = points[0][1], points[2][1]
        tone = light - across_light * (columns - 330) / 130 + down_light * (rows - (top + bottom) / 2) / (bottom - top) + grain
        lay(mask, np.clip(tone, 0, 1)[..., None] * np.array([1.0, 0.95, 0.84]))
    # Lines of writing, lighter and darker as the ink runs out.
    random = np.random.default_rng(SEED + 5)
    ink = np.zeros(size, np.uint8)
    for (points, _, _), count in zip(panels[:2], (4, 6)):
        corners = np.array(points, np.float32)
        for line in range(count):
            down = (line + 0.8) / (count + 0.6)
            start, end = corners[0] + (corners[3] - corners[0]) * down, corners[1] + (corners[2] - corners[1]) * down
            x = 0.09
            while x < 0.88:
                word = random.uniform(0.035, 0.11)
                steps = np.linspace(x, min(x + word, 0.9), 14)
                path = start + (end - start) * steps[:, None] + np.stack([np.zeros(14), random.normal(0, 1.15, 14)], axis=1)
                cv2.polylines(ink, [np.round(path * scale * 16).astype(np.int32)], False, int(random.uniform(90, 190)), 1, cv2.LINE_AA, 4)
                x += word + 0.022
    lay(cv2.GaussianBlur(ink.astype(np.float32) / 255, (0, 0), 0.9) * 0.9, np.array([0.36, 0.26, 0.19]))
    # Red wax, with one drop of light.
    radius = np.hypot((columns - 372) / 17, (rows - 205) / 11) * (1 + 0.09 * np.sin(np.arctan2(rows - 205, columns - 372) * 5 + 1))
    wax = smooth(1.06, 0.92, radius)
    body = np.array([0.62, 0.10, 0.07]) * np.clip(1.0 - 0.35 * (columns - 372)[..., None] / 17 - 0.35 * (rows - 205)[..., None] / 11, 0.3, 1.6)
    shine = np.exp(-(((columns - 366) / 4.2) ** 2 + ((rows - 200.5) / 2.6) ** 2))
    lay(wax, np.clip(body + shine[..., None] * 0.7, 0, 1))
    final = (width, height)
    colors, alpha = (cv2.resize(picture, final, interpolation=cv2.INTER_AREA) for picture in (colors, alpha))
    save("letter", spread_colors(colors / np.maximum(alpha, 0.02)[..., None], alpha, PAINTED), alpha)


def build_pitcher() -> None:
    """The silver pitcher and its basin. A hand holds its handle in the painting, and its open lid: both are painted here, closed and free."""
    thing = THINGS["pitcher"]
    colors, alpha = cut_out(thing)
    height, width = alpha.shape
    rows, columns = np.mgrid[0:height, 0:width].astype(np.float32)
    left, right = (choose(x for x, _ in thing.shape) for choose in (min, max))
    top = min(y for _, y in thing.shape)
    source_width, source_height = Image.open(PIPELINE_FOLDER / "source" / f"vermeer-{thing.source}.jpg").size
    scale = width / ((right - left) * (1 + 2 * MARGIN) * source_width)
    margin = MARGIN * (right - left) * source_width

    def at(x: float, y: float) -> Point:
        """From the drawing that the shape of the pitcher was measured on."""
        return (((0.44 + x / 1000 * 0.39 - left) * source_width + margin) * scale, ((0.5 + y / 837 * 0.29 - top) * source_height + margin) * scale)

    def lay(mask: np.ndarray, color: np.ndarray) -> None:
        nonlocal colors, alpha
        colors = colors * (1 - mask[..., None]) + color * mask[..., None]
        alpha = alpha + (1 - alpha) * mask

    def shape(points: list[Point], softness: float = 1.0) -> np.ndarray:
        return cv2.GaussianBlur(polygon(points, (height, width)).astype(np.float32), (0, 0), softness)

    def along(points: list[Point], steps: int = 80) -> np.ndarray:
        """Smooth line through these points."""
        knots = np.array([at(*point) for point in points])
        distance = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(knots, axis=0).T))])
        return CubicSpline(distance, knots)(np.linspace(0, distance[-1], steps))

    dark, middle, bright = np.array([0.15, 0.13, 0.10]), np.array([0.44, 0.40, 0.31]), np.array([1.0, 0.93, 0.78])
    grain = (noise((height, width), (5, 2), 40) * 0.02)[..., None]
    # The handle: a band of silver, dark inside its bend, with one line of light.
    band = along([(612, 338), (650, 312), (694, 335), (708, 392), (684, 462), (648, 515), (627, 560)])
    reach = np.full((height, width), 1e6, np.float32)
    side = np.zeros((height, width), np.float32)
    for (x, y), (next_x, next_y) in zip(band, band[1:]):
        length = np.hypot(next_x - x, next_y - y)
        share = np.clip(((columns - x) * (next_x - x) + (rows - y) * (next_y - y)) / length**2, 0, 1)
        away = np.hypot(columns - x - share * (next_x - x), rows - y - share * (next_y - y))
        offset = ((columns - x) * (next_y - y) - (rows - y) * (next_x - x)) / length
        side = np.where(away < reach, offset, side)
        reach = np.minimum(reach, away)
    half = 8.5
    tone = side / half
    silver = middle + (dark - middle) * smooth(0.1, -0.9, tone)[..., None] + (bright - middle) * np.exp(-(((tone - 0.42) / 0.22) ** 2))[..., None] * (0.45 + 0.55 * smooth(0.65, 0.2, rows / height))[..., None]
    handle = smooth(half + 1, half - 1, reach)
    behind = handle * (1 - alpha)
    lay(behind, silver + grain)
    # The lid: a low dome over the rim, with the same dark room and the same window in it as the body.
    rim = [at(x, y) for x, y in ((430, 327), (520, 337), (628, 327))]
    dome = [at(x, y) for x, y in ((634, 322), (626, 306), (600, 286), (566, 272), (528, 267), (490, 272), (456, 288), (434, 308), (426, 324))]
    lid = shape([*rim, *dome])
    (start, _), (end, low), (_, high) = at(426, 0), at(634, 332), at(0, 267)
    across, up = (columns - start) / (end - start), (low - rows) / (low - high)
    tone = 0.30 + 0.22 * np.sin(across * 7.5 + 0.6) + 0.15 * up
    metal = dark + (np.array([0.62, 0.56, 0.43]) - dark) * np.clip(tone, 0, 1)[..., None]
    blue = np.exp(-(((across - 0.86) / 0.06) ** 2)) * smooth(1, 0.2, up)
    metal = metal * (1 - 0.6 * blue[..., None]) + np.array([0.10, 0.30, 0.48]) * 0.6 * blue[..., None]
    shine = np.exp(-(((across - 0.30 - 0.12 * up) / 0.055) ** 2 + ((up - 0.55) / 0.30) ** 2)) + 0.8 * np.exp(-(((up - 0.10) / 0.06) ** 2)) * smooth(0.9, 0.2, across)
    lay(lid, np.clip(metal + shine[..., None] * 0.6 * bright + grain, 0, 1))
    # The thumb piece, where the lid turns.
    for x, y, wide, tall in ((614, 296, 13, 20), (606, 272, 11, 11)):
        middle_x, middle_y = at(x, y)
        wide, tall = wide * width / 1000 * 1.1, tall * width / 1000 * 1.1
        ball = np.hypot((columns - middle_x) / wide, (rows - middle_y) / tall)
        spot = np.exp(-(((columns - middle_x + wide * 0.35) / (wide * 0.4)) ** 2 + ((rows - middle_y + tall * 0.35) / (tall * 0.35)) ** 2))
        lay(smooth(1.12, 0.92, ball), np.clip(dark * 1.4 + (middle - dark) * (1 - ball)[..., None] + spot[..., None] * bright * 0.9, 0, 1))
    save("pitcher", *with_shadow(spread_colors(np.clip(colors, 0, 1).astype(np.float32), alpha.astype(np.float32)), alpha, thing.shadow))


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


PICTURES = {"town": build_town, "boat": build_boat, "mill": build_mill, "sky": build_sky, "plaster": build_plaster, "map": build_map, "carpet": build_carpet, "globe": build_globe, "ribbon": build_ribbon, "pearls": build_pearls, "letter": build_letter, "pitcher": build_pitcher, "window": build_window}


if __name__ == "__main__":
    for name in sys.argv[1:] or [*PICTURES, *(name for name in THINGS if name not in PICTURES)]:
        if name in PICTURES:
            PICTURES[name]()
        else:
            build_thing(name)
