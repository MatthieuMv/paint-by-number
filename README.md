# Allegory

A paint-by-number game. Color famous paintings, each one inside the world it comes from: *The Starry Night* on an easel under its own sky, *The Great Wave* on the balcony of a tea house by the sea.

```sh
bun install
bun run dev      # http://localhost:3000, debug page at /debug.html?cut=detailed
bun run build    # type check and production build
bun run test
```

## Music

See [Music direction](MUSIC.md) for the approved Starry Night arrangement, the listening room and the checks for new scores.

## Loading and navigation checks

- `bun run check:assets` reports packaged bytes by painting and asset type and checks the 400 kB budget for all wall previews.
- `bun run check:loading` checks gallery requests, audio, direct links and both cuts of every painting in Chromium. To test a production build, run `bun run build && bun run preview --port 4173` and use `GAME_URL=http://localhost:4173/ bun run check:loading` in another terminal.
- `bun run check:navigation` exercises Back, Forward, panel controls, painting links and reloads in mobile Chromium.
- In the browser Performance panel, `gallery-ready` marks the first visible gallery previews. `painting-first-frame` measures loading through the first frame. `painting-assets`, `regions-decode` and `graphics-warm-up` show where time goes. They can overlap.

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

## Environment artwork

Read [One scene across screen sizes](ART_DIRECTION.md#one-scene-across-screen-sizes) and check the [painting roadmap](PAINT_ROADMAP.md). [The Cypress and the Wind](briefs/starry-night.md) is the human-reviewed implementation. The game and study use the same thirteen files under `public/paintings/starry-night/scene/`. [The First Visitor](briefs/great-wave.md), [The Room of Light](briefs/girl-with-a-pearl-earring.md), [The Loggia of Two Horizons](briefs/mona-lisa.md), [The Hanging Meadow](briefs/the-kiss.md), [The Last Vintage](briefs/autumn.md), [A Ribbon in the Leaves](briefs/the-swing.md), [The Sleeping Hill](briefs/large-blue-horses.md), [The Last Mooring](briefs/fighting-temeraire.md) and [The First Star](briefs/red-balloon.md) follow the same method. The historical scenery generators for these paintings only write reference material.

## Content pipeline

The generated files are in the repository. To build them again (Python 3):

```sh
cd tools/pipeline
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python build_painting.py paintings/starry-night.json   # regions, palettes, textures
.venv/bin/python build_painting.py paintings/starry-night.json --gallery   # only the wall preview
.venv/bin/python build_icon.py                                    # icons of the app, the web page and the stores
.venv/bin/python build_audio.py                                  # music, ambience, effects
.venv/bin/python build_wave_audio.py                             # the same for The Great Wave
```

## A new painting

1. Write its brief first: see `ART_DIRECTION.md`.
2. Keep the cut settings in `tools/pipeline/paintings/<name>.json` and the shared environment elements in `public/paintings/<name>/scene/`. Record sources and prompts in the brief and `CREDITS.md`.
3. `src/levels/<name>/`: `card.ts` (title, story), `elements.ts` (`ELEMENT_ORDER`: what each color brings, in order; it imports nothing, so the tests can read it), `level.ts` (light, sounds), `scene.ts` (modules), and `theme.css` if the interface needs other colors.
4. Add it to its art movement in `src/levels/catalog.ts`, or add a movement with its name and dates. The order of the paintings is the order of the swipe, and the first one hangs on the wall.
5. Look at it, then check it:

```sh
bun run pictures <name>                    # phone and wide, start and finished, on one sheet
bun run pictures <name> --set story        # the phone after 0, 2, 6 and 12 colors, then finished
bun run check:painting <name>              # yes or no, with a line per check; --pictures quick|full|none
bun run check:titles                       # every title on five screens in both languages: is the canvas clear of the texts?
```

The first lines of `tests/visual/pictures.ts` list every option. These commands start their own server, find the browser, and take turns with the other sessions of the machine (two browsers at most, locks in `BROWSER_LOCKS`).

`/?painting=<name>` opens a painting directly. `PAINTING=<name> bun tests/visual/references.ts save` keeps pictures of its current look, and `compare` shows what changed since, and fails if anything did. `REFERENCES=<folder>` keeps them in another folder.

See `PLAN.md` for the roadmap, `PROGRESS.md` for decisions and `CREDITS.md` for sources and licenses.
