"""The line that walks around Red Balloon: how the pen moves, and the figures it draws without ever being lifted.

A figure takes the pen where it is, and leaves it somewhere else. Its own shape is written in a box: 0 to 1 from left
to right, 0 to 1 from its foot to its top.
"""

from collections.abc import Callable
from functools import wraps

import numpy as np

# In painting units: the canvas is 10 wide.
STEP = 0.045
LONGEST_STEP = 0.05
# A hand is never exact: corners go a little too far, and long lines bend a little.
OVERSHOOT = 0.035
BEND = 0.012
WASH_SHIFT = (0.03, -0.025)

Point = tuple[float, float]


class Pen:
    """Collects the points of the walk, and which figure each one belongs to."""

    def __init__(self, x: float, y: float, seed: int) -> None:
        self.random = np.random.default_rng(seed)
        self.points: list[np.ndarray] = [np.array([x, y], float)]
        self.pressures: list[float] = [1.0]
        # 1 where the hand stops, as at a corner. Longer than 1 for a real rest.
        self.rests: list[float] = [1.0]
        self.hidden: list[bool] = [False]
        self.floating: list[bool] = [False]
        self.figure_ends: list[int] = []
        # For each figure, the points that are the figure itself, and not the way to it.
        self.bodies: dict[int, tuple[int, int]] = {}
        self.washes: list[dict] = []
        self.pressure = 1.0
        self.is_hidden = False
        self.is_floating = False

    @property
    def place(self) -> np.ndarray:
        return self.points[-1]

    def _add(self, points: np.ndarray, rest: float) -> None:
        for index, point in enumerate(points):
            self.points.append(np.asarray(point, float))
            self.pressures.append(self.pressure)
            self.rests.append(rest if index == len(points) - 1 else 0.0)
            self.hidden.append(self.is_hidden)
            self.floating.append(self.is_floating)

    def line(self, *targets: Point) -> None:
        """Straight, as far as a hand can."""
        for target in targets:
            start, end = self.place, np.array(target, float)
            length = float(np.hypot(*(end - start)))
            if length < 1e-6:
                continue
            direction = (end - start) / length
            beyond = OVERSHOOT * self.random.uniform(0.2, 1.2) * min(length / 0.6, 1)
            side = np.array([-direction[1], direction[0]]) * self.random.normal(0, BEND) * min(length, 2.5)
            share = np.linspace(0, 1, max(int(np.ceil((length + beyond) / STEP)) + 1, 3))[1:, None]
            self._add(start + (end + direction * beyond - start) * share + side * 4 * share * (1 - share), 1.0)

    def curve(self, *targets: Point, rest: float = 0.4) -> None:
        """Through all these points, round."""
        anchors = np.vstack([self.place, *[np.array(target, float) for target in targets]])
        anchors = np.vstack([2 * anchors[0] - anchors[1], anchors, 2 * anchors[-1] - anchors[-2]])
        samples = []
        for before, start, end, after in zip(anchors, anchors[1:], anchors[2:], anchors[3:]):
            share = np.linspace(0, 1, 24)[1:, None]
            samples.append(
                0.5 * (2 * start + (end - before) * share + (2 * before - 5 * start + 4 * end - after) * share**2 + (3 * start - before - 3 * end + after) * share**3)
            )
        path = np.vstack([self.place, *samples])
        travelled = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(path, axis=0).T))])
        even = np.linspace(0, travelled[-1], max(int(np.ceil(travelled[-1] / STEP)) + 1, 3))[1:]
        self._add(np.column_stack([np.interp(even, travelled, path[:, axis]) for axis in (0, 1)]), rest)

    def ring(self, center: Point, radius: Point, start: float, turns: float, drift: float = 0.0) -> None:
        """Round, in turns from `start` (0 is to the right, anticlockwise). It grows by `drift`, so it misses its own beginning."""
        count = max(int(abs(turns) * 14), 6)
        angles = 2 * np.pi * (start + turns * np.linspace(0, 1, count))
        growth = 1 + drift * np.linspace(0, 1, count) + self.random.normal(0, 0.012, count)
        self.curve(*[(center[0] + radius[0] * np.cos(angle) * size, center[1] + radius[1] * np.sin(angle) * size) for angle, size in zip(angles, growth)])

    def under(self, entry: Point, exit_point: Point) -> None:
        """Slips under the canvas, and comes out somewhere else."""
        self.curve(entry)
        self.is_hidden = True
        inside = [(point[0] * 0.9, point[1] * 0.9) for point in (entry, exit_point)]
        self.line(*inside, exit_point)
        self.is_hidden = False

    def wash(self, outline: list[Point], color: str, strength: float = 0.75) -> None:
        """Watercolor that will spread in this shape after the figure is drawn."""
        # A little beside the line, like a color printed after the ink.
        self.washes.append({"outline": [(float(point[0]) + WASH_SHIFT[0], float(point[1]) + WASH_SHIFT[1]) for point in outline], "color": color, "strength": strength, "figure": len(self.figure_ends)})

    def end_figure(self) -> None:
        self.rests[-1] = 2.5
        self.figure_ends.append(len(self.points) - 1)


