"""The icon of the game: Vermeer's "Girl with a Pearl Earring", whose background is still bare canvas with its numbers.

    python build_icon.py

Writes the icons of the web page (`public/icons`), of the Android app (`mipmap-*`) and the large ones for the stores (`store/icon`).
The single-color icon of Android is drawn by hand: `android/app/src/main/res/drawable/ic_launcher_monochrome.xml`.
"""

import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from carve import smooth_curve

ROOT = Path(__file__).parent.parent.parent
SOURCE = Path(__file__).parent / "source" / "girl-with-a-pearl-earring.jpg"
SOURCE_PAGE = "https://commons.wikimedia.org/wiki/Special:FilePath/"
SOURCE_FILE = "1665 Girl with a Pearl Earring.jpg"
SOURCE_WIDTH = 3840
NUMBER_FONT = ROOT / "node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2"
NUMBER_WEIGHT = 700

WEB = ROOT / "public" / "icons"
STORE = ROOT / "store" / "icon"
ANDROID = ROOT / "android/app/src/main/res"

PAPER = (247, 239, 220)
INK = (52, 50, 74)

# The square cut out of the painting, as shares of its height: left, top, side.
CROP = (205 / 1060, 92 / 1060, 600 / 1060)

# Every place below is a percentage of that square.
# The outline of the girl, from her shoulder up to the knot of the turban, then out of the picture.
OUTLINE = [
    [(4, 170), (14, 130), (27, 112), (33, 102), (38.8, 96.5)],
    [(38.8, 96.5), (37, 93), (35.3, 89.5), (32, 90), (27, 90.2), (23, 89), (19, 85.3), (16.8, 80), (14.6, 73), (12.8, 65), (12.3, 58), (13.2, 52), (12.7, 47), (13, 42), (14.6, 38.2)],
    [(14.6, 38.2), (15.2, 33.3), (17.5, 29), (20.5, 25), (25, 20.2), (30, 17.2), (37, 15.2), (42, 12.8), (46.3, 10.8), (49, 7.8), (52, 5.9), (57, 4.6)],
    [(57, 4.6), (58.5, 1), (62, -6), (72, -30), (86, -60)],
]
# Closes the bare area, far outside of the picture.
OUTSIDE = [(-80, -60), (-80, 170)]
# Lines between two bare areas. They go a little under the paint.
DIVIDERS = [
    [(-80, 46), (-30, 45), (0, 42), (9, 36), (19, 26), (28, 15.5), (33.5, 6), (36, -4), (38, -30), (40, -60)],
    [(-80, 70), (-30, 71), (0, 72.5), (8, 72.6), (18, 71.5)],
]


@dataclass
class Number:
    text: str
    x: float
    y: float
    size: float


NUMBERS = [Number("1", 17, 17.8, 11.5), Number("2", 39.5, 7.6, 8), Number("3", 6.6, 56, 9), Number("4", 11.5, 86, 10)]


@dataclass
class Framing:
    """How much of the painting a picture shows. A zoom of 1 fills it with the square above."""

    zoom: float = 1
    shift: float = 0


SQUARE = Framing()
# Launchers cut Android icons in any shape, often a circle: the numbers must stay inside.
ROUND_SAFE = Framing(zoom=0.87, shift=2.5)
# An adaptive icon is drawn half as large again as what the launcher shows.
ADAPTIVE_MARGIN = 0.25

VISIBLE_SIZE = 1024
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
LEGACY_SIZE = 48
ADAPTIVE_SIZE = 108
# Share of the side, for the icons that nothing else rounds.
CORNER = 0.22
WEBP_QUALITY = 90


def load_painting() -> np.ndarray:
    if not SOURCE.exists():
        address = f"{SOURCE_PAGE}{urllib.parse.quote(SOURCE_FILE)}?width={SOURCE_WIDTH}"
        request = urllib.request.Request(address, headers={"User-Agent": "painted-atmospheres-pipeline/1.0"})
        SOURCE.write_bytes(urllib.request.urlopen(request).read())
    return np.asarray(Image.open(SOURCE).convert("RGB")).astype(np.float32)


