# Allegory

A paint-by-number game. Color famous paintings, each one inside the world it comes from: *The Starry Night* on an easel under its own sky, *The Great Wave* on the balcony of a tea house by the sea.

```sh
bun install
bun run dev      # http://localhost:3000, debug page at /debug.html?cut=detailed
bun run build    # type check and production build
bun run test
```

## Android

Needs JDK 21 and the Android SDK (platform 36 and platform tools) in `~/Android/Sdk`; the build downloads the rest. The phones are reached through Tailscale, so they can be on any Wi-Fi.

```sh
bun run deploy:android                # the only phone: build, install, open
bun run deploy:android --all          # every phone online in Tailscale
bun run deploy:android --live         # the app loads the dev server instead of its own files
bun run deploy:android --build-only   # only the APK
```

Each phone needs Wi-Fi, Tailscale and Wireless debugging (in Developer options) turned on. The command finds its port, which changes each time Wireless debugging is turned on.

To measure the frame rate of the installed game, with its screen on and the app in front:

```sh
bun run profile:android               # plays a whole painting and prints the frame rate of each step
bun run profile:android --spikes      # and what happened during the slowest frames
```

It plays on a copy kept in memory, so the progress of the player is not touched.

A new phone is paired once. On the phone, tap the words "Wireless debugging", then "Pair device with pairing code", and keep that screen open:

```sh
~/Android/Sdk/platform-tools/adb pair <phone Tailscale IP>:<pairing port>
```

A paired phone gives this machine broad control over it: pair only your own test phones.

## Content pipeline

The generated files are in the repository. To build them again (Python 3):

```sh
cd tools/pipeline
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python build_painting.py paintings/starry-night.json   # regions, palettes, textures
.venv/bin/python -m scenes.starry_night                           # scenery, one script per painting
.venv/bin/python -m scenes.great_wave && .venv/bin/python -m scenes.hokusai_views && .venv/bin/python -m scenes.cargo_ship
.venv/bin/python build_icon.py                                    # icons of the app, the web page and the stores
.venv/bin/python build_audio.py                                  # music, ambience, effects
.venv/bin/python build_wave_audio.py                             # the same for The Great Wave
```

## A new painting

1. Write its brief first: see `ART_DIRECTION.md`.
2. `tools/pipeline/paintings/<name>.json` for the cuts, `tools/pipeline/scenes/<name>.py` for the scenery.
3. `src/levels/<name>/`: `card.ts` (title, story), `level.ts` (light, sounds), `scene.ts` (modules, and the ordered list of what each color brings), and `theme.css` if the interface needs other colors.
4. Add it to its art movement in `src/levels/catalog.ts`, or add a movement with its name and dates. The order of the paintings is the order of the swipe, and the first one hangs on the wall.

`/?painting=<name>` opens a painting directly. `PAINTING=<name> bun tests/visual/references.ts save` keeps pictures of its current look, and `compare` shows what changed since.

See `PLAN.md` for the roadmap, `PROGRESS.md` for decisions and `CREDITS.md` for sources and licenses.