def box(x: float, y: float, width: float, height: float, lean: float = 0.0) -> Callable[[float, float], Point]:
    """From the box of a figure to the sheet. `x` is its left side, `y` its foot. It leans like everything drawn by hand."""
    return lambda across, up: (x + across * width + lean * up * height, y + up * height)


def round_outline(center: Point, radius: Point, count: int = 40) -> list[Point]:
    return [(center[0] + radius[0] * np.cos(angle), center[1] + radius[1] * np.sin(angle)) for angle in np.linspace(0, 2 * np.pi, count, endpoint=False)]


def figure(draws: Callable) -> Callable:
    """Remembers which part of the walk is the figure itself."""

    @wraps(draws)
    def drawn(pen: Pen, *places: object, **settings: object) -> object:
        start = len(pen.points) - 1
        result = draws(pen, *places, **settings)
        pen.bodies.setdefault(len(pen.figure_ends), (start, len(pen.points) - 1))
        return result

    return drawn


# ---------------------------------------------------------------- the figures

ROSE, SLATE, OCHER, MOSS, YELLOW, BLUE, GRAY, UMBER, WHITE = "#bb918e", "#4f6a80", "#bd9a52", "#6d7f45", "#d8bc50", "#456f94", "#7d8a84", "#88705a", "#f3ead2"


