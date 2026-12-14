# Mona Lisa, Leonardo da Vinci, about 1503-1519

[Selected second-pass concept · The Loggia of Two Horizons](mona-lisa-v2/loggia/README.md) · [Motion study](mona-lisa-v2/loggia/index.html)

**In one sentence:** behind her lies a dry red valley that exists only as a drawing, and with every color you paint, water comes down from the mountains and brings it to life.

**Mood and time of day:** no hour. Open air, altitude, a great silence with a little water in it. Curiosity more than awe: the pleasure of following a stream to see where it goes.

**Light:** the light of Leonardo's landscapes, without a sun: the air itself is bright. Far things are pale and blue, near things red and dark. He gave the rule in his notes on painting: the more distant a thing is, the bluer you make it. The whole depth of the scene is built with this rule and nothing else.

**Drawing language:** his drawings, not his portrait. Red chalk on paper rubbed with red, brown pen with curved hatching, mirror writing. Over them, transparent glazes, and for the water the thick azurite blue of his maps of the Arno and the Valdichiana, drawn in the same years as this painting.

**Palette:** terracotta `#a8472c` (the prepared paper), dark sanguine `#5a1f14` (all lines), azurite `#2b6f9e` (water, and only water), distance blue-green `#8fb0ac`. White heightening is the accent, in thin strokes.

**What holds the painting:** one of his machines. The panel of poplar wood stands between two notched posts, on a crossbeam carried by a big toothed wheel and a lantern pinion, like the lifting machine of Codex Madrid I. Below the beam, a paddle wheel is fixed on the same shaft, above a dry ditch. The machine is drawn in brown pen, then tinted with a wash of ocher: it belongs to the drawing. On a phone one sees the beam and the upper third of both wheels under the canvas, and two pegs with a rope above. On a wide screen the posts stand at x -5.6 and 5.6. The wheel stays still until the end, because the water has not reached it yet.

**Signature idea: the water comes back.** Leonardo compared rivers to the blood of the earth, and drew water all his life. At the start there is a sheet the color of brick, with the faint chalk line of one mountain range, and a panel waiting on a machine. The first color gives the far mountains their blue. The second opens a spring under them: a thread of azurite runs down through the bare red paper. From then on, each color lets the water go one stage further, and what it passes wakes up: a lake fills, a willow takes color, a boat floats, a horse finds something to drink. The last color brings it to the ditch under the canvas. After two colors (blue mountains, then blue water running out of them into the dry drawing) the idea is clear, and the player wants to know where the water goes next.

**How elements arrive: first the drawing, then the glaze.** The lines appear like chalk being rubbed up through the paper (opacity through grain, 0.8 s, no contour drawn by a moving hand: that belongs to Klee). Then color flows over them *from the side where the water comes*, with a soft wet edge (2.5 s). Streams advance along their own bed, from source to mouth.

## How it is made

**Canvas and screen** (the canvas is about 10 x 14.6, its middle is 0). This is the tallest painting of the game. Phone: free strips of only 1.8 units, from 7.3 to 9.1 and from -7.3 to -9.1; behind the buttons and the pots the scene goes on, from -12.1 to 10.9, and it opens wide on the title and at the end. So on a phone each element must read in a strip: **far world above, near world below**, and the water disappears behind her and comes out again at the bottom. Wide: x from -20 to 20, y from -12 to 10.5, 15 units of landscape on each side, pots below -8.5.
**Horizon:** 8 on a phone, 4.5 on a wide screen. The left side lies lower than the right side by 1 unit, as in the painting.

