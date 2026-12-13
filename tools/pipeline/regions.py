"""Turn a painting into numbered regions: color reduction, region clean-up, label positions."""

from dataclasses import dataclass

import cv2
import numpy as np
from scipy import ndimage
from sklearn.cluster import KMeans

# Regions are found on a small copy, then enlarged with smooth borders.
WORKING_WIDTH = 1024
OUTPUT_WIDTH = 2048
KMEANS_SAMPLE_COUNT = 60_000
KMEANS_SEED = 7
# Vivid pixels are rare in most paintings but carry its character (stars, lit windows).
CHROMA_SAMPLE_WEIGHT = 3.0
# Lifts the shadows before the color reduction, so dark areas (the village) keep their shapes.
SHADOW_LIFT = 0.72
# Average colors look dull next to the real brush strokes: the palette gets some life back.
PALETTE_CHROMA_BOOST = 1.32
# Very dark colors all look black: they need a stronger boost and a little light to tell them apart.
DARK_CHROMA_BOOST = 2.4
DARK_LIGHTNESS = 30.0
DARK_LIFT = 5.0
# Warm accents (stars, windows) stay separate down to a smaller size.
WARM_AREA_FACTOR = 0.45
WARM_THRESHOLD = 22.0
REGION_UPSCALE_SIGMA = 2.2


@dataclass
class Cut:
    """How finely a painting is cut into regions. The default values give large, calm shapes."""

    colors: int
    min_region_area: float
    min_region_radius: float
    # Total number of colors once the most varied ones are split into shades. None keeps them whole.
    shades: int | None = None
    label_smoothing: float = 2.1
    # How strongly single brush strokes melt together.
    median: int = 5
    stroke_reach: int = 12
    stroke_contrast: int = 24


@dataclass
class RegionMap:
    identifiers: np.ndarray
    region_colors: np.ndarray
    palette_rgb: np.ndarray


def resize_to_width(image: np.ndarray, width: int, interpolation: int) -> np.ndarray:
    height = round(image.shape[0] * width / image.shape[1])
    return cv2.resize(image, (width, height), interpolation=interpolation)


def retouch(image_rgb: np.ndarray, retouches: list[dict]) -> np.ndarray:
    """Corrections drawn by hand, for what the eye understands and the colors do not say.

    "shift" moves the color of a shape (lightness, green to red, blue to yellow), so it gets its own number.
    "flatten" gives a shape one single color, which removes stains and wear.
    "paper" does the same, only for what is at least this light: bare paper that aged unevenly. Points go from 0 to 1.
    """
    height, width = image_rgb.shape[:2]
    lab = cv2.cvtColor(image_rgb.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    for correction in retouches:
        mask = np.zeros((height, width), np.uint8)
        cv2.fillPoly(mask, [np.array([[x * width, y * height] for x, y in correction["shape"]], np.int32)], 1)
        inside = mask.astype(bool)
        if correction.get("flatten"):
            lab[inside] = np.median(lab[inside], axis=0)
        if "paper" in correction:
            bare = inside & (cv2.GaussianBlur(lab[..., 0], (0, 0), 1.5) >= correction["paper"])
            lab[bare] = np.median(lab[bare], axis=0)
        lab[inside] += np.array(correction.get("shift", (0, 0, 0)), np.float32)
    return (np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1) * 255).round().astype(np.uint8)


def simplify_painting(image_rgb: np.ndarray, cut: Cut) -> np.ndarray:
    """Melt single brush strokes together while keeping the large shapes."""
    simplified = cv2.medianBlur(image_rgb, cut.median)
    return cv2.pyrMeanShiftFiltering(simplified, sp=cut.stroke_reach, sr=cut.stroke_contrast)


def split_into_shades(pixels: np.ndarray, labels: np.ndarray, centers: np.ndarray, shade_count: int) -> tuple[np.ndarray, np.ndarray]:
    """Cut the most varied color in two, again and again, until there are enough shades."""
    labels = labels.copy()
    centers = list(centers)
    spreads = [float(((pixels[labels == label] - center) ** 2).sum()) for label, center in enumerate(centers)]
    while len(centers) < shade_count:
        widest = int(np.argmax(spreads))
        members = np.flatnonzero(labels == widest)
        model = KMeans(2, n_init=4, random_state=KMEANS_SEED).fit(pixels[members])
        new_label = len(centers)
        labels[members[model.labels_ == 1]] = new_label
        centers[widest] = model.cluster_centers_[0]
        centers.append(model.cluster_centers_[1])
        spreads.append(0.0)
        for label in (widest, new_label):
            spreads[label] = float(((pixels[labels == label] - centers[label]) ** 2).sum())
    return labels, np.array(centers)


