# Project: Allegory — a 2.5D paint-by-number game

## Vision

A paint-by-number game where the player colors famous public-domain paintings
inside a pseudo-3D diorama that recreates the atmosphere that may have inspired
the painter (e.g. painting "The Starry Night" on an easel under a swirling,
star-filled night sky, with music of the same era).

**Pillars, in priority order:**

1. **Accessible first:** playable in under 10 seconds, no failure state, no timer, huge tap targets, one-thumb play.
2. **Immersion second:** layered parallax environment, particles, era-matched music, ambient sound.
3. **Juice everywhere:** every tap gives animation, sound and haptic feedback.

## Tech stack

- **Language:** TypeScript (strict mode)
- **Build/dev server:** Vite
- **Rendering:** Three.js (perspective camera, layered planes for 2.5D, custom shaders for paint fills)
- **Animation:** GSAP
- **Audio:** Howler.js and Web Audio for live scores
- **Native wrapper:** Capacitor 8 (Android + iOS), with the Haptics plugin
- **Content pipeline:** Python 3 (numpy, scikit-learn, opencv-python, Pillow), run offline
- **Runtime and package manager:** bun (replaces Node.js and npm)

## VPS workflow rules (for Claude)

- Run the dev server with `bun run dev` (port 3000, all interfaces) inside a dedicated `tmux` session named `devserver`, and keep it running.
- Caddy reverse-proxies the dev server over HTTPS so the game can be tested on a phone (needed for audio unlock, fullscreen and gyroscope).
- After every change: run `bun run build` (type check included) and `bun test`. Fix all errors before moving on.
- Commit to git after every working step, with a clear message. Never leave the main branch broken.
- Keep `PROGRESS.md` up to date: what was done, what is next, known issues.
- When a decision is ambiguous, choose the simplest option, write it in `PROGRESS.md` under "Decisions", and continue.

## Coding conventions

- Use descriptive names everywhere. Never use short abbreviations: write `index`, not `i`; `event`, not `e`; `element`, not `el`; `context`, not `ctx`.
- Keep files small and focused: one responsibility per module.
- Respect the existing code style. When editing a file, match how it is already written.
- No magic numbers: put tuning values in `src/config/`.
- Comment the "why", not the "what".

## Project structure

```
/
├── PLAN.md
├── PROGRESS.md
├── index.html
├── src/
│   ├── main.ts
│   ├── config/            # tuning values (timings, colors, camera, audio levels)
│   ├── core/              # game loop, state machine, input, save system
│   ├── scene/             # Three.js scene, camera rig, parallax layers, particles
│   ├── painting/          # region map, fill shader, number labels, zoom/pan
│   ├── juice/             # tweens, screen effects, haptics wrappers
│   ├── audio/             # music manager (crossfades), sound effect manager
│   ├── ui/                # palette bar, title screen, settings (minimal)
│   └── levels/            # one folder per painting: metadata + environment setup
├── public/
│   └── paintings/<painting-id>/   # generated region data, textures, layers, audio
└── tools/
    └── pipeline/          # Python scripts that turn a painting into game data
```

## Environment production

