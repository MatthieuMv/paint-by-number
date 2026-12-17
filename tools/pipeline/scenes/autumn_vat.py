"""The vat where the painting stands, and the dark ground behind it.

    python -m scenes.autumn_vat

The staves are built by code around a cylinder, with the grain of the old barrel that Autumn wears as a coat: same wood, another
barrel. The hoops are willow stems twisted in pairs, like his. Sizes are in painting units, seen from the framed view.
"""

import cv2
import numpy as np
from PIL import Image

from build_painting import PIPELINE_FOLDER
from scene_files import save_picture

Image.MAX_IMAGE_PIXELS = None
# Historical cellar studies stay separate from the shared vineyard artwork.
FOLDER = PIPELINE_FOLDER / "source" / "autumn-cellar"
FOLDER.mkdir(parents=True, exist_ok=True)
SEED = 1573
PIXELS_PER_UNIT = 146
HALF_WIDTH = 7.0
TOP, BOTTOM = -5.95, -14.95
RIM = {"y": -7.05, "radius": 6.3, "height": 0.62}
STAVES = 13
# How much wider the vat is one unit lower.
SPLAY = 0.017
STAVE_THICKNESS = 0.13
HOOPS = [(1.32, 0.17), (4.3, 0.19)]
# Calm parts of the wood in the painting: left, top, right, bottom, in hundredths.
WOOD = [(42.6, 75.2, 48.6, 82.6), (57.2, 85, 61.4, 92.4), (62.2, 71.4, 66.2, 77.4), (42.4, 87.6, 45.6, 92.6), (69.6, 69.6, 73, 74.4)]
GROUND = np.array([23, 11, 12], np.float32)


def wood_patches() -> list[np.ndarray]:
    image = Image.open(PIPELINE_FOLDER / "source" / "autumn.jpg").convert("RGB")
    patches = []
    for left, top, right, bottom in WOOD:
        box = [round(value * size / 100) for value, size in zip((left, top, right, bottom), (image.width, image.height) * 2)]
        patch = np.asarray(image.crop(box).resize((200, 520), Image.LANCZOS)).astype(np.float32)
        # The photograph is bluish, and each part has its own light: keeps the grain, gives one color of oak.
        flat = cv2.GaussianBlur(patch, (0, 0), 60)
        patches.append(np.clip(patch / flat * np.array([150, 118, 76], np.float32), 0, 255))
    return patches


def sample(patch: np.ndarray, across: np.ndarray, along: np.ndarray) -> np.ndarray:
    """Along the grain, copies in a mirror follow each other: the wood is calm enough to hide it."""
    height, width = patch.shape[:2]
    turn = np.abs(((along % 2) + 2) % 2 - 1)
    return cv2.remap(patch, (across * (width - 1)).astype(np.float32), (turn * (height - 1)).astype(np.float32), cv2.INTER_LINEAR)


def streaks(shape: tuple[int, int], generator: np.random.Generator, length: float, width: float) -> np.ndarray:
    noise = cv2.GaussianBlur(generator.normal(0, 1, shape).astype(np.float32), (0, 0), sigmaX=width, sigmaY=length)
    return noise / noise.std()


def places(height_units: float, top: float) -> tuple[np.ndarray, np.ndarray]:
    columns = np.arange(round(2 * HALF_WIDTH * PIXELS_PER_UNIT))
    rows = np.arange(round(height_units * PIXELS_PER_UNIT))
    x, y = np.meshgrid(columns / PIXELS_PER_UNIT - HALF_WIDTH, top - rows / PIXELS_PER_UNIT)
    return x.astype(np.float32), y.astype(np.float32)


def cover(x: np.ndarray, start: float, end: float, soft: float) -> np.ndarray:
    return np.clip((x - start) / soft + 0.5, 0, 1) * np.clip((end - x) / soft + 0.5, 0, 1)


def staves(angle: np.ndarray, depth: np.ndarray, patches: list[np.ndarray], generator: np.random.Generator, count: int) -> tuple[np.ndarray, np.ndarray]:
    """Color of the wood, and how far each stave stands above the rim."""
    position = (angle / np.pi + 0.5) * count
    index = np.clip(np.floor(position), 0, count - 1).astype(int)
    across = position - index
    rgb = np.zeros((*angle.shape, 3), np.float32)
    raised = np.zeros(angle.shape, np.float32)
    for stave in range(count):
        mine = index == stave
        patch = patches[generator.integers(len(patches))]
        if generator.random() < 0.5:
            patch = patch[:, ::-1]
        shift, stretch, tone, warm = generator.random(), generator.uniform(2.4, 3.4), generator.uniform(0.82, 1.14), generator.uniform(-0.05, 0.05)
        color = sample(patch, np.clip(across, 0, 1), depth / stretch + shift) * tone * np.array([1 + warm, 1, 1 - warm])
        rgb = np.where(mine[..., None], color, rgb)
        raised = np.where(mine, generator.uniform(-0.07, 0.07) + (across - 0.5) * generator.uniform(-0.05, 0.05), raised)
    # A worn edge catches the light on the left of each stave, and the joint is dark.
    edge = np.exp(-(((across - 0.06) / 0.035) ** 2)) * 0.34
    joint = np.exp(-((np.minimum(across, 1 - across) / 0.028) ** 2))
    side = np.clip((across - 0.86) / 0.14, 0, 1) * 0.3
    rgb = rgb * (1 + edge - side)[..., None] * (1 - 0.86 * joint)[..., None]
    return rgb, raised