- **Paper:** one opaque plane. Terracotta ground made from the red prepared paper of RCIN 912410 and 912414 (grain, scratches, uneven rubbing), tiled by quilting to 1024 x 1024, with a vertical glaze that goes to pale blue-green near the horizon as `awake` rises (from 0 to 45 %). The sky is the same paper, cooler.
- **Ink pieces:** every drawing below is on its own paper, ivory or red. Compute for each pixel how dark it is against a wide blur of its surroundings (radius 40 pixels), and use this as the alpha of one ink color, the sanguine `#5a1f14`. Papers disappear, all drawings share one ink. Keep the stamps and modern numbers out of the outline. Add a glaze mask by hand: a closed shape a little looser than the lines, filled with one or two flat transparent tones, uneven like the washes of the maps.
- **Painted distance:** only the farthest range is real paint, cut out of the *Virgin and Child with Saint Anne* (Louvre), lightened and reduced to blue-greens.
- **The river (`RisingWater`):** one picture per layout, 2048 wide, with the whole course of the water, from the spring to the ditch. Red channel: shape with its soft edge. Green: distance along the course from 0 to 1. Blue: thin white contour lines that follow the current, as on RCIN 912660. The shader shows everything below the level reached, with 0.4 unit of wet edge, and moves the white lines slowly downstream. Every water element only raises the level, so the order is free of holes. One large transparent layer, the only one.
- **Colors by depth:** far glazes `#9db8b4`, middle `#7d8f6a`, near `#8a5a2f`.

## Elements

`w` = raises the water. Phone places as `x, y, height`; y is the foot.

| # | Element | How, from where | Phone | Wide |
| --- | --- | --- | --- | --- |
| 1 | **Far range, blue**, sharp peaks in pale air, large | *Saint Anne*, top, 4-32 % and 48-70 % across, 17-34 % down | 0, 8, 1.6, whole width | 0, 4.6, 3.4, whole width |
| 2 w | **The spring:** first thread of water, down the middle distance | river, level 0.10 | from 2.6, 8.2 to 1.8, 7.4 | from 12, 5 to 10.5, 2.8 |
| 3 | Star-of-Bethlehem, whorls of long leaves, close and large | pen, after RCIN 912424; redraw the leaves as 40 tapered curls if the scan is too faint | -3.7, -9.2, 1.7 | -15.5, -8.6, 4.4 |
| 4 | Crag of red chalk with towers of rock | RCIN 912405, right third | 4, 7.6, 1.9 | 16.5, 2.6, 4.4 |
| 5 w | **The high lake** fills, flat and blue, behind the rocks | river, level 0.24 | right, 7.4 to 7.9 | 8 to 18, at 2.4 |
| 6 | Two willows with bare roots | RCIN 912402 | -2.6, 7.35, 1.2 | 14, -2.2, 4 |
| 7 | Three lines of mirror writing in the sky, very faint, about the color of the air | RCIN 912327 verso, *A note on the sky* | -2.4, 9.2, 0.7 | -13, 8, 1.6 |
| 8 w | **The fall:** the lake runs over a ledge of layered rock | river, level 0.36, and the ledge from RCIN 912394 | 4.6, 7.3 | 15, -0.4, 2.6 |
| 9 | Branch of blackberry, hanging in from the corner, near | RCIN 912419 | 4.6, 8.4, 2.6, top right corner | 17.6, 5.6, 5 |
| 10 | Sand road in long bends, with three tiny walkers | after the painting, left; pen and ocher wash | -3.6, 7.3, 1 | -11, 0.6, 3.4 |
| 11 w | **The valley river**, with its arms and islands | river, level 0.50; trees of RCIN 912398 on the banks | behind her | -18 to -7, at -1.5 |
| 12 | Ferry boat with two oxen at the bank | RCIN 912400 | -0.9, 7.35, 0.7 | -8.4, -2, 1.5 |
| 13 | Marsh marigolds, large leaves, close | RCIN 912423 | 3.5, -9, 1.5 | 10.5, -8.4, 3.2 |
| 14 | Old bridge with low arches | after the painting, right; pen | 2.9, 7.35, 0.6 | 8.6, -0.6, 1.6 |
| 15 | Horse drinking, head down | RCIN 912310 or 912317, best silhouette | -1.4, -8.9, 1.5 | -10.6, -5.6, 3.6 |
| 16 w | **Eddies:** the river meets a post and turns in braids, like hair | river, level 0.64; whorls of RCIN 912660 as white lines | 1.2, -8.2, 0.9 | -7.4, -4.6, 1.8 |
| 17 | Fields and hills seen from above, ocher and gray molehills | RCIN 912278, map of the Valdichiana, hills only | behind 10 | -17, 1.4, 2.6 |
| 18 | Sprig of oak with its acorns, hanging from the top left | RCIN 912422 | -4.4, 8.5, 2.4, top left corner | -17.8, 5.4, 5.2 |
| 19 w | **The canal:** two straight banks and one closed gate, the gate opens | river, level 0.78; gate in pen | 0.2, -7.9 | -6.6 to 6, at -6.6 |
| 20 | Sedge in seed, tall and dry, near | RCIN 912427, upper plant | 4.7, -8.9, 1.5 | 19, -8.6, 5 |
| 21 | Sleeping cat, on the beam of the machine | RCIN 912363, curled cat, right, 41 % down | 2.1, -7.75, 0.6 | 4.2, -7.7, 1.1 |
| 22 | Rain far away: one soft gray cloud and its slanted strokes over the peaks | chalk, by hand, after RCIN 912409 | 1, 8.6, 1 | 6.5, 5.6, 2.4 |
| 23 | Wicker cage with three birds, hung on the machine | by hand, pen: curved hatching, 60 lines | -4.6, -7.9, 0.9 | -6.6, 3.2, 2 |
| 24 w | **The ditch fills** under the wheel, first drops on the paddles | river, level 1 | 0, -8.6 | 0, -8.2 |
| 25 | **Sfumato:** a warm veil of air joins everything. Lines in the distance lose half their strength and melt into the glaze | uniform, 5 s | everywhere | everywhere |

