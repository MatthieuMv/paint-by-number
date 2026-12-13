# Progress

The task list lives in `PLAN.md` (checkboxes under each milestone). Milestones 0 to 5 are built. Next: milestone 6.

## Decisions

- bun replaces npm and Node.js everywhere (user request). Dev server on port 3000.
- Caddy already proxies `https://test.moinvaziri.fr` to port 3000, so that host is used for phone tests.
- A painted region first shows its flat palette color, then dries into the real brush strokes of the painting.
- The scene wakes up with progress: each finished color lights one star, then windows and fireflies follow.
- The camera never moves on to the next region by itself (removed on user request). Tapping the selected color again shows one. When a color is finished, the camera pulls back to show its star.
- Press and hold, then drag, paints every matching region under the finger.
- The scenery is painted by code (`tools/pipeline/build_starry_scene.py`) instead of being cut out of the painting.
- The region map is decoded by our own small PNG reader: browsers may alter pixel values, which would change region numbers.
- Glow is drawn with sprites. No bloom pass, to save frame time on phones.
- Painting a region plays only a quiet, smooth brush stroke at constant volume (6 variants), no note: the player hears it thousands of times (user request).

## Known issues

- Frame rate, gyroscope and vibration have not been checked on a real phone, only in a headless browser.
- The sound was checked by measurement (levels, pitch, crossfades), not by ear.
- iOS asks for motion permission on the first tap. Refusing it only disables the tilt effect.
