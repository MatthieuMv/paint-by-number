# Painted Atmospheres

A paint-by-number game. Color *The Starry Night* on an easel, under the sky that inspired it.

```sh
bun install
bun run dev      # http://localhost:3000, debug page at /debug.html?cut=detailed
bun run build    # type check and production build
bun run test
```

## Content pipeline

The generated files are in the repository. To build them again (Python 3):

```sh
cd tools/pipeline
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python build_painting.py paintings/starry-night.json   # regions, palettes, textures
.venv/bin/python -m scenes.starry_night                           # scenery, one script per painting
.venv/bin/python build_audio.py                                  # music, ambience, effects
```

See `PLAN.md` for the roadmap, `PROGRESS.md` for decisions and `CREDITS.md` for sources and licenses.
