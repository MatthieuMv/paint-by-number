# Progress

The task list lives in `PLAN.md` (checkboxes under each milestone). Milestones 0 to 6 are built. Now: milestone 7. The Android toolkit is ready (`bun run deploy:android`); the frame rate was measured on a Galaxy A34.

## Decisions

- The game is called "Allegory" in English and "Allégorie" in French (user decision), in the game and in the stores. "Paint by number" is not part of the name. The app id is `com.allegory.paintbynumber`. The keys of the saves and a few names in the code keep the working title, "Painted Atmospheres": renaming the keys would lose the progress of the players.
- The icon is Vermeer's Girl with a Pearl Earring, fully painted, on a background that is still bare canvas with its numbers (chosen by the user among twelve proposals, "for now"). `tools/pipeline/build_icon.py` builds all its versions. On Android she is a little smaller, so that the numbers stay inside a round icon. The painting is not in the game yet: add it before the release, or the icon promises something players cannot find.
- The paintings to add are listed in `PAINT_ROADMAP.md`, with their status (user's list). They only need to be free of rights in Europe; those that are not free in the United States may be disabled there later (user decision).
- Quality over quantity: every painting has its own music and its own environment, shared with no other (user decision). AI agents build them in small runs, see `NIGHT_RUN.md`.
- bun replaces npm and Node.js everywhere (user request). Dev server on port 3000.
- Caddy already proxies `https://test.moinvaziri.fr` to port 3000, so that host is used for phone tests.
- Android test builds are made on the VPS and installed with adb through Tailscale (`bun run deploy:android`, see `README.md`). Each phone is paired once; its port changes, so the command scans for it. The Capacitor CLI runs with bun, so Node.js is not needed. Capacitor stays on version 8 like the plugins. The app id is `com.allegory.paintbynumber`; it cannot change once published on Google Play.
- A painted region first shows its flat palette color, then dries into the real brush strokes of the painting.
- The scene starts almost empty, and each finished color brings something new into it (play test feedback: one star or one wave per color was repetitive). Both cuts end with the same scene. Its elements are listed in order in `src/levels/<name>/elements.ts` and shared out between the colors by `src/scene/unfolding.ts`, so a smaller palette brings more per color. A unit test checks that no color is left without one.
- No color is selected on a new painting (play test feedback). A tap on the canvas then shows which pot it needs, and the first pot nods when nothing happens.
- The camera never moves on to the next region by itself (removed on user request). Tapping the selected color again shows one. It does not pull back when a color is finished either (play test feedback): the scene changes without interrupting the player. A round trip (out to the star, then back to the same spot) was play tested too: nice the first times, annoying once repeated. Do not bring it back.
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
- Settings (sound, language, colorblind mode, number size, reduced motion) open from a button at the top right of every screen, also while painting (user request). There is no separate sound button. Reduced motion follows the device until the player chooses. It only stops the scene from moving with the gyroscope; every animation stays (user decision). Everything that moves by itself reads the scene clock (`sceneTime` in `src/scene/stage.ts`), which the visual tests stop: new scene modules must use it.
- Number sizes are Normal and Large only (user request). A device that had saved the old third size goes back to Normal.
- Developer mode (settings panel) adds a button that paints the whole selected color, with the normal reward. It plays on the real save: "Start over" clears it. It also shows a counter: frames per second, slowest frame of the last half second, and the resolution left by `AdaptiveResolution`, which lowers it when frames are slow. Read both: a good frame rate at a low resolution means the phone struggled.
- Frame rate, measured on a Galaxy A34: 60 fps at ×2.00 from the title to the finale, in both paintings. The whole Starry Night takes about 10 of the 16.7 ms of a frame. The stutters were never the scene itself, but (1) pictures and shaders sent to the graphics card when an element first appeared, (2) the paint pots, whose shadows the browser painted again on every frame of their animations, and (3) the music, unpacked while the camera moved.
- `AdaptiveResolution` counts slow frames instead of averaging them, so one hiccup no longer lowers the sharpness, and it tries a sharper picture again after a calm moment.
- A level builds its scene from modules (`src/scene/modules/`, contract in `src/scene/sceneModule.ts`). Modules expose elements: an `Entrance` (from absent to in place) and the point the reward flies to. The stage knows nothing about stars or easels.
- `bun tests/visual/references.ts save|compare` compares a painting with earlier pictures, pixel by pixel. Run it around every change to a shared module.
- `bun run check:painting <name>` says yes or no to a painting, and `bun run pictures <name>` puts pictures of it on one sheet. With pictures, the check also counts the pixels that each finished color changes around the canvas on a phone, and remarks on a reward under 1000 pixels. Unit tests read the catalog, so a new painting is tested without changing them.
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
- The title measures the room between its texts (`TitleScreen.arrange`). A canvas that would touch them is moved or seen from further away, and on a standing screen the story button goes beside "Start over" when the room is too small. Paintings that fit keep their usual place. `bun run check:titles` measures all of them. The two validated paintings never move (`keepsTitlePlace` in their cards), not even on very small screens where the texts touch the canvas: remove the line to give them the same care.
- Around The Great Wave, places are written for a tall phone and for a wide screen. `src/scene/sheetSurroundings.ts` brings everything closer to the sheet on shorter phones, so each color brings something visible while painting.
- Flat things in the scene are drawn in the order of their depth (`drawInDepthOrder`): sorting by distance fails when the camera turns.
- Region maps accept retouches by hand (`retouches` in the painting settings), for what the eye understands and the colors do not say: the wave and the sky of Hokusai are the same bare paper.
- The koto, the shakuhachi and the surf are synthesized. They were made darker after measuring them: high sounds get tiring.
- Girl with a Pearl Earring takes place in a closed room that works like a camera obscura: the View of Delft appears upside down on the wall, and the shutters open when the painting is finished. Outside everything moves, inside nothing does, and her face never moves: only her scarf does, and the points of light on the pearl and in the eyes.
- Her dark background is cut into long folds with colors of their own (`areas` in the painting settings): the real paint is one color full of cracks. The real painting shows once a region is filled.
- What passes in the town outside must be known by its outline, because it is upside down: a boat under sail and a mill. A long barge looked like a rifle.
- A standing tablet counts as a phone for a tall canvas (`roomPlaces.ts` of this level): things stay above and below it.
- The lute is computed string by string. Its tunes were printed by Jacob van Eyck in Vermeer's youth.
- The wall hangs the movements of the West in chronological order, then Ukiyo-e last, because the art of Japan has a history of its own. Post-Impressionism thus stays before Ukiyo-e, as before. The Starry Night stays the first painting of its movement, so it keeps its place on the wall.
- The Kiss belongs to the movement "Post-Impressionism and Symbolism", renamed for it as in `PAINT_ROADMAP.md`.
- The scene of The Kiss performs the kiss: his golden tree and hers grow from both sides, and touch only when the painting is finished. The light moves, not the things, and gold is laid leaf by leaf. Nothing moves on the finished canvas: `glow` draws waves on large bright surfaces.
- The gold background of The Kiss is cut into large calm patches drawn by a rule: the real one is only specks, with no shape to follow.
- Autumn: a giant puts himself together out of fruits cut from two other heads by Arcimboldo, at the places the painter gave them (`harvest.ts`). He is only a heap until the cheeks and the nose arrive together, and opens his eyes at the end: the signature idea stays hidden after two colors, on purpose. While he sleeps nothing breathes or moves. His half-closed eyes were kept as they are.
- The photograph of *Autumn* has the reflection of a room on its varnish. `tools/pipeline/veil.py` removes it.
- The Fighting Temeraire: every color makes the evening later, and the mist lets go of a ship that was already there (`evening.ts`). Sky, water, clouds, sun and far bank are one opaque plane with one shader, so the ships, cut from other pictures by Turner, all share its light.
- The ghost at the end of The Fighting Temeraire is the ship of the painting itself, without her tug, turned into light: she leaves toward the open sea. The white ship of Turner's *Whalers*, tried first, looked cut out of paper.
- Mona Lisa: the valley behind her is a dry drawing made of Leonardo's own sheets, with its full plan visible from the start, and each stage of the water wakes up what it passes (`water.ts`). The water is ribbons laid in the drawings, not one picture. Her face never moves.
- The music of the Mona Lisa is a tune from a riddle by Leonardo, played with its mirror on an instrument that he designed and never built, the viola organista, computed string by string. If it tires, the brief has a plan B: a small reed organ.
- Renaissance (Mona Lisa, to 1520) and Mannerism (Autumn, 1573) stay two movements, as in `PAINT_ROADMAP.md`: one follows the other, and their styles are far apart.
- The Swing: the canvas sits on the swing and stays still, so the garden swings around it, 8 seconds for a round (`garden.ts`). The scene goes from closed to open: each color parts the leaves on a secret of the park. The garden rests as soon as the player zooms in.
- The Swing is an exception to the rule of reduced motion: there the garden stops swinging too, because the body feels it like the gyroscope. The user decided that the setting stops nothing else, so this one is for the user to confirm.

## Known issues

- Only Post-Impressionism and Symbolism has two paintings, so the swipe and the arrows can be seen only there. They were not tested on a real phone.
- Vibration has not been checked on a real phone. The gyroscope was tested by the user on an Android phone and works.
- The sound was checked by measurement (levels, pitch, crossfades), not by ear.
- The French closing quote (letter 638 to Theo) was not checked word for word against the published transcription.
- iOS asks for motion permission on the first tap. Refusing it only disables the tilt effect.
- Girl with a Pearl Earring: the frame rate was not measured on a phone, and nobody has heard the lute yet.
- The website of the Mauritshuis asks for non-commercial use of its photos. The files of the game come from Wikimedia Commons, which marks them as public domain (see `CREDITS.md`).
- The Kiss: nobody has heard its sounds, and the frame rate and the glints of the gold under a tilted phone were not checked on a phone. It weighs 11.6 MB, over the budget of 10 MB, because its Adagio is played whole (3.7 MB): shortening it is a choice for the user.
- Autumn: nobody has heard its music, one single tune that comes back about 31 times an hour, and the frame rate was not measured on a phone (about 55 small transparent pieces). The giant could frighten a young player: `PHONE.rise` in `giantPlaces.ts` hides more of him.
- The Fighting Temeraire: nobody has heard its music (listen to the two joins of the Adagio, at about 2:01 and 3:21), and the frame rate was not measured on a phone. Its river shader fills the whole screen: look there first if the Galaxy A34 is slow.
- The National Gallery in London claims rights on its photographs. Confirm the one of The Fighting Temeraire before a release in the United Kingdom (see `CREDITS.md`).
- Mona Lisa: nobody has heard its music, and the frame rate was not measured on a phone. Its textures are heavy, about 145 MB, and up to seven transparent drawings over one another above the canvas of a phone. It weighs 11.4 MB, over the budget of 10.
- The Swing: nobody has felt the rocking of the garden for long, which could make somebody sick (`LAYERS` in `garden.ts` makes it smaller), nor heard its harpsichord. The frame rate was not measured on a phone: two transparent layers fill the screen, and it has the heaviest textures of the game, about 161 MB. It weighs 12.2 MB, over the budget of 10.