def smooth_step(low: float, high: float, value: np.ndarray) -> np.ndarray:
    share = np.clip((value - low) / (high - low), 0, 1)
    return share * share * (3 - 2 * share)


def noise(size: int, cell: int, seed: int) -> np.ndarray:
    grid = np.random.default_rng(seed).uniform(-1, 1, (size // cell + 4, size // cell + 4)).astype(np.float32)
    return cv2.resize(grid, (size, size), interpolation=cv2.INTER_CUBIC)


def shifted(picture: np.ndarray, right: float, down: float) -> np.ndarray:
    move = np.array([[1, 0, right], [0, 1, down]], np.float32)
    return cv2.warpAffine(picture, move, picture.shape[1::-1], borderMode=cv2.BORDER_REPLICATE)


class IconPicture:
    """The icon in one framing, with or without the margin of the adaptive icons."""

    def __init__(self, painting: np.ndarray, framing: Framing, margin: float = 0):
        self.framing = framing
        self.margin = round(VISIBLE_SIZE * margin)
        self.size = VISIBLE_SIZE + 2 * self.margin
        paint = self._paint_share()
        # The paint has a thickness: it drops a shadow on the canvas, and its edge catches the light.
        shadow = shifted(cv2.GaussianBlur(paint, (0, 0), 5.4), 4.2, 6)[..., None]
        canvas = self._canvas() * (1 - 0.5 * shadow * np.array([1, 0.95, 0.8]))
        edge = cv2.GaussianBlur(paint, (0, 0), 2.2)
        light = cv2.Sobel(edge, cv2.CV_32F, 1, 0) * 0.45 + cv2.Sobel(edge, cv2.CV_32F, 0, 1) * 0.62
        colors = self._girl(painting) * (1 + np.clip(light, -0.5, 0.6) * 0.55)[..., None]
        picture = canvas * (1 - paint[..., None]) + colors * paint[..., None]
        self.image = Image.fromarray(np.clip(picture, 0, 255).round().astype(np.uint8))

    def _place(self, points: list[tuple[float, float]] | np.ndarray) -> np.ndarray:
        """From percentages of the painted square to pixels."""
        centered = (np.array(points, float) / 100 - 0.5) * self.framing.zoom + 0.5
        return (centered + np.array([self.framing.shift / 100, 0])) * VISIBLE_SIZE + self.margin

    def _girl(self, painting: np.ndarray) -> np.ndarray:
        height = painting.shape[0]
        left, top, side = (share * height for share in CROP)
        origin = self._place([(0, 0)])[0]
        scale = VISIBLE_SIZE * self.framing.zoom / side
        move = np.array([[scale, 0, origin[0] - left * scale], [0, scale, origin[1] - top * scale]], np.float32)
        picture = cv2.warpAffine(cv2.GaussianBlur(painting, (0, 0), 0.45 / scale), move, (self.size, self.size), borderMode=cv2.BORDER_REPLICATE)
        # An adaptive icon is larger than the painting: its background goes on, plain.
        inside = cv2.warpAffine(np.ones(painting.shape[:2], np.float32), move, (self.size, self.size))
        inside = np.clip(cv2.GaussianBlur(inside, (0, 0), 12) * 2 - 1, 0, 1)[..., None]
        picture = (picture * inside + np.median(painting[:, -40:], axis=(0, 1)) * (1 - inside)).astype(np.float32)
        # The cracks of the varnish would be noise at this size.
        picture = cv2.bilateralFilter(picture, 9, 26, 5)
        darkness = 1 - smooth_step(45, 82, cv2.GaussianBlur(picture, (0, 0), 5).mean(axis=2))[..., None]
        bright = 255 * np.clip(picture / 255, 0, 1) ** 0.78
        grey = bright.mean(axis=2, keepdims=True)
        vivid = ((bright - grey) * 1.34 + grey - 128) * 1.08 + 131
        # Vermeer's background was a deep green, which turned almost black.
        return np.clip(vivid + darkness * np.array([-19, 12, 10]), 0, 255)

    def _paint_share(self) -> np.ndarray:
        """1 where the painting is done, 0 on bare canvas."""
        outline = np.concatenate([smooth_curve(part) for part in OUTLINE] + [np.array(OUTSIDE, float)])
        bare = np.zeros((self.size, self.size), np.uint8)
        cv2.fillPoly(bare, [np.round(self._place(outline) * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
        distance = cv2.distanceTransform(bare, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - bare, cv2.DIST_L2, 5)
        # A little over the outline, so no dark fringe stays around her.
        distance = cv2.GaussianBlur(distance, (0, 0), 2.2) + 2 + noise(self.size, 26, 9) * 0.9
        return 1 - smooth_step(-1.2, 1.2, distance).astype(np.float32)

    def _canvas(self) -> np.ndarray:
        rows, columns = np.mgrid[0 : self.size, 0 : self.size].astype(np.float32) * np.pi / 5.2
        weave = 0.5 * np.sin(columns * 2) * np.cos(rows) + 0.5 * np.sin(rows * 2) * np.cos(columns)
        grain = 1 + 0.012 * (weave + noise(self.size, 5, 3) + noise(self.size, 90, 4))
        lines = np.zeros((self.size, self.size), np.uint8)
        for divider in DIVIDERS:
            cv2.polylines(lines, [np.round(self._place(smooth_curve(divider)) * 16).astype(np.int32)], False, 160, 5, cv2.LINE_AA, 4)
        drawing = Image.fromarray(lines)
        pen = ImageDraw.Draw(drawing)
        for number in NUMBERS:
            font = ImageFont.truetype(str(NUMBER_FONT), round(number.size / 100 * VISIBLE_SIZE))
            font.set_variation_by_axes([NUMBER_WEIGHT])
            x, y = self._place([(number.x, number.y)])[0]
            left, top, right, bottom = pen.textbbox((0, 0), number.text, font=font)
            pen.text((x - (left + right) / 2, y - (top + bottom) / 2), number.text, font=font, fill=235)
        ink = np.asarray(drawing).astype(np.float32)[..., None] / 255
        return np.array(PAPER) * grain[..., None] * (1 - ink) + np.array(INK) * ink


def cut_shape(image: Image.Image, corner: float) -> Image.Image:
    """Rounds the corners. A corner of 0.5 makes a circle."""
    oversampling = 4
    side = image.width * oversampling
    shape = Image.new("L", (side, side), 0)
    ImageDraw.Draw(shape).rounded_rectangle((0, 0, side - 1, side - 1), corner * side, fill=255)
    result = image.convert("RGBA")
    result.putalpha(shape.resize(image.size, Image.Resampling.LANCZOS))
    return result


def save(image: Image.Image, size: int, path: Path, corner: float = 0) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    reduced = image.resize((size, size), Image.Resampling.LANCZOS)
    (cut_shape(reduced, corner) if corner else reduced).save(path, quality=WEBP_QUALITY, method=6, optimize=True)
    print(path.relative_to(ROOT), size, path.stat().st_size // 1024, "KB")


def main() -> None:
    painting = load_painting()

    square = IconPicture(painting, SQUARE).image
    # The stores and iOS round the corners themselves, and refuse transparency.
    save(square, 1024, STORE / "app-store-1024.png")
    save(square, 512, STORE / "google-play-512.png")
    save(square, 180, WEB / "apple-touch-icon.png")
    for size in (48, 192):
        save(square, size, WEB / f"icon-{size}.png", CORNER)

    visible = IconPicture(painting, ROUND_SAFE).image
    layer = IconPicture(painting, ROUND_SAFE, ADAPTIVE_MARGIN).image
    for density, scale in DENSITIES.items():
        folder = ANDROID / f"mipmap-{density}"
        save(visible, round(LEGACY_SIZE * scale), folder / "ic_launcher.webp", CORNER)
        save(visible, round(LEGACY_SIZE * scale), folder / "ic_launcher_round.webp", 0.5)
        save(layer, round(ADAPTIVE_SIZE * scale), folder / "ic_launcher_foreground.webp")


if __name__ == "__main__":
    main()
