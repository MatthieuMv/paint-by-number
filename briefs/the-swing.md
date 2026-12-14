# The Swing (Les Hasards heureux de l'escarpolette), Jean-Honoré Fragonard, about 1767-1768

**In one sentence:** your canvas sits on the swing, the whole garden rocks around it, and each color parts the leaves on something you were not supposed to see.

**Mood and time of day:** a warm afternoon under thick trees, close to a storm that will not come. Light, secret, amused.

**Light:** behind the leaves, never on them: a park in full sun, blue-green and gold, seen through holes. The foliage itself is nearly black. Light enters where the leaves open, and falls on the flowers below.

**Drawing language:** lace. Fragonard draws foliage with a fast loose brush that curls back on itself: small commas, loops, light green on dark green, never a solid edge. The foreground is made of these curls and works like a lace curtain. Everything behind it is his own painting.

**Palette:** thicket green `#14251d`, leaf light `#7c9a63`, storm blue `#7fa3ad`, sun gold `#d9b766`. The accent is the pink of the dress, `#e79a8b`, and it is kept for one thing only, at the very end.

**What holds the painting:** the swing. The canvas stands on a crimson velvet seat with a carved gilded edge (under it, 0.7 high), and two thick ropes wound with a faded ribbon rise from its upper corners into the dark leaves, leaning toward each other. On a phone the seat fills the width just below the canvas and the ropes cross the upper strip. On a wide screen one also sees their knot on a gnarled branch at the top.

**Signature idea: the canvas stays still, so it is the garden that swings.** Whoever sits on a swing sees the world come and go. Trees, flowers and statues move together from side to side in one slow pendulum, far things a little, near leaves more, while the canvas, the seat and the ropes do not move. And the garden is closed at first: only dark leaves. Each color makes them part somewhere, and shows a secret of the park: a Cupid on his globe, a lover climbing a wall, a letter, a fountain, somebody else's swing, very far away. After two colors (a hole of blue sky, then a Cupid caught in a second hole) the idea is clear. The scene goes from closed to open, the opposite of all the others, which go from empty to full.

**How elements arrive: the leaves part.** The thing was already there. The thicket opens touch by touch, always on whole leaves, while a few sprays around the place bend and turn back on their stems (1.9 s). Light comes through the leaves around the hole.

## How it is made

Everything around the canvas is paint by Fragonard himself, from nine other pictures. Only the ropes, the seat, the slipper, the light and the petals are painted by code. The pipeline is `tools/pipeline/scenes/the_swing.py`, the scene is in `src/levels/the-swing/`.

- **The park** (`park.ts`), one opaque picture per layout. *Blindman's Buff* and *The Swing* of Washington were made to hang side by side: they are joined along the least visible path, behind the canvas. On a wide screen they stand left and right of it, on a phone above and below it. The little lady of *The Swing* is taken out of the picture, because she really swings (`farLady.ts`). Only the fountain of water moves in the picture itself.
- **Statues and the lover** (`things.ts`), cut out of the panels of *The Progress of Love*, between the park and the leaves.
- **The thicket** (`thicket.ts`), one seamless picture of leaves. No leaf is drawn by code: about 280 pieces of real foliage, taken out of six paintings by their light or against their skies, are laid over each other in four depths, from blue-black to yellow-green. A second picture gives each touch of the brush its own moment to turn aside, so a hole always ends on whole leaves. Around a hole the leaves are pushed aside, and the light of the park comes through them.
- **The sprays** (`sprays.ts`), larger branches in front: five around each hole, which bend and turn back one after the other and then draw back from the holes, and a frame that never opens.
- **The swing of the canvas** (`swing.ts`): velvet seat, two ropes. It never moves.
- **The swing of the garden** (`garden.ts`): one clock of 8 seconds for all. Way to each side, in painting units: park 0.05, statues 0.12, thicket 0.26, sprays 0.31, frame 0.40, with a rise of a quarter at both ends, so it is an arc and not a slide. There is no rotation.
- **The shade of the canvas** (`SHADE` in `garden.ts`). The park is in full sun and this painting is dark. At the end, the garden keeps 60 % of its light at the border of the canvas (80 % on a phone), and all of it 8 units away: the canvas is the lit place, and the sun stays at both sides.
- **The edge of the canvas.** The bouquet hides its paper behind it, and the spaniel puts one paw over it, in front of the canvas, with a small shadow. The slipper flies: above the canvas on a phone, towards the Cupid on a wide screen.

