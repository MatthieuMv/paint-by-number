"""The park around The Swing, put together from other paintings by Fragonard, and the thicket of leaves that hides it.

Run from `tools/pipeline`: `.venv/bin/python -m scenes.the_swing [part ...]`, the parts being the names in PARTS.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent.parent))
from scene_files import save_picture  # noqa: E402

Image.MAX_IMAGE_PIXELS = None
SOURCES = Path(__file__).parent.parent / "source"
OUTPUT = SOURCES / "fragonard-park"
OUTPUT.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------- Tools


def load(name: str, width: int) -> np.ndarray:
    """A painting by Fragonard, as numbers between 0 and 255, at the width at which it is used."""
    path = SOURCES / ("the-swing.jpg" if name == "the-swing" else f"fragonard-{name}.jpg")
    with Image.open(path) as picture:
        small = picture.convert("RGB").resize((width, round(width * picture.height / picture.width)), Image.LANCZOS)
    return np.asarray(small, np.float32)


def part(picture: np.ndarray, left: float, top: float, right: float, bottom: float) -> np.ndarray:
    """A rectangle of a picture, in shares of its size."""
    height, width = picture.shape[:2]
    return picture[round(top * height) : round(bottom * height), round(left * width) : round(right * width)]


def blend_bands(under: np.ndarray, over: np.ndarray, mask: np.ndarray, levels: int = 5) -> np.ndarray:
    """Joins two pictures of one size: large differences of light melt slowly, brush strokes change quickly. Nobody sees a seam."""
    height, width = mask.shape
    step = 2**levels
    padding = ((0, -height % step), (0, -width % step))
    under, over = (np.pad(picture, (*padding, (0, 0)), mode="reflect") for picture in (under, over))
    mask = np.pad(mask, padding, mode="edge").astype(np.float32)
    result = None
    stack = []
    for _ in range(levels):
        smaller = [cv2.pyrDown(picture) for picture in (under, over, mask)]
        details = [picture - cv2.pyrUp(small, dstsize=picture.shape[1::-1]) for picture, small in zip((under, over), smaller)]
        stack.append(details[0] + (details[1] - details[0]) * mask[..., None])
        under, over, mask = smaller
    result = under + (over - under) * mask[..., None]
    for details in reversed(stack):
        result = cv2.pyrUp(result, dstsize=details.shape[1::-1]) + details
    return result[:height, :width].clip(0, 255)


def cheapest_path(cost: np.ndarray) -> np.ndarray:
    """For each row, the column where crossing costs least, without jumping."""
    total = cost.copy()
    for row in range(1, len(cost)):
        before = np.pad(total[row - 1], 1, constant_values=np.inf)
        total[row] += np.minimum(np.minimum(before[:-2], before[1:-1]), before[2:])
    path = [int(np.argmin(total[-1]))]
    for row in range(len(cost) - 2, -1, -1):
        start = max(path[-1] - 1, 0)
        path.append(start + int(np.argmin(total[row, start : path[-1] + 2])))
    return np.array(path[::-1])


def join_sideways(left: np.ndarray, right: np.ndarray, overlap: int) -> np.ndarray:
    """Puts two pictures of one height side by side. The seam follows the line where they look most alike."""
    height = left.shape[0]
    width = left.shape[1] + right.shape[1] - overlap
    start = left.shape[1] - overlap
    under = np.pad(left, ((0, 0), (0, width - left.shape[1]), (0, 0)), mode="reflect" if width - left.shape[1] < left.shape[1] else "edge")
    over = np.pad(right, ((0, 0), (start, 0), (0, 0)), mode="reflect" if start < right.shape[1] else "edge")
    cost = cv2.GaussianBlur(np.abs(under - over).sum(2)[:, start : start + overlap], (0, 0), 2)
    seam = start + cheapest_path(cost)
    mask = (np.arange(width)[None] >= seam[:, None]).astype(np.float32)
    assert mask.shape == (height, width)
    return blend_bands(under, over, mask)


def join_upright(top: np.ndarray, bottom: np.ndarray, overlap: int) -> np.ndarray:
    return join_sideways(top.transpose(1, 0, 2), bottom.transpose(1, 0, 2), overlap).transpose(1, 0, 2)


def feathered(shape: tuple[int, int], points: list[tuple[float, float]], softness: float) -> np.ndarray:
    """A soft mask from an outline, in shares of the size."""
    mask = np.zeros(shape, np.float32)
    cv2.fillPoly(mask, [np.round(np.array(points) * shape[::-1]).astype(np.int32)], 1.0, cv2.LINE_AA)
    return cv2.GaussianBlur(mask, (0, 0), softness)


def graded(picture: np.ndarray, gain: tuple[float, float, float], gamma: float = 1) -> np.ndarray:
    return (255 * (picture / 255) ** gamma * np.array(gain, np.float32)).clip(0, 255)


def bytes_of(picture: np.ndarray) -> np.ndarray:
    return picture.round().clip(0, 255).astype(np.uint8)


# ---------------------------------------------------------------- The park, behind the leaves

#: Pixels for one unit of the game (the canvas is 10 units wide), and the corner of each park. Same values in `gardenPlaces.ts`.
WIDE_PARK = {"scale": 51.2, "left": -20.0, "top": 13.0, "width": 2048, "height": 1152}


TALL_PARK = {"scale": 64.0, "left": -8.0, "top": 14.5, "width": 1024, "height": 1792}


#: Her ropes, the cord that pulls her, and the place that she takes, in shares of the painting.
LADY_ROPES = [((0.184, 0.648), (0.35, 0.826)), ((0.228, 0.658), (0.378, 0.826)), ((0.29, 0.905), (0.356, 0.862)), ((0.342, 0.922), (0.372, 0.885)), ((0.34, 0.818), (0.355, 0.84))]
LADY_PLACE = [(0.34, 0.812), (0.42, 0.812), (0.432, 0.86), (0.428, 0.905), (0.35, 0.905), (0.338, 0.86)]
LADY_WIDTH = 0.074


def swing_without_lady(width: int) -> np.ndarray:
    """The Swing of Washington. Its lady moves by herself in the game: the trees behind her are painted again, and her ropes too."""
    picture = load("nga-swing", width)
    rows, columns = picture.shape[:2]
    at = lambda x, y: (round(x * columns), round(y * rows))  # noqa: E731
    ropes = np.zeros((rows, columns), np.uint8)
    for start, end in LADY_ROPES:
        cv2.line(ropes, at(*start), at(*end), 255, max(round(0.0075 * columns), 3))
    picture = cv2.inpaint(bytes_of(picture), ropes, 3, cv2.INPAINT_TELEA).astype(np.float32)
    # The hedge on her left is the same as the one behind her.
    hedge = np.roll(picture, round(LADY_WIDTH * columns), axis=1)
    return blend_bands(picture, hedge, feathered((rows, columns), LADY_PLACE, 0.004 * columns), 3)


def join_pendants(height: int) -> tuple[np.ndarray, int]:
    """Two paintings that Fragonard made to hang side by side, Blindman's Buff and The Swing. Also returns where the second one starts."""
    blind = load("blindmans-buff", round(height * 3661 / 4000))
    swing = swing_without_lady(round(height * 3422 / 4000))
    rows = min(blind.shape[0], swing.shape[0])
    cut, overlap = round(0.02 * swing.shape[1]), round(0.16 * swing.shape[1])
    both = join_sideways(blind[:rows], swing[:rows, cut:], overlap)
    return both, blind.shape[1] - overlap - cut


