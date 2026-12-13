"""Build the game data of one painting.

    python build_painting.py paintings/starry-night.json [--colors 18] [--min-region-area 420]
"""

import argparse
import hashlib
import json
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

from flow import build_flow
from regions import border_distance, build_region_map, find_label

PIPELINE_FOLDER = Path(__file__).parent
OUTPUT_FOLDER = PIPELINE_FOLDER.parent.parent / "public" / "paintings"
USER_AGENT = "paint-by-number-build/1.0"
PREVIEW_WIDTH = 640
# One pixel of distance is stored as this many levels, which keeps the outlines smooth when zoomed in.
BORDER_DISTANCE_SCALE = 8
# Coarser steps compress far better, and the shader interpolates between pixels anyway.
BORDER_DISTANCE_STEP = 4


def load_source(settings: dict) -> Image.Image:
    path = PIPELINE_FOLDER / "source" / settings["source_file"]
    if not path.exists():
        path.parent.mkdir(exist_ok=True)
        request = urllib.request.Request(settings["source_url"], headers={"User-Agent": USER_AGENT})
        path.write_bytes(urllib.request.urlopen(request).read())
    crop = settings["crop"]
    return Image.open(path).convert("RGB").crop((crop["left"], crop["top"], crop["right"], crop["bottom"]))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("settings", type=Path)
    parser.add_argument("--colors", type=int)
    parser.add_argument("--min-region-area", type=float)
    parser.add_argument("--min-region-radius", type=float)
    arguments = parser.parse_args()
    settings = json.loads(arguments.settings.read_text())
    color_count = arguments.colors or settings["colors"]
    min_area = arguments.min_region_area or settings["min_region_area"]
    min_radius = arguments.min_region_radius or settings["min_region_radius"]

    painting = load_source(settings)
    pixels = np.asarray(painting)
    region_map = build_region_map(pixels, color_count, min_area, min_radius)
    identifiers = region_map.identifiers
    height, width = identifiers.shape

    regions = []
    for region, bounds in enumerate(ndimage.find_objects(identifiers + 1, len(region_map.region_colors))):
        rows, columns = bounds
        mask = identifiers[bounds] == region
        label_x, label_y, radius = find_label(mask)
        regions.append({
            "color": int(region_map.region_colors[region]),
            "label": [round(label_x + columns.start + 0.5, 1), round(label_y + rows.start + 0.5, 1)],
            "radius": round(radius, 1),
            "area": int(mask.sum()),
            "bounds": [columns.start, rows.start, columns.stop, rows.stop],
        })

    output = OUTPUT_FOLDER / settings["identifier"]
    output.mkdir(parents=True, exist_ok=True)
    distance = np.round(border_distance(identifiers) * BORDER_DISTANCE_SCALE / BORDER_DISTANCE_STEP) * BORDER_DISTANCE_STEP
    distance = np.clip(distance, 0, 252)
    encoded = np.dstack([identifiers % 256, identifiers // 256, distance]).astype(np.uint8)
    Image.fromarray(encoded).save(output / "regions.png", optimize=True)
    # A saved game is only valid for the exact region map it was played on.
    version = hashlib.sha256(identifiers.tobytes()).hexdigest()[:12]
    layout = {"version": version, "width": width, "height": height, "borderDistanceScale": BORDER_DISTANCE_SCALE, "regions": regions}
    (output / "regions.json").write_text(json.dumps(layout, separators=(",", ":")))
    palette = ["#" + "".join(f"{round(channel * 255):02x}" for channel in np.clip(color, 0, 1)) for color in region_map.palette_rgb]
    (output / "palette.json").write_text(json.dumps({"colors": palette}))
    painting.save(output / "painting.webp", quality=84, method=6)
    painting.resize((PREVIEW_WIDTH, round(PREVIEW_WIDTH * painting.height / painting.width)), Image.LANCZOS).save(output / "preview.png", optimize=True)
    Image.fromarray(build_flow(pixels, settings["flow"])).save(output / "flow.png", optimize=True)

    radii = np.array([region["radius"] for region in regions])
    print(f"{len(regions)} regions, {len(palette)} colors, {width}x{height}, label radius min {radii.min():.1f} median {np.median(radii):.1f}")
    print(palette)


if __name__ == "__main__":
    main()
