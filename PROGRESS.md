# Progress

The task list lives in `PLAN.md` (checkboxes under each milestone). Milestones 0 to 6 are built. Now: milestone 7. All ten playable environments are [human reviewed](PAINT_ROADMAP.md) under the shared artwork method. The Android toolkit is ready (`bun run deploy:android`); the frame rate was measured on a Galaxy A34.

## Red Balloon in play

[Paint with A Pocketful of Sky](https://test.moinvaziri.fr/tests/visual/pictures/klee-score/index.html?painting=red-balloon) · [Listening room](https://test.moinvaziri.fr/tests/visual/pictures/klee-music/index.html) · [Score and measurements](tools/studies/klee/README.md)

An original piece in 6/8 carries the wooden bars from the Bach title into the rooftop scene. Cello and flute join across 24 entrances in 18 Cosy or 24 Detailed colors. The studio ambience and the pen stroke stay in place. The former painting recording covers a failed load. The preview has separate saves and a whole-color button. The music is approved. A long session on a physical phone remains to be checked.

## Mona Lisa in play

[Paint with Before She Smiles](https://test.moinvaziri.fr/tests/visual/pictures/loggia-score/index.html?painting=mona-lisa) · [Listening room](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html) · [Score and measurements](tools/studies/loggia/README.md)

After review of *The Other Horizon*, we started over with an original waltz in E flat. A separate piano prelude plays on the title screen. Piano, cello and viola follow the same 23 scene entrances over 18 Cosy or 23 Detailed colors. The stream enters after two colors. The former painting recording covers a failed load. The [first draft](https://test.moinvaziri.fr/tests/visual/pictures/loggia-horizon/index.html) remains available for comparison.

The preview uses isolated saves and a whole-color button. The waltz is approved. Long sessions on a physical phone remain to be checked.

## The Fighting Temeraire in play

[Paint with A Light Astern](https://test.moinvaziri.fr/tests/visual/pictures/turner-score/index.html?painting=fighting-temeraire) · [Compare with Mendelssohn](https://test.moinvaziri.fr/tests/visual/pictures/turner-music/index.html) · [Score and measurements](tools/studies/turner/README.md)

The ship’s bell gives the harp its paired strokes. Cello enters after 6% and horn and flute trade calls after 29%. The balance follows the 24 scene elements across both cuts. The live score continues through the eight bells. Their former A-major chord could clash with a minor passage, so the bells now sound alone over the music. The title and tide remain. The Scottish Adagio covers a failed load.

The preview uses isolated saves and the whole-color shortcut. The arrangement is approved. Long sessions on a physical phone remain to be checked.

## The Large Blue Horses in play

[Paint with Where the Hills Breathe](https://test.moinvaziri.fr/tests/visual/pictures/hill-score/index.html?painting=large-blue-horses) · [Compare with Borodin](https://test.moinvaziri.fr/tests/visual/pictures/hill-music/index.html) · [Score and measurements](tools/studies/hill/README.md)

The piano nocturne for The Sleeping Hill takes its opening rhythm from the seven-second breath of the mountain air. Cello, viola and French horn enter as colors reveal the 24 elements across both cuts. The title and mountain air remain. The Notturno covers a failed load. The listening room fetches the two comparison recordings on selection and retains only the last one in memory. The shared player starts note envelopes from silence to prevent a raw audio sample leaking through at a fractional frame boundary.

The game preview has isolated saves and the whole-color shortcut. The arrangement is approved. Long-session comfort on a physical phone remains to be checked.

## Girl with a Pearl Earring in play

[Paint with A Thread of Light](https://test.moinvaziri.fr/tests/visual/pictures/pearl-score/index.html?painting=girl-with-a-pearl-earring) · [Compare with the two lute recordings](https://test.moinvaziri.fr/tests/visual/pictures/pearl-music/index.html) · [Score and measurements](tools/studies/pearl/README.md)

The approved variations on *Daphne* add bowed cello and chamber organ as the 24 scene elements appear across 18 Cosy or 24 Detailed colors. The title, quiet room and painting fallback remain. An open fifth replaces the major chord in the completion chime so it can play over a minor phrase. The preview has separate saves and a whole-color button. Long-session comfort on a physical phone remains to be checked.

## The Great Wave in play

[Paint with Before the Tea Cools](https://test.moinvaziri.fr/tests/visual/pictures/wave-score/index.html?painting=great-wave) · [Compare the three performances](https://test.moinvaziri.fr/tests/visual/pictures/wave-music/index.html) · [Score and measurements](tools/studies/wave/README.md)

The approved arrangement pairs a plucked koto with cello, viola and flute. Finished colors drive the balance through the 20 scene entrances across both cuts. The score continues through the bow. The existing title, surf, chimes and painting fallback remain. The listening room keeps the former Sakura finale for comparison. The preview has separate saves and a whole-color button. Long-session comfort on a physical phone remains to be checked.

## The Starry Night in play

[Paint with Trio to orchestra](https://test.moinvaziri.fr/tests/visual/pictures/starry-music/index.html?painting=starry-night) · [Compare performances](https://test.moinvaziri.fr/tests/visual/pictures/music/index.html?performance=trio) · [Music direction and checks](MUSIC.md)

The approved arrangement opens with viola, cello and plucked bass at 55%. Both harps, the inner strings and cymbal add harmony. Violins, woodwinds and horns enter after 25%. All seven channels reach 100% on the last color. Playback continues into the finished scene. The mix follows the same 30 entrances as the artwork across 18 Cosy or 30 Detailed colors. Muting preserves the phrase. Reloading restores the mix at the beginning of the piece.

The game and listening room share [one arrangement](src/levels/starry-night/music/arrangement.ts) and [one player](src/levels/starry-night/music/orchestra.ts). The Starry Night loads its own score and 3.05 MB stereo bank. The live scores share a 0.25 MB room response. The piano recording covers a failed load. Title music, ambience, chimes and player saves are unchanged. The six other comparison performances and their controls stay in the study.

Build the isolated game preview with `bun run build --mode music-study --base /tests/visual/pictures/starry-music/`. Serve its index, assets and `audio/music/debussy/` under that base alongside the game server. The double arrow finishes a whole color. For the listening room, run `bun tools/studies/music/build.ts` and open `/tests/visual/pictures/music/index.html`. Run `FULL_RUN=1 bun tests/visual/listening.ts` for the one-minute scene test. Physical phone memory use and listening fatigue over a long session still need review.

## Current art direction

- The user approved [The Cypress and the Wind](briefs/starry-night.md) for The Starry Night and asked for the same [shared artwork method](ART_DIRECTION.md#one-scene-across-screen-sizes) on all other paintings. Treat earlier approvals and studies as design references.
- The release and preview now use thirteen individual WebP files in `public/paintings/starry-night/scene/`. [Placement](src/levels/starry-night/composition.ts) uses the approved 1280 × 720 composition and a single scale relative to the sheet. Camera depth, cropping and positions change the view. The leg lengths and chair, tree and lantern proportions stay fixed. Avoid generating another version of an object for a second layout.
- [Play the preview](https://test.moinvaziri.fr/tests/visual/pictures/cypress/index.html?painting=starry-night) or [compare the study](briefs/two-skies/cypress/index.html). Thirty entrances follow 18 Cosy or 30 Detailed colors. The `cypress-study` build isolates saves and enables the whole-color shortcut. Both cuts reached completion in the browser after resuming from two colors. Normal saves, cuts, music and region IDs are unchanged.

- The user approved [The First Visitor](briefs/great-wave.md). [Play the Great Wave](https://test.moinvaziri.fr/tests/visual/pictures/visitor/index.html?painting=great-wave) using isolated saves and the whole-color shortcut. Its fifteen layers share one scale and the camera backs away on nearly square screens. Both cuts reached completion after reloading in a browser. Physical phone performance remains unmeasured.

- The user approved [The Room of Light](briefs/girl-with-a-pearl-earring.md). [Play Vermeer](https://test.moinvaziri.fr/tests/visual/pictures/oak/index.html?painting=girl-with-a-pearl-earring) with isolated saves and the whole-color shortcut. The eight shared layers replace both the camera obscura and the earlier pilot. Both cuts reached completion after resuming from two colors in the browser. Phone performance remains unmeasured.

- The user approved [The Loggia of Two Horizons](briefs/mona-lisa.md) with its walnut screw lift. [Play Mona Lisa](https://test.moinvaziri.fr/tests/visual/pictures/lift/index.html?painting=mona-lisa) with isolated saves and the whole-color shortcut. Both cuts use ten shared layers. Detailed step 7 reveals the hillside behind the bend. The final arches and reflection arrive together. Both cuts reached completion after resuming from two colors in the browser. Physical phone performance remains unmeasured.

- The user approved [The Hanging Meadow](briefs/the-kiss.md). [Play The Kiss](https://test.moinvaziri.fr/tests/visual/pictures/suspension/index.html?painting=the-kiss) using isolated saves and the whole-color shortcut. Both cuts share eleven images and a gold-chain support. The crescent and lower loop meet at the glass chord. Both cuts reached completion after resuming from two colors in the browser. The scale test covers 81 widths. Physical phone performance remains unmeasured.

- The user approved [The Last Vintage](briefs/autumn.md). [Play Autumn](https://test.moinvaziri.fr/tests/visual/pictures/vintage/index.html?painting=autumn) with isolated saves and the whole-color shortcut. The review, game and release share fourteen WebPs. The vineyard replaces the paired pilot and the harvest giant. Both cuts reached completion after resuming from two finished colors in Chromium. Physical phone performance remains unmeasured.

- The user approved [A Ribbon in the Leaves](briefs/the-swing.md) for [The Swing](https://test.moinvaziri.fr/tests/visual/pictures/garden/index.html?painting=the-swing). Ten shared WebPs carry the seat, ropes and flowering garden. The second color opens the pool and the final one clears the mist. The canopy and flower bed blend into the vista at their outer edges. The title camera uses the same sheet width limit as the game so a long French title stays inside the garden on phones.
- The user approved [The Sleeping Hill](briefs/large-blue-horses.md) for [The Large Blue Horses](https://test.moinvaziri.fr/tests/visual/pictures/hill/index.html?painting=large-blue-horses). Eleven shared WebPs carry the landscape and trestle. The foal and its shadow arrive at the first color. The second uncovers its closed eye.
- Both previews isolate saves and enable the whole-color shortcut. In Chromium, both paintings resumed after two colors and reached completion in Cosy and Detailed. Physical phone performance remains unmeasured.

- The user approved [The Last Mooring](briefs/fighting-temeraire.md) for [The Fighting Temeraire](https://test.moinvaziri.fr/tests/visual/pictures/mooring/index.html?painting=fighting-temeraire). The game and study share eleven images. The tide enters with the first color. The small coil and lantern sit on the landing while the tender leaves a wake. Eight bells accompany the final movement. Both cuts resumed after two colors and reached completion in Chromium. Physical phone performance remains unmeasured.

- The user approved [The First Star](briefs/red-balloon.md) for [Red Balloon](https://test.moinvaziri.fr/tests/visual/pictures/star/index.html?painting=red-balloon). The game and responsive study share ten WebPs. The child and cat sit on the same roof slope. The first length of thread brings a pen sound and the star stays visible after completion. Both cuts resumed after two colors and reached completion in Chromium. Physical phone performance remains unmeasured.

## Reworks

Use the [roadmap](PAINT_ROADMAP.md) for selections and [art direction](ART_DIRECTION_V2.md#ten-individual-directions) for composition and sound. Write a new brief for each rework. Each painting has its own environment and music.

- The [selected easels](briefs/easels/selected.jpg) belong in the original composition. Autumn uses the front-facing Old Vine with both feet at equal depth on the tabletop.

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
- The camera never moves on to the next region by itself (removed on user request). Tapping the selected color again brings the nearest matching region into view. Neither that tap nor waiting adds a sparkle or pulse to the target. It does not pull back when a color is finished either (play test feedback): the scene changes without interrupting the player. A round trip (out to the star, then back to the same spot) was play tested too: nice the first times, annoying once repeated. Do not bring it back.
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
- Settings (sound, language, number size, reduced motion) open from a button at the top right of every screen, also while painting (user request). There is no separate sound button. Reduced motion follows the device until the player chooses. It only stops the scene from moving with the gyroscope; every animation stays (user decision). Everything that moves by itself reads the scene clock (`sceneTime` in `src/scene/stage.ts`), which the visual tests stop: new scene modules must use it.
- Selected regions always use dark ink stripes and outlines, with a paper halo behind their numbers. All numbers use the darker ink from the former colorblind setting. Paint color appears as the region fills.
- Number sizes are Normal and Large only (user request). A device that had saved the old third size goes back to Normal.
- Developer mode (settings panel) adds a button that paints the whole selected color, with the normal reward. It plays on the real save: "Start over" clears it. It also shows a counter: frames per second, slowest frame of the last half second, and the resolution left by `AdaptiveResolution`, which lowers it when frames are slow. Read both: a good frame rate at a low resolution means the phone struggled.
- Earlier environments, measured on a Galaxy A34 before the Cypress redesign: 60 fps at ×2.00 from the title to the finale, in both paintings. The whole Starry Night takes about 10 of the 16.7 ms of a frame. The stutters were never the scene itself, but (1) pictures and shaders sent to the graphics card when an element first appeared, (2) the paint pots, whose shadows the browser painted again on every frame of their animations, and (3) the music, unpacked while the camera moved.
- `AdaptiveResolution` counts slow frames instead of averaging them, so one hiccup no longer lowers the sharpness, and it tries a sharper picture again after a calm moment.
- A level builds its scene from modules (`src/scene/modules/`, contract in `src/scene/sceneModule.ts`). Modules expose elements: an `Entrance` (from absent to in place) and the point the reward flies to. The stage knows nothing about stars or easels.
- `bun tests/visual/references.ts save|compare` compares a painting with earlier pictures, pixel by pixel. Run it around every change to a shared module.
- The game opens on a wall of art movements (user request), never directly on a painting. `src/core/exhibition.ts` knows where the player is: the wall, or a painting of a movement. `Game` only knows one painting.
- On the web, Back closes the open panel, leaves the canvas for its title, then returns to the wall. Swipes replace the title in history. At the wall the browser can leave the site. Direct painting links get their parent menus once. Native Android keeps its own Back gesture and minimizes at the wall.
- Only one painting is alive at a time. Changing it no longer reloads the page, which would break a swipe: each visit has a new canvas, and `Game.dispose` gives the graphics context, the music and the listeners of the old one back. Anything new that listens to the window must use its signal. The painting stays alive, but stops drawing, while the player is at the wall, so coming back to it is instant.
- A scene starts to load when its page has come to rest, not during the swipe. Until then, the page shows the finished painting exactly where the canvas will be (`src/scene/titleView.ts`), and it dissolves into the canvas.
- A movement opens on the painting opened last if it belongs to it, then on the first unfinished one. Its frame on the wall always shows its first painting. A painting counts as finished once, in either mood.
- The frame becomes gilded when every painting of the movement is finished: adding a painting to a movement gives it back its wooden frame. Only the material of the frame changes: carved ornaments and a glow were tried, and were too much (user feedback).
- The wall is green, like the rooms of old museums: it belongs to no painting, and makes gold and blue stand out. It has one column up to three movements, then two on phones and three on wide screens. Paintings are never cropped.
- Arrows are hidden when there is nothing on their side. Paintings do not go round in a circle.
- Each painting keeps its own saves, per cut. The mood, language and comfort settings are shared.
- The wall needs only the light `card.ts` of each painting. The rest of a level is downloaded when it is chosen.
- The Great Wave has no kites and no cranes, and its only birds are plovers that fly far away over the bay: birds that came out of the painting looked strange, and still cranes next to flying birds too (user feedback). Nothing passes in front of the sheet.
- The title measures the room between its texts. Check all titles with `bun run check:titles`.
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