def reduce_colors(image_rgb: np.ndarray, cut: Cut) -> tuple[np.ndarray, np.ndarray]:
    lab = cv2.cvtColor(image_rgb.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    lab[..., 0] = 100 * (lab[..., 0] / 100) ** SHADOW_LIFT
    pixels = lab.reshape(-1, 3)
    generator = np.random.default_rng(KMEANS_SEED)
    sample = pixels[generator.choice(len(pixels), min(KMEANS_SAMPLE_COUNT, len(pixels)), replace=False)]
    warmth = np.clip(sample[:, 2], 0, None)
    weights = 1 + CHROMA_SAMPLE_WEIGHT * warmth / max(warmth.max(), 1)
    model = KMeans(cut.colors, n_init=6, random_state=KMEANS_SEED).fit(sample, sample_weight=weights)
    labels, centers = model.predict(pixels), model.cluster_centers_
    if cut.shades:
        labels, centers = split_into_shades(pixels, labels, centers, cut.shades)
    # Numbers run from the darkest to the lightest color, so the palette bar reads as a gradient.
    order = np.argsort(centers[:, 0])
    rank = np.empty_like(order)
    rank[order] = np.arange(len(order))
    return rank[labels].reshape(lab.shape[:2]), centers[order]


def smooth_labels(labels: np.ndarray, label_count: int, sigma: float) -> np.ndarray:
    votes = [ndimage.gaussian_filter((labels == label).astype(np.float32), sigma) for label in range(label_count)]
    return np.argmax(votes, axis=0)


def connect_regions(labels: np.ndarray, label_count: int) -> tuple[np.ndarray, np.ndarray]:
    identifiers = np.zeros(labels.shape, np.int32)
    region_colors: list[int] = []
    for label in range(label_count):
        components, component_count = ndimage.label(labels == label)
        inside = components > 0
        identifiers[inside] = components[inside] + len(region_colors) - 1
        region_colors += [label] * component_count
    return identifiers, np.array(region_colors)


def padded_slice(bounds: tuple[slice, slice], padding: int, shape: tuple[int, int]) -> tuple[slice, slice]:
    return tuple(slice(max(axis.start - padding, 0), min(axis.stop + padding, size)) for axis, size in zip(bounds, shape))


def merge_small_regions(
    identifiers: np.ndarray, region_colors: np.ndarray, palette_lab: np.ndarray, min_area: float, min_radius: float
) -> tuple[np.ndarray, np.ndarray]:
    """Dissolve regions too small to tap into the neighbor that looks the closest."""
    cross = ndimage.generate_binary_structure(2, 1)
    while True:
        areas = np.bincount(identifiers.ravel(), minlength=len(region_colors))
        bounds = ndimage.find_objects(identifiers + 1, len(region_colors))
        merged_any = False
        for region in np.argsort(areas):
            if bounds[region] is None or areas[region] == 0:
                continue
            window = padded_slice(bounds[region], 2, identifiers.shape)
            mask = identifiers[window] == region
            if not mask.any():
                continue
            is_warm = palette_lab[region_colors[region], 2] > WARM_THRESHOLD
            if mask.sum() >= min_area * (WARM_AREA_FACTOR if is_warm else 1):
                radius = cv2.distanceTransform(np.pad(mask, 1).astype(np.uint8), cv2.DIST_L2, 5).max()
                if radius >= min_radius:
                    continue
            ring = ndimage.binary_dilation(mask, cross) & ~mask
            neighbors, border_lengths = np.unique(identifiers[window][ring], return_counts=True)
            if len(neighbors) == 0:
                continue
            color_distance = np.linalg.norm(palette_lab[region_colors[neighbors]] - palette_lab[region_colors[region]], axis=1)
            best = neighbors[np.argmax(border_lengths / (color_distance + 8))]
            identifiers[window][mask] = best
            merged_any = True
        # Merging can put two regions of one color side by side: join them again.
        identifiers, region_colors = connect_regions(region_colors[identifiers], len(palette_lab))
        if not merged_any:
            return identifiers, region_colors


def enlarge_regions(identifiers: np.ndarray, region_count: int, width: int) -> np.ndarray:
    """Enlarge with a soft vote per region, which rounds the pixel staircase of the borders."""
    height = round(identifiers.shape[0] * width / identifiers.shape[1])
    scale = width / identifiers.shape[1]
    best_vote = np.full((height, width), -1, np.float32)
    enlarged = np.zeros((height, width), np.int32)
    for region, bounds in enumerate(ndimage.find_objects(identifiers + 1, region_count)):
        window = padded_slice(bounds, 10, identifiers.shape)
        rows, columns = (slice(round(axis.start * scale), min(round(axis.stop * scale), size)) for axis, size in zip(window, (height, width)))
        mask = (identifiers[window] == region).astype(np.float32)
        vote = cv2.resize(mask, (columns.stop - columns.start, rows.stop - rows.start), interpolation=cv2.INTER_CUBIC)
        vote = cv2.GaussianBlur(vote, (0, 0), REGION_UPSCALE_SIGMA * scale / 2)
        stronger = vote > best_vote[rows, columns]
        best_vote[rows, columns][stronger] = vote[stronger]
        enlarged[rows, columns][stronger] = region
    return enlarged


def find_label(mask: np.ndarray) -> tuple[float, float, float]:
    """Pole of inaccessibility: the point of the region farthest from its border."""
    distance = cv2.distanceTransform(np.pad(mask, 1).astype(np.uint8), cv2.DIST_L2, 5)
    row, column = np.unravel_index(np.argmax(distance), distance.shape)
    return float(column - 1), float(row - 1), float(distance.max())


def border_distance(identifiers: np.ndarray) -> np.ndarray:
    """Distance from every pixel to the nearest border between two regions, in pixels."""
    border = np.zeros(identifiers.shape, bool)
    horizontal = identifiers[:, 1:] != identifiers[:, :-1]
    vertical = identifiers[1:] != identifiers[:-1]
    border[:, 1:] |= horizontal
    border[:, :-1] |= horizontal
    border[1:] |= vertical
    border[:-1] |= vertical
    return cv2.distanceTransform((~border).astype(np.uint8), cv2.DIST_L2, 5)


def build_region_map(painting_rgb: np.ndarray, cut: Cut, retouches: list[dict]) -> RegionMap:
    small = resize_to_width(painting_rgb, WORKING_WIDTH, cv2.INTER_AREA)
    if retouches:
        small = retouch(small, retouches)
    labels, palette_lab = reduce_colors(simplify_painting(small, cut), cut)
    color_count = len(palette_lab)
    labels = smooth_labels(labels, color_count, cut.label_smoothing)
    identifiers, region_colors = connect_regions(labels, color_count)
    identifiers, region_colors = merge_small_regions(identifiers, region_colors, palette_lab, cut.min_region_area, cut.min_region_radius)
    used = np.unique(region_colors)
    region_colors = np.searchsorted(used, region_colors)
    small_lab = cv2.cvtColor(small.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    color_of_pixel = region_colors[identifiers]
    palette = np.array([np.mean(small_lab[color_of_pixel == color], axis=0) for color in range(len(used))], np.float32)
    order = np.argsort(palette[:, 0])
    region_colors = np.argsort(order)[region_colors]
    darkness = np.clip(1 - palette[:, 0] / DARK_LIGHTNESS, 0, 1)[:, None]
    palette[:, 1:] *= PALETTE_CHROMA_BOOST + (DARK_CHROMA_BOOST - PALETTE_CHROMA_BOOST) * np.sqrt(darkness)
    palette[:, :1] += DARK_LIFT * darkness
    palette_rgb = cv2.cvtColor(palette[order][None], cv2.COLOR_LAB2RGB)[0]
    return RegionMap(enlarge_regions(identifiers, len(region_colors), OUTPUT_WIDTH), region_colors, palette_rgb)
