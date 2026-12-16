"""Scenery of The Fighting Temeraire: an evening on the Thames, made of Turner's own skies, water and ships.

The ships are cut out of his other paintings, with soft edges: a sail or a hull is kept whole, and between the ropes only what is
darker than the sky behind it remains. The spars and piles that hold the canvas, the strokes and the mist are painted by code.

Run from tools/pipeline: python -m scenes.fighting_temeraire [names of the pictures to build]
"""

import sys
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.interpolate import splev, splprep

from brush import smooth_noise
from scene_files import save_picture

SOURCES = Path(__file__).parent.parent / "source"
FOLDER = SOURCES / "turner-fleet"
FOLDER.mkdir(parents=True, exist_ok=True)

Points = list[tuple[float, float]]


def read_source(name: str) -> np.ndarray:
    with Image.open(SOURCES / f"turner-{name}.jpg") as image:
        return np.asarray(image.convert("RGB"))


def crop_percent(picture: np.ndarray, box: tuple[float, float, float, float]) -> np.ndarray:
    """Left, top, right and bottom in percent of the painting, as read on a picture with a grid."""
    height, width = picture.shape[:2]
    left, top, right, bottom = (round(value * size / 100) for value, size in zip(box, (width, height, width, height)))
    return picture[top:bottom, left:right]


def blurred(picture: np.ndarray, radius: float) -> np.ndarray:
    return cv2.GaussianBlur(picture, (0, 0), radius) if radius > 0 else picture


def smoothstep(start: float, end: float, value: np.ndarray) -> np.ndarray:
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def resized(picture: np.ndarray, width: int, height: int) -> np.ndarray:
    return cv2.resize(picture, (width, height), interpolation=cv2.INTER_AREA if width < picture.shape[1] else cv2.INTER_CUBIC)


# ---------------------------------------------------------------- ships


@dataclass
class Ship:
    """Something cut out of a painting by Turner. Every place is in percent of that painting."""

    source: str
    box: tuple[float, float, float, float]
    """The bottom of the box is the waterline, where the game paints the reflection, unless Turner's own water is kept."""
    width: int
    solid: list[Points]
    """Kept whole: hulls and sails."""
    ropes: list[Points] = field(default_factory=list)
    """Between these lines, only what is darker than the sky is kept."""
    holes: list[Points] = field(default_factory=list)
    """Inside something solid, where the sky shows through."""
    feather: float = 3
    darkness: tuple[float, float] = (0.10, 0.34)
    """How much darker than the sky something must be to appear, and to be opaque."""
    sky_reach: float = 26
    has_even_sky: bool = False
    """The sky is measured at the top of the picture only, so that smoke is kept like the ropes."""
    follows_sky: bool = True
    """The border of solid things is where the sky ends. Otherwise it is the line drawn by hand."""
    veils: list[tuple[Points, float, float]] = field(default_factory=list)
    """Mist and water kept around the ship: outline, opacity and softness."""
    ring: tuple[float, float, float, float] | None = None
    """Middle and half size, in percent, of an iron ring painted on top: without it, a buoy is a rock."""
    raggedness: float = 0
    """Gives the edge of the mud the bays and tongues that water leaves."""
    fades: dict[str, float] = field(default_factory=dict)
    """Sides that melt away, as a share of the size of the picture."""
    warmth: tuple[float, float, float] = (1, 1, 1)
    contrast: float = 1
    mirrored: bool = False


