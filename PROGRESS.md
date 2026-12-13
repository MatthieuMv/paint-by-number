# Progress

The task list lives in `PLAN.md` (checkboxes under each milestone). Milestones 0 to 6 are built. Now: milestone 7. The check on a real Android phone waits for the toolkit the user is preparing.

## Decisions

- bun replaces npm and Node.js everywhere (user request). Dev server on port 3000.
- Caddy already proxies `https://test.moinvaziri.fr` to port 3000, so that host is used for phone tests.
- A painted region first shows its flat palette color, then dries into the real brush strokes of the painting.
- The scene wakes up with progress: each finished color lights one star, then windows and fireflies follow.
- The camera never moves on to the next region by itself (removed on user request). Tapping the selected color again shows one. It does not pull back when a color is finished either (play test feedback): the star lights up without interrupting the player. A round trip (out to the star, then back to the same spot) was play tested too: nice the first times, annoying once repeated. Do not bring it back.
- Press and hold, then drag, paints every matching region under the finger.
- The scenery is painted by code (`tools/pipeline/scenes/starry_night.py`) instead of being cut out of the painting.
- The region map is decoded by our own small PNG reader: browsers may alter pixel values, which would change region numbers.
- Glow is drawn with sprites. No bloom pass, to save frame time on phones.
- Painting a region plays only a quiet, smooth brush stroke at constant volume (6 variants), no note: the player hears it thousands of times (user request).
- A painting comes in two cuts, "cosy" and "detailed". Players see them as moods, never as difficulties, and nothing is locked. Progress is saved per cut; the cosy map is unchanged, so older saves still work.
- The detailed cut splits the most varied colors into shades and keeps smaller shapes. Outlines get fainter when regions are tiny on screen, or the whole canvas would look like a net.
- The interface speaks English and French. It starts in the language of the device until the player chooses. Interface texts are in `src/i18n/texts.ts`, texts about a painting in its level.
- Tapping a tiny tile of another color zooms in. Keep it: it makes one-handed play possible (user decision).
- Finishing a color selects the next number, not the most useful color: the player expects to go through the palette in order.
- The night ambience is only wind. Crickets were removed: too high and repetitive.
- Comfort settings (colorblind mode, number size, reduced motion) open from the title screen. Reduced motion follows the device until the player chooses. Everything that moves by itself reads the scene clock (`sceneTime` in `src/scene/stage.ts`), which stands still in that mode: new scene modules must use it.
- A level builds its scene from modules (`src/scene/modules/`, contract in `src/scene/sceneModule.ts`) and has one awakening: what a finished color wakes up. The stage knows nothing about stars or easels.
- `bun tests/visual/references.ts save|compare` compares a painting with earlier pictures, pixel by pixel. Run it around every change to a shared module.

## Known issues


- Frame rate, gyroscope and vibration have not been checked on a real phone, only in a headless browser.
- The sound was checked by measurement (levels, pitch, crossfades), not by ear.
- The French closing quote (letter 638 to Theo) was not checked word for word against the published transcription.
- iOS asks for motion permission on the first tap. Refusing it only disables the tilt effect.
