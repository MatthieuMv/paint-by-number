"""A small stroke renderer: every shape of the scenery is built from thick, oriented brush strokes."""

from typing import Callable

import cv2
import numpy as np

SUBPIXEL_BITS = 4
STEPS_PER_STROKE = 7
SHADE_STRENGTH = 0.72
LIGHT_STRENGTH = 1.22

Direction = Callable[[float, float], float]
Color = Callable[[float, float], np.ndarray]


class BrushCanvas:
    def __init__(self, width: int, height: int, base_color: tuple[int, int, int], seed: int, opaque: bool = False):
        self.width = width
        self.height = height
        self.rgb = np.full((height, width, 3), base_color, np.uint8)
        self.alpha = np.full((height, width), 255 if opaque else 0, np.uint8)
        self.generator = np.random.default_rng(seed)

    def _line(self, points: np.ndarray, color: np.ndarray, width: int) -> None:
        fixed = [np.round(points * (1 << SUBPIXEL_BITS)).astype(np.int32)]
        tone = tuple(int(channel) for channel in np.clip(color, 0, 255))
        cv2.polylines(self.rgb, fixed, False, tone, width, cv2.LINE_AA, SUBPIXEL_BITS)
        cv2.polylines(self.alpha, fixed, False, 255, width, cv2.LINE_AA, SUBPIXEL_BITS)

    def stroke(self, points: np.ndarray, color: np.ndarray, width: float) -> None:
        """One loaded brush stroke: a shaded edge, the body, and a ridge that catches the light."""
        tangent = np.gradient(points, axis=0)
        normal = np.stack([-tangent[:, 1], tangent[:, 0]], axis=1)
        normal /= np.linalg.norm(normal, axis=1, keepdims=True) + 1e-6
        normal *= np.sign(normal[:, 1:2] + 1e-6)
        self._line(points + normal * width * 0.28, color * SHADE_STRENGTH, max(round(width), 1))
        self._line(points, color, max(round(width * 0.86), 1))
        if width >= 4:
            self._line(points - normal * width * 0.22, color * LIGHT_STRENGTH + 4, max(round(width * 0.22), 1))

    def tapered_stroke(self, points: np.ndarray, color: np.ndarray, width: float) -> None:
        """A stroke that ends in a point, for flames of foliage and blades of grass."""
        segment_count = len(points) - 1
        for offset, tone, share in ((0.22, color * SHADE_STRENGTH, 1.0), (0.0, color, 0.8), (-0.2, color * LIGHT_STRENGTH + 3, 0.25)):
            for segment in range(segment_count):
                remaining = (1 - segment / segment_count) ** 0.7
                shifted = points[segment : segment + 2] + np.array([width * offset * remaining, 0], np.float32)
                self._line(shifted, tone, max(round(width * share * remaining), 1))

    def trace(self, x: float, y: float, length: float, direction: Direction) -> np.ndarray:
        step = length / STEPS_PER_STROKE
        points = [(x, y)]
        for _ in range(STEPS_PER_STROKE):
            angle = direction(x, y)
            x += np.cos(angle) * step
            y += np.sin(angle) * step
            points.append((x, y))
        return np.array(points, np.float32)

    def scatter(
        self, count: int, length: float, width: float, direction: Direction, color: Color, inside: np.ndarray | None = None, jitter: float = 10
    ) -> None:
        """Cover an area with strokes that follow a direction field."""
        for _ in range(count):
            x, y = self.generator.uniform(0, self.width), self.generator.uniform(0, self.height)
            if inside is not None and not inside[int(y), int(x)]:
                continue
            scale = self.generator.uniform(0.6, 1.3)
            tone = color(x, y) + self.generator.normal(0, jitter) + self.generator.normal(0, jitter * 0.35, 3)
            self.stroke(self.trace(x, y, length * scale, direction), tone, width * self.generator.uniform(0.7, 1.2))


def smooth_noise(width: int, height: int, cell: int, seed: int) -> np.ndarray:
    """Smooth random field between 0 and 1."""
    generator = np.random.default_rng(seed)
    grid = generator.uniform(0, 1, (height // cell + 3, width // cell + 3)).astype(np.float32)
    return cv2.resize(grid, (width, height), interpolation=cv2.INTER_CUBIC).clip(0, 1)


def gradient_color(stops: list[tuple[float, tuple[int, int, int]]]) -> Callable[[float], np.ndarray]:
    positions = [position for position, _ in stops]
    channels = np.array([color for _, color in stops], np.float32)
    return lambda value: np.array([np.interp(value, positions, channels[:, channel]) for channel in range(3)])
