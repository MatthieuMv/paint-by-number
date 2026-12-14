"""Direction of the brush strokes, used to make the finished painting move along its own strokes."""

import cv2
import numpy as np

from regions import resize_to_width

FLOW_WIDTH = 512
GRADIENT_SIGMA = 1.2
TENSOR_SIGMA = 5.0
MASK_SIGMA = 9.0


def stroke_axis(gray: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Structure tensor: the stroke axis is perpendicular to the dominant gradient."""
    smooth = cv2.GaussianBlur(gray, (0, 0), GRADIENT_SIGMA)
    gradient_x = cv2.Sobel(smooth, cv2.CV_32F, 1, 0)
    gradient_y = cv2.Sobel(smooth, cv2.CV_32F, 0, 1)
    tensor_xx, tensor_yy, tensor_xy = (
        cv2.GaussianBlur(product, (0, 0), TENSOR_SIGMA)
        for product in (gradient_x * gradient_x, gradient_y * gradient_y, gradient_x * gradient_y)
    )
    angle = 0.5 * np.arctan2(2 * tensor_xy, tensor_xx - tensor_yy) + np.pi / 2
    spread = np.sqrt((tensor_xx - tensor_yy) ** 2 + 4 * tensor_xy**2)
    return np.cos(angle), np.sin(angle), spread / (tensor_xx + tensor_yy + 1e-6)


def build_flow(painting_rgb: np.ndarray, settings: dict) -> np.ndarray:
    """Red and green: direction and speed. Blue: how much the pixel may glow (stars, moon)."""
    small = resize_to_width(painting_rgb, FLOW_WIDTH, cv2.INTER_AREA)
    height, width = small.shape[:2]
    gray = cv2.cvtColor(small, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    axis_x, axis_y, coherence = stroke_axis(gray)

    # The tensor gives an axis without a sense: a simple wind with vortices decides which way it runs.
    rows, columns = np.mgrid[0:height, 0:width].astype(np.float32)
    wind_x = np.full((height, width), settings["wind"][0], np.float32)
    wind_y = np.full((height, width), settings["wind"][1], np.float32)
    for vortex in settings.get("vortices", []):
        offset_x = (columns - vortex["center"][0] * width) / (vortex["radius"] * width)
        offset_y = (rows - vortex["center"][1] * height) / (vortex["radius"] * width)
        influence = np.exp(-((offset_x**2 + offset_y**2) ** 2))
        wind_x = wind_x * (1 - influence) - offset_y * vortex["strength"] * 1.6 * influence
        wind_y = wind_y * (1 - influence) + offset_x * vortex["strength"] * 1.6 * influence
    along = wind_x * axis_x + wind_y * axis_y
    # Projecting on the axis fades to zero where wind and stroke are perpendicular, so there is no seam.
    flow_x = (axis_x * along * coherence + wind_x * (1 - coherence))
    flow_y = (axis_y * along * coherence + wind_y * (1 - coherence))

    # A portrait lists what may move, a landscape what must not.
    moving = np.full((height, width), 0 if "moving_shapes" in settings else 1, np.float32)
    for shape in settings.get("moving_shapes", []):
        cv2.fillPoly(moving, [np.array([[x * width, y * height] for x, y in shape], np.int32)], 1)
    moving[int(settings.get("still_below", 2) * height) :] = 0
    for shape in settings.get("still_shapes", []):
        cv2.fillPoly(moving, [np.array([[x * width, y * height] for x, y in shape], np.int32)], 0)
    moving = cv2.GaussianBlur(moving, (0, 0), MASK_SIGMA)

    lab = cv2.cvtColor(small.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    glow = np.clip((lab[..., 0] - 48) / 35, 0, 1) * np.clip((lab[..., 2] - 4) / 35, 0, 1)
    glow = cv2.GaussianBlur(glow, (0, 0), 3) * settings.get("glow", 1)
    for x, y, radius, strength in settings.get("glints", []):
        distance = np.hypot(columns - x * width, rows - y * height) / (radius * width)
        glow = np.maximum(glow, strength * np.exp(-(distance**2)))
    channels = [np.clip(flow_x * moving * 0.5, -1, 1) * 0.5 + 0.5, np.clip(flow_y * moving * 0.5, -1, 1) * 0.5 + 0.5, np.clip(glow * 1.4, 0, 1)]
    return (np.dstack(channels) * 255).round().astype(np.uint8)
