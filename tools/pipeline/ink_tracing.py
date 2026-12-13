"""Takes a shape out of a woodblock print and separates it again into its flat inks, like the blocks it was printed from."""

import cv2
import numpy as np
from scipy import ndimage

Color = tuple[int, int, int]

LINE_BLUR = 1.0
LINE_REACH = 21
FAINT_LINE = 17
CLEAR_LINE = 34
SMALLEST_LINE = 45
# Inside the dark water there is no line to look for.
LIGHT_GROUND = 70


def to_lab(colors: np.ndarray) -> np.ndarray:
    return cv2.cvtColor(np.asarray(colors, np.float32).reshape(1, -1, 3) / 255, cv2.COLOR_RGB2LAB)[0]


def separate_inks(print_rgb: np.ndarray, printed: list[Color], smoothing: float) -> np.ndarray:
    """Which ink covers each pixel. Paper grain and wear are ironed out first. The first ink is also the one of the lines."""
    calm = cv2.bilateralFilter(cv2.medianBlur(print_rgb, 7), 11, 40, 6)
    lab = cv2.cvtColor(calm.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    distances = np.stack([((lab - ink) ** 2).sum(axis=2) for ink in to_lab(np.array(printed))])
    first = np.argmin(distances, axis=0)
    votes = [ndimage.gaussian_filter((first == ink).astype(np.float32), smoothing) for ink in range(len(printed))]
    inks = np.argmax(votes, axis=0)
    inks[find_lines(print_rgb)] = 0
    return inks


def find_lines(print_rgb: np.ndarray) -> np.ndarray:
    """Cut lines are too thin to survive the ironing: finds them as what is darker than its surroundings."""
    lightness = cv2.GaussianBlur(cv2.cvtColor(print_rgb.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)[..., 0], (0, 0), LINE_BLUR)
    around = cv2.morphologyEx(lightness, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (LINE_REACH, LINE_REACH)))
    darkness = around - lightness
    # A faint piece counts only when it continues a clear line.
    pieces, count = ndimage.label(darkness > FAINT_LINE, np.ones((3, 3)))
    strongest = ndimage.maximum(darkness, pieces, np.arange(count + 1))
    sizes = ndimage.sum_labels(np.ones_like(pieces), pieces, np.arange(count + 1))
    kept = (strongest > CLEAR_LINE) & (sizes > SMALLEST_LINE)
    kept[0] = False
    return kept[pieces] & (around > LIGHT_GROUND)


def remove_specks(inks: np.ndarray, smallest: int, protected: int) -> np.ndarray:
    """Gives every tiny spot to the ink around it. Spots of the protected ink stay: drops of foam."""
    result = inks.copy()
    for ink in range(inks.max() + 1):
        if ink == protected:
            continue
        spots, count = ndimage.label(inks == ink)
        sizes = ndimage.sum_labels(np.ones_like(inks), spots, np.arange(count + 1))
        tiny = (sizes < smallest)[spots] & (spots > 0)
        nearest = ndimage.distance_transform_edt(tiny, return_distances=False, return_indices=True)
        result = np.where(tiny, result[tuple(nearest)], result)
    return result


def cut_from_sky(line: np.ndarray, outline: list[tuple[float, float]], reach: int, gap: int) -> np.ndarray:
    """The shape inside a rough outline drawn by hand, refined: within reach of it, the cut follows the printed lines."""
    rough = np.zeros(line.shape, np.uint8)
    cv2.fillPoly(rough, [np.round(outline).astype(np.int32)], 1)
    ellipse = lambda size: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))
    surely_sky = cv2.dilate(rough, ellipse(2 * reach + 1)) == 0
    surely_inside = cv2.erode(rough, ellipse(2 * reach + 1)) > 0
    # A wide brush of sky cannot leak through the gaps of a worn line.
    walls = (cv2.dilate(line.astype(np.uint8), ellipse(gap)) > 0) | surely_inside
    labels, _ = ndimage.label(~walls)
    sky = np.isin(labels, np.unique(labels[surely_sky & ~walls]))
    # Then it slips a short way into the hollows between the claws, without crossing a line.
    sky = ndimage.binary_dilation(sky, iterations=round(gap * 0.8), mask=~line & ~surely_inside)
    shape, _ = ndimage.label(~((sky | surely_sky) & ~line))
    # Drops and scraps of line floating in the sky are left behind.
    return shape == np.bincount(shape[surely_inside]).argmax()


def fill_shapes(size: tuple[int, int], shapes: list[np.ndarray]) -> np.ndarray:
    """Every pixel covered by one of the polygons."""
    covered = np.zeros(size, np.uint8)
    for points in shapes:
        cv2.fillPoly(covered, [np.round(points).astype(np.int32)], 1)
    return covered > 0


def wash_away(inks: np.ndarray, outline: np.ndarray, background: list[int], gap: int) -> np.ndarray:
    """What is left inside an outline once the background has been washed away from its edges, without crossing a line."""
    washable = np.isin(inks, background) | ~outline
    brush = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (gap, gap))
    # A wide brush cannot leak through the gaps of a worn line.
    reachable, _ = ndimage.label(cv2.erode(washable.astype(np.uint8), brush, borderValue=1))
    outside = np.isin(reachable, np.setdiff1d(np.unique(reachable[~outline]), 0))
    outside = ndimage.binary_dilation(outside, iterations=gap // 2 + 1, mask=washable)
    return outline & ~outside


def keep_large(shape: np.ndarray, smallest: int) -> np.ndarray:
    """Drops the scraps that float around a shape."""
    pieces, count = ndimage.label(shape, np.ones((3, 3)))
    sizes = ndimage.sum_labels(shape, pieces, np.arange(count + 1))
    return (sizes >= smallest)[pieces] & shape


def print_flat(inks: np.ndarray, colors: list[Color], softness: float) -> np.ndarray:
    """Prints the inks in new flat colors, with clean edges."""
    weights = np.stack([ndimage.gaussian_filter((inks == ink).astype(np.float32), softness) for ink in range(len(colors))])
    weights = weights**3
    weights /= weights.sum(axis=0)
    return np.einsum("ihw,ic->hwc", weights, np.array(colors, np.float32))
