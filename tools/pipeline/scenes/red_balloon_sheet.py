"""The sheet of chalked gauze under the line of Red Balloon, and the watercolor that follows the line."""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from scene_files import save_picture

GAUZE_SIZE = 1024
THREADS = 84
ATLAS_SIZE = 2048
TIMES_SIZE = 1024
# One figure is stored as this many levels, so a small error of rounding never changes it.
FIGURE_STEP = 9
WASH_MARGIN = 12
# Some browsers lose the color of nearly transparent pixels, so the spray is stored above this level.
LOWEST_ALPHA = 0.35
# Above 1, colors are deeper than their name.
WASH_DEPTH = 1.4
# What white adds to the sheet. Washes are stored as a share of the most light that can come through.
WHITE_LIGHT = 0.3
MOST_LIGHT = 1.3

UMBER_STAIN, CHALK, OLD_GAUZE = np.array([112, 88, 62.0]), np.array([203, 189, 150.0]), np.array([168, 149, 108.0])


def cloud(random: np.random.Generator, shape: tuple[int, int], sizes: tuple[float, ...], mode: str = "reflect") -> np.ndarray:
    """Soft noise of several sizes, with a mean of 0 and a spread of 1."""
    total = np.zeros(shape)
    for size in sizes:
        # Large soft shapes are made small, then enlarged: the same look, a hundred times faster.
        shrink = max(int(size / 4), 1) if mode == "reflect" else 1
        small = (shape[0] // shrink + 2, shape[1] // shrink + 2) if shrink > 1 else shape
        layer = ndimage.gaussian_filter(random.normal(0, 1, small), size / shrink, mode=mode)
        if shrink > 1:
            layer = np.asarray(Image.fromarray(layer.astype(np.float32)).resize((small[1] * shrink, small[0] * shrink), Image.Resampling.BICUBIC))[: shape[0], : shape[1]]
        total += layer / layer.std()
    return total / total.std()


def even(values: np.ndarray) -> np.ndarray:
    """Every level from 0 to 1 covers the same area: a threshold then says directly how much ink takes."""
    ranks = np.empty(values.size)
    ranks[np.argsort(values, axis=None)] = np.linspace(0, 1, values.size)
    return ranks.reshape(values.shape)


def to_bytes(values: np.ndarray) -> np.ndarray:
    return (np.clip(values, 0, 1) * 255).round().astype(np.uint8)


def build_gauze(folder: Path) -> None:
    """A tile without seams. Red: the threads. Green: the grain that takes the ink. Blue: the coarser grain of the smudges."""
    random = np.random.default_rng(22)
    shape = (GAUZE_SIZE, GAUZE_SIZE)
    down, across = np.mgrid[0:GAUZE_SIZE, 0:GAUZE_SIZE] / GAUZE_SIZE
    bend_x, bend_y = (cloud(random, shape, (30, 90), "wrap") * 0.0016 for _ in range(2))
    warp, weft = np.cos(2 * np.pi * THREADS * (across + bend_x)), np.cos(2 * np.pi * THREADS * (down + bend_y))
    # Each thread has its own thickness: gauze is loose and uneven.
    thread_x = ndimage.gaussian_filter1d(random.normal(0, 1, GAUZE_SIZE), 5, mode="wrap")
    thread_y = ndimage.gaussian_filter1d(random.normal(0, 1, GAUZE_SIZE), 5, mode="wrap")
    warp += thread_x[None, :] / thread_x.std() * 0.4 + ndimage.gaussian_filter(random.normal(0, 1, shape), (40, 2), mode="wrap") * 5
    weft += thread_y[:, None] / thread_y.std() * 0.4 + ndimage.gaussian_filter(random.normal(0, 1, shape), (2, 40), mode="wrap") * 5
    threads = np.maximum(warp, weft) + 0.25 * np.minimum(warp, weft)
    threads = (threads - threads.mean()) / threads.std()
    # Chalk fills the holes in some places and has gone from others.
    chalk = cloud(random, shape, (4, 14, 50), "wrap")
    red = 0.5 + 0.12 * threads * (1 - 0.45 * np.clip(chalk, -1, 1)) + 0.07 * chalk + 0.04 * cloud(random, shape, (1.2,), "wrap")
    green = even(0.5 * threads + 1.15 * cloud(random, shape, (2.2,), "wrap") + 0.35 * cloud(random, shape, (7,), "wrap"))
    streaks = ndimage.gaussian_filter(random.normal(0, 1, shape), (1.6, 9), mode="wrap")
    posts = ndimage.gaussian_filter(random.normal(0, 1, shape), (8, 1.6), mode="wrap")
    blue = even(0.75 * weft / weft.std() + 0.8 * streaks / streaks.std() + 0.4 * posts / posts.std() + 0.9 * cloud(random, shape, (12, 26), "wrap"))
    path = folder / "gauze.webp"
    Image.fromarray(to_bytes(np.dstack([red, green, blue]))).save(path, quality=88, method=6)
    print(path.name, path.stat().st_size // 1024, "KB")


def build_sheet(folder: Path, layout: str, place: tuple[float, float, float, float], canvas: tuple[float, float]) -> None:
    """The whole sheet: stains, folds, scratches and paper tape in its color, and in its alpha how much ink was sprayed there."""
    random = np.random.default_rng(1922 if layout == "wide" else 179)
    left, bottom, width, height = place
    scale = 1600 / max(width, height)
    shape = (round(height * scale), round(width * scale))
    rows, columns = np.mgrid[0 : shape[0], 0 : shape[1]]
    x, y = left + (columns + 0.5) / scale, bottom + height - (rows + 0.5) / scale
    tone = 0.5 + 0.17 * cloud(random, shape, (14, 45, 120)) + 0.07 * cloud(random, shape, (3, 7))
    color = OLD_GAUZE + (CHALK - OLD_GAUZE) * np.clip((tone[..., None] - 0.4) * 1.7, 0, 1) + (UMBER_STAIN - OLD_GAUZE) * np.clip((0.42 - tone[..., None]) * 1.5, 0, 0.8)
    # Chalk brushed on with a wide brush, up and down and across.
    strokes = ndimage.gaussian_filter(random.normal(0, 1, shape), (34, 1.6)) + ndimage.gaussian_filter(random.normal(0, 1, shape), (1.6, 44))
    color += (strokes / strokes.std())[..., None] * np.array([3.6, 3.4, 2.8])
    # Rings left by drying water: only their rim is dark.
    for _ in range(9):
        center_x, center_y, radius = left + width * random.random(), bottom + height * random.random(), random.uniform(0.5, 1.9)
        distance = np.hypot(x - center_x, (y - center_y) * random.uniform(0.85, 1.2)) + 0.12 * cloud(random, shape, (26,))
        rim = np.exp(-(((distance - radius) / 0.045) ** 2)) * 0.5 + np.clip(1 - distance / radius, 0, 1) ** 0.4 * 0.13
        color *= 1 - (rim * random.uniform(0.25, 0.6))[..., None] * np.array([0.35, 0.42, 0.55])
    # Two folds, where the chalk cracked.
    for is_upright, share in ((True, 0.64), (False, 0.275)):
        across = (x - left) / width - share if is_upright else (y - bottom) / height - share
        line = (across + 0.0011 * cloud(random, shape, (18,))) * (width if is_upright else height)
        color *= 1 - (0.34 * np.exp(-((line / 0.016) ** 2)) - 0.14 * np.exp(-(((line - 0.04) / 0.03) ** 2)))[..., None]
    # Scratches: thin, pale, all nearly in the same direction.
    scratches = Image.new("L", (shape[1], shape[0]), 0)
    pencil = ImageDraw.Draw(scratches)
    for _ in range(70):
        start_x, start_y, length, angle = random.uniform(0, shape[1]), random.uniform(0, shape[0]), random.uniform(15, 150), random.normal(1.1, 0.35)
        pencil.line([start_x, start_y, start_x + length * np.cos(angle), start_y + length * np.sin(angle)], fill=int(random.uniform(60, 170)))
    color += ndimage.gaussian_filter(np.asarray(scratches, float), 0.5)[..., None] / 255 * np.array([44, 42, 38])
    color = add_tape(color, random, x, y, canvas)
    # The canvas lies on the sheet: a narrow shade all around it, nothing more.
    beyond = np.hypot(np.maximum(np.abs(x) - canvas[0], 0), np.maximum(np.abs(y + 0.03) - canvas[1], 0))
    color *= (1 - 0.5 * np.exp(-beyond / 0.07))[..., None]
    # Sprayed ink, as on The Tightrope Walker: heavy at the top and at the foot of the sheet, light in the middle.
    up, down = bottom + height - y, y - bottom
    reach = 3.4 if layout == "phone" else 2.1
    sides = np.minimum(x - left, left + width - x)
    spray = 0.95 * np.exp(-((up / reach) ** 1.6)) + 1.0 * np.exp(-((down / (reach * 1.25)) ** 1.6)) + 0.55 * np.exp(-((sides / (0.5 if layout == "phone" else 1.6)) ** 1.3)) + 0.05
    spray = np.clip(spray * (1 + 0.16 * cloud(random, shape, (60, 130))) + 0.02 * cloud(random, shape, (50,)), 0, 0.97)
    save_picture(folder / f"sheet-{layout}.webp", np.clip(color, 0, 255).astype(np.uint8), to_bytes(LOWEST_ALPHA + (1 - LOWEST_ALPHA) * spray))


def add_tape(color: np.ndarray, random: np.random.Generator, x: np.ndarray, y: np.ndarray, canvas: tuple[float, float]) -> np.ndarray:
    """Four pieces of brown gummed paper, torn by hand. They come out from behind the canvas, and never cover it."""
    shape = x.shape
    for side_x, side_y, angle in ((-0.66, 1, 0.07), (0.61, 1, -0.1), (-0.58, -1, -0.06), (0.68, -1, 0.09)):
        middle_x, middle_y = side_x * canvas[0], side_y * canvas[1]
        along = (x - middle_x) * np.cos(angle) + (y - middle_y) * np.sin(angle)
        out = (-(x - middle_x) * np.sin(angle) + (y - middle_y) * np.cos(angle)) * side_y
        torn = 0.035 * cloud(random, shape, (2, 6)) + 0.02 * cloud(random, shape, (14,))
        inside = np.minimum(np.minimum(0.52 - np.abs(along), 0.36 + torn - out), out + 0.6)
        cover = np.clip(inside / 0.02, 0, 1)
        fiber = np.clip(1 - inside / 0.05, 0, 1) * cover
        paper = np.array([138, 101, 62.0]) * (1 + 0.05 * cloud(random, shape, (1, 5)))[..., None]
        paper += (np.array([196, 170, 128]) - paper) * (fiber * 0.7 * (out > 0.2))[..., None]
        shade = np.clip(ndimage.gaussian_filter(cover, 4) - cover, 0, 1)
        color = color * (1 - 0.45 * shade[..., None])
        color += (paper - color) * (cover * 0.93)[..., None]
    return color


def build_washes(folder: Path, layout: str, washes: list[dict], panels: tuple) -> None:
    """Two pictures. What the light loses when it goes through the color; and, for each place, which figure colors it and when."""
    random = np.random.default_rng(31)
    is_stacked = panels[0][2] > panels[0][3]
    panel_shape = (ATLAS_SIZE // 2, ATLAS_SIZE) if is_stacked else (ATLAS_SIZE, ATLAS_SIZE // 2)
    through_panels, times_panels = [], []
    for panel in panels:
        through, times = paint_panel(random, washes, panel, panel_shape)
        through_panels.append(through)
        times_panels.append(times)
    join = np.vstack if is_stacked else np.hstack
    save_picture(folder / f"washes-{layout}.webp", to_bytes(join(through_panels) / MOST_LIGHT))
    path = folder / f"washes-{layout}-times.webp"
    times = Image.fromarray(join(times_panels))
    times.resize((TIMES_SIZE, TIMES_SIZE), Image.Resampling.NEAREST).save(path, lossless=True, quality=100, method=6)
    print(path.name, path.stat().st_size // 1024, "KB")


def paint_panel(random: np.random.Generator, washes: list[dict], panel: tuple[float, float, float, float], shape: tuple[int, int]) -> tuple[np.ndarray, np.ndarray]:
    left, bottom, width, height = panel
    scale = np.array([shape[1] / width, shape[0] / height])
    unit = scale.mean()
    through = np.ones((*shape, 3))
    owner, arrival = np.full(shape, -1), np.zeros(shape)
    wobble_x, wobble_y = (cloud(random, shape, (5, 16)) * 0.012 * unit for _ in range(2))
    pools = cloud(random, shape, (10, 34))
    grain = cloud(random, shape, (1.1,))
    rows, columns = np.mgrid[0 : shape[0], 0 : shape[1]].astype(float)
    for wash in washes:
        outline = (np.array(wash["outline"]) - [left, bottom]) * scale
        outline[:, 1] = shape[0] - outline[:, 1]
        first = np.floor(outline.min(axis=0) - WASH_MARGIN).astype(int).clip(0)
        last = np.ceil(outline.max(axis=0) + WASH_MARGIN).astype(int).clip(0, [shape[1], shape[0]])
        if (last - first < 2 * WASH_MARGIN).any():
            continue
        part = np.s_[first[1] : last[1], first[0] : last[0]]
        picture = Image.new("L", tuple((last - first).tolist()), 0)
        ImageDraw.Draw(picture).polygon([tuple(point - first) for point in outline], fill=255)
        row, column = rows[part], columns[part]
        solid = ndimage.map_coordinates(np.asarray(picture, float) / 255, [row - first[1] + wobble_y[part], column - first[0] + wobble_x[part]], order=1)
        inside = ndimage.distance_transform_edt(solid > 0.5) / unit
        mask = ndimage.gaussian_filter(solid, 1.3)
        # Color gathers along the rim where it dries, and runs down.
        rim = np.exp(-(((inside - 0.018) / 0.02) ** 2))
        fall = np.clip((row - outline[:, 1].min()) / max(np.ptp(outline[:, 1]), 1), 0, 1)
        strength = wash["strength"] * mask * np.clip(0.66 + 0.17 * pools[part] + 0.4 * rim + 0.2 * (fall - 0.4) + 0.05 * grain[part], 0.12, 1.18)
        color = np.array([int(wash["color"][index : index + 2], 16) for index in (1, 3, 5)]) / 255
        if color.min() > 0.8:
            # White is body color: it lights the sheet instead of staining it.
            through[part] *= 1 + strength[..., None] * WHITE_LIGHT * color
        else:
            through[part] *= 1 - strength[..., None] * (1 - (color / color.max()) ** WASH_DEPTH * 0.94)
        corner = outline[np.argmax(outline[:, 1] - 0.25 * outline[:, 0])]
        distance = np.hypot(column - corner[0], row - corner[1]) / unit
        taken = mask > 0.02
        farthest = max(distance[taken].max(), 1e-3) if taken.any() else 1
        arrival[part] = np.where(taken, distance / farthest, arrival[part])
        owner[part] = np.where(taken, wash["figure"], owner[part])
    # Every place belongs to the nearest figure, so that smooth sampling never mixes two of them at the edge of a color.
    if (owner >= 0).any():
        nearest = ndimage.distance_transform_edt(owner < 0, return_distances=False, return_indices=True)
        owner, arrival = owner[tuple(nearest)], arrival[tuple(nearest)]
    arrival = arrival + 0.05 * pools
    times = np.dstack([to_bytes(arrival), np.clip(owner, 0, None) * FIGURE_STEP, np.zeros(shape)]).astype(np.uint8)
    return through, times