def hoop(x: np.ndarray, distance: np.ndarray, thickness: float, generator: np.random.Generator) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Two willow stems that turn around each other. Returns their color, their cover, and the shadow they throw on the wood."""
    rgb, alpha = np.zeros((*x.shape, 3), np.float32), np.zeros(x.shape, np.float32)
    phase = generator.uniform(0, 6)
    turn = x * 1.15 + phase + 0.5 * np.sin(x * 0.7)
    bark = cv2.GaussianBlur(generator.normal(0, 1, x.shape).astype(np.float32), (0, 0), sigmaX=26, sigmaY=1.6)
    bark /= bark.std()
    wobble = 0.018 * np.sin(x * 5.1 + phase) + 0.012 * np.sin(x * 11.7)
    for stem in (0, 1):
        sign = 1 if stem else -1
        middle = sign * thickness * 0.52 * np.sin(turn) + wobble * sign
        in_front = sign * np.cos(turn) > 0
        across = (distance - middle) / (thickness * 0.62)
        inside = np.clip((1 - np.abs(across)) * thickness * 0.62 * PIXELS_PER_UNIT, 0, 1)
        round_light = np.clip(0.36 + 0.95 * np.sqrt(np.clip(1 - across**2, 0, 1)) * np.clip(0.62 - 0.55 * across, 0, 1), 0, 1.3)
        color = np.array([112, 66, 46], np.float32) * round_light[..., None] * (1 + 0.16 * bark[..., None])
        color += np.array([70, 54, 40], np.float32) * np.exp(-(((across + 0.42) / 0.16) ** 2))[..., None] * (0.5 + 0.2 * bark[..., None])
        weight = np.where(in_front | (alpha < 0.5), inside, inside * (1 - alpha))
        rgb = rgb * (1 - weight[..., None]) + color * weight[..., None]
        alpha = np.maximum(alpha, inside)
    shadow = np.exp(-np.clip(distance - thickness * 0.5, 0, None) / 0.11) * (distance > 0)
    return rgb, alpha, shadow


def front(patches: list[np.ndarray]) -> None:
    generator = np.random.default_rng(SEED)
    x, y = places(TOP - BOTTOM, TOP)
    lower = np.clip(RIM["y"] - y, 0, None)
    straight = x / (1 + SPLAY * lower)
    share = np.clip(straight / RIM["radius"], -1, 1)
    angle, facing = np.arcsin(share), np.sqrt(1 - share**2)
    rim = RIM["y"] - RIM["height"] * facing
    depth = rim - y
    rgb, raised = staves(angle, np.clip(depth, 0, None), patches, generator, STAVES)
    grain = streaks(x.shape, generator, 38, 1.1)
    rgb *= (1 + 0.055 * grain)[..., None]
    # Light from the upper left, around the cylinder.
    light = np.clip(np.cos(angle + 0.62), 0, 1) ** 0.85 * 0.86 + 0.2
    rgb *= light[..., None]
    for distance_below, thickness in HOOPS:
        color, alpha, shadow = hoop(x, depth - distance_below, thickness, generator)
        rgb *= (1 - 0.72 * shadow * (1 - alpha))[..., None]
        rgb = rgb * (1 - alpha[..., None]) + color * (light * 1.08)[..., None] * alpha[..., None]
    # The end of the staves, seen from a little above.
    top = raised
    end = cover(depth, -10, 10, 1) * np.clip((depth + top) * PIXELS_PER_UNIT + 0.5, 0, 1)
    thickness = STAVE_THICKNESS * (0.35 + 0.65 * facing)
    is_end = np.clip((thickness - (depth + top)) * PIXELS_PER_UNIT + 0.5, 0, 1)
    end_grain = np.array([150, 122, 82], np.float32) * (0.62 + 0.5 * light)[..., None] * (1 + 0.1 * grain)[..., None]
    joint = (np.sum(rgb, 2) < 40).astype(np.float32)
    end_grain *= (1 - 0.8 * cv2.GaussianBlur(joint, (0, 0), 1.2))[..., None]
    rgb = rgb * (1 - is_end[..., None]) + end_grain * is_end[..., None]
    # Below, the vat sinks into the dark of the cellar.
    dark = np.clip((lower - 1.6) / 4.6, 0, 1) ** 0.8
    rgb = rgb * (1 - dark[..., None]) + GROUND * 0.8 * dark[..., None]
    sides = np.clip((RIM["radius"] - np.abs(straight)) * PIXELS_PER_UNIT + 0.5, 0, 1)
    alpha = end * sides
    bottom = np.clip((y - BOTTOM) / 1.2, 0, 1)
    save_picture(FOLDER / "vat.webp", np.clip(rgb * 0.94, 0, 255).astype(np.uint8)[: 2 * (len(x) // 2)], (alpha * bottom * 255).astype(np.uint8)[: 2 * (len(x) // 2)])


def inside(patches: list[np.ndarray]) -> None:
    """The far side of the vat, seen over its rim, and the dark between the fruits."""
    generator = np.random.default_rng(SEED + 1)
    height = 2 * RIM["height"] + 0.5
    x, y = places(height, RIM["y"] + RIM["height"] + 0.2)
    share = np.clip(x / RIM["radius"], -1, 1)
    facing = np.sqrt(1 - share**2)
    back, near = RIM["y"] + RIM["height"] * facing, RIM["y"] - RIM["height"] * facing
    depth = back - y
    rgb, raised = staves(np.arcsin(share), np.clip(depth, 0, None), patches, generator, 11)
    # The light enters from the left: only the right side of the inside receives some.
    rgb *= (0.16 + 0.42 * np.clip(share * 0.7 + 0.35, 0, 1) * np.exp(-np.clip(depth, 0, None) * 2.4))[..., None]
    is_end = np.clip((0.09 - (depth + raised)) * PIXELS_PER_UNIT + 0.5, 0, 1)
    rgb = rgb * (1 - is_end[..., None]) + np.array([132, 106, 70], np.float32) * (0.6 + 0.3 * share)[..., None] * is_end[..., None]
    alpha = np.clip((depth + raised) * PIXELS_PER_UNIT + 0.5, 0, 1) * np.clip((y - near + 0.2) * PIXELS_PER_UNIT + 0.5, 0, 1) * (np.abs(x) < RIM["radius"])
    small = (1024, round(x.shape[0] / 2 / 2) * 2)
    picture = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    picture = cv2.resize(picture, small, interpolation=cv2.INTER_AREA)
    save_picture(FOLDER / "vat-inside.webp", picture[..., :3], picture[..., 3])


def plank(patches: list[np.ndarray]) -> None:
    """A loose stave laid across the vat: the painting stands on it."""
    generator = np.random.default_rng(SEED + 2)
    width, height = 1400, 76
    top_face = 22
    along, across = np.meshgrid(np.arange(width) / 560, np.arange(height) / height)
    wood = sample(np.clip(patches[0] * 1.05, 0, 255), across.astype(np.float32) * 0.8 + 0.1, along.astype(np.float32))
    wood = cv2.GaussianBlur(wood, (0, 0), sigmaX=7, sigmaY=0.6)
    wood *= (1 + 0.07 * streaks((width, height), generator, 46, 1).T)[..., None]
    light = np.where(np.arange(height) < top_face, 1.18, 0.74)[:, None] * np.linspace(1.08, 0.62, width)[None]
    # The shadow of the painting on it.
    light *= 1 - 0.55 * np.exp(-np.arange(height) / 7)[:, None]
    light[top_face - 1 : top_face + 2] *= 1.25
    light[-5:] *= 0.5
    rgb = np.clip(wood * light[..., None], 0, 255).astype(np.uint8)
    alpha = np.full((height, width), 255, np.uint8)
    ends = 4 + 3 * np.sin(np.arange(height) / 9) + generator.normal(0, 0.8, height)
    for row in range(height):
        alpha[row, : int(ends[row])] = 0
        alpha[row, width - int(ends[height - 1 - row]) :] = 0
    save_picture(FOLDER / "plank.webp", rgb, cv2.GaussianBlur(alpha, (0, 0), 0.8))


def ground() -> None:
    """The bare ground of the Vertumnus: an old panel, its vertical brush strokes and its cracks, in lees of wine."""
    image = Image.open(PIPELINE_FOLDER / "source" / "arcimboldo-vertumnus.jpg").convert("L")
    part = image.crop([round(value) for value in (0.86 * image.width, 0.3 * image.height, 0.985 * image.width, 0.46 * image.height)])
    gray = np.asarray(part.resize((1024, 1024), Image.LANCZOS)).astype(np.float32)
    relief = np.clip((gray - cv2.GaussianBlur(gray, (0, 0), 24)) / 60, -0.35, 0.35)
    relief += 0.05 * streaks((1024, 1024), np.random.default_rng(SEED), 60, 3)
    save_picture(FOLDER / "ground.webp", np.repeat(np.clip(128 + relief * 200, 0, 255)[..., None], 3, 2).astype(np.uint8))


def main() -> None:
    patches = wood_patches()
    front(patches)
    inside(patches)
    plank(patches)
    ground()


if __name__ == "__main__":
    main()
