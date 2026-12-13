# Painted Atmospheres

A paint-by-number game. Color famous paintings, each one inside the world it comes from: *The Starry Night* on an easel under its own sky, *The Great Wave* on a cord above a paper sea.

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
.venv/bin/python build_wave_audio.py                             # the same for The Great Wave
```

## A new painting

1. Write its brief first: see `ART_DIRECTION.md`.
2. `tools/pipeline/paintings/<name>.json` for the cuts, `tools/pipeline/scenes/<name>.py` for the scenery.
3. `src/levels/<name>/`: `card.ts` (title, story), `level.ts` (light, sounds), `scene.ts` (modules, awakening), and `theme.css` if the interface needs other colors.
4. Add it to `src/levels/catalog.ts`.

`/?painting=<name>` opens a painting directly. `PAINTING=<name> bun tests/visual/references.ts save` keeps pictures of its current look, and `compare` shows what changed since.

See `PLAN.md` for the roadmap, `PROGRESS.md` for decisions and `CREDITS.md` for sources and licenses.
