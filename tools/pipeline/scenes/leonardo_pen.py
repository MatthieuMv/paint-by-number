"""
A pen that draws like Leonardo's, for the few things none of his free pictures shows: the machine, its wheels, a sluice, a cage.
Lines swell and die, never quite straight. Shade is made of close curved strokes that go down to the right: he was left-handed.
"""

import cv2
import numpy as np

SUPERSAMPLING = 3
SUBPIXEL_BITS = 4
SHADE_DIRECTION = np.array([0.60, 0.80])
Points = np.ndarray | list[tuple[float, float]]


class Pen:
    """Coordinates are in pixels of the finished picture."""

    def __init__(self, width: int, height: int, seed: int):
        self.width, self.height = width, height
        self.random = np.random.default_rng(seed)
        self._dark = np.zeros((height * SUPERSAMPLING, width * SUPERSAMPLING), np.uint8)
        self._body = np.zeros_like(self._dark)

    @staticmethod
    def _fixed(points: np.ndarray) -> np.ndarray:
        return np.round(np.asarray(points, float) * SUPERSAMPLING * (1 << SUBPIXEL_BITS)).astype(np.int32)

    def _fill(self, target: np.ndarray, points: np.ndarray, value: float) -> None:
        layer = np.zeros_like(target)
        cv2.fillPoly(layer, [self._fixed(points)], int(value * 255), cv2.LINE_AA, SUBPIXEL_BITS)
        np.maximum(target, layer, out=target)

    def _along(self, points: Points, step: float = 7.0) -> np.ndarray:
        """The same line with many points, and the small tremble of a hand."""
        points = np.asarray(points, float)
        lengths = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
        count = max(int(lengths[-1] / step), 3)
        place = np.linspace(0, lengths[-1], count)
        line = np.stack([np.interp(place, lengths, points[:, axis]) for axis in (0, 1)], axis=1)
        shake = self.random.normal(size=(count, 2))
        kernel = np.hanning(9) / np.hanning(9).sum()
        shake = np.stack([np.convolve(np.pad(shake[:, axis], 4, mode="edge"), kernel, "valid") for axis in (0, 1)], axis=1)
        return line + shake * 0.9

    def line(self, points: Points, width: float = 2.2, strength: float = 0.9, ends: float = 0.35) -> None:
        """One stroke of the pen. `ends` is the share of its width left at both ends."""
        line = self._along(points)
        tangent = np.gradient(line, axis=0)
        normal = np.stack([-tangent[:, 1], tangent[:, 0]], axis=1) / (np.linalg.norm(tangent, axis=1, keepdims=True) + 1e-6)
        share = np.linspace(0, 1, len(line))
        swelling = ends + (1 - ends) * np.sin(np.pi * np.clip(share * 0.94 + 0.03, 0, 1)) ** 0.5
        swelling *= 1 + 0.18 * np.sin(share * self.random.uniform(5, 12) + self.random.uniform(0, 6))
        half = normal * (swelling * width / 2)[:, None]
        self._fill(self._dark, np.concatenate([line + half, (line - half)[::-1]]), strength)

    def outline(self, points: Points, width: float = 2.2, strength: float = 0.9, is_closed: bool = True) -> None:
        """Each side is a stroke of its own, a little too long: corners cross."""
        points = [np.asarray(point, float) for point in points]
        for start, end in zip(points, points[1:] + points[:1] if is_closed else points[1:]):
            direction = (end - start) / (np.linalg.norm(end - start) + 1e-6)
            over = self.random.uniform(0, 3.5)
            self.line([start - direction * over, end + direction * over], width, strength)
            if self.random.uniform() < 0.35:
                # He often looked for a line twice.
                shift = self.random.normal(0, 1.4, 2)
                self.line([start + shift, end + shift * 0.4], width * 0.6, strength * 0.55)

    def body(self, points: Points) -> None:
        self._fill(self._body, points, 1)

    def erase(self, points: Points) -> None:
        """Takes away what is behind a new shape."""
        for target in (self._dark, self._body):
            cv2.fillPoly(target, [self._fixed(points)], 0, cv2.LINE_AA, SUBPIXEL_BITS)

    def shade(self, points: Points, spacing: float = 5.0, width: float = 1.5, strength: float = 0.75, direction: np.ndarray = SHADE_DIRECTION, bend: float = 0.06, inset: float = 0.0) -> None:
        """Fills a shape with parallel strokes."""
        points = np.asarray(points, float)
        mask = np.zeros_like(self._dark)
        cv2.fillPoly(mask, [self._fixed(points)], 255, cv2.LINE_AA, SUBPIXEL_BITS)
        before = self._dark.copy()
        self._dark[:] = 0
        direction = np.asarray(direction, float) / np.linalg.norm(direction)
        normal = np.array([-direction[1], direction[0]])
        across, along = points @ normal, points @ direction
        position = across.min() + spacing * self.random.uniform(0.2, 0.8)
        while position < across.max():
            low, high = along.min() + self.random.uniform(-1, 1) * spacing, along.max()
            middle = normal * (position + bend * (high - low)) + direction * (low + high) / 2
            ends = [normal * position + direction * low, normal * (position + self.random.normal(0, 0.12) * spacing) + direction * high]
            self.line([ends[0], middle, ends[1]], width * self.random.uniform(0.7, 1.2), strength * self.random.uniform(0.7, 1.1), 0.25)
            position += spacing * self.random.uniform(0.8, 1.25)
        inside = (self._dark.astype(np.uint16) * mask // 255).astype(np.uint8)
        np.maximum(before, inside, out=self._dark)

    def arc(self, center: tuple[float, float], radius: float, start: float, end: float, width: float = 2.0, strength: float = 0.9, squash: float = 1.0) -> None:
        angles = np.linspace(start, end, max(int(abs(end - start) * radius / 8), 5))
        self.line(np.stack([center[0] + np.cos(angles) * radius, center[1] + np.sin(angles) * radius * squash], axis=1), width, strength)

    def result(self) -> tuple[np.ndarray, np.ndarray]:
        size = (self.width, self.height)
        return tuple(cv2.resize(layer, size, interpolation=cv2.INTER_AREA).astype(np.float32) / 255 for layer in (self._dark, self._body))


def circle(center: tuple[float, float], radius: float, count: int = 90, start: float = 0, end: float = 2 * np.pi) -> np.ndarray:
    angles = np.linspace(start, end, count)
    return np.stack([center[0] + np.cos(angles) * radius, center[1] + np.sin(angles) * radius], axis=1)
