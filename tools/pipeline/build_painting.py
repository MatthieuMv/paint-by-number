"""Build the game data of one painting: shared textures, then one region map per cut.

    python build_painting.py paintings/starry-night.json [--cut detailed]
"""

import argparse
import hashlib
import json
import urllib.request
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage
from threadpoolctl import threadpool_limits

from flow import build_flow
from regions import Area, Cut, Guidance, border_distance, build_region_map, fill_shape, find_label
from veil import lift_veil

PIPELINE_FOLDER = Path(__file__).parent
OUTPUT_FOLDER = PIPELINE_FOLDER.parent.parent / "public" / "paintings"
USER_AGENT = "paint-by-number-build/1.0"
GALLERY_WIDTH = 480
THUMBNAIL_WIDTH = 920
# Larger pictures cost download time and memory that no phone screen can show.
LARGEST_WIDTH = 3072
LARGEST_HEIGHT = 3072
PAINTING_QUALITY = 84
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
    picture = Image.open(path).convert("RGB").crop((crop["left"], crop["top"], crop["right"], crop["bottom"]))
    if "veil" not in settings:
        return picture
    # The only step that changes the painting the player sees, for a photograph with the light of a room on it.
    veil = dict(settings["veil"])
    figures = np.any([fill_shape(picture.size[::-1], shape) for shape in veil.pop("figures")], axis=0)
    return Image.fromarray(lift_veil(np.asarray(picture), figures, **veil))


def save_regions(encoded: np.ndarray, path: Path) -> None:
    # Rows of a region map usually repeat the row above. Predicting from it also
    # saves the browser the more expensive per-pixel Paeth filter.
    options = [cv2.IMWRITE_PNG_COMPRESSION, 9, cv2.IMWRITE_PNG_FILTER, cv2.IMWRITE_PNG_FILTER_UP]
    success, data = cv2.imencode(".png", cv2.cvtColor(encoded, cv2.COLOR_RGB2BGR), options)
    if not success:
        raise ValueError(f"Could not encode {path}")
    path.write_bytes(data.tobytes())


def build_cut(pixels: np.ndarray, cut: Cut, guidance: Guidance, areas: list[Area], output: Path) -> None:
    region_map = build_region_map(pixels, cut, guidance, areas)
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

    output.mkdir(parents=True, exist_ok=True)
    distance = np.round(border_distance(identifiers) * BORDER_DISTANCE_SCALE / BORDER_DISTANCE_STEP) * BORDER_DISTANCE_STEP
    distance = np.clip(distance, 0, 252)
    encoded = np.dstack([identifiers % 256, identifiers // 256, distance]).astype(np.uint8)
    save_regions(encoded, output / "regions.png")

    # A saved game is only valid for the exact region map it was played on.
    version = hashlib.sha256(identifiers.tobytes()).hexdigest()[:12]
    layout = {"version": version, "width": width, "height": height, "borderDistanceScale": BORDER_DISTANCE_SCALE, "regions": regions}
    (output / "regions.json").write_text(json.dumps(layout, separators=(",", ":")))
    palette = ["#" + "".join(f"{round(channel * 255):02x}" for channel in np.clip(color, 0, 1)) for color in region_map.palette_rgb]
    (output / "palette.json").write_text(json.dumps({"colors": palette}))

    radii = np.array([region["radius"] for region in regions])
    print(f"{output.name}: {len(regions)} regions, {len(palette)} colors, {width}x{height}, label radius min {radii.min():.1f} median {np.median(radii):.1f}")
    print(palette)


def areas_of(settings: dict, cut: str) -> list[Area]:
    """A value of an area can be written once, or once per cut."""
    return [Area(**{name: value[cut] if isinstance(value, dict) else value for name, value in area.items()}) for area in settings.get("areas", [])]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("settings", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--cut", help="build only this region map")
    mode.add_argument("--gallery", action="store_true", help="only rebuild the small gallery image")
    arguments = parser.parse_args()
    settings = json.loads(arguments.settings.read_text())
    painting = load_source(settings)
    output = OUTPUT_FOLDER / settings["identifier"]
    if not arguments.cut:
        output.mkdir(parents=True, exist_ok=True)
        size = (GALLERY_WIDTH, round(GALLERY_WIDTH * painting.height / painting.width))
        painting.resize(size, Image.LANCZOS).save(output / "gallery.webp", quality=78, method=6)
    if arguments.gallery:
        return
    pixels = np.asarray(painting)

    guidance = Guidance(**{name: settings[name] for name in ("retouches", "emphasis", "accents") if name in settings})
    for name, values in settings["cuts"].items():
        if arguments.cut in (None, name):
            # On several threads the k-means rounds its sums in another order each time, and two builds may differ a little. One gives the same files every time.
            with threadpool_limits(settings.get("threads")):
                build_cut(pixels, Cut(**values), guidance, areas_of(settings, name), output / name)
    if arguments.cut:
        return

    # A grain as fine as gold leaf makes a heavy file: such a painting may ask for a lower quality.
    painting_quality = settings.get("quality", PAINTING_QUALITY)
    largest = min(painting.width, LARGEST_WIDTH, round(LARGEST_HEIGHT * painting.width / painting.height))
    for name, width, quality in (("painting", largest, painting_quality), ("thumbnail", THUMBNAIL_WIDTH, 78)):
        size = (width, round(width * painting.height / painting.width))
        picture = painting if size == painting.size else painting.resize(size, Image.LANCZOS)
        picture.save(output / f"{name}.webp", quality=quality, method=6)
    Image.fromarray(build_flow(pixels, settings["flow"])).save(output / "flow.png", optimize=True)


if __name__ == "__main__":
    main()