**Comfort.** The garden holds still as soon as the player zooms in (it fades out between 1.3 and 2). With "reduced motion" the garden does not swing at all; when the player turns it on while painting, the garden comes to rest in about one second. `PROGRESS.md` says that the setting only stops the scene from moving with the gyroscope and that other animations stay: here the whole world around the player moves together, which the body feels exactly like the gyroscope, so it stops too. Leaves, water, the far lady and the petals stay.

## Elements

24, the same in both cuts. Places are in `gardenPlaces.ts`. "Opens" means that the leaves turn aside on it, "found" that it was in the leaves or comes on the swing.

| # | Element | From |
| --- | --- | --- |
| 1 | Opens: blue sky and a tower of white cloud | *The Swing* (Washington) |
| 2 | Opens: marble Cupid on his globe, on a column | *Reverie* |
| 3 | Found: pink roses at the foot of the garden | *The Meeting* |
| 4 | Opens: umbrella pines | *The Swing* (Washington) |
| 5 | Opens: fountain | *Blindman's Buff* |
| 6 | Found: blue silk ribbon that climbs both ropes | by code |
| 7 | Opens: white rock on the horizon | *The Swing* (Washington) |
| 8 | Opens: somebody else's swing, very far away. It moves | *The Swing* (Washington) |
| 9 | Found: white roses | *The Pursuit* |
| 10 | Opens: the players of blindman's buff | *Blindman's Buff* |
| 11 | Opens: the tall trees | both |
| 12 | Found: a bouquet wrapped around a letter | *The Love Letter* |
| 13 | Opens: Venus and a Cupid, in stone | *The Meeting* |
| 14 | Found: gold fringe under the seat | by code |
| 15 | Opens: the storm cloud | *The Swing* (Washington) |
| 16 | Opens: ladies in the grass, or the trellis on a phone | *The Swing*, *Blindman's Buff* |
| 17 | Found: a golden branch | *Horse and Rider* |
| 18 | Found: stone urn and its sharp leaves | *The Pursuit* |
| 19 | Sunbeam and its dust | by code |
| 20 | Opens: the lover in the red coat, climbing over the wall | *The Meeting* |
| 21 | Found: red roses | *The Meeting* |
| 22 | Found: a spaniel that looks over the canvas | *The Love Letter* |
| 23 | Found: garland of roses on both ropes | *The Meeting* |
| 24 | Found: **the slipper**, in the air, on its way to the Cupid | by code |

The slipper is last: on the canvas it has just flown off the lady's foot, and nobody in the picture is looking for it. The player finds it.

**The finished painting:** the leaves open from the canvas outwards until only a frame of them is left, and the park stands in full sun. The garden swings almost twice as wide for a moment, then comes back. Petals cross, thrown from the left, and follow the arc. None passes in front of the canvas.

## Music and ambience

François Couperin, *L'Art de toucher le clavecin* (1716): pieces that he wrote to loosen the fingers before playing, free in their rhythm, like somebody who improvises in the next room. A real **harpsichord**, played by David Joseph Stith. The only harpsichord of the game. `tools/pipeline/build_harpsichord_audio.py` cuts and softens it.

- **Painting:** the first five pieces, 0:00 to 5:42, with the silences between them, then the loop.
- **Title:** 12:27 to 14:00, the last and most tender one. **Finale:** 10:00 to 12:24.
- **Treatment:** the recording is bright. Gentle low-pass at 2.9 kHz, 2.5 dB less around 2.5 kHz, a shelf above 1.8 kHz for the two long pieces, a short soft room, and 2 dB quieter than the other paintings: a harpsichord is heard more than it measures. Measured between 2 and 5 kHz, compared with the whole: painting -18.5 dB, finale -20.1, title -18.8. It stays the brightest instrument of the game (koto -19.4, lute -21.1), as a harpsichord is.
- **Ambience:** leaves between 500 and 1800 Hz, loudest when the garden passes the middle of its arc. No birds, no crickets, no creaking rope.
- **Chimes:** harpsichord strings with the buff stop, at the pitch of the instrument (A near 416 Hz, measured). *Color finished:* a bare fifth on D, which fits the keys of all five pieces. *Awakening:* a rustle of leaves from left to right. *Painting finished:* a chord of B flat up and down, the key of the last prelude, then small round bells.

**What to avoid:** candy rococo: gold scrolls, pastel hearts, Cupids with bows everywhere. Green that is too bright: the lace stays almost black. The figures of the painting itself. A vertical seam between two park pictures. Motion sickness: keep the numbers above, never add a rotation.

