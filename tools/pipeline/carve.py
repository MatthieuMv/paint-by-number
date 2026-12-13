"""Shared tools for woodblock scenery: flat color, cut outlines, no strokes and no gradients."""

from collections.abc import Callable

import cv2
import numpy as np
from scipy.interpolate import splev, splprep

# Shapes are cut at a larger size, then reduced: clean edges without blur.
OVERSAMPLING = 3
SUBPIXEL_BITS = 4

Color = tuple[int, int, int]


def smooth_curve(points: list[tuple[float, float]], count: int = 200) -> np.ndarray:
    """A supple line through every point."""
    spline, _ = splprep(np.array(points, float).T, s=0, k=min(3, len(points) - 1))
    return np.array(splev(np.linspace(0, 1, count), spline)).T


class PrintBlock:
    """One picture printed from carved shapes. Coordinates are pixels of the final picture."""

    def __init__(self, width: int, height: int, seed: int, ink: Color, line: float):
        self.width, self.height = width, height
        self.ink, self.line = ink, line
        self.generator = np.random.default_rng(seed)
        self._rgb = np.zeros((height * OVERSAMPLING, width * OVERSAMPLING, 3), np.uint8)
        self._alpha = np.zeros((height * OVERSAMPLING, width * OVERSAMPLING), np.uint8)

    def _fixed(self, points: np.ndarray) -> np.ndarray:
        return np.round(np.asarray(points, float) * OVERSAMPLING * (1 << SUBPIXEL_BITS)).astype(np.int32)

    def _length(self, value: float) -> int:
        return max(int(round(value * OVERSAMPLING)), 1)

    def shape(self, points: np.ndarray, color: Color, line: float | None = None) -> None:
        """A flat shape. Give line 0 for no outline."""
        fixed = [self._fixed(points)]
        width = self.line if line is None else line
        for target, body, edge in ((self._rgb, color, self.ink), (self._alpha, 255, 255)):
            if width:
                cv2.polylines(target, fixed, True, edge, self._length(width * 2), cv2.LINE_AA, SUBPIXEL_BITS)
            cv2.fillPoly(target, fixed, body, cv2.LINE_AA, SUBPIXEL_BITS)

    def shape_within(self, boundary: np.ndarray, points: np.ndarray, color: Color, line: float) -> None:
        """A flat shape that never leaves the boundary, such as snow on a mountain."""
        before = self._rgb.copy()
        mask = np.zeros(self._alpha.shape, np.uint8)
        cv2.fillPoly(mask, [self._fixed(boundary)], 255, cv2.LINE_AA, SUBPIXEL_BITS)
        opacity = self._alpha.copy()
        self.shape(points, color, line)
        share = mask[..., None].astype(np.float32) / 255
        self._rgb = (self._rgb * share + before * (1 - share)).round().astype(np.uint8)
        self._alpha = opacity

    def cut(self, points: np.ndarray, width: float, color: Color | None = None) -> None:
        """A carved line that swells in the middle and dies at both ends. Stays inside what is already printed."""
        points = np.asarray(points, float)
        tangent = np.gradient(points, axis=0)
        normal = np.stack([-tangent[:, 1], tangent[:, 0]], axis=1) / (np.linalg.norm(tangent, axis=1, keepdims=True) + 1e-6)
        swelling = np.sin(np.linspace(0, np.pi, len(points))) ** 0.6
        half = normal * (swelling * width / 2)[:, None]
        cv2.fillPoly(self._rgb, [self._fixed(np.concatenate([points + half, (points - half)[::-1]]))], color or self.ink, cv2.LINE_AA, SUBPIXEL_BITS)

    def blob(self, centers: np.ndarray, radii: np.ndarray, color: Color, line: float | None = None) -> None:
        """Many overlapping discs printed as one single shape."""
        width = self.line if line is None else line
        for extra, tone in ((width, self.ink), (0, color)):
            if extra == 0 and tone is self.ink:
                continue
            for center, radius in zip(centers, radii):
                fixed = tuple(int(value) for value in self._fixed(center))
                size = int((radius + extra) * OVERSAMPLING * (1 << SUBPIXEL_BITS))
                cv2.circle(self._rgb, fixed, size, tone, -1, cv2.LINE_AA, SUBPIXEL_BITS)
                cv2.circle(self._alpha, fixed, size, 255, -1, cv2.LINE_AA, SUBPIXEL_BITS)

    def claw(self, x: float, y: float, angle: float, size: float, color: Color, curl: float = 1.0) -> None:
        """Foam of Hokusai: a knuckle with three hooked fingers. The sign of curl gives the side they close on."""
        centers, radii = [np.array([x, y])], [size * 0.3]
        for spread, reach in ((-0.95, 0.95), (-0.1, 1.3), (0.8, 1.05)):
            heading = angle + spread * (1 if curl > 0 else -1)
            position = np.array([x, y], float)
            steps = 22
            for step in range(steps):
                share = step / (steps - 1)
                heading += curl * (0.01 + 0.23 * share**2.2)
                position = position + np.array([np.cos(heading), np.sin(heading)]) * size * reach * 1.25 / steps
                centers.append(position.copy())
                radii.append(size * (0.2 * (1 - share) ** 0.8 + 0.03))
        self.blob(np.array(centers), np.array(radii), color)

    def band(self, first: Callable[[np.ndarray], np.ndarray], second: Callable[[np.ndarray], np.ndarray], color: Color, start: float = 0, end: float = 1) -> None:
        """A flat band between two curves, pointed at both ends."""
        along = np.linspace(start, end, 120)
        width = (np.sin(np.linspace(0, np.pi, 120)) ** 0.5)[:, None]
        a, b = first(along), second(along)
        middle = (a + b) / 2
        self.shape(np.concatenate([middle + (a - middle) * width, (middle + (b - middle) * width)[::-1]]), color, 0)

    def result(self) -> tuple[np.ndarray, np.ndarray]:
        """Color and opacity at the final size. The color continues under the edge, so no dark fringe appears on screen."""
        size = (self.width, self.height)
        alpha = cv2.resize(self._alpha, size, interpolation=cv2.INTER_AREA)
        weight = self._alpha[..., None].astype(np.float32) / 255
        color = cv2.resize(self._rgb * weight, size, interpolation=cv2.INTER_AREA)
        share = cv2.resize(weight, size, interpolation=cv2.INTER_AREA)[..., None]
        rgb = np.where(share > 0.002, color / np.maximum(share, 0.002), np.array(self.ink, np.float32))
        return np.clip(rgb, 0, 255).round().astype(np.uint8), alpha
