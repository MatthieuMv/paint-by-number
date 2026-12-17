"""The world around Red Balloon: one line that goes for a walk, the colors that follow it, and the sheet it walks on.

    python -m scenes.red_balloon [--preview folder] [gauze] [sheet] [washes] [line]
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from scenes import red_balloon_line as draw
from scenes.red_balloon_line import LONGEST_STEP, Pen
from scenes.red_balloon_sheet import build_gauze, build_sheet, build_washes

# Reference only. The First Star uses the ten shared WebPs in the game.
FOLDER = Path(__file__).parent.parent / "source" / "klee-walk"
FOLDER.mkdir(parents=True, exist_ok=True)
# The canvas: half its width and half its height.
EDGE, TOP = 5.0, 5.217
# The two parts of the sheet that can be seen around the canvas, in painting units: left, bottom, width, height.
PANELS = {
    "short": ((-5.45, 5.1, 10.9, 5.45), (-5.45, -10.55, 10.9, 5.45)),
    "phone": ((-5.45, 5.1, 10.9, 5.45), (-5.45, -10.55, 10.9, 5.45)),
    "wide": ((-13.9, -8.0, 9.0, 18.0), (4.9, -8.0, 9.0, 18.0)),
}
# The whole sheet: left, bottom, width, height.
SHEETS = {"short": (-6.0, -8.9, 12.0, 17.1), "phone": (-6.0, -12.9, 12.0, 25.5), "wide": (-15.3, -8.95, 30.6, 17.1)}

# The hand: units per second on long lines, and in seconds the stop at a corner.
HAND_SPEED, HIDDEN_SPEED, CORNER_STOP = 5.2, 34.0, 0.035
# How far a figure that sways pulls on the line that leads to it.
FIRMNESS_REACH = 0.4
FASTEST_FIGURE, SLOWEST_FIGURE = 2.0, 5.2

ELEMENT_ORDER = [
    "house", "stair", "church", "bridge", "fir",
    "sun", "telegraph", "kite", "kiteTail", "ladder",
    "ship", "fish", "wheel", "horse", "flag",
    "bird", "crank", "town", "smoke", "stars",
    "cat", "lamp", "fermata", "garden", "hem", "walker",
]


def phone_walk() -> Pen:
    ground = -8.95
    pen = Pen(-4.35, -6.15, seed=179)
    pen.curve((-4.95, -6.6), (-5.12, -7.7), (-5.0, -8.6))
    draw.house(pen, -4.85, ground, 1.65, 2.15)
    pen.end_figure()
    draw.stair(pen, -3.1, ground, 0.85, 1.0)
    pen.end_figure()
    draw.church(pen, -2.15, ground, 1.55, 3.45)
    pen.end_figure()
    pen.line((-0.45, ground))
    draw.bridge(pen, -0.45, ground + 0.05, 1.7, 0.85)
    pen.end_figure()
    pen.curve((2.6, ground - 0.1), (4.2, ground))
    draw.fir(pen, 3.95, ground, 1.15, 3.2)
    pen.end_figure()

    pen.line((5.0, ground + 0.05))
    pen.curve((5.12, -7.4), (4.9, -5.6))
    pen.under((4.7, -5.1), (-3.2, 5.1))
    pen.curve((-3.25, 5.9), (-2.9, 7.4), (-3.15, 8.3))
    draw.sun(pen, -3.95, 8.05, 0.83, 0.03)
    pen.end_figure()
    pen.curve((-2.95, 7.75), (-2.5, 7.1), (-1.75, 6.95))
    draw.telegraph(pen, -1.75, 5.42, 3.1, 1.6)
    pen.end_figure()
    pen.curve((-2.3, 7.3), (-1.2, 7.75), (0.2, 7.5), (1.05, 7.95))
    draw.kite(pen, 1.05, 7.95, 1.75, 2.45)
    pen.end_figure()
    draw.kite_tail(pen, [(1.7, 7.45), (2.5, 7.6), (3.2, 7.3), (3.9, 7.75)], 7, 0.125)
    pen.end_figure()
    pen.curve((4.2, 8.2), (4.36, 8.75))
    draw.ladder(pen, (4.72, 5.5), (4.45, 8.75), 0.5, 8)
    pen.end_figure()

    pen.curve((4.9, 8.95), (5.12, 8.2), (5.05, 6.4), (4.9, 5.5))
    pen.under((4.7, 5.1), (1.72, -5.1))
    pen.curve((1.78, -5.9), (1.66, -6.9), (1.75, -7.2))
    draw.ship(pen, -0.25, -7.4, 2.0, 1.95)
    pen.curve((-0.35, -7.3))
    # The water goes on under the fish, which has the place between the garden and the cart for itself.
    draw.wave(pen, (3.2, -7.72), 0.62, 0.05)
    pen.end_figure()
    pen.curve((3.36, -7.5))
    draw.fish(pen, 2.6, -7.34, 1.1, 0.42)
    pen.end_figure()
    pen.curve((1.72, -7.6), (1.62, -8.3), (2.16, -8.92))
    draw.wheel(pen, 2.16, -8.64, 0.28)
    pen.end_figure()
    draw.horse_and_cart(pen, 2.12, -8.95, 1.6, 0.85, (2.16, -8.64), 0.28, planks=1)
    pen.end_figure()
    pen.curve((3.76, -8.6), (3.74, -7.6))
    draw.flag(pen, (3.74, -7.6), 2.0, 0.56)
    pen.end_figure()

    pen.curve((3.75, -6.0), (4.1, -5.5))
    pen.under((4.2, -5.1), (1.6, 5.1))
    pen.curve((1.65, 5.4))
    draw.bird(pen, 1.65, 5.62, 1.5, 1.65)
    pen.end_figure()
    pen.curve((2.9, 5.6))
    draw.crank(pen, 2.95, 5.62, 1.3, 0.5)
    pen.end_figure()
    pen.curve((4.3, 5.75), (4.35, 5.4))
    pen.under((4.2, 5.1), (-4.9, 5.1))
    pen.curve((-5.05, 5.25))
    chimney = draw.town(pen, -5.0, 5.42, 2.75, 1.45)
    pen.end_figure()
    pen.curve((-5.12, 5.7), (-5.05, 6.5), (-4.4, 6.75), (chimney[0] - 0.02, chimney[1] + 0.02))
    draw.smoke(pen, (-2.1, 8.45), 0.5)
    pen.end_figure()
    pen.curve((-1.75, 8.6), (-1.5, 9.1))
    for x, y, radius, color, turn in ((-1.35, 9.35, 0.2, None, 0.25), (-0.95, 10.3, 0.26, draw.YELLOW, 0.2), (2.35, 10.0, 0.2, None, 0.3), (3.0, 9.35, 0.3, draw.YELLOW, 0.22), (3.75, 8.95, 0.17, None, 0.1)):
        pen.curve((x + radius * np.cos(2 * np.pi * turn), y + radius * np.sin(2 * np.pi * turn)))
        draw.star(pen, x, y, radius, color, turn)
    pen.end_figure()

    pen.curve((3.9, 8.3), (3.95, 6.8), (3.7, 5.4))
    pen.under((3.6, 5.1), (-4.75, -5.1))
    pen.curve((-4.9, -5.7), (-4.75, -6.5))
    draw.cat(pen, -4.62, -6.88, 0.85, 0.98)
    pen.end_figure()
    pen.curve((-3.5, -6.9), (-3.05, -7.6))
    draw.lamp(pen, (-2.62, -7.93), 2.2, 0.36)
    pen.end_figure()
    pen.curve((-2.1, -5.4))
    pen.under((-2.0, -5.1), (-0.75, -5.1))
    pen.curve((-0.85, -5.5), (-1.25, -6.9))
    draw.fermata(pen, -1.3, -7.05, 0.95, 0.95)
    pen.end_figure()
    pen.curve((-0.35, -6.5), (-0.2, -5.4))
    pen.under((-0.1, -5.1), (1.75, -5.1))
    pen.curve((1.75, -5.5), (1.68, -6.8))
    draw.garden(pen, 1.68, -6.95, 1.35, 1.2)
    pen.end_figure()
    pen.curve((3.1, -6.3), (3.02, -5.6), (2.9, -5.3))
    draw.hem(pen, ((5.12, 5.33), (5.2, 5.4)), 3)
    pen.end_figure()

    pen.curve((-5.1, -5.2))
    pen.under((-4.7, -5.1), (-0.9, 5.1))
    pen.curve((-0.95, 5.6), (-0.75, 6.3), (-0.5, 6.72))
    hat = draw.walker(pen, -0.95, 6.76, 1.0, 1.75)
    pen.end_figure()
    pen.balloon = balloon_walk(hat, (-0.25, 9.95), 0.74)
    return pen


def short_walk() -> Pen:
    """For standing tablets and short phones: two low strips, where every figure stands on the same ground."""
    ground = -6.9
    pen = Pen(-4.9, -5.75, seed=33)
    pen.curve((-5.12, -6.1), (-5.1, -6.7))
    draw.house(pen, -4.95, ground, 1.05, 0.95)
    pen.end_figure()
    draw.stair(pen, -3.75, ground, 0.55, 0.5, 5)
    pen.end_figure()
    draw.church(pen, -3.0, ground, 1.0, 1.65)
    pen.end_figure()
    pen.line((-1.85, ground))
    draw.bridge(pen, -1.85, ground, 1.25, 0.5)
    pen.end_figure()
    pen.curve((1.0, ground - 0.05), (4.0, ground))
    draw.fir(pen, 4.2, ground, 0.75, 1.55)
    pen.end_figure()

    pen.line((5.02, ground))
    pen.curve((5.12, -6.2), (4.95, -5.4))
    pen.under((4.7, -5.1), (-3.5, 5.1))
    pen.curve((-3.35, 5.8), (-3.6, 6.5))
    draw.sun(pen, -4.3, 6.87, 0.38, 0.95)
    pen.end_figure()
    pen.curve((-3.3, 6.5), (-2.8, 6.2), (-2.3, 6.25))
    draw.telegraph(pen, -2.3, 5.42, 2.5, 0.9)
    pen.end_figure()
    pen.curve((-2.6, 6.45), (-1.0, 6.5), (0.5, 6.2), (1.45, 5.75))
    draw.kite(pen, 1.45, 5.75, 1.0, 1.35)
    pen.end_figure()
    draw.kite_tail(pen, [(1.75, 5.5), (2.1, 5.65), (2.5, 5.5)], 4, 0.085)
    pen.end_figure()
    pen.curve((2.7, 5.42), (3.6, 5.45), (4.4, 5.9), (4.7, 6.9))
    draw.ladder(pen, (4.95, 5.45), (4.75, 7.05), 0.3, 6)
    pen.end_figure()

    pen.curve((5.12, 6.9), (5.1, 5.6))
    pen.under((4.7, 5.1), (0.95, -5.1))
    pen.curve((0.9, -5.6), (0.75, -6.15))
    draw.ship(pen, -0.45, -6.5, 1.2, 1.2)
    pen.curve((-0.5, -6.45))
    draw.wave(pen, (1.3, -6.5), 0.4, 0.035)
    pen.end_figure()
    pen.curve((1.75, -6.4), (1.75, -6.1))
    draw.fish(pen, 1.3, -5.9, 0.68, 0.28)
    pen.end_figure()
    pen.curve((0.88, -6.15), (1.1, -6.6), (1.82, -6.88))
    draw.wheel(pen, 1.82, -6.71, 0.19)
    pen.end_figure()
    draw.horse_and_cart(pen, 1.72, ground, 1.1, 0.62, (1.82, -6.71), 0.19, planks=1)
    pen.end_figure()
    pen.curve((2.88, -6.5))
    draw.flag(pen, (2.88, -6.5), 0.98, 0.42)
    pen.end_figure()

    pen.curve((2.95, -5.6))
    pen.under((3.0, -5.1), (2.75, 5.1))
    pen.curve((2.8, 5.5))
    draw.bird(pen, 2.75, 5.6, 1.1, 1.2)
    pen.end_figure()
    draw.crank(pen, 3.65, 5.6, 0.95, 0.36)
    pen.end_figure()
    pen.curve((4.6, 5.6))
    pen.under((4.5, 5.1), (-4.9, 5.1))
    pen.curve((-5.05, 5.25))
    chimney = draw.town(pen, -5.0, 5.42, 2.2, 0.78)
    pen.end_figure()
    pen.curve((-4.9, 5.8), (-4.6, 6.2), (chimney[0] - 0.02, chimney[1]))
    draw.smoke(pen, (-2.95, 6.95), 0.27)
    pen.end_figure()
    pen.curve((-2.6, 7.0), (-2.35, 7.1))
    for x, y, radius, color, turn in ((-2.2, 6.95, 0.14, None, 0.25), (-0.1, 7.05, 0.15, draw.YELLOW, 0.2), (2.25, 6.95, 0.14, None, 0.3), (3.95, 6.8, 0.18, draw.YELLOW, 0.22), (4.3, 6.45, 0.11, None, 0.1)):
        pen.curve((x + radius * np.cos(2 * np.pi * turn), y + radius * np.sin(2 * np.pi * turn)))
        draw.star(pen, x, y, radius, color, turn)
    pen.end_figure()

    pen.curve((4.5, 5.9), (4.2, 5.4))
    pen.under((4.1, 5.1), (-4.0, -5.1))
    pen.curve((-4.2, -5.4), (-4.65, -5.6))
    draw.cat(pen, -4.75, -5.96, 0.46, 0.42)
    pen.end_figure()
    pen.curve((-4.0, -6.0), (-3.7, -6.2))
    draw.lamp(pen, (-3.42, -6.4), 0.8, 0.17)
    pen.end_figure()
    pen.curve((-3.1, -5.4))
    pen.under((-3.0, -5.1), (-1.5, -5.1))
    pen.curve((-1.6, -5.5), (-1.65, -6.1))
    draw.fermata(pen, -1.65, -6.15, 0.72, 0.66)
    pen.end_figure()
    pen.curve((-0.75, -5.7))
    pen.under((-0.7, -5.1), (3.2, -5.1))
    pen.curve((3.15, -5.5), (3.0, -6.4))
    draw.garden(pen, 3.0, ground, 1.15, 0.95)
    pen.end_figure()
    pen.curve((4.2, -6.2), (4.1, -5.5))
    draw.hem(pen, ((5.12, 5.33), (5.2, 5.4)), 2)
    pen.end_figure()

    pen.curve((4.9, -5.2))
    pen.under((4.7, -5.1), (-1.6, 5.1))
    pen.curve((-1.7, 5.6), (-1.55, 5.98))
    hat = draw.walker(pen, -1.75, 6.02, 0.55, 0.95)
    pen.end_figure()
    pen.balloon = balloon_walk(hat, (-1.0, 7.65), 0.37)
    return pen


def wide_walk() -> Pen:
    ground = -5.75
    pen = Pen(-12.9, -1.2, seed=1922)
    pen.curve((-13.7, -1.9), (-13.85, -3.7), (-13.7, -5.4))
    draw.house(pen, -13.5, ground, 2.75, 3.6)
    pen.end_figure()
    draw.stair(pen, -10.6, ground, 1.35, 1.6)
    pen.end_figure()
    draw.church(pen, -9.0, ground, 2.6, 5.3)
    pen.end_figure()
    pen.curve((-5.9, ground), (-5.3, -5.0))
    pen.under((-4.9, -4.6), (-4.9, 0.15))
    pen.line((-9.4, 0.12), (-13.5, 0.2))
    draw.bridge(pen, -13.5, 0.2, 3.5, 1.45)
    pen.end_figure()
    pen.curve((-9.4, 0.1))
    draw.fir(pen, -9.55, 0.12, 1.6, 3.2)
    pen.end_figure()

    pen.line((-6.4, 0.2))
    pen.curve((-5.4, 0.35))
    pen.under((-4.9, 0.5), (4.9, 4.2))
    pen.curve((5.4, 4.3), (5.9, 5.0))
    draw.sun(pen, 7.15, 5.2, 1.3)
    pen.end_figure()
    pen.curve((5.75, 4.4), (5.6, 3.0), (6.2, 2.35))
    draw.telegraph(pen, 6.2, -0.1, 5.4, 2.5)
    pen.end_figure()
    pen.curve((5.9, 3.3), (8.0, 3.35), (10.4, 2.9), (12.1, 3.35))
    draw.kite(pen, 12.1, 3.35, 2.4, 3.3)
    pen.end_figure()
    draw.kite_tail(pen, [(12.6, 2.75), (13.3, 2.9), (13.55, 2.1), (13.0, 1.6), (13.35, 0.95)], 8, 0.19)
    pen.end_figure()
    pen.curve((13.5, 0.4), (13.2, -0.2))
    draw.ladder(pen, (13.55, -5.7), (13.15, -0.3), 0.75, 11)
    pen.end_figure()

    pen.curve((13.5, 0.1), (12.4, 0.1), (9.0, -0.3), (5.4, -0.2))
    pen.under((4.9, -0.2), (-4.9, 3.6))
    pen.curve((-5.4, 3.7), (-6.3, 4.1))
    draw.ship(pen, -9.55, 3.6, 3.2, 3.15)
    pen.curve((-9.75, 3.7))
    draw.wave(pen, (-5.6, 3.5), 0.95, 0.09)
    pen.end_figure()
    pen.curve((-5.3, 2.9), (-6.0, 2.5))
    draw.fish(pen, -7.0, 2.2, 1.9, 0.85)
    pen.end_figure()
    pen.curve((-8.0, 1.6), (-10.0, 1.9), (-12.6, 1.75))
    draw.wheel(pen, -12.6, 2.16, 0.46)
    pen.end_figure()
    draw.horse_and_cart(pen, -12.9, 1.7, 2.6, 1.5, (-12.6, 2.16), 0.46)
    pen.end_figure()
    pen.line((-10.05, 1.7))
    draw.flag(pen, (-10.05, 1.7), 2.6, 1.05)
    pen.end_figure()

    pen.curve((-9.9, 3.3), (-7.5, 3.0), (-5.4, 3.2))
    pen.under((-4.9, 3.2), (4.9, -3.3))
    pen.curve((5.4, -3.3), (6.0, -3.35))
    draw.bird(pen, 5.75, -3.3, 2.4, 2.75)
    pen.end_figure()
    pen.curve((7.6, -3.32), (8.6, -3.3))
    draw.crank(pen, 8.6, -3.3, 2.3, 0.8)
    pen.end_figure()
    pen.curve((11.1, -3.3), (9.3, -3.7), (6.6, -4.5), (5.6, -5.6), (7.6, -5.8), (8.4, -5.75))
    chimney = draw.town(pen, 8.4, -5.75, 4.5, 2.4)
    pen.end_figure()
    pen.curve((7.9, -5.4), (8.3, -4.2), (9.9, -3.5), chimney)
    draw.smoke(pen, (12.15, -1.75), 0.72)
    pen.end_figure()
    pen.curve((12.4, -0.6), (12.0, 1.0), (11.0, 2.5), (10.55, 3.6))
    draw.star(pen, 10.55, 3.95, 0.24, None, 0.75)
    pen.curve((10.58, 5.3), (11.1, 6.6), (11.9, 7.15))
    for x, y, radius, color, turn in ((12.55, 7.2, 0.3, draw.YELLOW, 0.5), (11.0, 6.95, 0.2, None, 0.1), (8.75, 6.75, 0.24, draw.YELLOW, 0.1), (7.2, 7.0, 0.18, None, 0.05)):
        pen.curve((x + radius * np.cos(2 * np.pi * turn), y + radius * np.sin(2 * np.pi * turn)))
        draw.star(pen, x, y, radius, color, turn)
    pen.end_figure()

    pen.curve((6.2, 6.95), (5.3, 5.6))
    pen.under((4.9, 4.6), (-4.9, -1.2))
    pen.curve((-5.6, -0.9), (-8.0, -0.3), (-11.0, -0.75), (-13.0, -1.2))
    draw.cat(pen, -13.0, -2.18, 1.25, 1.5)
    pen.end_figure()
    pen.curve((-11.2, -2.6), (-10.55, -3.7))
    draw.lamp(pen, (-9.85, -4.13), 3.5, 0.55)
    pen.end_figure()
    pen.curve((-9.2, -0.45), (-8.6, -0.5), (-7.6, -0.9), (-7.45, -2.6))
    draw.fermata(pen, -7.5, -2.75, 1.75, 1.6)
    pen.end_figure()
    pen.curve((-5.5, -2.5))
    pen.under((-4.9, -2.3), (-4.9, 4.7))
    pen.curve((-5.6, 5.3), (-6.4, 6.9), (-10.0, 7.0), (-13.4, 6.5), (-13.45, 4.7))
    draw.garden(pen, -13.45, 4.65, 2.95, 1.85, 6)
    pen.end_figure()
    pen.curve((-10.0, 5.0), (-9.9, 6.6), (-7.0, 6.8), (-5.3, 5.5))
    draw.hem(pen, ((5.14, 5.35), (5.26, 5.48)), 0)
    pen.end_figure()

    pen.curve((-4.9, 5.2))
    pen.under((-4.6, 4.9), (4.9, 1.2))
    pen.curve((5.6, 0.9), (7.0, 1.3), (8.6, 1.5), (9.0, 1.98))
    hat = draw.walker(pen, 8.15, 2.02, 1.25, 2.1)
    pen.end_figure()
    pen.balloon = balloon_walk(hat, (9.4, 5.75), 0.95)
    return pen


def balloon_walk(hat: tuple[float, float], center: tuple[float, float], radius: float) -> Pen:
    """The last piece of line: it leaves the hat, goes up, turns once, and closes."""
    pen = Pen(*hat, seed=7)
    pen.is_floating = True
    pen.curve((hat[0] + 0.12, hat[1] * 0.6 + (center[1] - radius) * 0.4), (center[0] - 0.05, center[1] - radius * 1.3), (center[0], center[1] - radius))
    pen.ring(center, (radius, radius * 1.03), 0.75, 1.03, 0.0)
    pen.end_figure()
    pen.center, pen.radius = center, radius
    return pen


def smooth_noise(random: np.random.Generator, travelled: np.ndarray, wavelength: float) -> np.ndarray:
    knots = np.arange(0, travelled[-1] + 2 * wavelength, wavelength)
    return np.interp(travelled, knots, random.normal(0, 1, len(knots)))


def trembled(pen: Pen, seed: int) -> tuple[np.ndarray, np.ndarray]:
    """The same walk, by a real hand: it wanders a little, it shakes a little, and it presses more or less."""
    random = np.random.default_rng(seed)
    points = np.array(pen.points)
    travelled = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(points, axis=0).T))])
    for wavelength, reach in ((0.9, 0.018), (0.28, 0.009), (0.11, 0.005)):
        points += np.column_stack([smooth_noise(random, travelled, wavelength) for _ in range(2)]) * reach
    pressure = np.array(pen.pressures) * (0.86 + 0.16 * smooth_noise(random, travelled, 0.7) + 0.09 * smooth_noise(random, travelled, 0.16))
    # Here and there the ink did not take.
    pressure -= 0.5 * np.clip(smooth_noise(random, travelled, 0.45) - 1.35, 0, 1)
    # The hand rests at the corners, and the ink with it.
    pressure += 0.2 * ndimage.gaussian_filter1d(np.array(pen.rests) * 1.0, 1.2) * 2
    return points, np.clip(pressure, 0.2, 1.35)


def hand_moments(pen: Pen) -> np.ndarray:
    """When the pen is at each point, in seconds: slower in curves, a stop at each corner, and no figure too long to watch."""
    points = np.array(pen.points)
    steps = np.hypot(*np.diff(points, axis=0).T)
    heading = np.unwrap(np.arctan2(*np.diff(points, axis=0).T[::-1]))
    turning = np.abs(np.gradient(heading)) if len(heading) > 2 else np.zeros_like(heading)
    speed = HAND_SPEED / (1 + 2.2 * np.clip(ndimage.uniform_filter1d(turning, 5) / 0.35, 0, 1))
    hidden = np.array(pen.hidden[1:])
    durations = np.where(hidden, steps / HIDDEN_SPEED, steps / speed + np.array(pen.rests[1:]) * CORNER_STOP)
    start = 0
    for end in pen.figure_ends:
        total = durations[start:end].sum()
        durations[start:end] *= np.clip(total, FASTEST_FIGURE, SLOWEST_FIGURE) / max(total, 1e-6)
        start = end
    return np.concatenate([[0], np.cumsum(durations)])


def smudges(pen: Pen, moments: np.ndarray, seed: int, count: int) -> list[list[float]]:
    """Where the hand rested on the back of the sheet: patches of broken ink beside the line."""
    random = np.random.default_rng(seed)
    points = np.array(pen.points)
    marks = []
    for index in np.linspace(len(points) * 0.015, len(points) * 0.93, count * 4).astype(int):
        x, y = points[index] + random.normal(0, 0.45, 2)
        is_on_canvas = abs(x) < EDGE + 0.75 and abs(y) < TOP + 0.55
        if pen.hidden[index] or is_on_canvas or any(np.hypot(x - mark[0], y - mark[1]) < 1.6 for mark in marks):
            continue
        marks.append([round(float(x), 3), round(float(y), 3), round(float(random.uniform(0.25, 0.75)), 3), round(float(random.uniform(0.16, 0.4)), 3), round(float(random.uniform(0.45, 0.85)), 2), int(moments[index] * 1000) + 60])
    return marks[:count]


def check_never_lifted(points: np.ndarray, pen: Pen) -> None:
    """The promise of the painting: between two points of the walk, the pen has no room to jump."""
    longest = np.hypot(*np.diff(np.array(pen.points), axis=0).T).max()
    if longest > LONGEST_STEP * 1.45:
        raise ValueError(f"The pen jumps by {longest:.3f}")
    print(f"{len(points)} points, longest step {longest:.3f}")


def kept_points(pen: Pen) -> np.ndarray:
    """Every second point is enough to draw the line. Corners stay."""
    index = np.arange(len(pen.points))
    is_corner = np.array(pen.rests) > 0
    is_change = np.concatenate([[True], np.diff(np.array(pen.hidden, int)) != 0])
    return index[(index % 2 == 0) | is_corner | is_change | np.roll(is_change, -1) | (index == len(index) - 1)]


def firmness(pen: Pen) -> np.ndarray:
    """1 on a figure, 0 on the way to it: a figure can sway, and its line still holds the others."""
    points = np.array(pen.points)
    travelled = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(points, axis=0).T))])
    result = np.zeros(len(points))
    for start, end in pen.bodies.values():
        from_ends = np.minimum(travelled[start : end + 1] - travelled[start], travelled[end] - travelled[start : end + 1])
        result[start : end + 1] = np.clip(from_ends / FIRMNESS_REACH, 0, 1)
    return result


def pivots(pen: Pen) -> list[list[float]]:
    """Where each figure stands: the middle of its foot, and its height."""
    points = np.array(pen.points)
    bodies = [points[start : end + 1] for _, (start, end) in sorted(pen.bodies.items())]
    return [[round(float((body[:, 0].min() + body[:, 0].max()) / 2), 3), round(float(body[:, 1].min()), 3), round(float(np.ptp(body[:, 1])), 3)] for body in bodies]


def walk_data(pen: Pen) -> dict:
    points, pressure = trembled(pen, 3)
    check_never_lifted(points, pen)
    moments = hand_moments(pen)
    balloon_points, balloon_pressure = trembled(pen.balloon, 5)
    middles = []
    for start, end in zip([0, *pen.figure_ends], pen.figure_ends):
        seen = points[start:end][~np.array(pen.hidden[start:end])]
        middle = seen[len(seen) // 2 :].mean(axis=0)
        # The middle of the hem would be behind the canvas: its reward goes where it ends.
        is_hidden = abs(middle[0]) < EDGE and abs(middle[1]) < TOP
        middles.append((seen[-1] if is_hidden else middle).round(2).tolist())
    flat = lambda values, scale: (np.asarray(values) * scale).round().astype(int).tolist()  # noqa: E731
    kept = kept_points(pen)
    figures = np.searchsorted(pen.figure_ends, np.arange(len(points)), side="left")
    return {
        "x": flat(points[kept, 0], 1000), "y": flat(points[kept, 1], 1000), "pressure": flat(pressure[kept], 100), "moment": flat(moments[kept], 1000),
        "isHidden": flat(np.array(pen.hidden)[kept], 1), "figure": flat(np.minimum(figures, len(pen.figure_ends) - 1)[kept], 1), "firmness": flat(firmness(pen)[kept], 100),
        "floatsFrom": int(np.searchsorted(kept, pen.floating.index(True))),
        "ends": flat(moments[pen.figure_ends], 1000), "middles": middles, "pivots": pivots(pen),
        "smudges": smudges(pen, moments, 11, 16),
        "balloon": {
            "x": flat(balloon_points[:, 0], 1000), "y": flat(balloon_points[:, 1], 1000), "pressure": flat(balloon_pressure, 100), "moment": flat(hand_moments(pen.balloon), 1000),
            "center": list(pen.balloon.center), "radius": pen.balloon.radius,
        },
    }


def preview(pen: Pen, data: dict, path: Path, scale: int = 70) -> None:
    half_width, half_height = (14.3, 8.6) if "wide" in path.name else (5.45, 10.9)
    image = Image.new("RGB", (int(half_width * 2 * scale), int(half_height * 2 * scale)), "#b5a67c")
    to_pixels = lambda x, y: ((x + half_width) * scale, (half_height - y) * scale)  # noqa: E731
    canvas = ImageDraw.Draw(image, "RGBA")
    for wash in pen.washes:
        canvas.polygon([to_pixels(*point) for point in wash["outline"]], fill=wash["color"] + f"{int(wash['strength'] * 200):02x}")
    for line in (data, data["balloon"]):
        canvas.line([to_pixels(x / 1000, y / 1000) for x, y in zip(line["x"], line["y"])], fill="#2b211c", width=4)
    canvas.rectangle([to_pixels(-EDGE, TOP), to_pixels(EDGE, -TOP)], fill="#f3ead8")
    image.save(path)


def build_line(parts: list[str], preview_folder: Path | None) -> None:
    folder = FOLDER
    for layout, walk in (("phone", phone_walk), ("short", short_walk), ("wide", wide_walk)):
        pen = walk()
        assert len(pen.figure_ends) == len(ELEMENT_ORDER), f"{layout}: {len(pen.figure_ends)} figures"
        data = walk_data(pen)
        (folder / f"line-{layout}.json").write_text(json.dumps(data, separators=(",", ":")))
        if "washes" in parts:
            build_washes(folder, layout, pen.washes, PANELS[layout])
        if "sheet" in parts:
            build_sheet(folder, layout, SHEETS[layout], (EDGE, TOP))
        print(layout, "seconds", np.diff([0, *data["ends"]]).round(-2) / 1000)
        if preview_folder:
            preview(pen, data, preview_folder / f"{layout}.png")


PARTS = ("gauze", "sheet", "washes", "line")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", type=Path)
    parser.add_argument("parts", nargs="*", default=PARTS, help="the line is always written, because it takes no time")
    arguments = parser.parse_args()
    if "gauze" in arguments.parts:
        build_gauze(FOLDER)
    build_line(arguments.parts, arguments.preview)