## Sources

| Work | Page on Commons | License |
| --- | --- | --- |
| *The Swing*, about 1775-1780, National Gallery of Art, Washington (another picture than ours) | `File:Jean Honoré Fragonard, The Swing, c. 1775-1780, NGA 46116.jpg`, 3422 x 4000 | CC0 |
| *Blindman's Buff*, about 1775-1780, NGA | `File:Jean Honoré Fragonard, Blindman's Buff, c. 1775-1780, NGA 46115.jpg`, 3661 x 4000 | CC0 |
| *A Game of Horse and Rider*, NGA | `File:Jean Honoré Fragonard, A Game of Horse and Rider, c. 1775-1780, NGA 32683.jpg`, 3010 x 4000 | CC0 |
| *The Progress of Love: The Pursuit*, *The Meeting*, *Reverie*, Frick Collection, New York | `File:The Progress of Love - The Pursuit - Fragonard 1771-72.jpg` (2490 x 3681), `File:Jean-Honoré Fragonard - Les Progrès de l'amour - Le rendez-vous - Google Art Project.jpg` (5036 x 6501), `File:The Progress of Love - Reverie - Fragonard 1771-72.jpg` (2184 x 3558) | Public domain |
| *A Game of Hot Cockles*, NGA | `File:Jean Honoré Fragonard, A Game of Hot Cockles, c. 1775-1780, NGA 32684.jpg` | CC0 |
| *The Love Letter*, Metropolitan Museum of Art | `File:The Love Letter MET DP-1014-001.jpg`, 3164 x 3915 | CC0 |
| Couperin, *L'Art de toucher le clavecin*, D. J. Stith, harpsichord | `File:François Couperin "L'Art de toucher le Clavecin".wav`, 14:03 | CC0 (own work of the performer) |

An mp3 of the recording made by Commons is in `~/paint-by-number-night/notes/briefs-work/audio/couperin.mp3`; take the WAV for the final version if the server allows it. Pictures 1280 wide are in `img/` beside it.

## Risks

- **The painter's figures are tiny and real:** a bad cut makes stickers. Keep them *inside* the park picture, not as pieces, unless they move (10 only).
- **The start looks like a dark hedge.** The lace must be beautiful alone: visible curls, three greens, a little sky dust between the leaves. If it is dull, let 4 % of light through from the first second.
- **Leaves that turn like cardboard.** Each spray turns with a delay along its stem (a bend in the vertex shader on 4 segments), not as a rigid sheet.
- **Phone:** the openings are small. Plan B: on a phone, show twelve larger openings, and let two colors bring things into the same one.

## State and next step

Built from the scenery to the music. What is left needs a person:

1. **Listen.** Nobody has heard these sounds: they were only measured. First the harpsichord after half an hour of painting, then the leaves that follow the swing of the garden, then the chord that ends each color.
2. **Feel the swing of the garden** on a phone, for ten minutes. Its width is `LAYERS` and its time `SWING_SECONDS` in `garden.ts`. If somebody feels sick, make `reach` smaller, never faster.
3. **Frame rate on the Galaxy A34.** Two full-screen transparent layers (thicket, sprays) and the opaque park.
4. The recording comes from the mp3 that Commons makes of the WAV. Use the WAV if somebody hears the difference.

## Review checklist of `ART_DIRECTION.md`

Answered by the builder, from pictures and measurements. A box stays open where only a person or a phone can answer.

- [x] Recognizable without its title: every leaf, statue and cloud is Fragonard's own paint, and the canvas is on a swing.
- [x] The signature idea is clear after two colors: two holes in the leaves, on the sky and on the Cupid.
- [x] Side by side with the other paintings, nobody would guess a shared toolkit: the scene opens instead of filling.
- [x] Phone, wide, lying phone and standing tablet. On a phone the secrets of the lower strip are small.
- [x] Numbers are easy to read: the smallest are 11.8 px high in Cosy and 11.0 px in Detailed, at the closest zoom.
- [x] Colorblind mode, the largest numbers and reduced motion (the garden stops, the leaves still tremble).
- [ ] Frame rate on a mid-range phone: not measured.
- [ ] Sounds that can be heard a hundred times: measured, not heard.
- [x] Texts in French and in English, read again.
- [x] Every source and license is in `CREDITS.md`.
- [ ] Play tested to the end: the picture tool fills the regions through the code. Nobody played it whole.