@figure
def house(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    at = box(x, y, width, height, 0.02)
    pen.line(at(0, 0), at(0.01, 0.6), at(0.42, 1), at(0.86, 0.58), at(0.0, 0.6), at(0.84, 0.575), at(0.85, 0))
    # The door, then its window: a square that the hand goes through on its way back.
    pen.line(at(0.62, 0), at(0.62, 0.3), at(0.42, 0.31), at(0.43, 0.0), at(0.13, 0.0), at(0.13, 0.4), at(0.3, 0.41), at(0.3, 0.25), at(0.13, 0.25))
    scribble(pen, at(0.14, 0.25), at(0.29, 0.4), 7)
    pen.line(at(0.13, 0.25))
    pen.line(at(0.14, 0.015), at(1.02, 0.0))
    pen.wash([at(0.02, 0.0), at(0.02, 0.59), at(0.84, 0.57), at(0.84, 0.0)], ROSE, 0.8)
    pen.wash([at(0.04, 0.62), at(0.42, 0.98), at(0.83, 0.6)], UMBER, 0.7)


@figure
def stair(pen: Pen, x: float, y: float, width: float, height: float, steps: int = 7) -> None:
    pen.line((x, y))
    for step in range(steps):
        left, up = x + width * step / steps, y + height * (step + 1) / steps
        pen.line((left, up), (left + width / steps, up))
    pen.line((x + width, y))
    pen.wash([(x, y)] + [point for step in range(steps) for point in ((x + width * step / steps, y + height * (step + 1) / steps), (x + width * (step + 1) / steps, y + height * (step + 1) / steps))] + [(x + width, y)], GRAY, 0.55)


@figure
def church(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    at = box(x, y, width, height, -0.015)
    pen.line(at(0, 0), at(0.0, 0.58), at(0.2, 0.9), at(0.2, 1.0), at(0.2, 0.955), at(0.12, 0.955), at(0.29, 0.955), at(0.2, 0.955), at(0.205, 0.9), at(0.4, 0.57), at(0.0, 0.585), at(0.4, 0.565))
    pen.line(at(0.4, 0.49))
    # The round window, made with one loop on the way down.
    pen.ring(at(0.2, 0.45), (width * 0.115, width * 0.115), 0.1, 1.15, 0.05)
    pen.curve(at(0.4, 0.38))
    pen.line(at(0.4, 0.34), at(0.94, 0.33), at(0.8, 0.45), at(0.4, 0.46), at(0.4, 0.0))
    for across in (0.52, 0.67, 0.82):
        pen.line(at(across, 0.0))
        pen.curve(at(across, 0.14), at(across + 0.045, 0.2), at(across + 0.09, 0.14), at(across + 0.09, 0.0))
    pen.line(at(0.95, 0.0), at(0.94, 0.34), at(0.95, 0.01), at(1.04, 0))
    pen.wash([at(0.0, 0.0), at(0.0, 0.58), at(0.4, 0.57), at(0.4, 0.0)], SLATE, 0.85)
    pen.wash([at(0.02, 0.6), at(0.2, 0.89), at(0.38, 0.59)], MOSS, 0.75)
    pen.wash([at(0.42, 0.34), at(0.42, 0.45), at(0.8, 0.44), at(0.92, 0.34)], ROSE, 0.6)


@figure
def bridge(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    at = box(x, y, width, height)
    pen.line(at(0, 0), at(0.0, 0.94), at(1.0, 1.0), at(0.99, 0))
    for right in (0.97, 0.66, 0.35):
        pen.line(at(right, 0.0))
        pen.curve(at(right - 0.02, 0.42), at(right - 0.14, 0.76), at(right - 0.26, 0.42), at(right - 0.28, 0.0))
    # The water, on the way back.
    pen.curve(*[at(0.07 + 0.96 * step / 14, -0.06 + 0.09 * (step % 2)) for step in range(15)])
    arches = [at(0, 0.02), at(0, 0.93), at(1, 0.99), at(0.98, 0)]
    for right in (0.97, 0.66, 0.35):
        arches += [at(right, 0.0), at(right - 0.02, 0.42), at(right - 0.14, 0.76), at(right - 0.26, 0.42), at(right - 0.28, 0.0)]
    pen.wash(arches, OCHER, 0.8)


@figure
def fir(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    at = box(x, y, width, height, 0.02)
    pen.line(at(0.5, 0), at(0.5, 1))
    levels = 7
    for level in range(levels):
        up = 0.93 - 0.78 * level / levels
        reach = 0.12 + 0.38 * level / (levels - 1)
        pen.line(at(0.5, up), at(0.5 - reach, up - 0.1), at(0.5, up), at(0.5 + reach * 0.95, up - 0.11), at(0.5, up - 0.005))
    pen.line(at(0.5, 0.0))
    pen.wash([at(0.5, 1.0), at(0.3, 0.72), at(-0.02, 0.17), at(0.5, 0.2), at(1.0, 0.15), at(0.7, 0.7)], MOSS, 0.72)


@figure
def sun(pen: Pen, x: float, y: float, radius: float, start: float = 0.55) -> None:
    """`start`: the side from which the pen comes, in turns. It leaves from the same side."""
    pen.ring((x, y), (radius, radius * 0.96), start, 1.04, 0.05)
    pen.ring((x + radius * 0.02, y - radius * 0.02), (radius * 0.94, radius * 0.97), start + 0.04, 1.0, 0.07)
    pen.wash(round_outline((x, y), (radius * 0.98, radius * 0.95)), YELLOW, 0.95)


@figure
def telegraph(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    """Three poles. The birds are only knots that the wire makes on its way."""
    poles = [0.0, 0.5, 1.0]
    at = box(x, y, width, height)

    def pole(across: float) -> None:
        pen.line(at(across, 1.0), at(across - 0.05, 0.86), at(across + 0.05, 0.87), at(across, 0.87), at(across + 0.008, 0), at(across, 0.85))

    def knot(across: float, up: float, size: float) -> None:
        center = at(across, up)
        pen.curve(center)
        pen.ring((center[0], center[1] + size), (size, size * 0.9), 0.75, 1.1, 0.1)
        pen.line((center[0] + size * 2.1, center[1] + size * 1.2), (center[0] + size * 0.9, center[1] + size * 0.7))

    pole(poles[0])
    sizes = iter((0.055, 0.075, 0.05, 0.06, 0.08, 0.05))
    for start, end in zip(poles, poles[1:]):
        for share in (0.22, 0.46, 0.74):
            knot(start + (end - start) * share, 0.87 - 0.2 * 4 * share * (1 - share), next(sizes) * height / 1.5)
        pen.curve(at(end, 0.87))
        pole(end)
    # The second wire, all the way back, then home along the ground.
    pen.line(at(1.05, 0.87))
    pen.curve(at(0.75, 0.76), at(0.5, 0.97), at(0.25, 0.75), at(-0.05, 0.87))
    pen.wash([at(0.02, 0.84), at(0.25, 0.66), at(0.48, 0.84), at(0.48, 0.3), at(0.02, 0.22)], BLUE, 0.34)
    pen.wash([at(0.52, 0.84), at(0.75, 0.66), at(0.98, 0.84), at(0.98, 0.2), at(0.52, 0.34)], ROSE, 0.34)


@figure
def kite(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    """`x`, `y`: its lowest point. The pen ends there."""
    top, right, foot, left = (x + width * 0.1, y + height), (x + width * 0.5, y + height * 0.66), (x, y), (x - width * 0.48, y + height * 0.58)
    cross = (x + width * 0.065, y + height * 0.62)
    pen.line(top, right, foot, left, top, foot, left, right, foot)
    pen.wash([top, right, cross], BLUE, 0.9)
    pen.wash([left, cross, foot], ROSE, 0.85)
    pen.wash([top, cross, left], WHITE, 0.6)
    pen.wash([cross, right, foot], OCHER, 0.6)


@figure
def kite_tail(pen: Pen, path: list[Point], bows: int, size: float) -> None:
    anchors = np.array([pen.place, *path], float)
    share = np.linspace(0, 1, len(anchors))
    for bow in range(1, bows + 1):
        place = np.array([np.interp(bow / bows, share, anchors[:, axis]) for axis in (0, 1)])
        place[1] += 0.16 * size * (-1) ** bow * 2
        pen.curve((place[0], place[1]), rest=0.6)
        tilt = 0.5 * (-1) ** bow
        for side in (-1, 1):
            tips = [np.array([side * size, size * up]) for up in (0.55, -0.55)]
            turned = [place + np.array([tip[0] * np.cos(tilt) - tip[1] * np.sin(tilt), tip[0] * np.sin(tilt) + tip[1] * np.cos(tilt)]) for tip in tips]
            pen.line(tuple(turned[0]), tuple(turned[1]), tuple(place))
            if bow % 2 == 1:
                pen.wash([tuple(turned[0]), tuple(turned[1]), tuple(place)], MOSS if bow % 4 == 1 else SLATE, 0.9)


@figure
def ladder(pen: Pen, foot: Point, top: Point, width: float, rungs: int) -> None:
    """Down one side, up the other, and back down by the rungs, turning at each end."""
    foot_point, top_point = np.array(foot, float), np.array(top, float)
    along = top_point - foot_point
    across = np.array([along[1], -along[0]]) / np.hypot(*along) * width
    at = lambda side, up: tuple(foot_point + along * up + across * (side - 0.5) * (1.25 - 0.4 * up))  # noqa: E731
    pen.line(at(0, 1), at(0, 0), at(0, 1 - 0.6 / rungs))
    side = 0
    for rung in range(rungs):
        up = 1 - (rung + 0.6) / rungs
        pen.line(at(side, up), at(1 - side, up - 0.006))
        side = 1 - side
    pen.line(at(side, 0), at(side, 0.02), at(1, 0.12) if side == 0 else at(1, 0), at(1, 1.0))
    pen.wash([at(0, 0.0), at(0, 1), at(1, 1), at(1, 0)], OCHER, 0.4)


@figure
def ship(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    """`y` is the water. Comes from the right, leaves to the left or right with the wave."""
    at = box(x, y, width, height, 0.03)
    pen.curve(at(1.0, 0.22))
    pen.line(at(0.0, 0.24))
    pen.curve(at(0.12, 0.05), at(0.45, -0.03), at(0.82, 0.04), at(1.02, 0.23))
    pen.line(at(0.5, 0.23), at(0.5, 1.0), at(0.68, 0.95), at(0.5, 0.91), at(0.5, 0.86))
    pen.curve(at(0.74, 0.62), at(0.88, 0.33))
    pen.line(at(0.5, 0.33), at(0.5, 0.82), at(0.12, 0.34), at(0.5, 0.34), at(0.5, 0.24))
    # Three portholes on the way out.
    for across in (0.4, 0.28, 0.16):
        pen.ring(at(across, 0.14), (width * 0.028, width * 0.028), 0.0, 1.1)
    pen.curve(at(0.04, 0.16))
    pen.wash([at(0.0, 0.23), at(0.12, 0.05), at(0.45, -0.02), at(0.82, 0.05), at(1.0, 0.22)], SLATE, 0.95)
    pen.wash([at(0.5, 0.84), at(0.74, 0.62), at(0.87, 0.34), at(0.51, 0.34)], WHITE, 0.95)
    pen.wash([at(0.49, 0.8), at(0.14, 0.35), at(0.49, 0.35)], ROSE, 0.6)


def wave(pen: Pen, end: Point, length: float, reach: float) -> None:
    start = pen.place
    count = max(int(abs(end[0] - start[0]) / length * 2), 2)
    pen.curve(*[(start[0] + (end[0] - start[0]) * step / count, start[1] + (end[1] - start[1]) * step / count + reach * (-1) ** step) for step in range(1, count)], end)


@figure
def fish(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    """`x`, `y`: its middle. It looks to the left, away from the ship."""
    at = lambda across, up: (x + across * width / 2, y + up * height / 2)  # noqa: E731
    pen.curve(at(1.0, 0.75))
    pen.curve(at(0.62, 0.05), at(0.1, -0.85), at(-0.6, -0.7), at(-1.0, 0.0))
    pen.curve(at(-0.6, 0.75), at(0.1, 0.85), at(0.6, 0.0), at(1.0, -0.8))
    pen.line(at(0.86, 0.0), at(1.0, 0.75))
    pen.curve(at(0.6, 0.0), at(0.2, 0.0), at(-0.2, 0.55), at(-0.28, 0.0), at(-0.2, -0.55), at(-0.3, 0.1))
    pen.ring(at(-0.55, 0.22), (height * 0.1, height * 0.1), 0.0, 2.1, -0.3)
    pen.curve(at(-0.8, -0.1), at(-1.0, 0.0))
    pen.wash([at(0.6, 0.0), at(0.1, -0.85), at(-0.6, -0.7), at(-1.0, 0.0), at(-0.6, 0.75), at(0.1, 0.85)], "#6f8f82", 0.9)
    pen.wash([at(0.62, 0.02), at(1.0, 0.74), at(0.87, 0.0), at(1.0, -0.78)], ROSE, 0.7)


@figure
def wheel(pen: Pen, x: float, y: float, radius: float) -> None:
    pen.ring((x, y), (radius, radius), 0.75, 1.02, 0.03)
    pen.ring((x, y), (radius * 0.8, radius * 0.8), 0.77, 1.0, 0.03)
    for spoke in range(4):
        angle = 2 * np.pi * (0.77 + spoke * 0.125)
        near, far = (x + radius * 0.82 * np.cos(angle), y + radius * 0.82 * np.sin(angle)), (x - radius * 0.82 * np.cos(angle), y - radius * 0.82 * np.sin(angle))
        pen.line(near, far) if spoke % 2 == 0 else pen.line(far, near)
    pen.wash(round_outline((x, y), (radius * 0.97, radius * 0.97)), ROSE, 0.75)


@figure
def horse_and_cart(pen: Pen, x: float, y: float, width: float, height: float, wheel_center: Point, radius: float, planks: int = 3) -> None:
    """The cart rests on the wheel that is already there. The shaft becomes the horse. A small cart has fewer `planks`."""
    at = box(x, y, width, height)
    axle = wheel_center[1] + radius * 0.1
    left, right = wheel_center[0] - radius * 1.5, wheel_center[0] + radius * 1.7
    rim = wheel_center[1] + radius * 1.12
    pen.line((left, rim), (left - 0.12 * height, rim + 0.42 * height), (right + 0.08 * height, rim + 0.4 * height), (right, rim), (left, rim), (right, rim + 0.02))
    for share in np.arange(planks, 0, -1) / (planks + 1):
        across = left + (right - left) * share
        pen.line((across, rim), (across, rim + 0.4 * height))
        pen.line((across, rim))
    pen.line((right, rim))
    # The horse: chest, front legs, belly, back legs, tail, back, neck, head, ear.
    chest = at(0.78, 0.52)
    pen.curve(((right + chest[0]) / 2, axle + 0.12 * height), chest)
    pen.line(at(0.84, 0.0), at(0.79, 0.46), at(0.74, 0.0), at(0.74, 0.42), at(0.52, 0.43), at(0.55, 0.0), at(0.49, 0.42), at(0.45, 0.01), at(0.45, 0.6))
    pen.curve(at(0.4, 0.5), at(0.38, 0.24), at(0.4, 0.5), at(0.46, 0.64))
    pen.curve(at(0.6, 0.6), at(0.72, 0.66))
    pen.line(at(0.82, 0.96), at(0.85, 1.07), at(0.88, 0.95), at(1.0, 0.76), at(0.95, 0.7), at(0.86, 0.79), at(0.8, 0.5))
    # The mane: five short strokes, made on the way back up the neck.
    for step in range(5):
        along = step / 4
        pen.line(at(0.74 + 0.08 * along, 0.7 + 0.24 * along), at(0.69 + 0.08 * along, 0.74 + 0.25 * along), at(0.74 + 0.08 * along, 0.71 + 0.24 * along))
    pen.line(at(0.8, 0.5), at(0.84, 0.0), at(0.97, 0.0))
    pen.wash([(left, rim), (left - 0.12 * height, rim + 0.42 * height), (right + 0.08 * height, rim + 0.4 * height), (right, rim)], OCHER, 0.85)
    pen.wash([at(0.46, 0.43), at(0.46, 0.63), at(0.6, 0.6), at(0.72, 0.66), at(0.82, 0.94), at(0.88, 0.94), at(0.99, 0.75), at(0.95, 0.71), at(0.86, 0.78), at(0.79, 0.44)], UMBER, 0.75)


@figure
def flag(pen: Pen, foot: Point, height: float, width: float) -> None:
    x, y = foot
    pen.line((x, y), (x + 0.02, y + height), (x - 0.02, y + height * 0.97))
    pen.curve((x - width * 0.5, y + height * 1.0), (x - width, y + height * 0.93))
    pen.line((x - width * 0.78, y + height * 0.82), (x - width * 1.02, y + height * 0.7))
    pen.curve((x - width * 0.5, y + height * 0.77), (x, y + height * 0.72))
    pen.wash([(x, y + height * 0.97), (x - width * 0.5, y + height * 1.0), (x - width, y + height * 0.93), (x - width * 0.78, y + height * 0.82), (x - width, y + height * 0.7), (x - width * 0.5, y + height * 0.77), (x, y + height * 0.72)], "#4d7d5c", 0.9)


@figure
def bird(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    """Stands on its wire, and sings as long as somebody turns the crank. Looks to the left."""
    at = box(x, y, width, height)
    pen.curve(at(0.3, -0.03), at(0.45, 0.0))
    # Foot, one long leg, a body like a bow.
    pen.line(at(0.36, 0.05), at(0.5, 0.01), at(0.58, 0.06), at(0.5, 0.02), at(0.55, 0.36))
    pen.curve(at(0.8, 0.36), at(1.02, 0.5), at(0.8, 0.44), at(1.06, 0.6), at(0.8, 0.5), at(0.62, 0.52))
    pen.line(at(0.53, 0.66))
    # The head: the beak opens wide, then the eye.
    pen.curve(at(0.66, 0.72), at(0.68, 0.86), at(0.5, 0.95), at(0.34, 0.88), at(0.3, 0.82))
    pen.line(at(0.0, 0.93), at(0.27, 0.77), at(0.04, 0.66), at(0.34, 0.7), at(0.5, 0.66))
    pen.curve(at(0.44, 0.74), at(0.4, 0.82))
    pen.ring(at(0.48, 0.83), (height * 0.052, height * 0.052), 0.45, 1.1, 0.0)
    pen.ring(at(0.475, 0.83), (height * 0.02, height * 0.02), 0.55, 2.2, -0.4)
    # Three feathers, as if the note had just come out.
    pen.curve(at(0.54, 0.95))
    pen.line(at(0.5, 1.09), at(0.56, 0.95), at(0.61, 1.1), at(0.59, 0.94), at(0.72, 1.06), at(0.62, 0.92))
    pen.curve(at(0.71, 0.8), at(0.63, 0.66), at(0.6, 0.45), at(0.52, 0.2))
    pen.line(at(0.5, 0.0))
    pen.wash([at(0.53, 0.67), at(0.66, 0.72), at(0.68, 0.86), at(0.5, 0.95), at(0.34, 0.88), at(0.3, 0.8), at(0.34, 0.7)], "#a9b8bd", 0.85)
    pen.wash([at(0.3, 0.82), at(0.02, 0.92), at(0.27, 0.77), at(0.06, 0.67), at(0.33, 0.7)], OCHER, 0.9)
    pen.wash([at(0.56, 0.36), at(0.8, 0.36), at(1.03, 0.53), at(0.8, 0.5), at(0.6, 0.53)], BLUE, 0.8)


@figure
def crank(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    """The wire turns down, then right, and becomes a handle that somebody can hold."""
    at = box(x, y, width, height)
    pen.line(at(0.0, 0.0), at(0.28, 0.0), at(0.2, 1.0), at(0.5, 0.98))
    pen.line(at(0.5, 1.12))
    pen.curve(at(0.62, 1.2), at(0.78, 1.1), at(0.94, 1.18), at(1.0, 0.98), at(0.94, 0.78), at(0.78, 0.86), at(0.62, 0.76), at(0.5, 0.84))
    pen.line(at(0.5, 1.1))
    for step in range(2):
        pen.line(at(0.62 + 0.17 * step, 0.83), at(0.68 + 0.17 * step, 1.13))
    pen.wash([at(0.5, 1.12), at(0.62, 1.2), at(0.78, 1.1), at(0.94, 1.18), at(1.0, 0.98), at(0.94, 0.78), at(0.78, 0.86), at(0.62, 0.76), at(0.5, 0.84)], ROSE, 0.95)


@figure
def town(pen: Pen, x: float, y: float, width: float, height: float) -> Point:
    """Nine roofs as one zigzag over a hill. Gives back the top of the highest chimney."""
    colors = [ROSE, SLATE, OCHER, None, MOSS, None, "#8a6a86", YELLOW, SLATE]
    walls = np.array([0.0, 0.12, 0.21, 0.34, 0.43, 0.56, 0.66, 0.78, 0.89, 1.0])
    rises = (0.2, 0.3, 0.24, 0.38, 0.3, 0.26, 0.34, 0.2, 0.24)
    hill = lambda across: 0.5 * np.sin(np.pi * np.clip(across, 0, 1)) ** 0.9  # noqa: E731
    at = box(x, y, width, height)
    chimney = (0.0, 0.0)
    pen.line(at(0, 0))
    for left, right, rise, color in zip(walls, walls[1:], rises, colors):
        foot, eaves = min(hill(left), hill(right)) * 0.8, max(hill(left), hill(right)) + rise * 0.42
        middle = left + (right - left) * 0.45
        top = eaves + rise * 0.72
        pen.line(at(left, foot), at(left, eaves), at(middle, top))
        if rise == max(rises):
            stack = middle + (right - middle) * 0.35
            stack_foot = top - (top - eaves) * 0.35
            chimney = at(stack + 0.012, top + 0.14)
            pen.line(at(stack, stack_foot), at(stack, top + 0.14), at(stack + 0.025, top + 0.14), at(stack + 0.025, stack_foot - 0.03))
        pen.line(at(right, eaves), at(left, eaves), at(right, eaves))
        # A window in two houses out of three.
        if color:
            sill = eaves - rise * 0.34
            pen.line(at(right - 0.02, eaves), at(right - 0.025, sill), at(middle, sill), at(middle, eaves - 0.02), at(right, eaves))
            pen.wash([at(left, foot), at(left, eaves), at(middle, top), at(right, eaves), at(right, foot)], color, 0.8)
        pen.line(at(right, foot))
    # Home by the hill itself.
    pen.line(at(1.0, 0.0))
    pen.curve(*[at(across, hill(across) * 0.72) for across in (0.8, 0.6, 0.4, 0.2)], at(0.0, 0.03))
    return chimney


@figure
def star(pen: Pen, x: float, y: float, radius: float, color: str | None, turn: float) -> None:
    tips = [(x + radius * np.cos(2 * np.pi * (turn + 0.4 * tip)), y + radius * np.sin(2 * np.pi * (turn + 0.4 * tip))) for tip in range(6)]
    pen.line(*tips)
    if color:
        pen.wash([point for tip in range(5) for point in ((x + radius * np.cos(2 * np.pi * (turn + 0.2 * tip)), y + radius * np.sin(2 * np.pi * (turn + 0.2 * tip))), (x + radius * 0.42 * np.cos(2 * np.pi * (turn + 0.2 * tip + 0.1)), y + radius * 0.42 * np.sin(2 * np.pi * (turn + 0.2 * tip + 0.1))))], color, 0.95)


@figure
def smoke(pen: Pen, center: Point, radius: float, turns: float = 2.6) -> None:
    start = pen.place
    pen.curve((start[0] + radius * 0.2, start[1] + radius * 0.35), (center[0] + radius * 0.2, center[1] - radius * 1.25))
    angles = np.linspace(-0.2, turns - 0.2, int(turns * 12))
    pen.curve(*[(center[0] + radius * (1 - (angle + 0.2) / turns * 0.88) * np.cos(2 * np.pi * angle), center[1] + radius * (1 - (angle + 0.2) / turns * 0.88) * np.sin(2 * np.pi * angle)) for angle in angles])
    pen.wash(round_outline(center, (radius * 1.02, radius * 0.98)), GRAY, 0.6)


@figure
def cat(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    """Seen from behind. It looks at the canvas, and it does not care about us."""
    at = box(x, y, width, height)
    pen.curve(at(0.1, 0.1))
    pen.curve(at(0.16, 0.4), at(0.34, 0.6), at(0.3, 0.72))
    pen.line(at(0.26, 1.0), at(0.42, 0.88), at(0.6, 0.88), at(0.74, 1.01), at(0.7, 0.72))
    pen.curve(at(0.68, 0.6), at(0.86, 0.38), at(0.9, 0.08), at(0.5, 0.0), at(0.14, 0.04))
    # The fur: hatched from side to side, up to the ears.
    for step in range(13):
        up = 0.08 + 0.76 * step / 12
        half = np.interp(up, [0.0, 0.35, 0.6, 0.75, 0.9], [0.36, 0.33, 0.15, 0.19, 0.17])
        pen.line(at(0.5 + half * (-1) ** step, up))
    pen.curve(at(0.6, 0.5), at(0.74, 0.16))
    pen.curve(at(1.1, 0.02), at(1.3, 0.16), at(1.22, 0.42), at(1.06, 0.34), at(1.14, 0.22))
    pen.wash([at(0.1, 0.06), at(0.16, 0.4), at(0.34, 0.6), at(0.28, 0.98), at(0.5, 0.86), at(0.73, 0.98), at(0.68, 0.6), at(0.86, 0.38), at(0.9, 0.06)], "#54453f", 0.8)


@figure
def lamp(pen: Pen, foot: Point, height: float, radius: float) -> None:
    x, y = foot
    pen.line((x - radius * 0.5, y), (x + radius * 0.5, y), (x, y + 0.02), (x + 0.03, y + height - radius * 1.6))
    pen.curve((x + 0.02, y + height - radius * 0.7), (x + radius * 0.3, y + height - radius * 0.3))
    pen.ring((x + 0.03, y + height - radius * 0.5), (radius * 0.34, radius * 0.4), 0.1, 1.1)
    pen.curve((x + radius * 0.8, y + height - radius * 0.2))
    pen.ring((x + 0.03, y + height - radius * 0.5), (radius, radius), 0.1, 1.02, 0.04)
    pen.wash(round_outline((x + 0.03, y + height - radius * 0.5), (radius * 1.35, radius * 1.35)), YELLOW, 0.75)


@figure
def fermata(pen: Pen, x: float, y: float, width: float, height: float) -> None:
    """The sign of a rest that lasts as long as one likes. The dot hangs from the arc by a thread, like a pendulum."""
    at = box(x, y, width, height)
    pen.line(at(0.0, 0.0))
    pen.curve(at(0.04, 0.42), at(0.24, 0.86), at(0.5, 1.0), at(0.77, 0.86), at(0.97, 0.42), at(1.0, 0.0))
    pen.curve(at(0.92, 0.42), at(0.73, 0.78), at(0.5, 0.9))
    pen.pressure = 0.55
    pen.line(at(0.5, 0.24))
    pen.pressure = 1.2
    pen.ring(at(0.5, 0.14), (width * 0.085, width * 0.085), 0.25, 3.4, -0.85)
    pen.pressure = 0.55
    pen.curve(at(0.75, 0.04))
    pen.pressure = 1.0
    pen.wash([at(0.02, 0.0), at(0.05, 0.43), at(0.25, 0.86), at(0.5, 0.99), at(0.77, 0.86), at(0.96, 0.42), at(0.98, 0.0), at(0.9, 0.0), at(0.88, 0.38), at(0.7, 0.7), at(0.5, 0.8), at(0.28, 0.7), at(0.12, 0.38), at(0.1, 0.0)], SLATE, 0.9)


def scribble(pen: Pen, left_foot: Point, right_top: Point, strokes: int) -> None:
    """A dark opening: the hand goes back and forth until the ink closes."""
    (left, foot), (right, top) = left_foot, right_top
    for stroke in range(strokes):
        across = left + (right - left) * (stroke + 0.5) / strokes
        pen.line((across, top if stroke % 2 == 0 else foot), (across + (right - left) / strokes * 0.5, foot if stroke % 2 == 0 else top))


@figure
def garden(pen: Pen, x: float, y: float, width: float, height: float, hatches: int = 4) -> None:
    """Three beds, hatched, each with its own plant."""
    at = box(x, y, width, height)
    pen.line(at(0, 0))
    for left, right, color, plant in ((0.0, 0.31, MOSS, "ball"), (0.345, 0.655, ROSE, "fork"), (0.69, 1.0, OCHER, "leaf")):
        pen.line(at(left, 0.0), at(left, 0.46), at(right, 0.45), at(right, 0.0), at(left, 0.01))
        for step in range(hatches):
            across = left + (right - left) * (step + 0.5) / hatches
            pen.line(at(across, 0.44 if step % 2 == 0 else 0.02), at(across + 0.02, 0.02 if step % 2 == 0 else 0.44))
        middle = (left + right) / 2
        pen.line(at(middle, 0.45), at(middle, 0.78))
        if plant == "ball":
            pen.ring(at(middle, 0.9), (height * 0.12, height * 0.12), 0.75, 1.1)
        elif plant == "fork":
            pen.line(at(middle - 0.09, 0.99), at(middle, 0.78), at(middle, 1.05), at(middle, 0.78), at(middle + 0.09, 1.0), at(middle, 0.77))
        else:
            pen.curve(at(middle - 0.07, 0.9), at(middle, 1.06), at(middle + 0.07, 0.9), at(middle, 0.76))
        pen.line(at(middle, 0.45), at(right, 0.45), at(right, 0.0))
        pen.wash([at(left, 0), at(left, 0.45), at(right, 0.45), at(right, 0)], color, 0.85)


@figure
def hem(pen: Pen, halves: tuple[Point, Point], start_corner: int) -> None:
    """Around the whole canvas, like the hem of a cloth."""
    for half_width, half_height in halves:
        corners = [(-half_width, half_height), (half_width, half_height), (half_width, -half_height), (-half_width, -half_height)]
        for step in range(5):
            pen.line(corners[(start_corner + step) % 4])


@figure
def walker(pen: Pen, x: float, y: float, width: float, height: float) -> Point:
    """One foot on the wire, one in the air. He lifts his hat, and the line stops there. Gives back the top of the hat."""
    at = box(x, y, width, height)
    # The leg on the wire, the coat, the leg in the air.
    pen.curve(at(0.42, 0.0))
    pen.line(at(0.56, 0.0), at(0.42, 0.01), at(0.46, 0.36), at(0.22, 0.34), at(0.36, 0.66), at(0.58, 0.67), at(0.72, 0.33), at(0.54, 0.35), at(0.76, 0.2), at(0.7, 0.06), at(0.84, 0.1), at(0.76, 0.2), at(0.56, 0.36), at(0.46, 0.355))
    # Up through the buttons to the head.
    for up in (0.44, 0.52, 0.6):
        pen.ring(at(0.47, up), (height * 0.013, height * 0.013), 0.75, 1.1)
    pen.line(at(0.47, 0.68))
    pen.ring(at(0.47, 0.775), (height * 0.088, height * 0.094), 0.75, 0.78, 0.0)
    pen.line(at(0.2, 0.8), at(0.3, 0.755))
    pen.curve(at(0.36, 0.71), at(0.46, 0.685))
    pen.ring(at(0.4, 0.8), (height * 0.013, height * 0.013), 0.75, 1.6)
    pen.curve(at(0.5, 0.72), at(0.56, 0.665))
    # The free arm hangs behind, the other one lifts the hat.
    pen.line(at(0.8, 0.5), at(0.86, 0.47), at(0.57, 0.655), at(0.78, 0.8), at(0.8, 1.0))
    pen.wash([at(0.22, 0.34), at(0.36, 0.66), at(0.58, 0.67), at(0.72, 0.33)], SLATE, 0.95)
    pen.wash(round_outline(at(0.47, 0.775), (height * 0.088, height * 0.094)), "#cf9c84", 0.8)
    pen.is_floating = True
    pen.line(at(0.58, 1.0), at(1.06, 1.02), at(0.95, 1.02), at(0.92, 1.2), at(0.7, 1.19), at(0.69, 1.01), at(0.7, 1.06), at(0.94, 1.07), at(0.92, 1.2), at(0.81, 1.195))
    pen.is_floating = False
    return at(0.81, 1.195)