**The finished painting:** the wheel turns, slowly, pushed by the water, and the teeth of the machine answer. The small door of the cage opens, and the birds leave one by one toward the blue mountains, smaller and bluer until they are gone. Vasari tells that Leonardo bought caged birds at the market to set them free. The canvas and her face do not move at all.

**What moves, and how:** only water, and always downhill: thin white lines that slide along the current, 0.15 unit per second, faster at the fall. Everything else is drawn and still. The sedge leans once when water passes near it. The cat breathes.

## Music and ambience

**The lead instrument was invented by Leonardo:** the *viola organista*, a keyboard whose strings are rubbed by turning wheels, so that a chord can swell like a group of viols and last like an organ. He drew it several times (Codex Atlanticus, Manuscript H, Codex Madrid II). As far as we know he never heard one. Rendered by code: bowed strings without any attack noise.

**The tune is his too.** Around 1490 he wrote riddles made of drawings and notes (Windsor). One of them says, in notes named *re sol la mi fa re mi* and *la sol mi fa sol*: love alone makes me remember, it alone spurs me on. The notes are:

`D4 G4 A4 E4 F4 D4 E4 | A4 G4 E4 F4 G4`

**It has a mirror.** Turned upside down around F, the same tune becomes `A4 E4 D4 G4 F4 A4 G4 | D4 E4 G4 F4 E4`, and this mirror sounds well against the original on every one of the twelve notes (checked by calculation: only thirds, fifths, sixths and unisons). Mirror writing, in music. It is the plan of the piece.

- **Painting** (D dorian, free tempo around 44 beats per minute, 2 beats per note, rest of 3 beats after each half): eight verses, about 6 min 30.
  1. The tune alone, one octave lower.
  2. The tune and its mirror, note against note.
  3. The same over slow basses: `D3 G2 F2 C3 D3 F2 C3 | D3 E3 C3 D3 C3` (no dissonance with either voice).
  4. The mirror alone, high and soft, each note held by a fifth below.
  5. The tune in the bass, very long notes (4 beats); above it, the mirror twice as fast, twice.
  6. As 3, with a plain middle voice in thirds under the upper one.
  7. Only open fifths on D and G, with fragments of three notes: a place to rest.
  8. Tune and mirror, then both meet on F, and the last G opens to a chord of C that leads back to D.
