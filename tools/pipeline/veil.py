"""Take the veil of light off a photograph of a painting: the reflection of a room on the varnish, gray or blue, strongest on the dark parts."""

import cv2
import numpy as np

# The veil changes slowly over a painting. It is measured on a small copy, this wide.
MEASURE_WIDTH = 256
# How far one measure on the ground reaches into the figure, as a share of the width.
VEIL_REACH = 0.09
# The ground is darker than this in every channel (0 to 1, as seen on the screen). Anything lighter belongs to the figure.
DARKEST_FIGURE = 0.42
# Bright points narrower than this share of the width are dust and cracks that caught the light.
SPECK_WIDTH = 0.008
# The grain of the canvas keeps this share of its strength on the ground.
GRAIN_KEPT = 0.25
# The same dust lies between the figure and its drawn outline, this far from the ground, where the paint is darker than this.
# It is bluish or white. What is warm is paint: the tips of the wheat.
DUST_REACH = 0.045
DARK_PAINT = 0.16
DUST_BLUE = 0.88
# Width of the passage between the cleaned ground and the figure, as a share of the width.
BORDER_WIDTH = 0.006


def to_light(colors: np.ndarray) -> np.ndarray:
    """From screen values to amounts of light, the only place where a reflection can be subtracted."""
    return np.where(colors <= 0.04045, colors / 12.92, ((colors + 0.055) / 1.055) ** 2.4).astype(np.float32)


def to_screen(light: np.ndarray) -> np.ndarray:
    light = np.clip(light, 0, 1)
    return np.where(light <= 0.0031308, light * 12.92, 1.055 * light ** (1 / 2.4) - 0.055).astype(np.float32)


def hex_to_light(color: str) -> np.ndarray:
    return to_light(np.array([int(color[start : start + 2], 16) / 255 for start in (1, 3, 5)], np.float32))


def measure_veil(screen: np.ndarray, ground: np.ndarray) -> np.ndarray:
    """Light of the ground around every pixel. Inside the figure, it is guessed from the ground on all sides."""
    height, width = screen.shape[:2]
    size = (MEASURE_WIDTH, round(height * MEASURE_WIDTH / width))
    small = cv2.resize(screen, size, interpolation=cv2.INTER_AREA)
    trusted = (cv2.resize(ground.astype(np.float32), size, interpolation=cv2.INTER_AREA) > 0.95) & (small.max(axis=2) < DARKEST_FIGURE)
    weights = trusted.astype(np.float32)
    sigma = VEIL_REACH * MEASURE_WIDTH
    share = cv2.GaussianBlur(weights, (0, 0), sigma) + 1e-6
    # Far from the ground the weights vanish: a wide average takes over there.
    average = to_light(small)[trusted].mean(axis=0)
    blurred = cv2.GaussianBlur(to_light(small) * weights[..., None], (0, 0), sigma)
    veil = (blurred + 0.02 * average) / (share + 0.02)[..., None]
    return cv2.resize(veil, (width, height), interpolation=cv2.INTER_CUBIC)


def clean_ground(screen: np.ndarray, ground: np.ndarray) -> np.ndarray:
    """Remove the bright points of the varnish from the dark ground and calm its grain. The figure is not touched."""
    width = screen.shape[1]
    size = round(width * SPECK_WIDTH) | 1
    opened = cv2.morphologyEx(screen, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size)))
    nearly_ground = cv2.distanceTransform((~ground).astype(np.uint8), cv2.DIST_L2, 5) < width * DUST_REACH
    dust = nearly_ground & (opened.max(axis=2) < DARK_PAINT) & (screen[..., 2] > screen[..., 0] * DUST_BLUE)
    softened = cv2.GaussianBlur(dust.astype(np.float32), (0, 0), 1)[..., None]
    screen = screen * (1 - softened) + opened * softened
    calm = cv2.GaussianBlur(opened, (0, 0), size / 2)
    cleaned = calm + np.minimum(screen - calm, 0.02) * GRAIN_KEPT
    passage = cv2.GaussianBlur(ground.astype(np.float32), (0, 0), width * BORDER_WIDTH)[..., None]
    share = np.clip(passage * 2 - 1, 0, 1)
    return screen * (1 - share) + cleaned * share


def lift_veil(image_rgb: np.ndarray, figures: np.ndarray, black: str, white: str, seen_white: str) -> np.ndarray:
    """Give a photograph its black, its white and its colors back.

    `figures` is true where something is painted on the dark ground. `black` is the color the ground should have.
    `seen_white` is the lightest paint as the photograph shows it, `white` the color it should have.
    """
    screen = image_rgb.astype(np.float32) / 255
    veil = measure_veil(screen, ~figures)
    light = np.clip(to_light(screen) - veil, 0, None)
    lightest = np.clip(hex_to_light(seen_white) - veil.mean(axis=(0, 1)), 1e-3, None)
    light *= hex_to_light(white) / lightest
    light += hex_to_light(black) * (1 - np.clip(light, 0, 1))
    restored = clean_ground(to_screen(light), ~figures)
    return (np.clip(restored, 0, 1) * 255).round().astype(np.uint8)