def filled(shape: tuple[int, int], polygons: list[Points], box: tuple[float, float, float, float]) -> np.ndarray:
    mask = np.zeros(shape, np.uint8)
    height, width = shape
    left, top, right, bottom = box
    for polygon in polygons:
        points = np.array([((x - left) / (right - left) * width, (y - top) / (bottom - top) * height) for x, y in polygon])
        cv2.fillPoly(mask, [np.round(points * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return mask.astype(np.float32) / 255


def sky_behind(light: np.ndarray, reach: float) -> np.ndarray:
    """The brightness that the sky would have without the ropes in front of it. Found on a small copy: it changes slowly."""
    height, width = light.shape
    scale = min(8 / reach, 1)
    small = resized((light * 255).astype(np.uint8), max(round(width * scale), 1), max(round(height * scale), 1))
    size = max(int(reach * scale) | 1, 3)
    closed = cv2.morphologyEx(cv2.medianBlur(small, 3), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size)))
    return cv2.resize(blurred(closed.astype(np.float32) / 255, size * 0.6), (width, height), interpolation=cv2.INTER_LINEAR)


def even_sky(light: np.ndarray) -> np.ndarray:
    """A sky that only changes slowly from left to right, as bright as the top of the picture."""
    height, width = light.shape
    columns = np.percentile(light[: height // 5], 60, axis=0).astype(np.float32)
    slope, start = np.polyfit(np.arange(width), columns, 1)
    return np.tile((start + slope * np.arange(width)).astype(np.float32), (height, 1))


def cut_ship(name: str, ship: Ship) -> None:
    painting = crop_percent(read_source(ship.source), ship.box).astype(np.float32) / 255
    shape = painting.shape[:2]
    solid = filled(shape, ship.solid, ship.box)
    ropes = filled(shape, ship.ropes, ship.box)
    holes = filled(shape, ship.holes, ship.box)
    light = painting @ np.array([0.3, 0.55, 0.15], np.float32)
    sky = even_sky(light) if ship.has_even_sky else sky_behind(light, ship.sky_reach)
    thin = smoothstep(*ship.darkness, 1 - light / np.maximum(sky, 0.02))
    inside = blurred(solid * (1 - holes), ship.feather)
    # Well inside, a hull is whole. Near the line, the darkness decides, so no strip of the old sky remains.
    border = np.clip(blurred(thin, 1.5) * 1.4, 0, 1) if ship.follows_sky else 1
    alpha = np.maximum(smoothstep(0.8, 1, inside), smoothstep(0.3, 0.8, inside) * border)
    alpha = np.maximum(alpha, thin * blurred(ropes, ship.feather))
    for polygon, opacity, softness in ship.veils:
        alpha = np.maximum(alpha, blurred(filled(shape, [polygon], ship.box), softness) * opacity)
    if ship.raggedness:
        bays = smooth_noise(shape[1], shape[0], 130, 12) * 0.65 + smooth_noise(shape[1], shape[0], 34, 13) * 0.35
        alpha = smoothstep(0.34, 0.6, alpha + (bays - 0.5) * ship.raggedness * np.clip(alpha * 3, 0, 1))
    if ship.ring:
        left, top, right, bottom = ship.box
        x, y, half_width, half_height = ship.ring
        to_x, to_y = shape[1] / (right - left), shape[0] / (bottom - top)
        oval = ((round((x - left) * to_x), round((y - top) * to_y)), (round(half_width * 2 * to_x), round(half_height * 2 * to_y)), 12)
        iron, shine = np.zeros(shape, np.float32), np.zeros(shape, np.float32)
        cv2.ellipse(iron, oval, 1, max(round(0.15 * to_x), 2), cv2.LINE_AA)
        cv2.ellipse(shine, (oval[0], oval[1], 12), 1, 1, cv2.LINE_AA)
        iron, shine = blurred(iron, 1.5), blurred(shine, 1.2)
        metal = np.array([0.17, 0.16, 0.14], np.float32) + shine[..., None] * np.array([0.3, 0.27, 0.2], np.float32)
        painting = painting * (1 - iron[..., None]) + metal * iron[..., None]
        alpha = np.maximum(alpha, np.clip(iron * 1.2, 0, 1))
    height, width = shape
    across, down = np.meshgrid(np.linspace(0, 1, width), np.linspace(0, 1, height))
    for side, share in ship.fades.items():
        distance = {"left": across, "right": 1 - across, "top": down, "bottom": 1 - down}[side]
        alpha *= smoothstep(0, share, distance.astype(np.float32))
    # Takes the sky out of the colors of half-transparent pixels, then spreads the colors under the edge.
    color = np.where(alpha[..., None] > 0.02, (painting - (1 - alpha[..., None]) * sky[..., None] * 0.9) / np.maximum(alpha[..., None], 0.3), painting)
    color = np.clip(color, 0, 1)
    weight = alpha[..., None] ** 2 + 1e-4
    around = blurred(color * weight, 9) / blurred(weight, 9)[..., None]
    share = np.clip(alpha[..., None] * 2.2, 0, 1)
    color = color * share + around * (1 - share)
    middle = (color * alpha[..., None]).sum((0, 1)) / alpha.sum()
    color = np.clip(middle + (color - middle) * ship.contrast, 0, 1) * np.array(ship.warmth)

    # An empty border, so that small copies of the picture fade out too. None below: that is the waterline.
    margin = round(width * 0.06)
    color = cv2.copyMakeBorder(np.clip(color, 0, 1).astype(np.float32), margin, 0, margin, margin, cv2.BORDER_REPLICATE)
    alpha = cv2.copyMakeBorder(alpha.astype(np.float32), margin, 0, margin, margin, cv2.BORDER_CONSTANT, value=0)
    if ship.mirrored:
        color, alpha = color[:, ::-1], alpha[:, ::-1]
    size = (ship.width, round(ship.width * alpha.shape[0] / alpha.shape[1]))
    color, alpha = resized(color, *size), resized(alpha, *size)
    save_picture(FOLDER / f"{name}.webp", (np.clip(color, 0, 1) * 255).astype(np.uint8), (np.clip(alpha, 0, 1) * 255).astype(np.uint8))


SHIPS: dict[str, Ship] = {
    "far-ship": Ship(
        "keelmen", (15.9, 51.2, 22.9, 68.6), 420,
        solid=[
            [(17.2, 56.3), (20.4, 56.1), (19.4, 57.3), (19, 60.1), (17.2, 60.5)],
            [(18.9, 57.4), (21.6, 57.4), (21.9, 61.8), (19.1, 61.4)],
            [(16.7, 59.2), (17.3, 60.7), (18.3, 61.8), (18.2, 65.9), (16.8, 65.5)],
            [(18.9, 62.7), (21.1, 62.6), (21.9, 64), (21.3, 66), (19.6, 66)],
            [(17.4, 66.6), (21.3, 66.3), (21.8, 68.7), (17.7, 68.7)],
        ],
        ropes=[[(18.3, 51.5), (20.6, 53), (22.3, 60), (22.8, 62.5), (21.8, 68.6), (16.7, 68.5), (16.5, 59), (17.0, 56)]],
        darkness=(0.14, 0.4),
        veils=[([(17.2, 56.4), (21.6, 57.4), (21.9, 64), (21.5, 68.8), (17.4, 68.8), (16.8, 62)], 0.5, 12)],
    ),
    "barge": Ship(
        "dort", (17.2, 26.6, 47.4, 81.6), 900,
        solid=[
            [(29.9, 27.5), (31.2, 29), (32.1, 33), (32.5, 35.3), (33.5, 37), (35.5, 38.7), (37.5, 39.5), (39.4, 39.1), (39.7, 39.4), (40, 44), (40.2, 46.7), (43, 47.1),
             (45.1, 53.1), (46.7, 54), (46.95, 60), (46.8, 70), (46.8, 72), (46.2, 73.5), (46.7, 76), (46.9, 79), (46.3, 81), (36, 81.6), (21, 81.6), (18.5, 81.3), (17.8, 79.5),
             (19.2, 77.2), (19.8, 75), (20.8, 74.8), (21.4, 77), (22.2, 75.8), (24.3, 74.2), (25.5, 74.6), (27, 75), (28, 74.2), (24.9, 73.4), (24.4, 71.5), (24.8, 69.4), (26.3, 68.5),
             (26.6, 66.5), (28, 60), (29.3, 52), (30.8, 43), (31, 41), (30.6, 34), (30.2, 30)],
        ],
        holes=[
            [(26.7, 67.2), (31, 68), (31, 69.5), (26.6, 69)],
            [(32.3, 66.6), (37, 66), (36.8, 67.6), (34, 68.2), (32.5, 69.5)],
            [(40.6, 68.2), (46.6, 70.6), (46.7, 72.4), (44, 71), (41, 70.8)],
            [(40.3, 51.4), (45, 53.2), (46.6, 54.1), (40.3, 53.8)],
        ],
        ropes=[[(29, 26.8), (31, 28), (32, 36), (31, 43), (29, 54), (26, 69), (26, 68), (28, 58), (30.5, 42)], [(40.3, 44.5), (41.3, 44.6), (41.4, 47), (40.3, 47)]],
        feather=4,
    ),
    "brown-sail": Ship(
        "dort", (11.2, 57.2, 17.4, 75.2), 420,
        solid=[
            [(12.15, 64.65), (13.9, 64.8), (13.85, 60.6), (14.4, 61.2), (16.3, 62.05), (16.5, 64), (16.8, 68), (16.95, 70), (16.75, 72), (16.5, 73), (17, 74), (17, 75.3), (11.6, 75.3), (11.6, 74), (12.2, 73),
             (12.3, 67.5), (12.6, 67.4), (12.75, 68.6), (12.7, 66.5)],
        ],
        holes=[[(14.4, 62.1), (16, 62.15), (15.2, 62.6), (14.5, 62.8)]],
        ropes=[[(13.5, 57.2), (14.5, 57.2), (14.5, 61), (14, 65), (13.2, 65), (13.5, 60)], [(12, 66), (12.5, 66), (12.6, 73), (12, 73)]],
    ),
    "smack": Ship(
        "dort", (75.4, 65.0, 85.0, 78.1), 560,
        solid=[
            [(76.4, 65.3), (76.75, 66.2), (77.2, 66.9), (78.3, 68.3), (79.5, 69.2), (81.1, 69.3), (81, 73), (80.9, 75.9), (81.3, 75.4), (81.8, 75.5), (82, 76.6), (83, 76.5), (83.2, 75.9), (84.2, 75.7), (84.6, 76.6),
             (84.75, 78.2), (77, 78.2), (76.1, 77.3), (75.7, 76.1), (76.4, 76.2), (76.5, 74.9), (76.9, 74.4), (76.7, 70), (76.6, 66.3)],
        ],
        feather=3,
    ),
    "great-ship": Ship(
        "keelmen", (0, 32.6, 14.4, 71), 620,
        solid=[
            [(3.1, 37.1), (6.7, 37), (7.7, 42.5), (5.5, 41.9), (2.4, 43.3)],
            [(2.2, 43.8), (8.3, 43.3), (8.3, 47), (8.9, 53.1), (7, 51.8), (2.6, 52)],
            [(1.6, 54.9), (8.8, 54.6), (8.5, 57), (7.6, 61.9), (2.5, 61.7), (2, 58)],
            [(9.3, 49.2), (13.9, 57), (11.6, 59), (11.2, 56)],
            [(0, 65.3), (5.8, 65.2), (7.1, 65.5), (7.3, 66), (6.9, 69), (6.7, 71.5), (0, 71.5)],
        ],
        ropes=[[(4.4, 33), (5.2, 33), (9, 44), (14.2, 56.5), (14, 57.6), (8, 66.5), (6, 66), (0, 66), (0, 55), (2, 43), (3, 36.5)]],
        fades={"left": 0.2}, darkness=(0.12, 0.36),
    ),
    "masts": Ship(
        "keelmen", (70, 15.4, 100, 74), 1000,
        solid=[[(78, 73), (82, 70), (90, 70.5), (99, 71), (99, 75), (77, 75)]],
        ropes=[[(70, 15.4), (100, 15.4), (100, 74), (70, 74)]],
        has_even_sky=True, darkness=(0.12, 0.72), feather=12, fades={"left": 0.16, "right": 0.16, "bottom": 0.05},
    ),
    "loading": Ship(
        "teignmouth", (1.2, 72.8, 37, 85.6), 900,
        solid=[
            [(3.2, 78.3), (9, 79), (16, 79.2), (17.6, 79), (17.8, 77), (18.8, 75.7), (19.6, 75.2), (19.9, 73.4), (20.7, 73.3), (21, 75.5), (21.8, 76), (22.6, 77), (23.8, 77.2), (24.2, 79.6), (25.1, 79.5), (25.5, 81.5),
             (24.6, 84), (24.2, 90), (23.2, 90), (23.4, 85.5), (20.6, 86), (20.6, 89), (19.5, 91), (18.2, 91), (18.9, 87), (18.6, 85.4), (14, 85.3), (9, 84), (7, 82), (6.2, 80.6), (2, 80.6), (2, 80), (6, 79.9)],
            [(26.7, 77.8), (28.5, 77.6), (31, 79.4), (31.2, 78.3), (33, 79), (35.1, 82.7), (36.2, 83.6), (36.2, 86), (35, 87.8), (35.4, 90), (31.5, 91), (29, 91), (26, 89.5), (25, 88), (25.2, 86.3), (26.3, 85.3), (27.4, 86), (27.2, 82.5), (28, 82)],
        ],
        ropes=[[(24.7, 77.2), (25.3, 77.2), (25.3, 80), (24.7, 80)]],
        # Ends at the keel: the brown shore under the boat belongs to Teignmouth, and the man stands in the river up to his knees.
        follows_sky=False, feather=4,
    ),
    "raft": Ship(
        "keelmen", (60.4, 81.6, 77.6, 92.6), 760,
        solid=[
            [(60.9, 85.8), (64.9, 85.2), (65.3, 84.4), (68.5, 83.6), (70.1, 83.8), (70.3, 83), (71, 83), (71.1, 82.1), (71.6, 82.1), (71.7, 83.2), (72.1, 83.4), (72.1, 84.3), (72.8, 83), (73.6, 83), (75, 84.2), (76.1, 84.6), (76.1, 85.8),
             (75.3, 86.3), (76.6, 87.6), (75, 87.5), (74, 88), (70, 88.8), (64.6, 89.2), (62, 88.2), (60.9, 87)],
        ],
        veils=[([(62, 87.5), (75.5, 87), (74, 89.5), (72.2, 91.6), (70, 90.6), (64, 90.4)], 0.8, 12)],
        follows_sky=False, feather=5, fades={"bottom": 0.1},
    ),
    "buoy": Ship(
        "keelmen", (16.0, 72.4, 22.6, 89.6), 480, ring=(19.85, 74.5, 0.34, 0.62),
        solid=[
            [(17.1, 77.9), (17.5, 76.6), (18.3, 75.4), (19.5, 74.7), (20.6, 74.9), (21.6, 76), (22.15, 77.6), (22.2, 79), (21.9, 80.3), (21.2, 80.9), (20, 80.9), (18.9, 80.6), (18.1, 80.1), (17.3, 79.1)],
            [(16.35, 83), (16.8, 81.6), (17.5, 81.1), (18.8, 81.5), (19.6, 82.2), (19.9, 83), (19.7, 84.1), (16.5, 84.1)],
        ],
        veils=[
            ([(17.6, 79.5), (22, 79.5), (21.9, 83), (21.5, 85.8), (19.9, 84.5), (18, 82)], 0.8, 16),
            ([(16.4, 83.5), (19.8, 83.5), (19.5, 87), (18.8, 88.6), (16.8, 88)], 0.85, 12),
        ],
        follows_sky=False, feather=4, fades={"bottom": 0.08},
    ),
    "hull": Ship(
        "teignmouth", (58, 46.4, 94, 78), 1380,
        solid=[
            [(66.8, 47.2), (67.6, 47.3), (67.8, 49), (70, 49.8), (72.8, 50), (72.8, 48.3), (73.4, 48.3), (73.5, 49.8), (76, 49.8), (76.6, 48.9), (79.9, 49), (80.2, 49.8), (83.8, 50), (84, 49.2), (90.4, 49.6), (91.8, 49), (92.4, 48.3), (92.4, 50.5),
             (91.9, 54), (91.4, 60), (91.4, 64), (91.6, 66), (92.6, 69.8), (68, 69.8), (66, 69), (68, 68), (70.4, 66), (70.3, 64), (70, 59), (68.6, 56), (67.9, 53), (67.2, 50)],
        ],
        holes=[
            [(71.2, 50.9), (72.8, 50.9), (72.8, 53), (71.2, 53)], [(74.2, 50.9), (75.8, 50.9), (75.8, 52.7), (74.2, 52.7)], [(78.6, 51.7), (79.9, 51.7), (80, 53.4), (78.5, 53)], [(82.1, 51.8), (82.7, 51.6), (82.7, 53.7), (82.1, 53.7)],
            [(74.2, 54.3), (74.9, 54.2), (74.9, 55), (74.2, 55)], [(68.2, 50), (69, 52), (68.4, 52)], [(68.6, 52.6), (69.3, 53.8), (68.7, 53.6)], [(86.5, 51), (87.1, 51), (87.1, 53), (86.5, 53)], [(88.6, 50.8), (89.2, 50.8), (89.2, 52.8), (88.6, 52.8)],
            [(71.3, 54.2), (71.6, 54.2), (71.9, 55.4), (71.5, 55.2)], [(84.3, 50.2), (85, 50.2), (85, 51.6), (84.3, 51.6)],
        ],
        ropes=[[(68, 47.5), (92.4, 47.5), (92.4, 54), (68, 54)]],
        veils=[
            ([(60, 69.4), (64, 68.4), (67, 67.4), (70.5, 66), (91.4, 65), (93, 68), (93, 70), (64, 70)], 1, 9),
            ([(66, 69), (92.6, 69), (92.6, 73), (90, 75), (72, 75), (68, 72)], 0.7, 34),
        ],
        feather=3, darkness=(0.16, 0.4), sky_reach=120, fades={"left": 0.06, "right": 0.06, "bottom": 0.2}, warmth=(0.9, 0.91, 0.95),
    ),
    "tug": Ship(
        "staffa", (50, 54.2, 75.6, 76.6), 640,
        solid=[[(68.6, 75.3), (69.4, 74.4), (71, 74), (73, 73.8), (74.2, 74.2), (74.8, 73.9), (74.4, 75), (74.2, 76.8), (68.8, 76.8)]],
        ropes=[
            [(50, 54.8), (54, 54), (60, 56), (64, 60.8), (69, 61.4), (70.6, 63.2), (71.6, 66), (72, 64.4), (72.6, 64.4), (73.2, 70), (75, 73.6), (74.6, 76.6), (68.4, 76.6), (68.4, 67), (69.6, 64.6), (66, 64.2), (60, 62.8), (57, 60.4), (54, 61), (50, 63)],
        ],
        feather=10, darkness=(0.10, 0.42), sky_reach=260, fades={"left": 0.35, "bottom": 0.03}, warmth=(1.05, 0.82, 0.7), contrast=1.3,
    ),
}


# ---------------------------------------------------------------- skies, clouds and water

SKY_SIZE = (1536, 640)
SKY_GRAY = 0.62
"""All the skies have this brightness, so that one can dissolve into the other without a flash. The game gives them the light of the hour."""


def even_out(picture: np.ndarray, contrast: float, color: float, calm: float) -> np.ndarray:
    """Keeps the strokes of a sky, and calms its large differences, so that the game decides where the light is."""
    light = picture @ np.array([0.3, 0.55, 0.15], np.float32)
    large = blurred(light, calm)
    evened = light / large * (SKY_GRAY + (large - large.mean()) * contrast)
    hue = picture / np.maximum(light[..., None], 0.05)
    return np.clip(evened[..., None] * (1 + (hue - 1) * color), 0, 1)


def build_sky(name: str, source: str, box: tuple[float, float, float, float], contrast: float, color: float, heal=None) -> None:
    sky = crop_percent(read_source(source), box)
    sky = resized(sky, *SKY_SIZE).astype(np.float32) / 255
    if heal:
        sky = heal(sky)
    save_picture(FOLDER / f"{name}.webp", (even_out(sky, contrast, color, 120) * 255).astype(np.uint8))


def without_whaler(sky: np.ndarray) -> np.ndarray:
    """Covers the white ship and its smoke with sky from the left of the same painting."""
    height, width = sky.shape[:2]
    shift = round(width * 0.31)
    patch = np.roll(sky, shift, axis=1)
    across, down = np.meshgrid(np.arange(width) / width, np.arange(height) / height)
    mask = smoothstep(0.30, 0.36, across) * (1 - smoothstep(0.58, 0.64, across)) * smoothstep(0.28, 0.44, down)
    tone = blurred(sky, 90) / blurred(patch, 90)
    return sky * (1 - mask[..., None]) + np.clip(patch * tone ** 0.5, 0, 1) * mask[..., None]


def build_crimson() -> None:
    """The fire over the sun, from the sky of the Temeraire herself, turned around. The sun of the game goes just under it."""
    with Image.open(SOURCES / "fighting-temeraire.jpg") as image:
        painting = np.asarray(image.convert("RGB"))
    sky = crop_percent(painting, (62, 44, 99, 69.5))[:, ::-1]
    sky = resized(sky, 1024, 524).astype(np.float32) / 255
    light = sky @ np.array([0.3, 0.55, 0.15], np.float32)
    redness = smoothstep(0.26, 0.62, (sky[..., 0] - sky[..., 2]) / np.maximum(light, 0.1) * 0.7)
    height, width = light.shape
    across, down = np.meshgrid(np.linspace(-1, 1, width), np.linspace(0, 1, height))
    oval = 1 - smoothstep(0.35, 1.0, np.hypot(across * 1.02, (down - 0.62) * 1.75).astype(np.float32))
    # The sun of the canvas is painted over: the game has its own.
    sun = 1 - np.exp(-(((across + 0.02) / 0.07) ** 2 + ((down - 1.02) / 0.10) ** 2))
    alpha = np.clip(blurred(redness.astype(np.float32), 2) * oval * sun * 1.15, 0, 1)
    save_picture(FOLDER / "crimson.webp", (sky * 255).astype(np.uint8), (alpha * 255).astype(np.uint8))


def build_clouds(name: str, source: str, box: tuple[float, float, float, float], size: tuple[int, int], calm: float) -> None:
    """Clouds that can be laid over any sky: how much they differ from the sky around them. Middle gray changes nothing."""
    clouds = resized(crop_percent(read_source(source), box), *size).astype(np.float32) / 255
    ratio = clouds / np.maximum(blurred(clouds, calm), 0.05)
    width, height = size
    across, down = np.meshgrid(np.linspace(-1, 1, width), np.linspace(-1, 1, height))
    oval = 1 - smoothstep(0.45, 1.0, np.hypot(across, down).astype(np.float32))
    save_picture(FOLDER / f"{name}.webp", (np.clip(0.5 + (ratio - 1) * 0.5 * oval[..., None], 0, 1) * 255).astype(np.uint8))


def tiled(picture: np.ndarray, overlap: float) -> np.ndarray:
    """Dissolves the end of a picture into its beginning, in both directions, so that it can repeat."""
    for axis in (0, 1):
        length = picture.shape[axis]
        shared = round(length * overlap)
        picture = np.moveaxis(picture, axis, 0)
        share = smoothstep(0, 1, np.linspace(0, 1, shared)).reshape(-1, *([1] * (picture.ndim - 1)))
        picture = np.concatenate([picture[-shared:] * (1 - share) + picture[:shared] * share, picture[shared:-shared]])
        picture = np.moveaxis(picture, 0, axis)
    return picture


def build_water() -> None:
    """The strokes of moonlit water in Keelmen, without their large differences of light. Middle gray is calm water."""
    water = crop_percent(read_source("keelmen"), (23, 74, 60, 98)).astype(np.float32) / 255
    water = resized(water, 1280, 620)
    strokes = water / np.maximum(blurred(water, 30), 0.05)
    strokes = tiled(0.5 + (strokes - 1) * 0.75, 0.2)
    save_picture(FOLDER / "water.webp", (np.clip(resized(strokes, 1024, 512), 0, 1) * 255).astype(np.uint8))


def build_mist() -> None:
    """Soft patches of mist, longer than high, that repeat without a seam."""
    size = 256
    generator = np.random.default_rng(1839)
    noise = generator.normal(0, 1, (size, size))
    frequency_x, frequency_y = np.meshgrid(np.fft.fftfreq(size) * size, np.fft.fftfreq(size) * size)
    distance = np.hypot(frequency_x, frequency_y * 0.6)
    spectrum = np.where(distance > 0, 1 / np.maximum(distance, 1) ** 1.7, 0)
    field_ = np.real(np.fft.ifft2(np.fft.fft2(noise) * spectrum))
    ranks = field_.ravel().argsort().argsort().reshape(size, size) / size**2
    save_picture(FOLDER / "mist.webp", np.repeat((ranks * 255).astype(np.uint8)[..., None], 3, axis=2))


def build_bank() -> None:
    """The far bank: the towers and masts of Dordrecht, washed in one blue-gray. The bottom of the picture is the edge of the water."""
    town = resized(crop_percent(read_source("dort"), (47.4, 64.6, 71.4, 74.2)), 1536, 410).astype(np.float32) / 255
    light = town @ np.array([0.3, 0.55, 0.15], np.float32)
    # Gold towers and brown sails are warmer than the sky, masts are darker.
    warmth = (town[..., 0] - town[..., 2]) / np.maximum(light, 0.1)
    height, width = light.shape
    down = np.linspace(0, 1, height)[:, None]
    sky_warmth = np.percentile(blurred(warmth, 6)[: height // 3], 55)
    shape = np.maximum(smoothstep(0.1, 0.42, blurred(warmth, 1.6) - sky_warmth), smoothstep(0.07, 0.3, 1 - light / blurred(sky_behind(light, 60), 20)))
    shape = np.maximum(shape * smoothstep(0.02, 0.2, down), smoothstep(0.84, 0.95, down + 0.03 * smooth_noise(width, height, 90, 4)))
    across = np.linspace(0, 1, width)[None, :]
    shape = shape * smoothstep(0, 0.06, across) * smoothstep(0, 0.06, 1 - across)
    tone = 0.42 + (light - blurred(light, 24)) * 1.1
    wash = np.stack([tone * 0.92, tone, tone * 1.16], -1)
    save_picture(FOLDER / "bank.webp", (np.clip(wash, 0, 1) * 255).astype(np.uint8), (np.clip(shape, 0, 1) * 255).astype(np.uint8))


GHOST_BOX = (12, 17.5, 33.5, 75.9)
GHOST_HULL = [(15.4, 61.2), (16.6, 60.6), (20, 60.7), (25, 60.8), (27, 62), (29.2, 61.4), (29.9, 63.4), (30.2, 66.5), (30.6, 69.4), (30.2, 77), (14.7, 77), (15, 70)]
GHOST_HIDDEN = [(25.6, 78), (26.2, 74.5), (27, 72.4), (28, 71.4), (29, 69.8), (31.5, 68.6), (33, 78)]
"""Where the paddle box of the tug hides her bow: plain light takes its place."""
GHOST_SPARS = [
    [(21.45, 20.4), (21.6, 20.4), (22.1, 40), (22.75, 61.4), (22.2, 61.4), (21.75, 40)],
    [(23.88, 23.8), (24.05, 23.8), (24.3, 45), (24.75, 61.4), (24.2, 61.4), (23.9, 45)],
    [(20.24, 32.4), (20.36, 32.4), (20.6, 50), (20.95, 61.4), (20.6, 61.4), (20.3, 50)],
    [(16, 43.05), (20, 42.9), (25.4, 43.1), (25.4, 43.6), (20, 43.5), (16, 43.3)], [(15.8, 49.3), (25.6, 48.9), (25.6, 49.4), (15.8, 49.6)], [(15.4, 50.05), (20, 50.3), (26.4, 50.9), (26.4, 51.4), (20, 50.9), (15.4, 50.3)],
    [(20.2, 45.7), (24, 45.2), (24, 45.6), (20.2, 46)], [(21.1, 29.7), (22.5, 29.7), (22.5, 29.95), (21.1, 29.95)], [(23.3, 30.3), (24.9, 30.3), (24.9, 30.55), (23.3, 30.55)],
]
GHOST_RIGGING = [(21.5, 28), (24.2, 28), (25.5, 42), (25, 61), (17.5, 61), (19.6, 46), (20.2, 32)]


def build_white_ship() -> None:
    """The Temeraire of the painting itself, without her tug: every touch of her paint becomes light."""
    with Image.open(SOURCES / "fighting-temeraire.jpg") as image:
        paint = crop_percent(np.asarray(image.convert("RGB")), GHOST_BOX).astype(np.float32) / 255
    shape = paint.shape[:2]
    hidden = blurred(filled(shape, [GHOST_HIDDEN], GHOST_BOX), 10)[..., None]
    paint = paint * (1 - hidden) + np.array([0.66, 0.58, 0.45], np.float32) * hidden
    light = paint @ np.array([0.3, 0.55, 0.15], np.float32)
    fine = light - blurred(light, 22)
    hull = smoothstep(0.1, 1, blurred(filled(shape, [GHOST_HULL], GHOST_BOX), 22))
    # Where Turner put less paint, the evening shows through.
    body = hull * np.clip(0.82 + fine * 3 + (blurred(light, 8) - 0.5) * 0.9, 0.38, 0.97)
    down = np.linspace(GHOST_BOX[1], GHOST_BOX[3], shape[0], dtype=np.float32)[:, None]
    body *= 1 - 0.8 * smoothstep(68, 75.5, down)
    # His own strokes, warmer or paler than the sky beside them. The outlines only say where to look.
    warm = paint[..., 0] - paint[..., 2]
    stroke = np.maximum(smoothstep(0.015, 0.1, blurred(warm - blurred(warm, 16), 0.8)), smoothstep(0.02, 0.1, blurred(light - blurred(light, 16), 0.8)))
    near_spars = np.clip(np.max([blurred(filled(shape, [spar], GHOST_BOX), 3.5) for spar in GHOST_SPARS], axis=0) * 2.2, 0, 1)
    along_spars = np.max([blurred(filled(shape, [spar], GHOST_BOX), 2.4) for spar in GHOST_SPARS], axis=0)
    spars = np.maximum(stroke * near_spars * 0.95, along_spars * 0.65)
    rigging = smoothstep(0.008, 0.05, blurred(light, 9) - blurred(light, 1.4)) * blurred(filled(shape, [GHOST_RIGGING], GHOST_BOX), 12) * 0.5
    solid = np.maximum.reduce([body, spars, rigging])
    halo = np.maximum(blurred(hull, 62) * 0.5, blurred(filled(shape, [GHOST_RIGGING], GHOST_BOX), 60) * 0.32)
    across = np.linspace(0, 1, shape[1], dtype=np.float32)[None, :]
    halo *= smoothstep(0, 0.16, across) * smoothstep(0, 0.16, 1 - across) * smoothstep(0, 0.1, (down - GHOST_BOX[1]) / (GHOST_BOX[3] - GHOST_BOX[1]))
    alpha = solid + halo * (1 - solid)
    glow = np.array([1, 0.92, 0.74], np.float32)
    touches = np.clip(0.8 + (light - 0.52) * 0.85 + fine * 1.3, 0.45, 1)[..., None] * (glow * 0.72 + paint / np.maximum(light, 0.1)[..., None] * 0.28)
    color = touches * solid[..., None] + glow * (1 - solid[..., None])
    size = (600, round(600 * shape[0] / shape[1]))
    save_picture(FOLDER / "white-ship.webp", (np.clip(resized(color, *size), 0, 1) * 255).astype(np.uint8), (np.clip(resized(alpha, *size), 0, 1) * 255).astype(np.uint8))


def build_gull() -> None:
    """One gull of Staffa: three loose touches of white on a dark sea."""
    gull = resized(crop_percent(read_source("staffa"), (38.8, 88.2, 43, 92.6)), 256, 200).astype(np.float32) / 255
    light = gull @ np.array([0.3, 0.55, 0.15], np.float32)
    height, width = light.shape
    near = filled((height, width), [[(39, 92.4), (39.2, 91.6), (40, 90.4), (40.8, 90.4), (40.8, 89.6), (41.5, 88.6), (41.9, 88.8), (41.4, 90), (41.3, 90.6), (41.8, 90.9), (42.7, 90.9), (42.6, 91.4), (41.6, 91.8), (41.2, 91.3), (40.4, 91.4)]], (38.8, 88.2, 43, 92.6))
    alpha = smoothstep(0.26, 0.46, light) * blurred(near, 3)
    save_picture(FOLDER / "gull.webp", (np.clip(gull * 1.25 + 0.12, 0, 1) * 255).astype(np.uint8), (np.clip(alpha, 0, 1) * 255).astype(np.uint8))


# ---------------------------------------------------------------- what holds the canvas: spars, ropes and piles

UNIT = 320
"""Pixels for one unit of the painting, at twice the final size."""
SPAR = {"width": 12.8, "height": 1.6, "radius": 0.17, "middle": 0.62}
"""In painting units. The middle of the spar is this far from the edge of the picture on the side of the canvas."""
HEM = 0.36
"""From the middle of the spar to the eyelets of the canvas."""
EYELETS = np.arange(-4.8, 4.81, 0.8)
PILES_AT = (-4.05, 4.05)
OAK = np.array([118, 92, 68], np.float32)
ROPE = np.array([196, 168, 122], np.float32)


class Easel:
    """A transparent picture measured in painting units. Its origin is in the middle, on the axis of the spar, and up is up."""

    def __init__(self, width: float, height: float, above: float, seed: int):
        self.size = (round(width * UNIT), round(height * UNIT))
        self.width, self.above = width, above
        self.rgb = np.zeros((self.size[1], self.size[0], 3), np.float32) + OAK * 0.5
        self.alpha = np.zeros((self.size[1], self.size[0]), np.float32)
        self.generator = np.random.default_rng(seed)

    def at(self, points) -> np.ndarray:
        points = np.asarray(points, np.float32)
        return np.stack([(points[..., 0] + self.width / 2) * UNIT, (self.above - points[..., 1]) * UNIT], -1)

    def lay(self, mask: np.ndarray, color: np.ndarray) -> None:
        self.rgb = self.rgb * (1 - mask[..., None]) + color * mask[..., None]
        self.alpha = np.maximum(self.alpha, mask)

    def mask_of(self, polygon) -> np.ndarray:
        mask = np.zeros(self.alpha.shape, np.uint8)
        cv2.fillPoly(mask, [np.round(self.at(polygon) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        return mask.astype(np.float32) / 255

    def shade(self, mask: np.ndarray, strength: float) -> None:
        self.rgb = self.rgb * (1 - (mask * strength)[..., None])

    def rope(self, points, width: float, color: np.ndarray = ROPE, shadow: float = 0.45) -> None:
        """A laid rope: a soft shadow on what is behind it, a dark edge, the body, and the turns of its strands."""
        path = self.at(smooth_path(points))
        line = np.round(path * 16).astype(np.int32)
        thick = max(round(width * UNIT), 2)

        def stroke(extra: int, offset: float = 0) -> np.ndarray:
            mask = np.zeros(self.alpha.shape, np.uint8)
            cv2.polylines(mask, [line + round(offset * 16)], False, 255, thick + extra, cv2.LINE_AA, 4)
            return mask.astype(np.float32) / 255

        self.shade(blurred(stroke(3, 4), 4) * np.minimum(self.alpha, 1), shadow)
        self.lay(stroke(3), color * 0.36)
        body = stroke(-1)
        self.lay(body, color * self.generator.uniform(0.84, 1.0))
        steps = np.linalg.norm(np.diff(path, axis=0), axis=1)
        distance = np.concatenate([[0], np.cumsum(steps)])
        twist = np.zeros(self.alpha.shape, np.uint8)
        light = np.zeros(self.alpha.shape, np.uint8)
        for place in np.arange(0, distance[-1], thick * 0.62):
            x, y = (np.interp(place, distance, path[:, axis]) for axis in (0, 1))
            ahead = np.array([np.interp(place + 3, distance, path[:, axis]) - value for axis, value in enumerate((x, y))])
            ahead /= np.linalg.norm(ahead) + 1e-6
            across = np.array([-ahead[1], ahead[0]])
            first, last = np.array([x, y]) - across * thick * 0.5 - ahead * thick * 0.35, np.array([x, y]) + across * thick * 0.5 + ahead * thick * 0.35
            cv2.line(twist, *(tuple(int(value * 16) for value in point) for point in (first, last)), 255, max(thick // 7, 1), cv2.LINE_AA, 4)
            cv2.line(light, *(tuple(int(value * 16) for value in point + ahead * thick * 0.26) for point in (first * 0.75 + last * 0.25, first * 0.35 + last * 0.65)), 255, max(thick // 6, 1), cv2.LINE_AA, 4)
        self.lay(body * twist.astype(np.float32) / 255 * 0.75, color * 0.5)
        self.lay(body * light.astype(np.float32) / 255 * 0.6, np.clip(color * 1.28, 0, 255))

    def save(self, name: str) -> None:
        size = (self.size[0] // 2, self.size[1] // 2)
        weight = self.alpha[..., None] + 0.002
        color = resized(blurred(self.rgb * weight, 0.8) / blurred(weight, 0.8)[..., None], *size)
        save_picture(FOLDER / f"{name}.webp", np.clip(color, 0, 255).astype(np.uint8), (np.clip(resized(self.alpha, *size), 0, 1) * 255).astype(np.uint8))


def smooth_path(points, count: int = 60) -> np.ndarray:
    """A supple line through every point."""
    spline, _ = splprep(np.array(points, float).T, s=0, k=min(3, len(points) - 1))
    return np.array(splev(np.linspace(0, 1, count), spline)).T


def weathered_wood(height: int, width: int, seed: int, is_upright: bool) -> np.ndarray:
    """Old oak: long fibers, darker cracks, and dry silver light on the ridges. One value for each pixel, around 1."""
    along, across = (height, width) if is_upright else (width, height)
    generator = np.random.default_rng(seed)
    fibers = cv2.resize(generator.normal(0, 1, (across // 2 + 1, along // 150 + 2)).astype(np.float32), (along, across), interpolation=cv2.INTER_CUBIC)
    wide = cv2.resize(generator.normal(0, 1, (across // 14 + 2, along // 420 + 2)).astype(np.float32), (along, across), interpolation=cv2.INTER_CUBIC)
    value = 1 + blurred(fibers, 1.1) * 0.17 + wide * 0.12
    for _ in range(along // 190):
        start, row, length = generator.uniform(0, along), generator.uniform(0.08, 0.92) * across, generator.uniform(60, 420)
        places = np.linspace(start, start + length, 12)
        line = np.stack([places, row + np.cumsum(generator.normal(0, 0.8, 12))], 1)
        crack = np.zeros((across, along), np.uint8)
        cv2.polylines(crack, [np.round(line * 16).astype(np.int32)], False, 255, int(generator.integers(1, 4)), cv2.LINE_AA, 4)
        value *= 1 - crack.astype(np.float32) / 255 * 0.62
    return value.T if is_upright else value


def build_spar(name: str, seed: int, is_top: bool) -> None:
    """One rough spar with the canvas laced to it. Drawn with the canvas below; the lower one is turned upside down at the end."""
    radius = SPAR["radius"]
    easel = Easel(SPAR["width"], SPAR["height"], SPAR["height"] - SPAR["middle"], seed)
    if not is_top:
        easel = Easel(SPAR["width"], SPAR["height"], SPAR["middle"], seed)
    side = -1 if is_top else 1
    """Where the canvas is."""
    height, width = easel.alpha.shape
    rows = easel.above - np.arange(height)[:, None] / UNIT
    columns = np.arange(width)[None, :] / UNIT - easel.width / 2

    # The hem of the sailcloth, behind the spar, with its sewn bolt rope.
    cloth = np.array([206, 192, 160], np.float32) * (1 + 0.05 * (smooth_noise(width, height, 40, seed) - 0.5)[..., None])
    hem = easel.mask_of([(-5.1, side * (HEM - 0.1)), (5.1, side * (HEM - 0.1)), (5.1, side * 0.6), (-5.1, side * 0.6)])
    easel.lay(hem, cloth)

    bend = 0.018 * np.sin(columns * 0.8 + seed) + 0.01 * np.sin(columns * 2.3)
    girth = radius * (1 - 0.1 * (np.abs(columns) / 5.8) ** 2 + 0.03 * np.sin(columns * 3.1 + seed))
    turn = (rows - bend) / girth
    ends = 5.78 + 0.05 * np.sin(rows * 37)
    body = smoothstep(1.02, 0.98, np.abs(turn)) * smoothstep(ends, ends - 0.02, np.abs(columns))
    lit = np.sqrt(np.clip(1 - turn**2, 0, 1))
    # Light comes from the sky above: the upper side is pale, the lower one almost black.
    light = 0.36 + 0.5 * lit + 0.42 * np.clip(turn * 0.8 + lit * 0.3, 0, 1)
    wood = OAK * (weathered_wood(height, width, seed, False) * light)[..., None] * np.array([1, 0.99, 0.98])
    easel.shade(blurred(body.astype(np.float32), 9) * easel.alpha, 0.55)
    easel.lay(body.astype(np.float32), wood.astype(np.float32))

    # One rope in a zigzag, like a sail to its yard.
    for place in EYELETS:
        shift = easel.generator.normal(0, 0.018, 4)
        easel.rope([(place + 0.56 + shift[0], side * 0.1), (place + 0.68, side * 0.24), (place + 0.8, side * HEM)], 0.042) if place < 4.7 else None
        easel.rope([(place, side * HEM), (place + 0.1 + shift[1], side * 0.24), (place + 0.2 + shift[2], side * 0.08), (place + 0.34 + shift[3], -side * 0.16)], 0.046)
        center = easel.at([(place, side * HEM)])[0]
        for size, tone in ((0.042, 0.3), (0.026, 0.12)):
            ring = np.zeros(easel.alpha.shape, np.uint8)
            cv2.circle(ring, tuple(int(value * 16) for value in center), int(size * UNIT * 16), 255, -1, cv2.LINE_AA, 4)
            easel.lay(ring.astype(np.float32) / 255 * 0.9, ROPE * tone)
        easel.rope([(place - 0.03, side * (HEM - 0.05)), (place + 0.0, side * (HEM - 0.005)), (place + 0.035, side * (HEM - 0.06))], 0.04, shadow=0)

    # Where a spar crosses a pile, the lashing is thick and crossed.
    for pile in PILES_AT:
        for turn_ in range(5):
            offset = -0.17 + turn_ * 0.085
            easel.rope([(pile + offset - 0.1, -0.2), (pile + offset - 0.04, 0), (pile + offset + 0.02, 0.2)], 0.066, ROPE * 0.86)
        for turn_ in range(3):
            offset = -0.1 + turn_ * 0.09
            easel.rope([(pile + offset + 0.16, -0.2), (pile + offset, 0.02), (pile + offset - 0.16, 0.2)], 0.066, ROPE * 0.93)

    if not is_top:
        # Loose ends hang from the lower spar. One has a knot.
        for place, length, sway in ((-4.62, 0.62, 0.09), (-2.3, 0.38, -0.07), (1.15, 0.52, 0.06), (4.75, 0.7, -0.08)):
            easel.rope([(place - 0.03, 0.1), (place, -0.14), (place + sway, -0.2 - length * 0.5), (place + sway * 0.4, -0.2 - length)], 0.05)
            end = (place + sway * 0.4, -0.2 - length)
            for strand in (-0.05, -0.015, 0.02, 0.05):
                easel.rope([end, (end[0] + strand * 0.6, end[1] - 0.05), (end[0] + strand, end[1] - 0.1)], 0.012, ROPE * 0.8, shadow=0)
    else:
        for place, length in ((-5.45, 0.5), (5.35, 0.42)):
            easel.rope([(place, 0.14), (place + 0.04, -0.1), (place - 0.05, -0.2 - length * 0.5), (place + 0.02, -0.2 - length)], 0.05)
    easel.save(name)


def build_pile(name: str, width: float, height: float, is_head: bool, seed: int) -> None:
    """A thick oak pile, dark and green where the tide wets it. Two pictures: its head above the canvas, its foot in the water."""
    easel = Easel(width, height, height, seed)
    rows_count, columns_count = easel.alpha.shape
    up = height - np.arange(rows_count)[:, None] / UNIT
    across = np.arange(columns_count)[None, :] / UNIT - width / 2
    girth = width * 0.40 * (1 + 0.02 * np.sin(up * 2.1 + seed) + 0.015 * np.sin(up * 7.0))
    turn = across / girth
    top = height - 0.1 - 0.05 * turn**2 + 0.018 * np.sin(across * 40 + seed)
    body = smoothstep(1.02, 0.985, np.abs(turn)) * (smoothstep(top, top - 0.015, up) if is_head else 1)
    lit = np.sqrt(np.clip(1 - turn**2, 0, 1))
    # The sun is on the right: a warm edge there, and a cold one on the left.
    light = 0.28 + 0.52 * lit + 0.42 * np.clip(turn, 0, 1) * lit
    wood = OAK * 0.92 * (weathered_wood(rows_count, columns_count, seed, True) * light)[..., None]
    if is_head:
        band = smoothstep(0.02, 0.0, np.abs(up - (height - 0.34)) - 0.07)
        iron = np.array([72, 60, 56], np.float32) * (0.45 + 0.8 * light + 0.12 * smooth_noise(columns_count, rows_count, 12, seed))[..., None]
        wood = wood * (1 - band[..., None]) + iron * band[..., None]
        wood *= (1 + 0.5 * smoothstep(0.05, 0.0, np.abs(up - top + 0.02)))[..., None]
    else:
        tide = 0.78 + 0.10 * smooth_noise(columns_count, 1, 30, seed)[0][None, :] + 0.05 * np.sin(across * 23)
        wet = smoothstep(tide + 0.1, tide - 0.05, up)
        weed = smoothstep(0.35, 0.7, smooth_noise(columns_count, rows_count, 16, seed + 1)) * smoothstep(tide, tide - 0.3, up)
        wood = wood * (1 - 0.5 * wet[..., None]) * (1 - weed[..., None] * np.array([0.34, 0.12, 0.42]))
        wood += (wet * smoothstep(0.35, 0.5, turn) * smoothstep(0.75, 0.6, turn) * 36)[..., None]
    easel.lay((body * np.ones_like(up * across)).astype(np.float32), wood.astype(np.float32))
    easel.save(name)


PICTURES = {name: (lambda name=name, ship=ship: cut_ship(name, ship)) for name, ship in SHIPS.items()} | {
    "sky-pale": lambda: build_sky("sky-pale", "whalers", (1.2, 1.8, 98.8, 56), 0.5, 0.75, without_whaler),
    "sky-gold": lambda: build_sky("sky-gold", "approach-to-venice", (0.5, 0.5, 99.5, 51), 0.45, 0.8),
    "sky-dusk": lambda: build_sky("sky-dusk", "off-the-nore", (0.5, 0.5, 76, 39), 0.5, 0.95),
    "crimson": build_crimson,
    "clouds-blue": lambda: build_clouds("clouds-blue", "keelmen", (8, 0.6, 62, 15), (1024, 320), 60),
    "clouds-gold": lambda: build_clouds("clouds-gold", "dort", (38, 1.5, 79, 20), (1024, 320), 50),
    "water": build_water,
    "mist": build_mist,
    "bank": build_bank,
    "gull": build_gull,
    "white-ship": build_white_ship,
    "spar-top": lambda: build_spar("spar-top", 5, True),
    "spar-bottom": lambda: build_spar("spar-bottom", 9, False),
    "pile-head": lambda: build_pile("pile-head", 0.86, 1.7, True, 3),
    "pile-foot": lambda: build_pile("pile-foot", 0.86, 3.2, False, 7),
}

if __name__ == "__main__":
    for wanted in sys.argv[1:] or PICTURES:
        PICTURES[wanted]()