- **Title:** verses 1 and 2. **Finale:** verses 3 and 6, one octave wider, then a long D major chord.
- **Rendering:** each note is three strings tuned within 3 cents, saw-like wave of 14 partials falling by 1/n, low-passed at 1.8 kHz (brighter by 30 % at the top of the swell), attack 0.5 s, release 0.9 s, tiny wheel noise (200 to 900 Hz, -38 dB), slow irregular vibration of 0.2 Hz in volume, not in pitch. Room of 3.5 s. Listening fatigue risk: check that nothing is stable for more than 4 s.
- **Ambience:** a thin stream, far away: filtered noise of 300 to 1200 Hz with random soft bubbles (sine drops of 400 to 900 Hz, 20 ms), -38 dB, with pauses. It must not resemble the surf of The Great Wave nor the tide of the Temeraire: no swell.
- **Chimes** (D dorian, small wooden and bronze sounds: a workshop): *Color finished:* the first three notes of the riddle, `D4 G4 A4`, as short bowed notes of the viola organista over a drop of water (no mallets: wooden bars belong to *Red Balloon*; no plucked string: the lute belongs to *Girl with a Pearl Earring*). *Awakening:* one notch of a wooden gear, then a trickle. *Painting finished:* twelve notches getting closer, then the seven notes `D G A E F D E` with their mirror, ending on D major, 7 s.

**Closing line:** to choose in Leonardo's notes on painting or on water, with its folio, in a public-domain edition (Richter, 1883). Nothing from quotation sites: many sentences given to him there are false.

**What to avoid:** the smile that moves, eyes that follow, a code, the Vitruvian man, the helicopter, any copy of her. A room, a window, a curtain, a lamp: the Vermeer has them. Lines drawn by a visible moving point: Red Balloon has them. Mist that hides and reveals: the Temeraire has it. Here the sky is clear from the start, and things are *dry*, not hidden.

## Sources

All in the public domain. Drawings of the Royal Collection, Windsor, from `https://commons.wikimedia.org/wiki/File:Leonardo da Vinci - RCIN <number>...jpg`, about 2000 pixels wide, marked public domain:

| Number | File name after "Leonardo da Vinci - " |
| --- | --- |
| 912278 | `RCIN 912278, A map of the Valdichiana c.1503-6.jpg` |
| 912310 | `RCIN 912310, Studies of a horse c.1490.jpg` |
| 912327 v | `RCIN 912327, Verso A note on the sky c.1503-4.jpg` |
| 912363 | `RCIN 912363, Cats, lions, and a dragon c.1517-18.jpg` |
| 912394 | `RCIN 912394, A hillside with an outcrop of stratified rock c.1510-13.jpg` |
| 912398 | `RCIN 912398, A view of the Adda river valley c.1511-13.jpg` |
| 912400 | `RCIN 912400, A river landscape c.1511-13.jpg` |
| 912402 | `RCIN 912402, Two willow trees (Salix sp.) c.1511-13.jpg` |
| 912405 | `RCIN 912405, A mountain landscape c.1505-10.jpg` |
| 912409 v | `RCIN 912409, v, A storm over a valley c.1506-10.jpg` |
| 912410, 912414 | `RCIN 912410, The Alps seen from Milan c.1510-12.jpg`, `RCIN 912414, Mountain ranges, with notes c.1510-11.jpg` |
| 912419 | `RCIN 912419, A branch of blackberry c.1506-12.jpg` |
| 912422 | `RCIN 912422, Sprigs of oak and dyer's greenweed c.1506-12.jpg` |
| 912423 | `RCIN 912423, Marsh marigold (Caltha palustris) and wood anemone (Anemone nemorosa) c.1505-10.jpg` |
| 912427 | `RCIN 912427, Studies of two sedges c.1510-15.jpg` |
| 912660 | `RCIN 912660, Studies of water c.1510-12.jpg` |

