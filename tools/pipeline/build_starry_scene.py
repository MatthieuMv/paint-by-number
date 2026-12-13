"""Paint the scenery around the easel for The Starry Night: sky, hills, village, cypress and grass."""

import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from brush import BrushCanvas, gradient_color, smooth_noise

OUTPUT = Path(__file__).parent.parent.parent / "public" / "paintings" / "starry-night" / "scene"
QUALITY = 82

SKY_TONES = gradient_color([
    (0.0, (9, 18, 48)), (0.22, (15, 36, 84)), (0.42, (24, 62, 124)), (0.6, (44, 96, 156)),
    (0.76, (86, 140, 180)), (0.9, (140, 182, 186)), (1.0, (206, 214, 168)),
])


def save(canvas: BrushCanvas, name: str, transparent: bool = True) -> None:
    if transparent:
        image = Image.fromarray(np.dstack([canvas.rgb, canvas.alpha]), "RGBA")
    else:
        image = Image.fromarray(canvas.rgb)
    image.save(OUTPUT / name, quality=QUALITY, method=6)
    print(name, image.size, (OUTPUT / name).stat().st_size // 1024, "KB")


def paint_sky(name: str, width: int, height: int, vortices: list[dict], seed: int) -> None:
    rows, columns = np.mgrid[0:height, 0:width].astype(np.float32)
    wave = np.sin(columns / width * 5.2 + rows / height * 2.0) * 0.34 + np.sin(columns / width * 11 + 1.3) * 0.12
    flow_x, flow_y = np.cos(wave), np.sin(wave)
    light = smooth_noise(width, height, 170, seed) * 0.34 + smooth_noise(width, height, 60, seed + 1) * 0.16
    light += np.clip((rows / height - 0.45) * 0.62, 0, 1) + 0.06
    for vortex in vortices:
        radius = vortex["radius"]
        offset_x, offset_y = (columns - vortex["x"]) / radius, (rows - vortex["y"]) / radius
        distance = np.sqrt(offset_x**2 + offset_y**2) + 1e-4
        influence = np.exp(-(distance**3))
        spin = vortex["spin"]
        # A little inward pull turns circles into spirals.
        target_x = (-offset_y * spin - offset_x * 0.32) / distance
        target_y = (offset_x * spin - offset_y * 0.32) / distance
        flow_x = flow_x * (1 - influence) + target_x * influence
        flow_y = flow_y * (1 - influence) + target_y * influence
        spiral = np.sin(np.arctan2(offset_y, offset_x) * 2 * spin + distance * 7.5)
        light += influence * (0.12 + 0.2 * spiral)
    length = np.sqrt(flow_x**2 + flow_y**2) + 1e-4
    flow_x, flow_y = flow_x / length, flow_y / length
    angles = np.arctan2(flow_y, flow_x)

    canvas = BrushCanvas(width, height, (14, 32, 76), seed, opaque=True)
    inside_row = lambda y: min(max(int(y), 0), height - 1)
    inside_column = lambda x: min(max(int(x), 0), width - 1)
    direction = lambda x, y: angles[inside_row(y), inside_column(x)]
    color = lambda x, y: SKY_TONES(light[inside_row(y), inside_column(x)])
    area = width * height
    canvas.scatter(area // 420, 110, 17, direction, color, jitter=7)
    canvas.scatter(area // 190, 74, 9, direction, color, jitter=13)
    canvas.scatter(area // 620, 52, 5, direction, lambda x, y: color(x, y) * 1.25 + 12, jitter=16)
    save(canvas, f"{name}.webp", transparent=False)

    flow = np.dstack([flow_x * 0.5 + 0.5, flow_y * 0.5 + 0.5, np.zeros_like(flow_x)])
    small = cv2.resize((flow * 255).astype(np.float32), (width // 8, height // 8), interpolation=cv2.INTER_AREA)
    Image.fromarray(small.round().astype(np.uint8)).save(OUTPUT / f"{name}-flow.png", optimize=True)


def paint_skies() -> None:
    paint_sky("sky-portrait", 1280, 2048, [
        {"x": 470, "y": 560, "radius": 330, "spin": 1}, {"x": 930, "y": 830, "radius": 210, "spin": -1},
        {"x": 1010, "y": 250, "radius": 200, "spin": 1}, {"x": 250, "y": 1180, "radius": 190, "spin": -1},
    ], 11)
    paint_sky("sky-landscape", 2048, 1280, [
        {"x": 330, "y": 430, "radius": 290, "spin": 1}, {"x": 690, "y": 250, "radius": 190, "spin": -1},
        {"x": 1640, "y": 520, "radius": 270, "spin": -1}, {"x": 1270, "y": 230, "radius": 210, "spin": 1},
    ], 12)


def ridge(width: int, base: float, waves: list[tuple[float, float, float]]) -> np.ndarray:
    columns = np.arange(width) / width
    return base + sum(height * np.sin(columns * frequency + phase) for height, frequency, phase in waves)


def paint_hill(canvas: BrushCanvas, line: np.ndarray, low: tuple, high: tuple, stroke_length: float, stroke_width: float, steepness: float) -> None:
    rows = np.arange(canvas.height)[:, None]
    inside = rows > line[None, :] + stroke_width * 0.5
    slope = np.gradient(line)
    base, light = np.array(low, np.float32), np.array(high, np.float32)
    noise = smooth_noise(canvas.width, canvas.height, 90, int(line[0]) + 3)

    def direction(x: float, y: float) -> float:
        column = min(max(int(x), 0), canvas.width - 1)
        depth = max(y - line[column], 0) / canvas.height
        return np.arctan(slope[column]) + steepness * min(depth * 3, 1) + (noise[min(int(y), canvas.height - 1), column] - 0.5) * 0.7 if y >= 0 else 0

    def color(x: float, y: float) -> np.ndarray:
        column, row = min(int(x), canvas.width - 1), min(int(y), canvas.height - 1)
        near_top = np.clip(1 - (y - line[column]) / (canvas.height * 0.3), 0, 1)
        return base + (light - base) * np.clip(near_top * 0.75 + (noise[row, column] - 0.5) * 0.9, 0, 1)

    cv2.fillPoly(canvas.rgb, [np.array([[0, canvas.height], *[(x, line[x]) for x in range(0, canvas.width, 4)], [canvas.width, canvas.height]], np.int32)], low)
    cv2.fillPoly(canvas.alpha, [np.array([[0, canvas.height], *[(x, line[x]) for x in range(0, canvas.width, 4)], [canvas.width, line[-1]], [canvas.width, canvas.height]], np.int32)], 255)
    canvas.scatter(int(inside.sum() / (stroke_length * stroke_width) * 5), stroke_length, stroke_width, direction, color, inside, jitter=9)
    for start in range(-40, canvas.width, 46):
        columns = np.clip(np.linspace(start, start + 70, 8), 0, canvas.width - 1)
        canvas.stroke(np.stack([columns, line[columns.astype(int)]], axis=1).astype(np.float32), base * 0.45, stroke_width * 0.8)


def paint_hills() -> None:
    canvas = BrushCanvas(2048, 620, (20, 44, 88), 21)
    paint_hill(canvas, ridge(2048, 190, [(62, 5.2, 2.2), (34, 11, 0.4), (10, 31, 1)]), (24, 52, 104), (78, 128, 176), 60, 10, 0.5)
    paint_hill(canvas, ridge(2048, 300, [(54, 4.1, 0.2), (26, 13, 2.1), (8, 37, 0)]), (17, 42, 86), (52, 98, 148), 56, 9, 0.7)
    paint_hill(canvas, ridge(2048, 420, [(30, 6.3, 1.2), (14, 17, 0.3)]), (14, 36, 62), (44, 92, 110), 48, 9, 0.3)
    save(canvas, "hills.webp")


def paint_tree(canvas: BrushCanvas, x: float, y: float, size: float) -> None:
    """Round olive tree made of curling strokes."""
    for _ in range(int(size * 1.5)):
        angle = canvas.generator.uniform(0, np.pi * 2)
        distance = canvas.generator.uniform(0, 1) * size * 0.5
        center_x, center_y = x + np.cos(angle) * distance * 1.35, y - size * 0.42 + np.sin(angle) * distance * 0.85
        light = np.clip(0.55 - np.sin(angle) * 0.4, 0, 1)
        tone = np.array([16, 38, 48]) + (np.array([66, 112, 104]) - np.array([16, 38, 48])) * light * canvas.generator.uniform(0.3, 1)
        bend = canvas.generator.uniform(0.8, 1.6)
        points = [(center_x + np.cos(angle - 0.9 + step * bend / 5) * size * 0.2, center_y + np.sin(angle - 0.9 + step * bend / 5) * size * 0.15) for step in range(6)]
        canvas.stroke(np.array(points, np.float32), tone, max(size * 0.07, 3))


def paint_house(canvas: BrushCanvas, x: float, y: float, width: float, height: float, wall: tuple, roof: tuple, windows: list, scale: float) -> None:
    roof_height = height * 0.62
    outline = np.array([10, 20, 34], np.float32)
    wall_tone, roof_tone = np.array(wall, np.float32), np.array(roof, np.float32)
    for polygon, tone in (
        ([(x, y), (x, y - height), (x + width, y - height), (x + width, y)], wall_tone),
        ([(x - width * 0.07, y - height), (x + width * 0.16, y - height - roof_height), (x + width * 0.88, y - height - roof_height), (x + width * 1.07, y - height)], roof_tone),
    ):
        points = [np.array(polygon, np.int32)]
        cv2.fillPoly(canvas.rgb, points, tuple(int(channel) for channel in tone), cv2.LINE_AA)
        cv2.fillPoly(canvas.alpha, points, 255, cv2.LINE_AA)
    thickness = max(3.0, 5 * scale)
    for step in np.arange(0.1, 1, 0.2):
        level = y - height * step
        tone = wall_tone * canvas.generator.uniform(0.75, 1.2)
        canvas.stroke(np.array([(x + 3, level), (x + width * 0.5, level + 1), (x + width - 3, level)], np.float32), tone, thickness)
    for step in np.arange(0.06, 1, 0.13):
        top, bottom = x + width * (0.16 + 0.72 * step), x - width * 0.07 + width * 1.14 * step
        canvas.stroke(np.array([(top, y - height - roof_height + 2), ((top + bottom) / 2, y - height - roof_height / 2), (bottom, y - height - 2)], np.float32), roof_tone * canvas.generator.uniform(0.7, 1.35), thickness)
    for start, end in (((x, y), (x, y - height)), ((x + width, y), (x + width, y - height)), ((x - width * 0.07, y - height), (x + width * 1.07, y - height)), ((x + width * 0.16, y - height - roof_height), (x + width * 0.88, y - height - roof_height))):
        canvas.stroke(np.linspace(start, end, 4).astype(np.float32), outline, 3)
    if canvas.generator.uniform() < 0.85:
        center_x, center_y = x + width * canvas.generator.uniform(0.3, 0.7), y - height * 0.5
        size = max(5.0, 8 * scale)
        canvas.stroke(np.array([(center_x, center_y - size), (center_x + 0.5, center_y), (center_x, center_y + size)], np.float32), np.array([232, 176, 56]), size * 1.4)
        windows.append([round(center_x / canvas.width, 4), round(center_y / canvas.height, 4)])


def paint_church(canvas: BrushCanvas, x: float, y: float, windows: list) -> None:
    paint_house(canvas, x - 88, y, 108, 46, (70, 104, 132), (46, 78, 112), windows, 1.2)
    stone, dark = np.array([92, 132, 160], np.float32), np.array([10, 20, 34], np.float32)
    for offset in np.linspace(-13, 13, 5):
        canvas.stroke(np.linspace((x + offset, y), (x + offset, y - 98), 5).astype(np.float32), stone * canvas.generator.uniform(0.7, 1.15), 8)
    for offset in np.linspace(-15, 15, 7):
        canvas.stroke(np.linspace((x + offset, y - 98), (x + offset * 0.06, y - 246), 6).astype(np.float32), stone * (0.8 - offset / 60), 6)
    for side in (-1, 1):
        canvas.stroke(np.linspace((x + side * 17, y), (x + side * 17, y - 98), 4).astype(np.float32), dark, 3)
        canvas.stroke(np.linspace((x + side * 18, y - 98), (x, y - 256), 5).astype(np.float32), dark, 3)
    canvas.stroke(np.array([(x, y - 78), (x, y - 70), (x, y - 62)], np.float32), np.array([232, 176, 56]), 9)
    windows.append([round(x / canvas.width, 4), round((y - 70) / canvas.height, 4)])


def paint_village() -> None:
    canvas = BrushCanvas(2048, 720, (14, 34, 52), 33)
    ground = ridge(2048, 330, [(26, 5.0, 0.6), (12, 14, 1.0)])
    paint_hill(canvas, ground, (13, 33, 46), (46, 88, 92), 50, 9, 0.15)
    windows: list[list[float]] = []
    walls = [(58, 88, 112), (74, 98, 110), (48, 76, 104), (84, 104, 104)]
    roofs = [(38, 66, 92), (104, 66, 54), (52, 84, 98), (70, 70, 74), (36, 58, 78)]
    for row, (offset, scale, step) in enumerate(((34, 0.62, 118), (96, 0.84, 150), (176, 1.08, 196))):
        x = 60.0 + row * 46
        while x < 1960:
            column = min(int(x), 2047)
            y = ground[column] + offset + canvas.generator.uniform(-8, 8)
            if canvas.generator.uniform() < 0.4:
                paint_tree(canvas, x, y + 6, 74 * scale)
            elif not (row == 0 and abs(x - 1180) < 150):
                paint_house(canvas, x, y, canvas.generator.uniform(62, 96) * scale, canvas.generator.uniform(30, 40) * scale, walls[canvas.generator.integers(4)], roofs[canvas.generator.integers(5)], windows, scale)
            if row == 0 and abs(x - 1180) < step / 2:
                paint_church(canvas, 1180, y + 26, windows)
            x += step * canvas.generator.uniform(0.7, 1.15)
    for _ in range(26):
        x = canvas.generator.uniform(20, 2028)
        paint_tree(canvas, x, ground[int(x)] + canvas.generator.uniform(232, 330), canvas.generator.uniform(70, 120))
    save(canvas, "village.webp")
    (OUTPUT / "village.json").write_text(json.dumps({"windows": windows}))


def paint_cypress() -> None:
    """Flame-shaped tree: long strokes that climb, curl and end in a point."""
    width, height = 640, 1600
    canvas = BrushCanvas(width, height, (16, 24, 26), 47)
    # Center, height, half width, lean: the outer flames are painted first, the tall one last.
    flames = [
        (0.16, 0.3, 0.1, -0.05), (0.86, 0.33, 0.1, 0.05), (0.24, 0.47, 0.13, -0.07), (0.79, 0.5, 0.13, 0.08),
        (0.33, 0.64, 0.14, -0.09), (0.68, 0.7, 0.14, 0.09), (0.42, 0.83, 0.16, -0.06), (0.52, 0.99, 0.2, 0.03),
    ]

    def flame_point(flame: tuple, side: float, level: float) -> tuple[float, float]:
        center, reach, half_width, lean = flame
        belly = np.sin(np.pi * np.clip(level * 0.86 + 0.14, 0, 1)) ** 0.8 * (1 - level * 0.45) + 0.16 * (1 - level)
        curl = np.sin(level * 9.5 + center * 11 + side * 0.9 * (1 - level)) * 0.03 * (0.4 + level)
        x = center + side * half_width * belly * (1 - level**3) + lean * level**2 + curl
        return x * width, height - level * height * reach * 0.98

    for stroke_width, density, brightness in ((30, 300, 0.75), (19, 520, 1.0), (10, 560, 1.35)):
        for flame in flames:
            for _ in range(int(density * flame[1] * (0.4 + flame[2] * 2.4))):
                side = canvas.generator.uniform(-1, 1)
                start = canvas.generator.uniform(-0.04, 0.9)
                end = min(start + canvas.generator.uniform(0.14, 0.3), 1.0)
                drift = canvas.generator.uniform(0.7, 1.3)
                points = [flame_point(flame, side * (1 + (drift - 1) * step / 9), start + (end - start) * step / 9) for step in range(10)]
                is_warm = canvas.generator.uniform() < 0.2
                tone = np.array([46, 36, 26]) if is_warm else np.array([18, 44, 42])
                fineness = 1 - 0.82 * end**1.6
                canvas.tapered_stroke(np.array(points, np.float32), (tone * brightness * canvas.generator.uniform(0.5, 1.15)).astype(np.float32), stroke_width * fineness)
    save(canvas, "cypress.webp")


def paint_grass(name: str, height: int, blades: int, blade_length: float, blade_width: float, dark: tuple, light: tuple, top: float, seed: int) -> None:
    width = 2048
    canvas = BrushCanvas(width, height, dark, seed)
    line = ridge(width, top, [(14, 5, seed), (8, 15, 1)])
    body = [np.array([[0, height], *[(x, line[x] + blade_length * 0.2) for x in range(0, width, 8)], [width, line[-1]], [width, height]], np.int32)]
    cv2.fillPoly(canvas.rgb, body, dark)
    cv2.fillPoly(canvas.alpha, body, 255)
    dark_tone, light_tone = np.array(dark, np.float32), np.array(light, np.float32)
    for progress in np.sort(canvas.generator.uniform(0, 1, blades)):
        x = canvas.generator.uniform(-20, width + 20)
        root = line[int(np.clip(x, 0, width - 1))] + progress * (height - top) * 1.15
        length = blade_length * canvas.generator.uniform(0.55, 1.2)
        lean = canvas.generator.normal(0.1, 0.34)
        points = [(x + lean * length * (step / 6) ** 1.8, root - length * step / 6) for step in range(7)]
        mix = canvas.generator.uniform(0, 1) ** 1.5 * (1 - progress * 0.5)
        canvas.tapered_stroke(np.array(points, np.float32), dark_tone + (light_tone - dark_tone) * mix, blade_width * canvas.generator.uniform(0.6, 1.2))
    save(canvas, name)


def paint_wood() -> None:
    canvas = BrushCanvas(256, 1024, (112, 74, 42), 61, opaque=True)
    tones = gradient_color([(0, (78, 48, 28)), (0.5, (128, 84, 48)), (1, (172, 122, 72))])
    noise = smooth_noise(256, 1024, 40, 62)
    canvas.scatter(1500, 260, 9, lambda x, y: np.pi / 2 + (noise[min(max(int(y), 0), 1023), min(max(int(x), 0), 255)] - 0.5) * 0.16, lambda x, y: tones(noise[min(int(y), 1023), min(int(x), 255)]), jitter=10)
    save(canvas, "wood.webp", transparent=False)


if __name__ == "__main__":
    OUTPUT.mkdir(parents=True, exist_ok=True)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skip-sky", action="store_true", help="the sky takes a minute to paint")
    if not parser.parse_args().skip_sky:
        paint_skies()
    paint_hills()
    paint_village()
    paint_cypress()
    paint_grass("meadow.webp", 640, 9000, 84, 8, (12, 30, 32), (64, 108, 72), 96, 71)
    paint_grass("foreground.webp", 560, 2400, 210, 13, (6, 16, 20), (36, 70, 54), 270, 72)
    paint_wood()
