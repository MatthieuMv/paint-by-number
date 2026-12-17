# Progress

The task list lives in `PLAN.md` (checkboxes under each milestone). Milestones 0 to 6 are built. Now: milestone 7. One of the ten playable environments is human reviewed under the shared artwork method. The other nine are marked `to rework` in [the roadmap](PAINT_ROADMAP.md). The Android toolkit is ready (`bun run deploy:android`); the frame rate was measured on a Galaxy A34.

## The Starry Night in play

[Paint with Evolving Debussy](https://test.moinvaziri.fr/tests/visual/pictures/starry-music/index.html?painting=starry-night). The `music-study` preview isolates progress and settings. The double arrow finishes one whole color for a quick listen. Build it with `bun run build --mode music-study --base /tests/visual/pictures/starry-music/`. Serve its index, assets and `audio/music/debussy/` under that base alongside the normal game server.

The music follows the same 30 scene entrances as the artwork. Both cuts use the count of whole colors finished, including on restore. The progress ring still counts individual regions. The last color brings in the full orchestra and raises its level without starting a new piece. A sound toggle or a return from the title keeps the phrase in memory. Reloading starts from the opening with the saved orchestration.

The game and listening room use [one orchestral player](src/levels/starry-night/music/orchestra.ts). Only The Starry Night requests its event data, 3.05 MB stereo bank and 0.25 MB room response. Web Audio shares Howler’s output and clock. The old piano recording backs up the orchestra if decoding fails. The title, night wind, chimes, painting files and normal save format are unchanged. Run `bun tests/visual/starryMusic.ts` against the local development build to check painting, mute, resume and completion in both cuts.

## Starry Night listening room

Run `bun tools/studies/music/build.ts` and open `/tests/visual/pictures/music/index.html` on the dev server. Rebuild the study after editing. Run `bun tests/visual/listening.ts` to check the UI and audio in Chromium. Set `FULL_RUN=1` for the one-minute scene test.

The study compares the existing recording, five live Web Audio performances and [a rendering of Debussy’s orchestration](https://test.moinvaziri.fr/tests/visual/pictures/music/index.html?performance=debussy) of Gymnopédie No. 1. All seven follow the same 179-second clock for comparison. The original Evolving ensemble experiment varies the score on repeat. Evolving Debussy changes its mix only with painting progress. Painting progress follows the 30 scene entrances and controls eight musical stages. Auto-paint advances from the current percentage at the chosen rate. Reset the painting for a full run. The separate session timeline lets a listener hold a stage while moving through the score.

Debussy’s 78 bars have two distinct endings. The orchestration stays fixed as the painting changes. Six shortcuts play passages within the current traversal. The guide offers a 15-part MIDI download. See [the transcription and rendering notes](tools/studies/music/debussy/README.md) to regenerate the files.

The upper violins sounded too aggressive in the first listening review. The revised render softens their bow attacks and reduces brightness and level progressively above G4. The viola, cello and bass keep their original sound and gain. Compare “Violins in octaves” with “Oboe over divided strings” to check the balance.

[Evolving Debussy](https://test.moinvaziri.fr/tests/visual/pictures/music/index.html?performance=adaptive) starts at 0% with a new viola and cello duet over harp and plucked bass. The slider changes the balance continuously. The same section levels apply on every pass until painting progress changes. The original orchestration returns at 100%. In the listening room, each of the six sliders can hold a section at a fixed level as the painting progresses, even the String duo at 100%. Speakers mute individual sections. Hear default temporarily bypasses all edits. The arrow beside a section restores its automatic level, and Reset mix restores all six. Reloading clears the edits. The game always uses the default mix. The guide jumps to the same passages as the fixed Debussy version.

[Layered Debussy](https://test.moinvaziri.fr/tests/visual/pictures/music/index.html?performance=layered) is a listening room experiment. The first mix peaked too early in listening tests. Foundation now holds at 55% throughout. Harp figures, cymbal and horns build across the whole painting. Winds and soft violins join after 25%, with more weight on winds. Both upper layers reach full level at completion. Measuring the whole piece at fixed progress before master volume, the rise from 75% to 100% went from 0.7 to 2.1 LU. Both performances share the same notes, samples and reverb. Switching between them preserves the sounding notes and each mixer's edits. [Compare the return of the theme at 94%](https://test.moinvaziri.fr/tests/visual/pictures/music/index.html?performance=layered&bar=52&progress=94) to hear how their endings differ.

[Trio to orchestra](https://test.moinvaziri.fr/tests/visual/pictures/music/index.html?performance=trio) gives the 74 plucked bass notes their own channel so that the added viola and cello can open with bass alone. This foundation starts at 55% and grows slowly at first. The harps, inner strings and cymbal follow the Enrichment curve. The horns join the upper melody after 25%. Every channel reaches 100% at completion. The other versions still route bass with chords. [Hear the full mix at bar 52](https://test.moinvaziri.fr/tests/visual/pictures/music/index.html?performance=trio&bar=52&progress=100) and switch to Layered Debussy for comparison.

Only the study loads the original sample banks (2.58 MB combined) and the pre-rendered stereo orchestral mix (4.30 MB). On first play it decodes the shared samples and recordings for all seven choices to allow immediate switching. Memory on a physical phone, the musical balance and fatigue over a long session still need listening tests. The listening room itself never writes a player save.

## Current art direction

- The user approved [The Cypress and the Wind](briefs/starry-night.md) for The Starry Night and asked for the same [shared artwork method](ART_DIRECTION.md#one-scene-across-screen-sizes) on all other paintings. Treat earlier approvals and studies as design references. The other nine remain playable while they await rework. The user already chose The First Visitor for The Great Wave.
- The release and preview now use thirteen individual WebP files in `public/paintings/starry-night/scene/`. [Placement](src/levels/starry-night/composition.ts) uses the approved 1280 × 720 composition and a single scale relative to the sheet. Camera depth, cropping and positions change the view. The leg lengths and chair, tree and lantern proportions stay fixed. Avoid generating another version of an object for a second layout.
- [Play the preview](https://test.moinvaziri.fr/tests/visual/pictures/cypress/index.html?painting=starry-night) or [compare the study](briefs/two-skies/cypress/index.html). Thirty entrances follow 18 Cosy or 30 Detailed colors. The `cypress-study` build isolates saves and enables the whole-color shortcut. Both cuts reached completion in the browser after resuming from two colors. Normal saves, cuts, music and region IDs are unchanged.

## Reworks

Use the [roadmap](PAINT_ROADMAP.md) for selections and [art direction](ART_DIRECTION_V2.md#ten-individual-directions) for composition and sound. Write a new brief for each rework. Each painting has its own environment and music.

- [The First Visitor](briefs/two-skies/visitor/README.md) awaits motion review.
- The user approved the mobile revision of The Room of Light and the motion studies for The Hanging Meadow and The Loggia of Two Horizons. Keep the brighter pearls and the more even pacing in the Loggia.
- The [selected easels](briefs/easels/selected.jpg) belong in the original composition. The Last Vintage pilot already includes the revised Old Vine with both feet at equal depth on the tabletop.
- The `room-study`, `loggia-study`, `meadow-study` and `vintage-study` previews isolate saves and enable the whole-color shortcut. Release builds keep the existing scenes until their replacements are ready.

## Earlier decisions

- The gallery uses 480 px previews and fetches them as frames come into view. The 920 px covers still open each painting. Three.js, gameplay, region decoding and painting assets start together on selection. A muted player can browse without loading the music or ambience.
- Both cuts use lossless RGB PNGs with the Up filter. All 20 maps decode to the previous bytes, keeping region IDs, borders and existing saves intact. Larger savings from WebP would need another decoder to guarantee exact channel values. Artwork, scene textures and sound recordings keep their original quality.

- The game is called "Allegory" in English and "Allégorie" in French (user decision), in the game and in the stores. "Paint by number" is not part of the name. The app id is `com.allegory.paintbynumber`. The keys of the saves and a few names in the code keep the working title, "Painted Atmospheres": renaming the keys would lose the progress of the players.
- The icon is Vermeer's Girl with a Pearl Earring, fully painted, on a background that is still bare canvas with its numbers (chosen by the user among twelve proposals, "for now"). `tools/pipeline/build_icon.py` builds all its versions. On Android she is a little smaller, so that the numbers stay inside a round icon. The painting is in the game, in the movement Baroque.
- The paintings to add are listed in `PAINT_ROADMAP.md`, with their status (user's list). They only need to be free of rights in Europe; those that are not free in the United States may be disabled there later (user decision).
- bun replaces npm and Node.js everywhere (user request). Dev server on port 3000.
- Caddy already proxies `https://test.moinvaziri.fr` to port 3000, so that host is used for phone tests.
- Android test builds are made on the VPS and installed with adb through Tailscale (`bun run deploy:android`, see `README.md`). Each phone is paired once; its port changes, so the command scans for it. The Capacitor CLI runs with bun, so Node.js is not needed. Capacitor stays on version 8 like the plugins. The app id is `com.allegory.paintbynumber`; it cannot change once published on Google Play.
- A painted region first shows its flat palette color, then dries into the real brush strokes of the painting.
- The scene starts almost empty, and each finished color brings something new into it (play test feedback: one star or one wave per color was repetitive). Both cuts end with the same scene. Its elements are listed in order in `src/levels/<name>/elements.ts` and shared out between the colors by `src/scene/unfolding.ts`, so a smaller palette brings more per color. A unit test checks that no color is left without one.
- No color is selected on a new painting (play test feedback). A tap on the canvas then shows which pot it needs, and the first pot nods when nothing happens.
- The camera never moves on to the next region by itself (removed on user request). Tapping the selected color again shows one. It does not pull back when a color is finished either (play test feedback): the scene changes without interrupting the player. A round trip (out to the star, then back to the same spot) was play tested too: nice the first times, annoying once repeated. Do not bring it back.
- Press and hold, then drag, paints every matching region under the finger.
- The historical field generator (`tools/pipeline/scenes/starry_night.py`) now writes only to `tools/pipeline/source/`. It cannot overwrite the approved game art.
- The region map is decoded by our own small PNG reader: browsers may alter pixel values, which would change region numbers.
- Glow is drawn with sprites. No bloom pass, to save frame time on phones.
- Painting a region plays only a quiet, smooth brush stroke at constant volume (6 variants), no note: the player hears it thousands of times (user request).
- A painting comes in two cuts, "cosy" and "detailed". Players see them as moods, never as difficulties, and nothing is locked. Progress is saved per cut; the cosy map is unchanged, so older saves still work.
- The detailed cut splits the most varied colors into shades and keeps smaller shapes. Outlines get fainter when regions are tiny on screen, or the whole canvas would look like a net.
- The interface speaks English and French. It starts in the language of the device until the player chooses. Interface texts are in `src/i18n/texts.ts`, texts about a painting in its level.
- Tapping a tiny tile of another color zooms in. Keep it: it makes one-handed play possible (user decision).
- Finishing a color selects the next number, not the most useful color: the player expects to go through the palette in order.
- The night ambience is only wind. Crickets were removed: too high and repetitive.
- Settings (sound, language, colorblind mode, number size, reduced motion) open from a button at the top right of every screen, also while painting (user request). There is no separate sound button. Reduced motion follows the device until the player chooses. It only stops the scene from moving with the gyroscope; every animation stays (user decision). Everything that moves by itself reads the scene clock (`sceneTime` in `src/scene/stage.ts`), which the visual tests stop: new scene modules must use it.
- Number sizes are Normal and Large only (user request). A device that had saved the old third size goes back to Normal.
- Developer mode (settings panel) adds a button that paints the whole selected color, with the normal reward. It plays on the real save: "Start over" clears it. It also shows a counter: frames per second, slowest frame of the last half second, and the resolution left by `AdaptiveResolution`, which lowers it when frames are slow. Read both: a good frame rate at a low resolution means the phone struggled.
- Earlier environments, measured on a Galaxy A34 before the Cypress redesign: 60 fps at ×2.00 from the title to the finale, in both paintings. The whole Starry Night takes about 10 of the 16.7 ms of a frame. The stutters were never the scene itself, but (1) pictures and shaders sent to the graphics card when an element first appeared, (2) the paint pots, whose shadows the browser painted again on every frame of their animations, and (3) the music, unpacked while the camera moved.
- `AdaptiveResolution` counts slow frames instead of averaging them, so one hiccup no longer lowers the sharpness, and it tries a sharper picture again after a calm moment.
- A level builds its scene from modules (`src/scene/modules/`, contract in `src/scene/sceneModule.ts`). Modules expose elements: an `Entrance` (from absent to in place) and the point the reward flies to. The stage knows nothing about stars or easels.
- `bun tests/visual/references.ts save|compare` compares a painting with earlier pictures, pixel by pixel. Run it around every change to a shared module.
- The game opens on a wall of art movements (user request), never directly on a painting. `src/core/exhibition.ts` knows where the player is: the wall, or a painting of a movement. `Game` only knows one painting.
- Only one painting is alive at a time. Changing it no longer reloads the page, which would break a swipe: each visit has a new canvas, and `Game.dispose` gives the graphics context, the music and the listeners of the old one back. Anything new that listens to the window must use its signal. The painting stays alive, but stops drawing, while the player is at the wall, so coming back to it is instant.
- A scene starts to load when its page has come to rest, not during the swipe. Until then, the page shows the finished painting exactly where the canvas will be (`src/scene/titleView.ts`), and it dissolves into the canvas.
- A movement opens on the painting opened last if it belongs to it, then on the first unfinished one. Its frame on the wall always shows its first painting. A painting counts as finished once, in either mood.
- The frame becomes gilded when every painting of the movement is finished: adding a painting to a movement gives it back its wooden frame. Only the material of the frame changes: carved ornaments and a glow were tried, and were too much (user feedback).
- The wall is green, like the rooms of old museums: it belongs to no painting, and makes gold and blue stand out. It has one column up to three movements, then two on phones and three on wide screens. Paintings are never cropped.
- Arrows are hidden when there is nothing on their side. Paintings do not go round in a circle.
- Each painting keeps its own saves, per cut. The mood, language and comfort settings are shared.
- The wall needs only the light `card.ts` of each painting. The rest of a level is downloaded when it is chosen.
- The Great Wave takes place on the balcony of a tea house, where visitors cut out of Hokusai's other prints come to look at the sheet (chosen by the user among three mockups; it replaced a paper theatre). There is one single great wave, on the sheet, and everything at sea runs to the right like on the print (play test feedback: many small waves in both directions looked odd).
- The Great Wave has no kites and no cranes, and its only birds are plovers that fly far away over the bay: birds that came out of the painting looked strange, and still cranes next to flying birds too (user feedback). Nothing passes in front of the sheet.
- The title measures the room between its texts. Check all titles with `bun run check:titles`.
- Around The Great Wave, places are written for a tall phone and for a wide screen. `src/scene/sheetSurroundings.ts` brings everything closer to the sheet on shorter phones, so each color brings something visible while painting.
- Flat things in the scene are drawn in the order of their depth (`drawInDepthOrder`): sorting by distance fails when the camera turns.
- Region maps accept retouches by hand (`retouches` in the painting settings), for what the eye understands and the colors do not say: the wave and the sky of Hokusai are the same bare paper.
- The koto, the shakuhachi and the surf are synthesized. They were made darker after measuring them: high sounds get tiring.
- The Swing stops the rocking garden when reduced motion is enabled.

## Known issues

- The new Starry Night needs fresh phone timing. Its measured package is 11.5 MB including 6.2 MB of sound, above the 10 MB target. The original Galaxy A34 measurements describe the earlier field.

- Only Post-Impressionism and Symbolism has two paintings, so the swipe and the arrows can be seen only there. They were not tested on a real phone.
- Vibration has not been checked on a real phone. The gyroscope was tested by the user on an Android phone and works.
- The French closing quote (letter 638 to Theo) was not checked word for word against the published transcription.
- iOS asks for motion permission on the first tap. Refusing it only disables the tilt effect.
- Check sound by ear and profile each rework on the Galaxy A34. Use `bun run check:painting <name>` for the current package size and texture estimates.
- Review the Mauritshuis and National Gallery image rights before release. See [sources and licenses](CREDITS.md).