Also: *Virgin and Child with Saint Anne*, Louvre, `File:Leonardo da Vinci - Virgin and Child with St Anne C2RMF retouched.jpg`, 13295 x 17828 (ask for 3840 wide). Lifting machine, Codex Madrid I, f. 29r, Biblioteca Nacional de España, `File:A lifting machine by Leonardo da Vinci (from the page f.29r of the Madrid I Codex).png`: model for our own drawing, not to be copied into the game.

No work held by an Italian public museum is used: nothing from the Codex Atlanticus, Turin, Venice or the Uffizi. The viola organista is only a sound here.

The riddle: Charles Nicholl, *Leonardo da Vinci: The Flights of the Mind* ([chapter](https://erenow.org/biographies/leonardo-da-vinci-the-flights-of-the-mind/26.php), which gives the notes D G A E F D E and A G E F G), and Plinio Innocenzi, who places it on Windsor folio 12697. Small pictures of most drawings are in `~/paint-by-number-night/notes/briefs-work/img/`.

## Risks

- **A sheet of stuck drawings.** Ink, scale and light come from fifteen different pages. One ink color, one direction of glaze, and a firm rule of size (near plants large, far trees tiny) make them one place. If a piece keeps its own paper tone, its alpha is wrong.
- **Too little to see on a phone.** Test elements 1, 2, 5 and 24 first, at 390 x 844. If the lower strip is too thin, hang near plants (3, 13, 20) higher on both edges of the beam, never in front of the canvas.
- **Terracotta too strong beside her dark greens.** Lower its saturation by a quarter before touching anything else; the paper of the canvas must stay the brightest large area.
- **Sustained strings that sound like a synthesizer.** Plan B: the same verses on a small reed organ (a regal, low-passed at 2 kHz), with the viola organista only under the finale. Not on a plucked string: the lute of *Girl with a Pearl Earring* is too near.

## What was built, and where it differs

- **Distance:** the blue range is the chalk of RCIN 912410, not paint from the *Virgin and Child with Saint Anne*. Everything around her is now a drawing, and no copy of a second portrait by him is near hers.
- **Pictures:** each piece is one file with the strokes above (gray: darker is red chalk, lighter is white chalk) and the glaze below. The game shows the dry drawing first, then lets the color flow over it from the side of the water. A dry hill is made of the same paper as the sky.
- **Water:** not one big picture per layout, but ribbons of triangles laid in the drawings (`places.ts`, `water.ts`). They follow the land on every screen, weigh nothing, and the empty bed is visible from the start: the player sees where the water will come.
- **No horse:** RCIN 912310 and 912317 show only parts of horses. One cat of RCIN 912363 took its place. It sits on top of the canvas and looks at the birds in their cage.
- **Wheel:** the water comes over it on a wooden channel and falls on its boards. Under a phone canvas the top of the wheel is the part that can be seen.
- **Left out:** the star-of-Bethlehem (the scan is too faint), the storm (this side of the sheet is empty on the scan), the map, the road and its walkers, the rope, and since the first review the sleeping cat, which looked like a stone. Twenty-three elements remain, as many as the larger palette has colors.
- **The end of a drawing:** near drawings stop in loose strokes of hatching, like an unfinished sheet (`looseStrokes` in `drawing.ts`). Far ones melt in the air. Beside a canvas the range, the hills and the meadow go on past the edge of the view, also when the camera steps back. They are second copies of the same pictures, mirrored.
- **Water as a glaze:** a transparent wash over chalk and paper, thick under the bank that throws its shade, paler with distance. Rivers and falls carry three strands that pass over and under each other, lakes have flat lines (`water.ts`).
- **Under a phone canvas** the valley river leaves on the left, before the wheels: only the last water touches them.

## Elements as built

In `src/levels/mona-lisa/elements.ts`, in order: range, *spring*, crag, *high lake* (on a phone with its meadow), valley, mountains, layered rock, oak, *fall* (beside a canvas with the meadow under the rock), willows, writing, *lake behind her*, *valley river*, marsh marigolds, *broad water*, bridge, boat, *canal*, bramble, cat, cage with its birds, sedge, *water on the wheel*. In italics: the water goes further. Finale: the wheels turn, and the birds leave for the mountains.

## Checklist of `ART_DIRECTION.md`

- **Recognizable without its title:** she is on the canvas, and the red chalk, the mirror writing and the wooden wheels say Leonardo. Judged on pictures by the builder only.
- **Signature idea clear after two finished colors:** yes on a phone and on a standing tablet (blue range, a stream, the first water of the lake). On a phone lying down the water is hardly seen before the fall, at about the fifth color.
- **Unlike the other paintings:** yes. The only landscape drawn on colored paper, the only one that starts with its full plan visible and dry.
- **Phone and wide, standing and lying:** seen in pictures on the four screens. A standing tablet keeps plain red paper on both sides of the canvas, between the land above and the land below. Bramble and oak hang from the screen edge on a phone, and their cut stems are outside the view there.
- **Numbers easy to read:** the check gives 11.8 pixels in Cosy and 11.0 in Detailed at the closest zoom. Some face regions are very small.
- **Colorblind mode, large numbers, reduced motion:** seen in pictures on a phone. Reduced motion only stops the lean of the camera: the water, the wheels and the birds keep their slow movement.
- **Frame rate on a mid-range phone:** not measured. About 145 MB of textures, and on a phone up to seven transparent drawings lie over one another in the upper strip. To profile on the Galaxy A34.
- **Sounds a hundred times without fatigue:** not heard by anyone. Measured: level, peaks, highs, loops, pitch of the strings.
- **Texts in French and English:** present and checked by the tool; they were written with the canvas.
- **Sources and licenses:** every sheet is in `CREDITS.md` with its number.
- **Play tested to the end:** only by the automatic pictures, never by hand.

## State and next step

Complete and playable: canvas, scenery, water, machine, birds, finale, title colors, music, stream, three chimes, credits, catalog entry ("Renaissance", first movement on the wall). `bun run build` and `bun run test` pass.

- **Weight:** 11.5 MB with 4.7 MB of sound, above the goal of 10. The canvas files alone are 5 MB. Rendering the music at 56k would save 0.6 MB (`build_riddle_audio.py`, `finish_music`).
- **Textures:** about 145 MB on the graphics card (200 before the first review). Each picture is as wide as a phone of 1080 or a screen of 2560 pixels needs, a third more near the canvas.
- **Music:** plan A, the viola organista, computed string by string (`viola_organista.py`, with its loop in `rub_strings.ts`). Compared by measure with recordings of bowed strings: the fall of the harmonics is near, the sound is a little darker above 4 kHz, without vibrato. Since the first review the wheels are rougher and less even, one hand on the crank sways every string, and in the finale voices rest and come back (loudness range 10.8 LU, 3.2 before). Nobody has heard it. If it tires or sounds like an organ, take plan B.
- **To look at on a real phone:** frame rate in the last third, when every drawing is there, and the thin lines in the water at 120 Hz.
- **To build again:** `python -m scenes.mona_lisa` in `tools/pipeline` (about 3 minutes), `python build_riddle_audio.py` (about 20 minutes on a busy machine). Sources: `leonardo-*.jpg` in `tools/pipeline/source`, addresses in `CREDITS.md`.
- **If there is time for more:** a door that opens on the cage (the birds now leave through its bars), and oxen on the ferry.