Use [One scene across screen sizes](ART_DIRECTION.md#one-scene-across-screen-sizes) for new paintings and the nine environments marked `to rework` in [the roadmap](PAINT_ROADMAP.md). The [Cypress level](briefs/starry-night.md) sets the reference. Keep one asset per element, one scale relative to the playable canvas and the same progression in every layout.

## Content pipeline (tools/pipeline)

Input: a high-resolution public-domain image. Output, per painting:

- `regions.png`: every pixel encodes a region identifier
- `regions.json`: for each region, its palette color index, label position, area and bounding box
- `palette.json`: the reduced color palette (12–30 colors, tuned per painting and per cut)
- `gallery.webp` is the small picture in the frame on the wall.
- `thumbnail.webp` is the larger cover for title screens and transitions.

Steps: downscale → k-means color reduction → connected regions → merge regions
below a minimum area → compute label position (pole of inaccessibility) → export.
The `cuts` of the settings file of each painting hold the number of colors, the smallest region and the amount of detail. Each cut gets its own folder.

## Milestones

### Milestone 0 — Setup

- Initialize the Vite + TypeScript project, install the dependencies, set up git.
- Set up the dev server in tmux and the Caddy HTTPS proxy.
- Done when: a spinning Three.js cube is visible on a phone over HTTPS.

Subtasks:

- [x] Vite + TypeScript (strict) project, dependencies installed with bun
- [x] Dev server on port 3000 in the `devserver` tmux session, behind the existing Caddy HTTPS proxy
- [x] Spinning Three.js cube

### Milestone 1 — Content pipeline

- Write the Python pipeline and run it on "The Starry Night" (Van Gogh, 1889). Use a public-domain reproduction from Wikimedia Commons.
- Done when: the generated files are in `public/paintings/starry-night/` and a debug page shows the regions with their numbers.

Subtasks:

- [x] Python environment and source image (public domain, Wikimedia Commons)
- [x] Color reduction, connected regions, small-region merge, smooth borders
- [x] Label positions (pole of inaccessibility), `regions.png`, `regions.json`, `palette.json`, `thumbnail.webp`
- [x] Painting texture and flow map for the completion animation
- [x] Debug page showing the regions with their numbers

### Milestone 2 — Core painting loop (no polish)

- Show the painting as a canvas of numbered, uncolored regions.
- Palette bar at the bottom; no color is selected on a new painting, and the bar rests on the first one.
- Tap a region with the right color → it fills. Wrong color → gentle shake, no penalty.
- Pinch to zoom, drag to pan, auto-zoom on tiny regions.
- Save progress locally and resume.
- Done when: the whole painting can be completed on a phone.

Subtasks:

- [x] Load the painting data (region map, palette, textures)
- [x] Game state: fill, wrong color, automatic color choice, unit tests
- [x] Painting shader: canvas, outlines, highlighted regions, number labels
- [x] Palette bar
- [x] Input: tap with tolerance, pinch, wheel, drag, auto-zoom on tiny regions
- [x] Save and resume

### Milestone 3 — Juice pass

- Fill animation: a brush-stroke or ripple reveal shader, starting from the tap point.
- Fill sound with slight random pitch variation, plus a light haptic on native builds.
- Palette color finished → celebratory pop and sparkle.
- Painting finished → camera pushes in, the painting "comes alive" (subtle animated shader), and the music swells.
- Done when: every interaction has visual, sound and haptic feedback.

Subtasks:

- [x] Brush reveal shader from the tap point, paint droplets
- [x] Sound effects rendered from code, with soft brush strokes for painting
- [x] Haptics wrapper
- [x] Color finished: glint, sparkles, swatch pop
- [x] Painting finished: camera move, painting comes alive, plaque

### Milestone 4 — 2.5D atmosphere

- The painting sits on an easel inside a scene made of 4–6 depth layers (sky, far hills, village, cypress, foreground grass).
- Slow idle camera drift, plus parallax from the gyroscope (with a touch-drag fallback).
- Particles: twinkling stars and fireflies. Optional light fog and bloom.
- Ambient sound bed (night wind) under the music.
- Done when: the scene feels alive on a mid-range Android phone at a stable 60 fps.

Subtasks:

- [x] Depth layers painted with a stroke renderer (sky, hills, village, cypress, grass)
- [x] Easel and canvas
- [x] Camera rig: idle drift, gyroscope, touch-drag and mouse parallax
- [x] Stars, fireflies, fog and glow
- [x] Ambient bed: wind
- [x] Adaptive resolution to hold the frame rate
- [x] Check the gyroscope on a real Android phone (tested by the user)
- [x] Check 60 fps on a real mid-range Android phone (Galaxy A34, `bun run profile:android`)

### Milestone 5 — Music

- Follow [Music direction](MUSIC.md). The Starry Night uses Trio to orchestra, based on Debussy’s orchestration of Satie’s *Gymnopédie No. 1* (1888).
- Use only public-domain or CC0 recordings (e.g. Musopen), or render from public-domain scores. Record the source and license of every track in `CREDITS.md`.
- Keep the score playing through completion when the same performance serves both moods. Crossfade between separate tracks.

Subtasks:

- [x] Gymnopédie recordings (public domain / CC0), encoded and leveled
- [x] Trio to orchestra follows completed colors and reaches full balance at completion in both cuts
- [x] Music manager: seamless loops and crossfades (menu, painting, completion)
- [x] `CREDITS.md`

### Play test feedback

- [x] No automatic zoom out when a color is finished; the scene still wakes up with each color
- [x] Moods: "Cosy" (405 regions, 18 colors) and "Detailed" (1410 regions, 30 colors), chosen freely on the title screen, each with its own progress. The word "difficulty" never appears in the interface
- [x] French and English, chosen on the title screen
- [x] No crickets in the night ambience: too high and repetitive
- [x] Finishing a color selects the next one in the palette (the closest one before when there is none after)
- [x] Developer mode in the settings: a button beside the settings button paints the whole selected color, to preview how the scene builds up, and a counter shows the frame rate

### Milestone 6 — Accessibility

A settings panel, one tap away on every screen. Finding a region needs no hint button: tapping the selected color again shows the next one.

Subtasks:

- [x] Settings panel, in French and English, saved on the device, with an effect that shows at once
- [x] Colorblind mode: the regions to paint stand out by pattern and contrast, never by color alone
- [x] Adjustable number size: Normal and Large
- [x] Reduced motion: the scene no longer moves with the phone, and all animations stay. Follows the device until the player chooses
- [x] Check all settings in Cosy and Detailed, on phone and wide screens

Done when: the game can be played without telling colors apart, without reading small numbers, and without a scene that moves with the phone.

### Milestone 7 — Art direction and scene toolkit

Goal: every painting feels designed by an artist, never generated from a template.
The craft is shared, the art direction is made by hand for each painting.

Design rules:

- Each painting has one signature "wake up" idea that belongs to it alone (The Starry Night: an empty field at night fills with Van Gogh's world; The Great Wave: people from other prints come to look at your sheet).
- Composition, light, palette, motion and music are chosen for the painting, not inherited from the last one.
- Rewards never move the camera or interrupt painting.
- A few excellent paintings are better than a large catalog.

Subtasks:

- [x] Write `ART_DIRECTION.md`: the rules above, a one-page brief template (mood, time of day, depth layers, signature idea, what moves, music, what to avoid) and the review checklist
- [ ] Review checklist, for every painting before it ships: recognizable without its title, signature idea clear, looks right on phone and wide screens, holds the frame rate, play tested in Cosy and Detailed
- [x] Write the brief of The Starry Night as the reference example
- [x] Write the brief of the second painting, Hokusai's "The Great Wave", before the refactor, so the toolkit is shaped by two paintings
- [x] Take reference screenshots of The Starry Night before the refactor
- [x] Turn stars, sky, mist, fireflies and lit windows into optional scene modules that each level picks from
- [x] Let each level define what finishing a color awakens
- [x] One finished scene per painting, the same for both cuts, split into at least as many distinct elements as the largest palette, and shared out between the colors
- [x] Split the scenery script into shared brush tools and one composition script per painting
- [x] Check against the references that The Starry Night looks and plays the same after the refactor
- [x] Load, unload and switch paintings, each with its own saves
- [x] Build "The Great Wave", from its brief to a finished level
- [x] A simple gallery of paintings, each with a short story card about the artwork and its era, in French and English

Done when: both paintings can be chosen in the gallery and share the same toolkit, but nobody would guess it by looking at them.

### Main menu

The player chooses an art movement first, then a painting. It has to feel like a visit to a museum.

- [x] Wall of art movements, the first screen: a framed painting, the name, the dates, and the number of finished paintings. A finished movement gets a gilded frame
- [x] A movement opens on the title screen of one of its paintings. Swipe, soft arrows or arrow keys lead to the others
- [x] Paintings change without reloading the page, and the memory of the previous one is freed
- [x] Back button at the top left, settings at the top right of every screen. Sound and language are in the settings
- [x] The back gesture of Android goes one step back instead of closing the app
- [ ] Check the swipe, the back gesture and the frame rate on the real phones
- [ ] More paintings: a movement with a single one has nothing to swipe to

### Milestone 8 — Native builds

- Add Capacitor Android and iOS projects, and a fixed orientation.
- Android builds on the VPS; iOS builds through a cloud macOS CI.
- Done when: an Android test build installs and runs on a real device.

Subtasks:

- [x] Capacitor Android project
- [x] Android builds on the VPS, installed on every paired phone with one command (`bun run deploy:android --all`)
- [x] Android test build installed and running on real phones (OnePlus 15R, Galaxy A34)
- [ ] Fixed orientation (the app still turns with the phone)
- [ ] Capacitor iOS project
- [ ] iOS builds through a cloud macOS CI

### Milestone 9 — Polish

Goal: the game has its own name and face, on the phone and in the stores.

- The name came first: the icon, the splash screen and the store images all depend on it. It is "Allegory" in English and "Allégorie" in French. The stores use the same names, without "paint by number".
- Store images and videos show the real game, and follow `ART_DIRECTION.md` and the legal rules below.

Subtasks:

- [x] Commercial name, chosen by the user
- [ ] Check the name against the stores, trademarks and domain names
- [x] Use the name in the app, on the title screen and on the web page
- [x] Store names, chosen by the user: "Allegory" in English, "Allégorie" in French
- [x] Store descriptions, in French and English (see "Store texts" below)
- [x] App id, chosen by the user: `com.allegory.paintbynumber`. It cannot change once published
- [x] App icon, chosen by the user among twelve: the Girl with a Pearl Earring on a background left to paint. Android adaptive and themed versions, web page, and the large ones for the stores in `store/icon`
- [ ] Put `store/icon/app-store-1024.png` in the iOS project once it exists
- [ ] Splash screen that leads into the title screen without a jump (replaces the default one of Capacitor)
- [ ] Store images: screenshots of both paintings with short captions, in French and English, and the Google Play feature graphic
- [ ] Motion design: a short trailer where a color is finished and the scene comes alive, with music from `CREDITS.md`, in the formats of Google Play and the App Store

Done when: the app is recognizable on a home screen, and every image and video the two stores ask for is ready to upload.

### Store texts

Chosen by the user. Google Play accepts 80 characters for the short description. They promise no ads: adding some would mean changing them.

**English: Allegory**

Short description:

> Paint by number: color famous paintings and bring their world to life.

Full description:

> Allegory is a relaxing paint by number coloring game for art lovers. Color after color, bring each painting and its world to life.
>
> No ads, no timer, no score: only the pleasure of painting.

**French: Allégorie**

Short description:

> Peinture par numéros : peignez des chefs-d’œuvre et donnez vie à leur univers.

Full description:

> Allégorie est un jeu de coloriage par numéros relaxant, pour les amoureux de l’art. Couleur après couleur, donnez vie à chaque tableau et à l’univers qu’il dépeint.
>
> Sans publicité, sans limite de temps, sans score : seulement le plaisir de peindre.

## Legal rules (must follow)

- Only use paintings that are free of rights in Europe: 70 years after the death of the painter. `PAINT_ROADMAP.md` lists them, and the countries where some must be disabled. A painting marked `license to verify` is not started.
- Use images from Wikimedia Commons or museum open-access programs (Rijksmuseum, The Met, Art Institute of Chicago).
- A public-domain composition does not make its recording public domain. Every audio file needs a documented public-domain or CC0 source.
- Keep `CREDITS.md` up to date with the source and license of every asset.

## Performance budget

- 60 fps on a mid-range Android phone (Galaxy A34, at pixel ratio 2), also while a color is finished. Measure with `bun run profile:android`.
- Nothing is prepared in the middle of a reward: pictures and shaders reach the graphics card while loading (`src/scene/graphicsWarmUp.ts`).
- Interface animations only move, scale or fade an element that has its own layer. Never animate something that the browser has to paint again, such as a shadow, a blur or a line being drawn, unless it is small and alone on its layer.
- First paint within 3 seconds on 4G.
- Textures at most 2048×2048; compress them (KTX2/Basis) when needed.
- Lazy-load each painting's assets and music.