def fitted(picture: np.ndarray, left: int, top: int, width: int, height: int) -> np.ndarray:
    """A window on a picture. Outside of it, the picture continues in a mirror, where leaves hide it."""
    rows, columns = picture.shape[:2]
    padding = ((max(-top, 0), max(top + height - rows, 0)), (max(-left, 0), max(left + width - columns, 0)), (0, 0))
    padded = np.pad(picture, padding, mode="reflect")
    left, top = max(left, 0), max(top, 0)
    return padded[top : top + height, left : left + width]


def build_wide_park() -> None:
    """The canvas hides the place where the two paintings meet."""
    scale = WIDE_PARK["scale"]
    both, _ = join_pendants(round(21.5 * scale))
    park = fitted(both, round((WIDE_PARK["left"] + 17.2) * scale), 0, WIDE_PARK["width"], WIDE_PARK["height"])
    save_picture(OUTPUT / "park-wide.webp", bytes_of(park))


CLOUD = {"part": (0.58, 0.15, 0.99, 0.43), "size": (360, 288), "place": (478, 180)}


def build_tall_park() -> None:
    """On a phone: The Swing above the canvas, Blindman's Buff below. They meet behind the canvas."""
    scale, width = TALL_PARK["scale"], TALL_PARK["width"]
    top_of = lambda y: round((TALL_PARK["top"] - y) * scale)  # noqa: E731
    both, start = join_pendants(round(15.8 * scale))
    rows = both.shape[0]
    swing_width = round(15.8 * scale * 3422 / 4000)
    above = fitted(both, start + swing_width // 2 - width // 2, round(0.86 * rows) - top_of(6.4), width, top_of(3.2))
    blind = load("blindmans-buff", round(13.5 * scale))
    below = fitted(blind, round(-2.4 * scale), round(0.8 * blind.shape[0]) - round((4.2 + 6.9) * scale), width, TALL_PARK["height"] - top_of(4.2))
    park = join_upright(above, below, top_of(3.2) - top_of(4.2))

    # The first hole opens on the sky: the white cloud of The Swing comes down to it, from higher up in the same sky.
    cloud = cv2.resize(part(load("nga-swing", 3422), *CLOUD["part"]), CLOUD["size"], interpolation=cv2.INTER_AREA)
    left, top = CLOUD["place"]
    sky = park.copy()
    sky[top : top + cloud.shape[0], left : left + cloud.shape[1]] = cloud
    middle, half = (left + cloud.shape[1] / 2, top + cloud.shape[0] / 2), (cloud.shape[1] / 2, cloud.shape[0] / 2)
    round_border = [((middle[0] + 0.8 * half[0] * np.cos(angle)) / width, (middle[1] + 0.78 * half[1] * np.sin(angle)) / park.shape[0]) for angle in np.linspace(0, 2 * np.pi, 40)]
    park = blend_bands(park, sky, feathered(park.shape[:2], round_border, 14), 5)
    save_picture(OUTPUT / "park-tall.webp", bytes_of(park))


# ---------------------------------------------------------------- The leaves, in front of the park

#: Foliage that Fragonard painted against a sky: the painting, the part of it, the blue of the leaves and the blue of the sky,
#: corners without any leaf (in shares of the part), and whether its trunk is on the right.
SPRAYS = {
    "reverie-crown": ("reverie", (0.72, 0.165, 0.995, 0.285), (105, 160), [(0.9, 0), (1, 0), (1, 1), (0.91, 1), (0.91, 0.72), (1, 0.6), (0.98, 0.35)], False),
    "reverie-branch": ("reverie", (0.69, 0.07, 0.93, 0.17), (95, 150), [(0, 0), (0.3, 0), (0.3, 0.18), (0.1, 0.25), (0, 0.25)], False),
    "pursuit-right": ("pursuit", (0.6, 0.0, 0.95, 0.2), (85, 125), [(0, 0), (0.14, 0), (0.14, 0.1), (0, 0.16), (0, 0), (0.3, 0), (1, 0), (1, 1), (0.82, 1), (0.82, 0.8), (1, 0.6), (0.9, 0.2), (0.7, 0.09), (0.3, 0.04)], False),
    "meeting-left": ("meeting", (0.26, 0.06, 0.52, 0.23), (95, 135), [(0.9, 0), (1, 0), (1, 0.04), (0.9, 0.04)], True),
    "cockles-crown": ("hot-cockles", (0.48, 0.06, 0.72, 0.34), (110, 150), [(0, 0), (0.4, 0), (0.4, 0.08), (0.1, 0.28), (0, 0.3)], True),
    "cockles-twig": ("hot-cockles", (0.2, 0.08, 0.42, 0.3), (140, 172), [(0, 0.22), (0.2, 0.22), (0.3, 0.5), (0.3, 1), (0, 1), (0, 0.22), (0.6, 0), (1, 0), (1, 0.06), (0.6, 0.06)], False),
}
#: Leaves of The Swing itself and of The Pursuit, light touches on a dark ground: the painting, the part of it, and the light of the darkest leaf.
TOUCHES = (
    ("the-swing", (0.72, 0.3, 1.0, 0.56), 30),
    ("the-swing", (0.4, 0.2, 0.68, 0.46), 34),
    ("the-swing", (0.74, 0.36, 0.98, 0.5), 34),
    ("the-swing", (0.18, 0.76, 0.5, 0.94), 34),
    ("pursuit", (0.3, 0.36, 0.72, 0.6), 34),
    ("pursuit", (0.0, 0.66, 0.26, 0.82), 34),
)
#: The atlas holds three sprays by three.
CELL = 682
#: Thicket green in the shade, the middle green, and the light on the leaves.
LEAF_TONES = ((0.0, (5, 10, 10)), (0.25, (20, 34, 27)), (0.5, (52, 73, 48)), (0.75, (118, 139, 84)), (1.0, (206, 206, 138)))


def keyed(source: str, rectangle: tuple, blues: tuple[float, float], empty: list) -> tuple[np.ndarray, np.ndarray]:
    """Takes leaves out of their sky: every touch at the edge keeps the shape the painter gave it."""
    picture = part(load(source, 2400), *rectangle)
    blue = cv2.GaussianBlur(picture[..., 2], (0, 0), 0.8)
    share = np.clip((blue - blues[0]) / (blues[1] - blues[0]), 0, 1)
    alpha = 1 - share * share * (3 - 2 * share)
    outline = np.round(np.array(empty) * picture.shape[1::-1]).astype(np.int32)
    cv2.fillPoly(alpha, [outline], 0.0)
    # Grains of canvas that stayed in the sky.
    _, labels, sizes, _ = cv2.connectedComponentsWithStats((alpha > 0.3).astype(np.uint8))
    keeps = (sizes[:, cv2.CC_STAT_AREA] > 60).astype(np.float32)
    keeps[0] = 1
    return spread_colors(picture, alpha), alpha * keeps[labels]


def spread_colors(picture: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """The color of the leaves goes on under the soft edge and beyond it, so no sky is left around them."""
    sure = (alpha > 0.85).astype(np.float32)
    total, weight = picture * sure[..., None], sure.copy()
    for reach in (2, 6, 18, 60):
        blurred, around = cv2.GaussianBlur(total, (0, 0), reach), cv2.GaussianBlur(weight, (0, 0), reach)
        hole = weight < 0.02
        total[hole] = blurred[hole] / np.maximum(around[hole], 1e-5)[:, None] * (around[hole] > 1e-4)[:, None]
        weight[hole] = (around[hole] > 1e-4).astype(np.float32)
    return np.where(sure[..., None] > 0, picture, total).astype(np.float32)


def as_thicket(picture: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Brown trees, gray trees and yellow trees become one thicket. The light of each touch stays, and a little of its own color."""
    light = picture @ np.array([0.35, 0.5, 0.15], np.float32)
    inside = light[alpha > 0.8]
    low, high = np.percentile(inside, (4, 99.3))
    light = np.clip((light - low) / (high - low), 0, 1)
    positions = [position for position, _ in LEAF_TONES]
    tones = np.stack([np.interp(light, positions, [color[channel] for _, color in LEAF_TONES]) for channel in range(3)], axis=-1)
    own = picture - picture.mean(2, keepdims=True)
    return (tones + own * 0.22).clip(0, 255).astype(np.float32)


def prepare_sprays() -> list[tuple[np.ndarray, np.ndarray]]:
    """Every spray in a square, with its stem on the left, where it melts into the dark."""
    sprays = []
    for source, rectangle, blues, empty, is_mirrored in SPRAYS.values():
        picture, alpha = keyed(source, rectangle, blues, empty)
        picture = as_thicket(picture, alpha)
        if is_mirrored:
            picture, alpha = picture[:, ::-1], alpha[:, ::-1]
        sprays.append(in_cell(np.ascontiguousarray(picture), np.ascontiguousarray(alpha), (0.22, 0.12, 0.05)))
    return sprays


def prepare_touches() -> list[tuple[np.ndarray, np.ndarray]]:
    sprays = []
    for source, rectangle, darkest in TOUCHES:
        picture = part(load(source, 2600), *rectangle)
        light = cv2.GaussianBlur(picture.max(2), (0, 0), 1.5)
        alpha = np.clip((light - darkest) / 40, 0, 1).astype(np.float32)
        sprays.append(in_cell(as_thicket(picture, alpha), alpha, (0.3, 0.24, 0.24)))
    return sprays


def in_cell(picture: np.ndarray, alpha: np.ndarray, borders: tuple[float, float, float]) -> tuple[np.ndarray, np.ndarray]:
    """Centers a spray in its square. Where the rectangle cuts through leaves, it ends leaf by leaf: borders at the stem, at the top and bottom, at the tip."""
    size = CELL - 24
    scale = size / max(alpha.shape)
    shape = (round(alpha.shape[1] * scale), round(alpha.shape[0] * scale))
    picture, alpha = (cv2.resize(layer, shape, interpolation=cv2.INTER_AREA) for layer in (picture, alpha))
    rows, columns = alpha.shape
    light = picture.mean(2)
    leaf = cv2.GaussianBlur(light, (0, 0), 1.6) - cv2.GaussianBlur(light, (0, 0), 16)
    leaf = np.clip(0.5 - leaf / 36, 0, 1)
    coarse = cv2.resize(np.random.default_rng(7).random((9, 9)).astype(np.float32), (columns, rows), interpolation=cv2.INTER_CUBIC)
    y, x = np.mgrid[0:rows, 0:columns]
    stem, side, tip = (share * size for share in borders)
    inside = np.minimum(np.minimum(x / stem, (columns - 1 - x) / tip), np.minimum(y, rows - 1 - y) / side)
    alpha = alpha * np.clip((inside - 0.5 * leaf - 0.4 * coarse) * 5, 0, 1)
    cell_picture = np.zeros((CELL, CELL, 3), np.float32)
    cell_alpha = np.zeros((CELL, CELL), np.float32)
    top = (CELL - rows) // 2
    cell_picture[top : top + rows, 12 : 12 + columns] = picture
    cell_alpha[top : top + rows, 12 : 12 + columns] = alpha
    return spread_colors(cell_picture, cell_alpha), cell_alpha


THICKET_SIZE = 2048
#: How many sprays, how large in pixels, how much light they get, and the share of single touches among them: from the bottom of the thicket to its surface.
THICKET_LAYERS = ((70, 760, 0.32, 0.45), (80, 740, 0.5, 0.65), (80, 720, 0.78, 0.8), (64, 700, 1.1, 0.92))


def stamp(layers: dict, spray: tuple, place: tuple[float, float], size: float, angle: float, is_mirrored: bool, light: float, turn: float) -> None:
    """Lays one spray on the thicket, over its own soft shadow. The thicket repeats without a seam: what leaves on one side comes back on the other."""
    picture, alpha = spray
    scale = size / CELL
    matrix = cv2.getRotationMatrix2D((CELL * 0.4, CELL / 2), angle, scale)
    if is_mirrored:
        matrix = matrix @ np.array([[1, 0, 0], [0, -1, CELL], [0, 0, 1]], np.float64)
    side = int(size * 1.5)
    matrix[:, 2] += side / 2 - np.array([CELL * 0.4, CELL / 2])
    turned = cv2.warpAffine(picture, matrix, (side, side), flags=cv2.INTER_AREA if scale < 0.6 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    cover = cv2.warpAffine(alpha, matrix, (side, side), flags=cv2.INTER_LINEAR)
    shadow = cv2.GaussianBlur(np.roll(cover, (14, 8), (0, 1)), (0, 0), 13) * 0.62
    rows = (np.arange(side) + int(place[1]) - side // 2) % THICKET_SIZE
    columns = (np.arange(side) + int(place[0]) - side // 2) % THICKET_SIZE
    window = np.ix_(rows, columns)
    under = layers["picture"][window] * (1 - shadow[..., None])
    layers["picture"][window] = under + (turned * light - under) * cover[..., None]
    layers["turn"][window] += (turn - layers["turn"][window]) * cover


def build_thicket(sprays: list, touches: list) -> None:
    generator = np.random.default_rng(1767)
    layers = {
        "picture": np.full((THICKET_SIZE, THICKET_SIZE, 3), LEAF_TONES[0][1], np.float32),
        "turn": np.full((THICKET_SIZE, THICKET_SIZE), 0.5, np.float32),
    }
    # Where light falls into the thicket, and where it is deep.
    clearings = cv2.GaussianBlur(np.pad(generator.random((9, 9)).astype(np.float32), 9, mode="wrap"), (0, 0), 0.9)[9:18, 9:18]
    clearings = (clearings - clearings.min()) / (clearings.max() - clearings.min())
    crowns = len(sprays) - 1
    for count, size, light, touch_share in THICKET_LAYERS:
        # One spray in each cell of a loose grid: even, but never in rows.
        side = int(np.ceil(np.sqrt(count)))
        for cell in generator.permutation(side * side)[:count]:
            x, y = ((np.array([cell % side, cell // side]) + generator.uniform(-0.2, 1.2, 2)) / side * THICKET_SIZE) % THICKET_SIZE
            local = clearings[int(y / THICKET_SIZE * 9) % 9, int(x / THICKET_SIZE * 9) % 9]
            angle = generator.choice([-25, 10, 155, 195]) + generator.uniform(-28, 28)
            is_mirrored = abs(angle) > 90
            brightness = light * (0.45 + 0.85 * local) * generator.uniform(0.85, 1.15)
            spray = touches[generator.integers(len(touches))] if generator.random() < touch_share else sprays[generator.integers(crowns)]
            stamp(layers, spray, (x, y), size * generator.uniform(0.75, 1.2), angle, is_mirrored, brightness, generator.uniform(0.22, 0.78))
    picture = layers["picture"]
    # Inside a spray, its lightest leaves turn first: the edge of a hole is made of touches of the brush.
    gray = picture.mean(2)
    touches = cv2.GaussianBlur(gray, (0, 0), 1.5) - cv2.GaussianBlur(gray, (0, 0), 14)
    turn = layers["turn"] + np.clip(touches / 60, -0.18, 0.18)
    save_picture(OUTPUT / "thicket.webp", bytes_of(picture))
    # Only the border of a hole reads it: half the size is enough.
    turn = cv2.resize(turn.astype(np.float32), (THICKET_SIZE // 2, THICKET_SIZE // 2), interpolation=cv2.INTER_AREA)
    save_picture(OUTPUT / "thicket-turn.webp", bytes_of(np.repeat(turn[..., None] * 255, 3, 2)))


def build_leaves() -> None:
    sprays, touches = prepare_sprays(), prepare_touches()
    # The twig stays last: it only hangs at the edges.
    atlas = [*touches[:3], *sprays]
    size = CELL * 3
    picture, alpha = np.zeros((size, size, 3), np.float32), np.zeros((size, size), np.float32)
    for index, (one, cover) in enumerate(atlas):
        window = np.s_[index // 3 * CELL : index // 3 * CELL + CELL, index % 3 * CELL : index % 3 * CELL + CELL]
        picture[window], alpha[window] = one, cover
    save_picture(OUTPUT / "sprays.webp", bytes_of(picture), bytes_of(alpha * 255))
    build_thicket(sprays, touches)


# ---------------------------------------------------------------- What stands in the park, nearer than the trees

#: Outlines drawn by hand, in shares of the part. `grabCut` then follows the border of the paint within a few pixels.
CUPID = [(0.23, 0.038), (0.3, 0.034), (0.38, 0.044), (0.42, 0.063), (0.41, 0.107), (0.44, 0.113), (0.445, 0.063), (0.47, 0.041), (0.53, 0.05), (0.58, 0.082), (0.57, 0.107), (0.52, 0.119), (0.5, 0.126), (0.53, 0.147), (0.6, 0.157), (0.68, 0.188), (0.76, 0.226), (0.81, 0.251), (0.84, 0.27), (0.83, 0.295), (0.79, 0.292), (0.765, 0.276), (0.765, 0.295), (0.755, 0.345), (0.73, 0.396), (0.68, 0.44), (0.63, 0.44), (0.82, 0.54), (0.82, 0.556), (0.77, 0.553), (0.74, 0.565), (0.7, 0.584), (0.665, 0.603), (0.668, 1), (0.272, 1), (0.27, 0.59), (0.28, 0.571), (0.22, 0.546), (0.2, 0.521), (0.155, 0.496), (0.155, 0.471), (0.21, 0.458), (0.24, 0.446), (0.2, 0.414), (0.16, 0.377), (0.15, 0.339), (0.18, 0.289), (0.25, 0.245), (0.33, 0.229), (0.42, 0.232), (0.42, 0.22), (0.44, 0.207), (0.38, 0.17), (0.34, 0.17), (0.26, 0.176), (0.16, 0.151), (0.1, 0.132), (0.11, 0.113), (0.15, 0.116), (0.18, 0.132), (0.28, 0.141), (0.33, 0.138), (0.25, 0.107), (0.225, 0.075)]  # fmt: skip
VENUS = [(0.538, 0.061), (0.574, 0.03), (0.628, 0.026), (0.69, 0.035), (0.708, 0.078), (0.69, 0.113), (0.663, 0.13), (0.659, 0.147), (0.69, 0.173), (0.681, 0.191), (0.668, 0.195), (0.699, 0.225), (0.704, 0.247), (0.771, 0.251), (0.771, 0.286), (0.758, 0.321), (0.78, 0.334), (0.78, 0.364), (0.753, 0.377), (0.744, 0.433), (0.717, 0.446), (0.699, 0.503), (0.681, 0.563), (0.663, 0.607), (0.655, 0.65), (0.717, 0.659), (0.771, 0.719), (0.771, 0.776), (0.91, 0.78), (0.91, 0.828), (0.985, 0.832), (0.985, 1), (0, 1), (0, 0.84), (0.242, 0.836), (0.242, 0.78), (0.296, 0.771), (0.233, 0.745), (0.242, 0.711), (0.287, 0.693), (0.251, 0.659), (0.242, 0.633), (0.287, 0.607), (0.251, 0.589), (0.215, 0.581), (0.161, 0.563), (0.179, 0.537), (0.215, 0.52), (0.179, 0.52), (0.148, 0.503), (0.17, 0.485), (0.215, 0.477), (0.179, 0.468), (0.117, 0.459), (0.063, 0.442), (0.063, 0.425), (0.108, 0.425), (0.143, 0.433), (0.143, 0.399), (0.179, 0.381), (0.242, 0.381), (0.296, 0.407), (0.314, 0.433), (0.332, 0.425), (0.323, 0.39), (0.341, 0.355), (0.368, 0.364), (0.368, 0.329), (0.403, 0.277), (0.439, 0.243), (0.448, 0.191), (0.475, 0.139), (0.52, 0.126), (0.538, 0.113), (0.525, 0.087)]  # fmt: skip
LOVER = [(0.3, 0.11), (0.34, 0.07), (0.4, 0.07), (0.455, 0.1), (0.45, 0.14), (0.43, 0.155), (0.47, 0.17), (0.49, 0.19), (0.56, 0.19), (0.62, 0.22), (0.68, 0.27), (0.75, 0.32), (0.745, 0.4), (0.74, 0.47), (0.755, 0.5), (0.72, 0.52), (0.645, 0.525), (0.665, 0.57), (0.7, 0.69), (0.69, 0.72), (0.68, 0.79), (0.57, 0.815), (0.42, 0.85), (0.4, 0.89), (0.27, 0.895), (0.25, 0.905), (0.2, 0.9), (0.15, 0.86), (0.12, 0.75), (0.13, 0.7), (0.1, 0.66), (0.13, 0.59), (0.17, 0.58), (0.24, 0.6), (0.26, 0.5), (0.24, 0.46), (0.25, 0.38), (0.29, 0.35), (0.3, 0.27), (0.33, 0.24), (0.32, 0.22), (0.3, 0.2), (0.29, 0.15)]  # fmt: skip
LOVER_GAP = [(0.355, 0.395), (0.4, 0.4), (0.46, 0.445), (0.498, 0.49), (0.47, 0.525), (0.435, 0.54), (0.41, 0.575), (0.33, 0.58), (0.3, 0.595), (0.28, 0.585), (0.33, 0.49)]
LADY = [(0.46, 0.24), (0.47, 0.22), (0.52, 0.21), (0.57, 0.22), (0.585, 0.27), (0.59, 0.33), (0.56, 0.34), (0.555, 0.38), (0.53, 0.4), (0.57, 0.4), (0.6, 0.39), (0.58, 0.35), (0.62, 0.335), (0.65, 0.34), (0.7, 0.31), (0.76, 0.27), (0.79, 0.255), (0.81, 0.23), (0.845, 0.235), (0.83, 0.27), (0.77, 0.3), (0.72, 0.35), (0.68, 0.375), (0.67, 0.42), (0.63, 0.46), (0.66, 0.48), (0.74, 0.5), (0.77, 0.54), (0.8, 0.595), (0.87, 0.65), (0.92, 0.73), (0.95, 0.86), (0.93, 0.87), (0.84, 0.89), (0.83, 0.94), (0.8, 0.945), (0.77, 0.91), (0.72, 0.92), (0.71, 0.95), (0.68, 0.93), (0.62, 0.91), (0.53, 0.91), (0.5, 0.87), (0.4, 0.89), (0.34, 0.88), (0.28, 0.86), (0.265, 0.78), (0.3, 0.73), (0.36, 0.72), (0.31, 0.69), (0.28, 0.62), (0.29, 0.56), (0.33, 0.54), (0.4, 0.54), (0.42, 0.52), (0.41, 0.47), (0.37, 0.44), (0.34, 0.4), (0.31, 0.43), (0.31, 0.48), (0.28, 0.47), (0.24, 0.43), (0.235, 0.4), (0.26, 0.37), (0.2, 0.3), (0.16, 0.25), (0.155, 0.23), (0.18, 0.23), (0.22, 0.28), (0.28, 0.35), (0.34, 0.37), (0.42, 0.4), (0.49, 0.385), (0.48, 0.35), (0.455, 0.3)]  # fmt: skip
LADY_PART = (0.33, 0.8, 0.43, 0.9)
#: Empty border around each cut-out, in shares of its width.
MARGIN = 0.05


def cut_out(picture: np.ndarray, outline: list, gaps: list = (), reach: float = 0.012) -> tuple[np.ndarray, np.ndarray]:
    """Follows the real border of the paint, near an outline drawn by hand."""
    rows, columns = picture.shape[:2]
    drawn = np.zeros((rows, columns), np.uint8)
    cv2.fillPoly(drawn, [np.round(np.array(outline) * (columns, rows)).astype(np.int32)], 1)
    for gap in gaps:
        cv2.fillPoly(drawn, [np.round(np.array(gap) * (columns, rows)).astype(np.int32)], 0)
    size = max(round(reach * columns), 2)
    brush = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * size + 1, 2 * size + 1))
    labels = np.where(drawn > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    labels[cv2.erode(drawn, brush, borderValue=1) > 0] = cv2.GC_FGD
    labels[cv2.dilate(drawn, brush) == 0] = cv2.GC_BGD
    cv2.setRNGSeed(1767)
    cv2.grabCut(bytes_of(picture)[..., ::-1].copy(), labels, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    inside = np.isin(labels, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.float32)
    inside = cv2.morphologyEx(inside, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return picture, np.clip(cv2.GaussianBlur(inside, (0, 0), 1.3) * 1.5 - 0.35, 0, 1)


def save_piece(name: str, picture: np.ndarray, alpha: np.ndarray, width: int) -> None:
    """Crops to what is seen, leaves an empty border, and writes the file."""
    rows, columns = np.where(alpha > 0.05)
    top, bottom, left, right = rows.min(), rows.max() + 1, columns.min(), columns.max() + 1
    border = round((right - left) * MARGIN)
    frame = ((border, border), (border, border))
    alpha = np.pad(alpha[top:bottom, left:right], frame)
    picture = np.pad(picture[top:bottom, left:right], (*frame, (0, 0)), mode="edge")
    shape = (width, round(width * alpha.shape[0] / alpha.shape[1]))
    picture = cv2.resize(spread_colors(picture, alpha), shape, interpolation=cv2.INTER_AREA)
    save_picture(OUTPUT / f"{name}.webp", bytes_of(picture), bytes_of(cv2.resize(alpha, shape, interpolation=cv2.INTER_AREA) * 255))


def sunk(alpha: np.ndarray, start: float) -> np.ndarray:
    """The foot of a thing disappears into the grass."""
    y = np.linspace(0, 1, alpha.shape[0])[:, None]
    return alpha * np.clip((1 - y) / (1 - start), 0, 1).astype(np.float32)


def ragged(alpha: np.ndarray) -> np.ndarray:
    """Hides the straight sides of a crop: flowers stop at a different distance from them everywhere."""
    rows, columns = alpha.shape
    noise = cv2.resize(np.random.default_rng(1771).random((14, 9)).astype(np.float32), (columns, rows), interpolation=cv2.INTER_CUBIC)
    x, y = np.linspace(0, 1, columns)[None], np.linspace(0, 1, rows)[:, None] * rows / columns
    side = np.minimum(np.minimum(x, 1 - x), np.minimum(y, y.max() - y))
    return (alpha * np.clip((side - 0.04 - 0.16 * noise) / 0.035, 0, 1)).astype(np.float32)


def flowers(picture: np.ndarray, outline: list, darkest: float, softness: float = 14) -> tuple[np.ndarray, np.ndarray]:
    """Roses and leaves that catch the light. What stays dark around them belongs to the thicket."""
    light = cv2.GaussianBlur(picture.max(2), (0, 0), 1.2)
    alpha = np.clip((light - darkest) / 38, 0, 1) * feathered(picture.shape[:2], outline, softness)
    return picture, alpha.astype(np.float32)


def build_pieces() -> None:
    picture, alpha = cut_out(part(load("reverie", 2184), 0.38, 0.19, 0.72, 0.62), CUPID)
    # White marble in the open air, instead of a brown evening.
    marble = picture * 0.6 + picture.mean(2, keepdims=True) * 0.4
    save_piece("cupid", graded(marble, (1.07, 1.06, 1.04), 0.85), alpha, 480)

    picture, alpha = cut_out(part(load("meeting", 2600), 0.28, 0.23, 0.57, 0.68), VENUS)
    save_piece("venus", graded(picture, (1.12, 1.1, 1.0), 0.85), sunk(alpha, 0.9), 520)

    picture, alpha = cut_out(part(load("meeting", 2600), 0.64, 0.6, 1, 0.88), LOVER, [LOVER_GAP])
    save_piece("lover", graded(picture, (1.08, 1.06, 1.0), 0.9), alpha, 560)

    picture, alpha = cut_out(part(load("nga-swing", 3422), *LADY_PART), LADY, reach=0.02)
    save_piece("lady", picture, alpha, 256)

    urn = part(load("pursuit", 2490), 0, 0.42, 0.3, 0.74)
    body, alpha = cut_out(urn, [(0.21, 0.42), (0.3, 0.405), (0.5, 0.405), (0.57, 0.43), (0.65, 0.47), (0.66, 0.53), (0.61, 0.585), (0.56, 0.6), (0.54, 0.72), (0.55, 0.8), (0.22, 0.8), (0.23, 0.72), (0.2, 0.6), (0.12, 0.56), (0.1, 0.52), (0.13, 0.47), (0.2, 0.455)])
    blades = np.clip(((urn[..., 0] + urn[..., 1]) / 2 - urn[..., 2] - 14) / 22, 0, 1) * feathered(urn.shape[:2], [(0.02, 0.5), (0.02, 0.3), (0.1, 0.16), (0.3, 0.12), (0.5, 0.04), (0.6, 0.1), (0.6, 0.3), (0.58, 0.36), (0.62, 0.42), (0.2, 0.43), (0.08, 0.5)], 6)
    roses = flowers(urn, [(0, 0.72), (0.1, 0.72), (0.25, 0.68), (0.5, 0.68), (0.62, 0.75), (0.66, 1), (0, 1)], 42)[1]
    save_piece("urn", graded(body, (1.02, 1.05, 1.05), 0.9), sunk(np.maximum(np.maximum(alpha, blades), roses), 0.86).astype(np.float32), 480)

    picture, alpha = flowers(part(load("meeting", 2600), 0.82, 0.77, 1, 1), [(0.3, 0.3), (0.4, 0.06), (0.5, 0.1), (0.7, 0.18), (1.1, 0.14), (1.1, 1.1), (0.3, 1.1), (0.1, 0.96), (0.2, 0.78), (0.3, 0.7), (0.2, 0.5)], 62)
    save_piece("pink-roses", graded(picture, (1.08, 1.04, 1.04), 0.86), ragged(alpha), 560)
    picture, alpha = flowers(part(load("pursuit", 2490), 0.8, 0.55, 1, 0.8), [(0.3, 0.4), (0.38, 0.39), (0.5, 0.4), (0.56, 0.36), (0.56, 0.3), (0.64, 0.29), (0.8, 0.24), (0.9, 0.23), (0.97, 0.33), (0.99, 0.5), (0.99, 0.89), (0.93, 0.9), (0.85, 0.9), (0.72, 0.89), (0.65, 0.83), (0.62, 0.8), (0.7, 0.75), (0.64, 0.7), (0.66, 0.64), (0.57, 0.62), (0.5, 0.61), (0.42, 0.57), (0.41, 0.5), (0.31, 0.49)], 84, 5)
    save_piece("white-roses", graded(picture, (1.0, 1.02, 1.05), 0.95), ragged(alpha), 480)


# ---------------------------------------------------------------- What the leaves had kept, and the swing that holds the canvas

BOUQUET = [(0.465, 0.078), (0.715, 0.23), (0.7, 0.28), (0.64, 0.315), (0.655, 0.375), (0.675, 0.42), (0.69, 0.45), (0.75, 0.43), (0.83, 0.43), (0.885, 0.44), (0.89, 0.5), (0.875, 0.56), (0.885, 0.6), (0.88, 0.635), (0.82, 0.675), (0.74, 0.685), (0.7, 0.77), (0.692, 0.9), (0.6, 0.935), (0.56, 0.87), (0.5, 0.78), (0.42, 0.66), (0.35, 0.57), (0.285, 0.46), (0.29, 0.38), (0.315, 0.345), (0.37, 0.355), (0.43, 0.335), (0.45, 0.2)]  # fmt: skip
SPANIEL = [(0.225, 0.16), (0.3, 0.137), (0.345, 0.2), (0.39, 0.145), (0.43, 0.137), (0.48, 0.097), (0.53, 0.073), (0.58, 0.11), (0.625, 0.2), (0.665, 0.32), (0.685, 0.44), (0.675, 0.56), (0.655, 0.68), (0.65, 0.8), (0.62, 0.84), (0.5, 0.83), (0.43, 0.84), (0.34, 0.89), (0.29, 0.91), (0.258, 0.88), (0.262, 0.83), (0.235, 0.84), (0.19, 0.82), (0.165, 0.76), (0.17, 0.65), (0.13, 0.58), (0.115, 0.52), (0.13, 0.39), (0.17, 0.32), (0.2, 0.24)]  # fmt: skip


def build_finds() -> None:
    paint_slipper()

    # Both are in "The Love Letter" of the same painter: a bouquet wrapped around a letter, and the dog that guards its reader.
    picture, alpha = cut_out(part(load("love-letter", 3164), 0.29, 0.295, 0.51, 0.46), BOUQUET, reach=0.008)
    save_piece("letter", graded(picture, (1.06, 1.06, 1.08), 0.92), alpha, 448)
    picture, alpha = cut_out(part(load("love-letter", 3164), 0.66, 0.62, 1, 0.79), SPANIEL, reach=0.012)
    save_piece("spaniel", graded(picture, (1.04, 1.04, 1.04), 0.95), alpha, 448)

    twig, alpha = keyed("horse-and-rider", (0.45, 0.085, 0.73, 0.275), (150, 188), [(0, 0.45), (0.22, 0.55), (0.22, 1), (0, 1)])
    edge = np.minimum(np.linspace(0, 12, alpha.shape[1]), np.linspace(12, 0, alpha.shape[1]))[None].clip(0, 1)
    save_piece("golden-twig", graded(twig, (1.0, 0.95, 0.8), 1.15), (alpha * edge).astype(np.float32), 640)

    # Carnations: the roses of "The Meeting", in the color of her garters.
    picture, alpha = flowers(part(load("meeting", 2600), 0.9, 0.82, 1, 0.91), [(0.02, 0.3), (0.25, 0.02), (0.7, 0), (0.97, 0.1), (0.97, 0.6), (0.8, 0.95), (0.3, 0.97), (0.05, 0.7)], 58, 8)
    redness = np.clip((picture[..., 0] - picture[..., 1] - 18) / 30, 0, 1)[..., None]
    save_piece("red-flowers", graded(picture, (1, 1, 1), 0.9) * (1 - redness * (1 - np.array([1.1, 0.42, 0.4], np.float32))), alpha, 448)


#: The slipper of the lady, seen from its side: the toe points to the right, the heel is curved as they were under Louis XV.
SLIPPER_BED = [(0.085, 0.37), (0.12, 0.335), (0.2, 0.36), (0.32, 0.43), (0.46, 0.53), (0.6, 0.62), (0.56, 0.68), (0.42, 0.61), (0.28, 0.5), (0.16, 0.43)]
SLIPPER_SOLE = [(0.085, 0.385), (0.16, 0.43), (0.28, 0.5), (0.42, 0.61), (0.56, 0.71), (0.72, 0.765), (0.88, 0.755), (0.965, 0.7), (0.945, 0.765), (0.84, 0.81), (0.7, 0.815), (0.54, 0.755), (0.4, 0.655), (0.27, 0.56), (0.15, 0.49)]
SLIPPER_HEEL = [(0.1, 0.4), (0.2, 0.46), (0.31, 0.54), (0.27, 0.62), (0.235, 0.71), (0.235, 0.8), (0.265, 0.88), (0.275, 0.925), (0.15, 0.925), (0.155, 0.87), (0.155, 0.77), (0.135, 0.66), (0.105, 0.54)]
SLIPPER_TOP = [(0.43, 0.6), (0.435, 0.5), (0.46, 0.4), (0.505, 0.33), (0.56, 0.345), (0.65, 0.44), (0.76, 0.545), (0.88, 0.62), (0.97, 0.69), (0.95, 0.735), (0.84, 0.775), (0.7, 0.775), (0.56, 0.715)]

#: A part of "The Love Letter" with nothing on it but paint and canvas.
SLIPPER_CLOTH = (0.1, 0.2, 0.34, 0.345)


def curve(points: list[tuple[float, float]], size: tuple[int, int]) -> np.ndarray:
    """A round line through all the points (Catmull-Rom)."""
    corners = np.array(points) * size
    share = np.linspace(0, 1, 12, endpoint=False)[:, None]
    parts = []
    for index in range(len(corners)):
        before, start, end, after = (corners[(index + step) % len(corners)] for step in (-1, 0, 1, 2))
        parts.append(0.5 * (2 * start + (end - before) * share + (2 * before - 5 * start + 4 * end - after) * share**2 + (3 * start - before - 3 * end + after) * share**3))
    return np.round(np.concatenate(parts)).astype(np.int32)


def paint_slipper() -> None:
    """Pink satin in short strokes, as on the dress. The one in the painting is too small to be seen from close."""
    width, height = 1024, 768
    generator = np.random.default_rng(1767)
    picture, alpha = np.zeros((height, width, 3), np.float32), np.zeros((height, width), np.float32)

    def brush(outline: list, dark: tuple, light: tuple, sun: tuple[float, float], flow, count: int, thickness: int) -> None:
        """Fills a shape with strokes that follow `flow`, darker away from the light."""
        mask = np.zeros((height, width), np.float32)
        cv2.fillPoly(mask, [curve(outline, (width, height))], 1.0, cv2.LINE_AA)
        depth = cv2.GaussianBlur(mask, (0, 0), 26)
        slope_y, slope_x = np.gradient(depth)
        # The border that looks at the sun is lit, the other one is not.
        shade = np.clip(0.5 + (slope_x * sun[0] + slope_y * sun[1]) * 34, 0, 1)
        layer = np.full((height, width, 3), dark, np.float32) * 0.7 + np.array(light, np.float32) * 0.3
        ys, xs = np.where(mask > 0.5)
        for index in generator.integers(0, len(xs), count):
            x, y = int(xs[index]), int(ys[index])
            tone = float(np.clip(shade[y, x] + generator.normal(0, 0.13), 0, 1.15))
            color = [float(d + (l - d) * tone) for d, l in zip(dark, light)]
            angle, length = flow(x / width, y / height) + generator.normal(0, 0.12), generator.uniform(18, 60)
            across = np.array([np.cos(angle), np.sin(angle)]) * length / 2
            bend = np.array([-across[1], across[0]]) * generator.uniform(-0.18, 0.18)
            points = np.array([(x, y) - across, (x, y) + bend, (x, y) + across])
            cv2.polylines(layer, [np.round(points).astype(np.int32)], False, color, int(generator.integers(thickness // 2, thickness + 1)), cv2.LINE_AA)
        layer = cv2.GaussianBlur(layer, (0, 0), 1.6)
        picture[:] = picture * (1 - mask[..., None]) + layer * mask[..., None]
        alpha[:] = np.maximum(alpha, mask)

    down_to_toe = lambda x, y: 0.62 + 0.25 * np.sin(x * 7)  # noqa: E731
    brush(SLIPPER_HEEL, (120, 74, 66), (238, 190, 170), (1, 0.4), lambda x, y: 1.5, 700, 9)
    brush(SLIPPER_SOLE, (74, 40, 34), (176, 112, 84), (0.2, 1), down_to_toe, 500, 7)
    brush(SLIPPER_BED, (150, 112, 92), (250, 232, 204), (-0.4, -1), down_to_toe, 700, 8)
    brush(SLIPPER_TOP, (168, 66, 66), (252, 190, 176), (0.5, 1), lambda x, y: 0.75 - 0.35 * x, 2600, 11)

    def stroke(points: list, color: tuple, thickness: int) -> None:
        whole = curve([*points, *points[-2:0:-1]], (width, height))[: 12 * (len(points) - 1) + 1]
        for place, (start, end) in enumerate(zip(whole[:-1], whole[1:])):
            # The brush is put down, pressed and lifted.
            pressed = np.sin(np.pi * (place + 0.6) / len(whole)) ** 0.6
            cv2.line(picture, tuple(int(v) for v in start), tuple(int(v) for v in end), color, max(round(thickness * pressed), 1), cv2.LINE_AA)

    # Three thick touches of light, each put down once, and one of shade. Then the braid around the opening, in pieces.
    for points, color, thickness in (
        ([(0.5, 0.52), (0.55, 0.61), (0.65, 0.69)], (190, 86, 84), 26),
        ([(0.55, 0.415), (0.6, 0.47), (0.665, 0.535)], (255, 226, 212), 30),
        ([(0.75, 0.6), (0.8, 0.635), (0.85, 0.66)], (255, 214, 202), 24),
        ([(0.19, 0.57), (0.18, 0.66), (0.19, 0.75)], (252, 216, 198), 24),
        ([(0.445, 0.57), (0.45, 0.5), (0.465, 0.44)], (250, 222, 196), 18),
        ([(0.15, 0.365), (0.21, 0.385), (0.29, 0.425)], (255, 244, 222), 15),
    ):
        stroke(points, color, thickness)
    picture = cv2.GaussianBlur(picture, (0, 0), 2.6)

    # A rosette of ribbon on top, loop by loop.
    heart = np.array([0.525, 0.335])
    for ring, (radius, count, color) in enumerate((((0.085, 9, (214, 112, 108))), ((0.066, 8, (242, 160, 148))), ((0.042, 6, (255, 206, 192))))):
        for petal in range(count):
            angle = petal / count * 2 * np.pi + ring * 0.4
            middle = heart + np.array([np.cos(angle), np.sin(angle) * 1.15]) * radius * 0.6
            loop = [tuple(middle + np.array([np.cos(turn), np.sin(turn) * 1.3]) * radius * 0.42 * generator.uniform(0.85, 1.15)) for turn in np.linspace(0, 2 * np.pi, 7, endpoint=False)]
            outline = curve(loop, (width, height))
            tint = np.array(color, np.float32) * generator.uniform(0.86, 1.06)
            for target, value in ((picture, tuple(float(v) for v in tint)), (alpha, 1.0)):
                cv2.fillPoly(target, [outline], value, cv2.LINE_AA)
            cv2.polylines(picture, [outline[:40]], False, tuple(float(v) for v in tint * 0.72), 3, cv2.LINE_AA)
            cv2.polylines(picture, [outline[48:70]], False, tuple(float(v) for v in np.minimum(tint * 1.2, 255)), 4, cv2.LINE_AA)
    cv2.circle(picture, tuple(int(v) for v in heart * (width, height)), 15, (255, 236, 214), -1, cv2.LINE_AA)

    # Nothing painted by hand has an even border: the whole shape trembles, and its edge breaks on the canvas.
    tremble = [cv2.GaussianBlur(generator.normal(0, 1, (height, width)).astype(np.float32), (0, 0), 16) * 250 for _ in range(2)]
    down, across = np.mgrid[0:height, 0:width].astype(np.float32)
    picture, alpha = (cv2.remap(layer, across + tremble[0], down + tremble[1], cv2.INTER_LINEAR) for layer in (picture, alpha))

    # The canvas of "The Love Letter", with the cracks and the ridges of its paint: the spaniel and the bouquet have it too.
    cloth = cv2.cvtColor(cv2.resize(part(load("love-letter", 3164), *SLIPPER_CLOTH), (width, height), interpolation=cv2.INTER_AREA).astype(np.float32), cv2.COLOR_RGB2GRAY)
    weave = cloth - cv2.GaussianBlur(cloth, (0, 0), 5)
    weave = weave / weave.std() * 13
    broken = np.clip((cv2.GaussianBlur(alpha, (0, 0), 5) - 0.42 + weave / 110) * 6, 0, 1) * (alpha > 0.02)
    save_piece("slipper", (picture + weave[..., None]).clip(0, 255), cv2.GaussianBlur(broken, (0, 0), 1.2).astype(np.float32), 384)


def lit_tube(v: np.ndarray) -> np.ndarray:
    """Light on something round, seen from the side: from its upper edge (0) to its lower edge (1)."""
    return 0.34 + 0.8 * np.exp(-(((v - 0.3) / 0.26) ** 2)) + 0.12 * np.exp(-(((v - 0.95) / 0.1) ** 2))


def build_swing() -> None:
    """The rope and its ribbon repeat along their length. The seat is as wide as the canvas."""
    generator = np.random.default_rng(81)
    # Rope: three strands that turn around each other.
    width, height = 128, 512
    v, along = np.meshgrid((np.arange(width) + 0.5) / width, np.arange(height) / height)
    across = np.arcsin(np.clip((v - 0.5) * 2.2, -1, 1)) / np.pi
    strand = (along * 6 + across * 1.5) % 1
    groove = np.clip(np.sin(strand * np.pi), 0, 1) ** 0.55
    fiber = cv2.GaussianBlur(np.tile(generator.normal(0, 1, (height, width)), (3, 1)).astype(np.float32), (0, 0), sigmaX=0.8, sigmaY=3)[height : 2 * height]
    light = lit_tube(v) * (0.42 + 0.62 * groove) + fiber * 0.11
    rope = np.array([186, 152, 96], np.float32) * light[..., None]
    fringe = np.abs(v - 0.5) * 2 + fiber * 0.12 + (1 - groove) * 0.1
    save_picture(OUTPUT / "rope.webp", bytes_of(rope), bytes_of(np.clip((0.92 - fringe) * 9, 0, 1) * 255))

    # Ribbon: pale blue silk, as on the dresses of Fragonard, wound around the rope.
    turn = (along * 2 + across * 1.05 + 0.03 * np.sin(along * 25.13)) % 1
    band = np.clip((0.40 - np.abs(turn - 0.5)) * 26, 0, 1)
    fold = 0.72 + 0.4 * np.sin(turn * 21 + fiber) * np.clip(1 - np.abs(turn - 0.5) * 3, 0, 1) + fiber * 0.05
    silk = np.array([128, 160, 178], np.float32) * (lit_tube(v) * fold * 1.12)[..., None]
    silk += np.clip(lit_tube(v) * fold - 0.95, 0, 1)[..., None] * 170
    round_edge = np.clip((0.99 - np.abs(v - 0.5) * 2) * 12, 0, 1)
    save_picture(OUTPUT / "ribbon.webp", bytes_of(silk), bytes_of(band * round_edge * 255))

    # Seat: a crimson velvet cushion over a carved and gilded edge.
    width, height = 2048, 176
    u, v = np.meshgrid(np.arange(width) / width, np.arange(height) / height)
    pile = cv2.GaussianBlur(generator.normal(0, 1, (height, width)).astype(np.float32), (0, 0), sigmaX=5, sigmaY=1.6)
    sag = 0.05 * np.sin(u * np.pi)
    cushion = np.clip((v - 0.06 + sag) / 0.5, 0, 1)
    worn = cv2.resize(generator.random((4, 40)).astype(np.float32), (width, height), interpolation=cv2.INTER_CUBIC)
    glow = 0.30 + 0.75 * np.exp(-(((cushion - 0.3) / 0.2) ** 2)) * (0.6 + 0.6 * worn) + 0.16 * np.exp(-(((cushion - 0.9) / 0.1) ** 2)) + pile * 0.12
    velvet = np.array([150, 30, 34], np.float32) * glow[..., None] + np.clip(glow - 0.85, 0, 1)[..., None] * np.array([150, 70, 60], np.float32)
    edge = np.clip((v - 0.56) / 0.42, 0, 1)
    # Carving: a row of small leaves between two rods.
    leaves = np.abs(np.sin(u * np.pi * 46 + np.sin(edge * 3.1) * 1.1))
    rods = np.exp(-(((edge - 0.1) / 0.07) ** 2)) + np.exp(-(((edge - 0.9) / 0.08) ** 2))
    carving = 0.26 + 0.7 * rods + 0.62 * leaves**0.7 * np.exp(-(((edge - 0.45) / 0.22) ** 2)) + pile * 0.07
    gold = np.array([172, 122, 52], np.float32) * carving[..., None] + np.clip(carving - 0.8, 0, 1)[..., None] * np.array([190, 170, 110], np.float32)
    seat = np.where((v > 0.56)[..., None], gold, velvet)
    seat *= (1 - 0.6 * np.exp(-(((v - 0.57) / 0.035) ** 2)))[..., None]
    # Its two ends are round and turn away from the light.
    ends = np.minimum(u, 1 - u) * width / height
    seat *= (0.45 + 0.55 * np.clip(ends / 0.9, 0, 1) ** 0.6)[..., None]
    corner = np.clip((ends - 0.34 + 0.34 * np.sqrt(np.clip(1 - ((v - 0.5) * 2) ** 2, 0, 1))) * 30, 0, 1)
    save_picture(OUTPUT / "seat.webp", bytes_of(cv2.GaussianBlur(seat.astype(np.float32), (0, 0), 0.8)), bytes_of(corner * np.clip((0.985 - v) * 60, 0, 1) * 255))

    # Fringe: threads of gold that hang from the seat, in bunches.
    height = 128
    u, v = np.meshgrid(np.arange(width) / width, np.arange(height) / height)
    count = 340
    sway = 0.12 * np.sin(u * 60) * v
    thread = np.abs(((u * count + sway * 2) % 1) - 0.5) * 2
    length = 0.72 + 0.16 * np.abs(np.sin(u * np.pi * 34)) + 0.06 * np.repeat(generator.random(count + 1), width // count + 1)[:width][None]
    body = np.clip((0.86 - thread) * 4, 0, 1) * np.clip((length - v) * 22, 0, 1)
    band = v < 0.16
    shine = 0.4 + 0.55 * (1 - thread) * (1 - 0.45 * v) + 0.25 * np.sin(u * np.pi * 68) ** 2
    fringe = np.array([196, 146, 66], np.float32) * np.where(band, 0.5 + 0.7 * np.sin(u * np.pi * 170) ** 2, shine)[..., None]
    fade = np.clip(np.minimum(u, 1 - u) * 90, 0, 1)
    save_picture(OUTPUT / "fringe.webp", bytes_of(fringe), bytes_of(np.where(band, 1, body) * fade * 255))


PARTS = {"park-wide": build_wide_park, "park-tall": build_tall_park, "leaves": build_leaves, "pieces": build_pieces, "finds": build_finds, "swing": build_swing}

if __name__ == "__main__":
    for name in sys.argv[1:] or PARTS:
        PARTS[name]()
