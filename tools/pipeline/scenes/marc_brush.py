"""
How Franz Marc models a body, for the scenery of The Large Blue Horses.
A form is dark at its crest and melts into a light core. Every stroke is a bundle of bristles that wraps the volume.
Places are in painting units, with y going up, like in the game.
"""

from dataclasses import dataclass, field

import cv2
import numpy as np
from PIL import Image

from build_painting import PIPELINE_FOLDER

# The threads of Marc's own canvas: a pale and even corner of Blue Horse I, without its colors. Left, top, right, bottom in pixels.
LINEN = ("marc-blue-horse-1.jpg", (3330, 2830, 3830, 4130), 0.55)
# Side of a patch of that canvas, in pixels.
PATCH = 72
PIXELS_PER_UNIT = 112
SUBPIXEL_BITS = 4
STEPS_PER_STROKE = 9
Point = tuple[float, float]


def color(code: str) -> np.ndarray:
    return np.array([int(code[start : start + 2], 16) for start in (1, 3, 5)], np.float32)


def smooth_curve(points: list[Point], steps: int = 24) -> np.ndarray:
    """A curve that goes through every point (centripetal enough for hand-placed points)."""
    nodes = np.array(points, np.float64)
    padded = np.vstack([2 * nodes[0] - nodes[1], nodes, 2 * nodes[-1] - nodes[-2]])
    share = np.linspace(0, 1, steps, endpoint=False)[:, None]
    pieces = []
    for before, start, end, after in zip(padded, padded[1:], padded[2:], padded[3:]):
        pieces.append(
            0.5 * (2 * start + (end - before) * share + (2 * before - 5 * start + 4 * end - after) * share**2 + (3 * start - before - 3 * end + after) * share**3)
        )
    return np.vstack([*pieces, nodes[-1:]])


def noise(height: int, width: int, cell: float, seed: int) -> np.ndarray:
    """Smooth random field from -1 to 1."""
    generator = np.random.default_rng(seed)
    grid = generator.uniform(-1, 1, (int(height / cell) + 4, int(width / cell) + 4)).astype(np.float32)
    return cv2.resize(grid, (width, height), interpolation=cv2.INTER_CUBIC).clip(-1, 1)


_linen: list[np.ndarray] = []


