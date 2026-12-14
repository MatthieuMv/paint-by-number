"""Where the pictures of a scene go, and how they are written."""

from pathlib import Path

import numpy as np
from PIL import Image

PAINTINGS = Path(__file__).parent.parent.parent / "public" / "paintings"
QUALITY = 82


def scene_folder(identifier: str) -> Path:
    folder = PAINTINGS / identifier / "scene"
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def save_picture(path: Path, rgb: np.ndarray, alpha: np.ndarray | None = None) -> None:
    image = Image.fromarray(rgb) if alpha is None else Image.fromarray(np.dstack([rgb, alpha]), "RGBA")
    image.save(path, quality=QUALITY, method=6, exact=True)
    print(path.name, image.size, path.stat().st_size // 1024, "KB")