def linen(height: int, width: int) -> np.ndarray:
    """
    Threads of a real canvas, about -1 to 1. The photograph also holds lines of paint: only its calmest pieces are kept,
    and laid side by side like patches whose borders melt into each other.
    """
    if not _linen:
        Image.MAX_IMAGE_PIXELS = None
        name, box, scale = LINEN
        corner = Image.open(PIPELINE_FOLDER / "source" / name).convert("L").crop(box)
        gray = np.asarray(corner.resize((round(corner.width * scale), round(corner.height * scale)), Image.Resampling.LANCZOS)).astype(np.float32)
        threads = gray - cv2.GaussianBlur(gray, (0, 0), 3)
        lines = np.abs(cv2.GaussianBlur(threads, (0, 0), 2.5))
        starts = [(row, column) for row in range(0, gray.shape[0] - PATCH, PATCH // 4) for column in range(0, gray.shape[1] - PATCH, PATCH // 4)]
        worst = [np.percentile(lines[row : row + PATCH, column : column + PATCH], 99) for row, column in starts]
        calm = [starts[index] for index in np.argsort(worst)[: max(12, len(starts) // 8)]]
        _linen.extend(threads[row : row + PATCH, column : column + PATCH] / threads[row : row + PATCH, column : column + PATCH].std() for row, column in calm)
    step = PATCH // 2
    window = np.sin((np.arange(PATCH) + 0.5) / PATCH * np.pi).astype(np.float32)
    window = window[:, None] * window[None, :]
    cloth = np.zeros((height + 2 * PATCH, width + 2 * PATCH), np.float32)
    random = np.random.default_rng(3)
    for row in range(0, height + PATCH, step):
        for column in range(0, width + PATCH, step):
            cloth[row : row + PATCH, column : column + PATCH] += _linen[random.integers(len(_linen))] * window
    return (cloth[step : step + height, step : step + width] / 2).clip(-1, 1)


def smoothstep(start: float, end: float, value: np.ndarray) -> np.ndarray:
    share = ((value - start) / (end - start)).clip(0, 1)
    return share * share * (3 - 2 * share)


@dataclass
class Fold:
    """A line inside the body: shoulder, haunch, spine. Dark on one side of the curve, melting away from it."""

    curve: list[Point]
    """1: dark on the left of the curve when walking along it. -1: on its right."""
    side: int = 1
    width: float = 0.5
    strength: float = 0.8
    """The other side of the curve catches a little light."""
    light: float = 0.25


@dataclass
class Tint:
    """Another color that breaks into the body."""

    place: Point
    radius: tuple[float, float]
    code: str
    strength: float = 0.7
    """How deep inside the form it starts: 0 also covers the dark crest."""
    inside: float = 0.12


@dataclass
class Form:
    """A closed shape. Only its crest is modelled; the rest of the outline is hidden by what stands in front."""

    crest: list[Point]
    foot: float
    """Colors from the crest (0) to the core (1)."""
    stops: list[tuple[float, str]]
    reach: float = 1.6
    folds: list[Fold] = field(default_factory=list)
    tints: list[Tint] = field(default_factory=list)
    line: str = "#141026"
    line_width: float = 0.07
    stroke: tuple[float, float] = (1.2, 0.19)
    """Outline of a form that does not stand on a foot line."""
    is_closed: bool = False
    """How many strokes are dragged from the dark into the light, compared to the usual."""
    melting: float = 1.0
    grain: float = 1.0
    """How dark the lower part of the body gets."""
    roundness: float = 0.4
    """How strongly the strokes fall, like a coat, far under the crest, and where they fall straight."""
    hang: float = 0
    hang_center: float = 0
    seed: int = 1


class Canvas:
    """A rectangle of the scene, in painting units, painted with bristles."""

    def __init__(self, left: float, bottom: float, right: float, top: float, seed: int, scale: float = PIXELS_PER_UNIT):
        self.left, self.bottom, self.right, self.top, self.scale = left, bottom, right, top, scale
        self.width, self.height = round((right - left) * scale), round((top - bottom) * scale)
        self.generator = np.random.default_rng(seed)
        self.seed = seed
        self.rgb = np.zeros((self.height, self.width, 3), np.uint8)
        # Height of the paint, for the light on its ridges.
        self.relief = np.full((self.height, self.width), 110, np.uint8)
        self.alpha = np.zeros((self.height, self.width), np.float32)

    def pixels(self, points: np.ndarray) -> np.ndarray:
        points = np.asarray(points, np.float64)
        return np.stack([(points[:, 0] - self.left) * self.scale, (self.top - points[:, 1]) * self.scale], axis=1)

    def distance_to(self, curve: np.ndarray) -> np.ndarray:
        """In painting units."""
        drawing = np.full((self.height, self.width), 255, np.uint8)
        cv2.polylines(drawing, [np.round(self.pixels(curve)).astype(np.int32)], False, 0, 1)
        return cv2.distanceTransform(drawing, cv2.DIST_L2, 5) / self.scale

    def grid(self) -> tuple[np.ndarray, np.ndarray]:
        row, column = np.mgrid[0 : self.height, 0 : self.width].astype(np.float32)
        return column / self.scale + self.left, self.top - row / self.scale

    def bristles(
        self, path: np.ndarray, tone: np.ndarray, width: float, dryness: float, contrast: float, end: np.ndarray | None = None
    ) -> None:
        """One loaded brush: a bundle of hairs, each with a little more or less paint, that runs dry at its end."""
        tangent = np.gradient(path, axis=0)
        normal = np.stack([-tangent[:, 1], tangent[:, 0]], axis=1)
        normal /= np.linalg.norm(normal, axis=1, keepdims=True) + 1e-6
        generator = self.generator
        count = max(int(width / 1.5), 2)
        share = np.linspace(0, 1, len(path))
        # The brush lands, presses, and lifts.
        pressure = np.minimum(1, 0.55 + share * 3) * np.minimum(1, 0.45 + (1 - share) * 2.2)
        load = np.convolve(generator.normal(0, 1, count + 4), np.ones(3) / 1.9, "same")[2:-2]
        for index in generator.permutation(count):
            offset = (index + generator.uniform(-0.4, 0.4)) / max(count - 1, 1) - 0.5
            first = int(generator.integers(0, 2))
            last = len(path) - int(generator.integers(0, 2 + round(dryness * 5)))
            if last - first < 2:
                continue
            points = path[first:last] + normal[first:last] * (offset * width * pressure[first:last])[:, None]
            hair = tone if end is None else tone + (end - tone) * generator.uniform(0.2, 0.8)
            hair = hair * (1 + load[index] * contrast) + generator.normal(0, 2.2, 3)
            thickness = 2 if generator.random() < 0.7 else 1
            fixed = [np.round(points * (1 << SUBPIXEL_BITS)).astype(np.int32)]
            cv2.polylines(self.rgb, fixed, False, tuple(float(channel) for channel in np.clip(hair, 0, 255)), thickness, cv2.LINE_AA, SUBPIXEL_BITS)
            cv2.polylines(self.relief, fixed, False, float(np.clip(128 + load[index] * 46, 0, 255)), thickness, cv2.LINE_AA, SUBPIXEL_BITS)

    def trace(self, x: float, y: float, length: float, angle_at: np.ndarray, turn: float) -> np.ndarray:
        """Follows a field of directions from a pixel, both ways from its middle."""
        halves = []
        for way in (1, -1):
            px, py, previous = x, y, None
            points = [(px, py)]
            for _ in range(STEPS_PER_STROKE // 2 + 1):
                row, column = min(max(int(py), 0), self.height - 1), min(max(int(px), 0), self.width - 1)
                angle = angle_at[row, column] + turn
                step = np.array([np.cos(angle), np.sin(angle)]) * way
                if previous is not None and step @ previous < 0:
                    step = -step
                previous = step
                px, py = px + step[0] * length / STEPS_PER_STROKE, py + step[1] * length / STEPS_PER_STROKE
                points.append((px, py))
            halves.append(np.array(points))
        return np.vstack([halves[1][:0:-1], halves[0]])

    def cover(
        self,
        picture: np.ndarray,
        angles: np.ndarray,
        length: float,
        width: float,
        layers: float,
        where: np.ndarray | None = None,
        turn: tuple[float, float] = (0, 0.12),
        dryness: float = 0.35,
        contrast: float = 0.07,
        jitter: float = 5,
    ) -> None:
        """Covers an area with strokes. Each one takes its color from the picture, where it starts."""
        length, width = length * self.scale, width * self.scale
        count = int(layers * self.width * self.height / (length * width))
        for _ in range(count):
            x, y = self.generator.uniform(0, self.width), self.generator.uniform(0, self.height)
            row, column = int(y), int(x)
            if where is not None and self.generator.random() > where[row, column]:
                continue
            path = self.trace(x, y, length * self.generator.uniform(0.55, 1.3), angles, self.generator.normal(*turn))
            tone = picture[row, column] + self.generator.normal(0, jitter) + self.generator.normal(0, jitter * 0.7, 3)
            self.bristles(path, tone, width * self.generator.uniform(0.6, 1.25), dryness, contrast)

    def melt(self, angles: np.ndarray, length: float, across: float = 0.0) -> np.ndarray:
        """Wet paint pulled along the strokes: their ends disappear into each other, their hairs stay."""
        row, column = np.mgrid[0 : self.height, 0 : self.width].astype(np.float32)
        source = self.rgb.astype(np.float32)
        if across:
            source = cv2.GaussianBlur(source, (0, 0), across)
        total, weight = source.copy(), 1.0
        steps = 10
        stride = length * self.scale / steps
        for way in (1, -1):
            x, y = column.copy(), row.copy()
            before_x, before_y = None, None
            for step in range(steps):
                angle = cv2.remap(angles, x, y, cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE)
                move_x, move_y = np.cos(angle) * way, np.sin(angle) * way
                if before_x is not None:
                    turn = np.where(move_x * before_x + move_y * before_y < 0, -1, 1).astype(np.float32)
                    move_x, move_y = move_x * turn, move_y * turn
                before_x, before_y = move_x, move_y
                x, y = x + move_x * stride, y + move_y * stride
                share = 1 - (step + 1) / (steps + 2)
                total += cv2.remap(source, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) * share
                weight += share
        return total / weight

    def finish(self, grain: float = 1.0, ridges: float = 1.0) -> np.ndarray:
        """Light on the ridges of the paint, and the threads of the canvas where it is thin."""
        relief = self.relief.astype(np.float32)
        slope = cv2.Sobel(relief, cv2.CV_32F, 0, 1, ksize=3) * 0.8 + cv2.Sobel(relief, cv2.CV_32F, 1, 0, ksize=3) * 0.5
        threads = linen(self.height, self.width)
        uneven = 0.65 + 0.35 * noise(self.height, self.width, 90, self.seed + 92)
        light = 1 + np.clip(slope / 2400, -0.045, 0.045) * ridges + threads * 0.05 * grain * uneven
        return (self.rgb.astype(np.float32) * light[..., None]).clip(0, 255)


def gradient(stops: list[tuple[float, str]], value: np.ndarray) -> np.ndarray:
    places = [place for place, _ in stops]
    channels = np.array([color(code) for _, code in stops])
    # Colors meet in light, not in numbers: mixes stay clean.
    return np.stack([np.interp(value, places, channels[:, channel] ** 1.6) for channel in range(3)], axis=-1).astype(np.float32) ** (1 / 1.6)


def direction_of(distance: np.ndarray, blur: float) -> np.ndarray:
    """Angle of the lines of equal distance."""
    soft = cv2.GaussianBlur(distance, (0, 0), blur)
    return np.arctan2(cv2.Sobel(soft, cv2.CV_32F, 0, 1, ksize=5), cv2.Sobel(soft, cv2.CV_32F, 1, 0, ksize=5)) + np.pi / 2


def model(canvas: Canvas, form: Form) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """The picture to paint, the directions of the strokes, the shape, and the depth inside the form from 0 to 1."""
    crest = smooth_curve(form.crest)
    distance = canvas.distance_to(crest)
    inside = np.zeros((canvas.height, canvas.width), np.uint8)
    outline = crest if form.is_closed else np.vstack([crest, [[crest[-1, 0], form.foot], [crest[0, 0], form.foot]]])
    cv2.fillPoly(inside, [np.round(canvas.pixels(outline) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    is_inside = inside > 127
    blur = 0.12 * canvas.scale
    wave = np.exp(2j * direction_of(distance, blur)) * np.exp(-distance / form.reach * 1.2)
    depth = smoothstep(-0.02, 1, (distance / form.reach).clip(0, 1)) ** 0.85
    # Below the core the body turns away again: it is round, not flat.
    depth *= 1 - form.roundness * smoothstep(form.reach * 1.1, form.reach * 2.6, distance)
    depth += 0.07 * noise(canvas.height, canvas.width, 0.8 * canvas.scale, form.seed + 5)
    light = np.zeros_like(distance)
    for fold in form.folds:
        curve = smooth_curve(fold.curve)
        away = canvas.distance_to(curve)
        pixels = canvas.pixels(curve)
        # Which side of the curve, and how far along it: lines are strong in the middle and die at both ends.
        step = max(len(pixels) // 60, 1)
        nodes = pixels[::step]
        tangent = np.gradient(nodes, axis=0)
        small = 4
        row, column = np.mgrid[0 : canvas.height : small, 0 : canvas.width : small].astype(np.float32)
        nearest = np.argmin((column[..., None] - nodes[:, 0]) ** 2 + (row[..., None] - nodes[:, 1]) ** 2, axis=-1)
        side = (column - nodes[nearest, 0]) * tangent[nearest, 1] - (row - nodes[nearest, 1]) * tangent[nearest, 0]
        ends = np.sin(np.pi * np.clip(nearest / max(len(nodes) - 1, 1), 0.0, 1.0)) ** 0.6
        size = (canvas.width, canvas.height)
        side = cv2.resize((side / (np.abs(side) + 2)).astype(np.float32), size, interpolation=cv2.INTER_LINEAR) * fold.side
        ends = cv2.resize(ends.astype(np.float32), size, interpolation=cv2.INTER_LINEAR)
        is_dark = smoothstep(-0.15, 0.35, side)
        shade = np.exp(-((away / fold.width) ** 1.15)) * is_dark * ends * fold.strength
        depth = depth * (1 - shade)
        light = np.maximum(light, np.exp(-((away / fold.width * 1.4) ** 1.2)) * (1 - is_dark) * ends * fold.light)
        wave += 1.6 * np.exp(2j * direction_of(away, blur)) * np.exp(-away / fold.width * 0.8) * ends
    depth = (depth + light * (1 - depth)).clip(0, 1)
    picture = gradient(form.stops, depth)
    x, y = canvas.grid()
    for index, tint in enumerate(form.tints):
        away = np.hypot((x - tint.place[0]) / tint.radius[0], (y - tint.place[1]) / tint.radius[1])
        away += 0.35 * noise(canvas.height, canvas.width, 0.5 * canvas.scale, form.seed + 20 + index)
        strength = (1 - smoothstep(0.25, 1, away)) * tint.strength * smoothstep(tint.inside, tint.inside + 0.25, depth)
        shaded = color(tint.code) * (0.45 + 0.65 * depth[..., None])
        picture = picture + (shaded - picture) * strength[..., None]
    if form.hang:
        # Coat falls from the back: level strokes far under a crest would be water.
        lean = np.pi / 2 - 0.5 * np.sin((x - form.hang_center) / 3.2)
        wave += form.hang * np.exp(2j * lean) * smoothstep(0.6, 1.5, distance / form.reach)
    smooth = cv2.GaussianBlur(np.dstack([wave.real, wave.imag]).astype(np.float32), (0, 0), blur)
    return picture, np.arctan2(smooth[..., 1], smooth[..., 0]) / 2, inside.astype(np.float32) / 255, depth


def contour(canvas: Canvas, curve: np.ndarray, code: str, width: float, strength: float, offset: float = 0.0) -> None:
    """The dark contour: it swells, thins out and breaks, and melts into the form like wet paint."""
    path = canvas.pixels(curve)
    lengths = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    spots = np.arange(0, lengths[-1], 3.0)
    line = np.stack([np.interp(spots, lengths, path[:, axis]) for axis in (0, 1)], axis=1)
    tangent = np.gradient(line, axis=0)
    normal = np.stack([-tangent[:, 1], tangent[:, 0]], axis=1) / (np.linalg.norm(tangent, axis=1, keepdims=True) + 1e-6)
    line = line + normal * offset * canvas.scale
    generator = canvas.generator
    knots = np.linspace(0, 1, max(int(lengths[-1] / canvas.scale / 0.7), 4))
    share = np.linspace(0, 1, len(line))
    weight = np.interp(share, knots, generator.uniform(0.15, 1.35, len(knots))) * np.minimum(1, np.minimum(share, 1 - share) * 7)
    drawing = np.zeros((canvas.height, canvas.width), np.float32)
    for start, end, heavy in zip(line[:-1], line[1:], weight):
        thickness = max(round(width * canvas.scale * heavy), 1)
        cv2.line(drawing, tuple(int(value * 16) for value in start), tuple(int(value * 16) for value in end), min(heavy * 1.6, 1.0), thickness, cv2.LINE_AA, 4)
    dry = 0.85 + (0.1 + 0.3 * noise(canvas.height, canvas.width, 50, canvas.seed + 51).clip(0, 1)) * linen(canvas.height, canvas.width)
    core = cv2.GaussianBlur(drawing, (0, 0), 1.3) * dry.clip(0, 1)
    halo = cv2.GaussianBlur(drawing, (0, 0), width * canvas.scale * 0.8) * 0.5
    cover = (np.maximum(core, halo) * strength).clip(0, 1)[..., None]
    canvas.rgb = (canvas.rgb * (1 - cover) + color(code) * cover).astype(np.uint8)


def paint_form(form: Form, margin: float = 0.25, scale: float = PIXELS_PER_UNIT, box: tuple[float, float, float, float] | None = None) -> Canvas:
    """Paints a whole form: underpaint, strokes that wrap, dark dragged into the light, crest lights, then the line."""
    crest = smooth_curve(form.crest)
    left, bottom, right, top = box or (crest[:, 0].min(), min(form.foot, crest[:, 1].min()), crest[:, 0].max(), crest[:, 1].max())
    canvas = Canvas(left - margin, bottom - (margin if form.is_closed else 0), right + margin, top + margin, form.seed, scale)
    picture, angles, shape, depth = model(canvas, form)
    canvas.rgb[:] = picture.clip(0, 255).astype(np.uint8)
    length, width = form.stroke
    canvas.cover(picture, angles, length, width * 1.5, 2.2, jitter=6, contrast=0.04)
    # The dark of the crest goes down into the light, across the form.
    edge = np.exp(-(((depth - 0.3) / 0.22) ** 2))
    canvas.cover(gradient(form.stops, (depth - 0.15).clip(0, 1)), angles, length * 0.6, width * 1.5, 0.8 * form.melting, edge, (0.6, 0.2), 0.8, 0.04)
    canvas.rgb = canvas.melt(angles, 0.5, 3.0).astype(np.uint8)
    # Over the melted ground, wide strokes that stay visible.
    lighter = gradient(form.stops, (depth + 0.1).clip(0, 1))
    canvas.cover(lighter, angles, length * 0.8, width * 1.7, 0.45 * form.melting, smoothstep(0.3, 0.7, depth) * 0.8, (-0.35, 0.2), 0.9, 0.05, 5)
    canvas.cover(picture, angles, length * 1.2, width * 1.5, 0.5, jitter=8, contrast=0.05)
    canvas.rgb = canvas.melt(angles, 0.2, 1.3).astype(np.uint8)
    ground = canvas.rgb.copy()
    # A dry brush, that takes only the tops of the threads: light dragged over the dark, dark over the light.
    canvas.cover(gradient(form.stops, (depth + 0.16).clip(0, 1)), angles, length, width * 1.8, 0.3, smoothstep(0.2, 0.5, depth), (0.2, 0.2), 1.0, 0.06)
    canvas.cover(gradient(form.stops, (depth - 0.13).clip(0, 1)), angles, length * 0.8, width * 1.8, 0.25, None, (0.35, 0.2), 1.0, 0.06)
    threads = 0.5 + 0.5 * linen(canvas.height, canvas.width)
    patches = 0.5 + 0.5 * noise(canvas.height, canvas.width, 0.35 * canvas.scale, form.seed + 60)
    taken = smoothstep(0.35, 0.75, 0.45 * threads + 0.75 * patches)[..., None] * 0.6
    canvas.rgb = (ground * (1 - taken) + canvas.melt(angles, 0.1, 0.6) * taken).astype(np.uint8)
    for fold in form.folds:
        if fold.strength > 0.5:
            contour(canvas, smooth_curve(fold.curve), form.line, form.line_width * 1.5, 0.75 * fold.strength)
    contour(canvas, crest, form.line, form.line_width * 1.7, 0.95, form.line_width * 0.5)
    rough = cv2.GaussianBlur(shape, (0, 0), 1.6) + 0.22 * noise(canvas.height, canvas.width, 5, form.seed + 40) * noise(canvas.height, canvas.width, 60, form.seed + 41)
    canvas.alpha = smoothstep(0.35, 0.65, rough)
    canvas.rgb = canvas.finish(form.grain).astype(np.uint8)
    return canvas
