# The Fighting Temeraire, J. M. W. Turner, 1839

**In one sentence:** you paint in the mist of the Thames while one whole evening goes by, and the river gives back its ships, one after the other.

**Mood and time of day:** from a white late afternoon to moonrise. A long, calm goodbye. Tender, never tragic.

**Light:** the sun itself, always in the picture, to the right of the canvas. It is a white disc lost in the mist at first, and sinks by a step with every color, through gold and crimson, until it touches the water. It colors everything: ships, smoke, water and mist all take the hour of the sky. No object has its own light except a few small fires, late.

**Drawing language:** Constable wrote of Turner that he "seems to paint with tinted steam, so evanescent, and so airy" (letter to George Constable, 1836, printed by C. R. Leslie; check the page before showing it in the game). Here it is literal. Large wet washes without outlines, scraped lights, thin dry strokes of white on top. The skies and the ships are Turner's own paint, taken from his other pictures. Contours are never cut: every edge melts into the mist of its depth.

**Palette:** pearl `#e9e2d0`, old gold `#d9a441`, slate blue `#6f86a0`, wet umber `#4a3527`. The accent is crimson `#b8432c`, kept for the sky near the sun and for fires.

**What holds the painting:** it stands *in* the river, like a landing sign. Two thick oak piles come up out of the water below the canvas, dark and wet at their foot. A rough spar lies across them, another runs along the top of the canvas, and the sheet is laced to both with one rope, in a zigzag, like a sail to its yard. Loose ends hang from the spar and drip. On a phone, the lacing is seen above and below the canvas, then the piles and their long reflections. On a wide screen the spars stick out 0.6 on both sides. The painting is the last sail of the Temeraire. Nothing hangs from the sky, there is no nail, no clothes-peg and no easel.

**Signature idea: the world condenses out of steam, and every color makes it later.** At first there is only a river without banks: pearl above, pearl below, a pale disc. Each color does two things at once. A stain comes up in the mist, deepens, and turns out to be a ship, a fire, a hull on the mud: nothing slides in, nothing grows, things were there and the mist lets them go. And the evening moves on a step: the sun is a little lower, the sky a little warmer, the water follows. After two colors (the mist turns gold around the sun, then a full-rigged ship takes shape in it) the idea is clear.
The story under it: the real ship was towed up the Thames on 5 and 6 September 1838, with no masts left, by two tugs. Turner gave her masts back, kept one tug, and invented the sunset. So do we.

## How it is made

**Canvas and screen** (painting units, the canvas is 10 wide and 7.5 high, its middle is 0). Phone: the view goes from -12.1 to 10.9; free strips from 3.7 to 9.1 and from -3.7 to -9.1. Wide: x from -10.2 to 10.2, y from -6.1 to 5.4, pots below -4.3.
**Horizon:** 4.9 on a phone (the far river shows above the canvas, the near water below it), 0.7 on a wide screen.

- **Sky and water, one opaque plane, one shader.** Three real skies by Turner follow each other with `awake`: *pale* (upper 60 % of *Whalers*, Met), *gold* (upper 55 % of *The Approach to Venice*, NGA), *dusk* (upper 60 % of *Off the Nore*, YCBA, pink and violet). Crop away boats and horizon, stretch to 1024 x 768, lower the contrast by a third, bring the three to the same middle gray so a cross-fade never flashes. The water samples the same two pictures upside down, stretched 2.5 times vertically, 18 % darker, moved sideways by slow noise that gets wider toward the viewer. So sky and water always agree, at the price of four texture reads.
- **The sun** is a soft sprite plus a warm disc of light added in the sky shader. Height on a phone from 8.4 to 4.9 at x 2.9; on a wide screen from 4.4 to 0.7 at x 7.6. It moves with `awake`, over 6 seconds after each color.
- **Cut pieces.** Outline by hand in the way of `hokusai_views.py`, but with *soft* mattes: blur the mask by 6 to 14 pixels, then multiply by a matte computed from the difference with the local sky color, so rigging keeps its lines and the paint between the ropes disappears. Keep the reflection that Turner painted under each boat, faded to nothing over its length.
- **Arrival (`Condense`):** in the fragment shader, read the piece with a mip bias that goes from 6 to 0 while the presence goes from 0 to 1, with its color mixed toward the mist from 100 % to the haze of its depth (far 65 %, middle 35 %, near 10 %), and the alpha opened through soft noise. 5 seconds, no movement. Pictures need mipmaps and premultiplied alpha. This one shader is the whole look: build it first and judge it on a single ship.
- **The hour:** one uniform color multiplies all pieces (`#fff4e0`, `#ffd9a0`, `#d9a5a0`, `#8f93b5`), so ships from five different pictures share one light.

## Elements

Phone places as `x, y, height`, y is the foot of the thing. Nothing crosses the canvas.

| # | Element | From | Phone | Wide |
| --- | --- | --- | --- | --- |
| 1 | **The glow**: the mist turns gold around the disc, large | shader | whole sky, above | right third |
| 2 | Full-rigged ship, far, gray-blue, with its reflection | *Keelmen*, x 16-23 %, y 51-70 % | -2.4, 4.5, 2.4 | -7.4, 0.2, 2.6 |
| 3 | Great buoy and its small one, close, wet, a white touch on top | *Keelmen*, 16-23 %, 74-89 % | 3.6, -6.3, 1.6 | 6.6, -3.6, 1.7 |
| 4 | Distant bank with the spire of Rotherhithe, one blue-gray wash | by hand: one brush load, two drier passes | 0, 4.9, 1.3, whole width | same, at 0.7 |
| 5 | **Path of light** on the water, broken horizontal dashes of thick gold | strokes, additive, low | 2.9, from -4 to -9 | 7.6, from 0.6 to -4.2 |
| 6 | Fishing boat with a brown sail and its long reflection | *Dort*, 75-85 %, 66-88 % | 0.4, 4.2, 1.7 | 8.9, -0.6, 2.2 |
| 7 | Crimson cloud bank over the sun, large | *Temeraire*-like strokes: 40 long dry strokes fanning out from the sun | 1, 6.4, 1.8 | 6.8, 2.2, 2 |
| 8 | Two men in a boat, loading old timbers | *Teignmouth*, 3-50 %, 73-93 % | -2.7, -6.6, 2.2 | -7.8, -3.9, 2.4 |
| 9 | **Steam tug**, small and black, with one plume of rust-colored smoke | *Staffa*, 62-76 %, 57-76 %, recolored warm | -0.2, 4.6, 1.1 | -5.9, 0.4, 1.2 |
| 10 | **Hull on the stocks**, ribs open to the sky: the yard of the shipbreaker | *Teignmouth*, 65-93 %, 45-72 % | 3.6, 4.2, 2.6 | 8.8, 0.1, 3.2 |
| 11 | Low mist, one slow bank across the water in front of the far ships | 1 wide soft plane | 0, 4.6, 1.2 | 0, 0.3, 1.4 |
| 12 | Floating raft of planks with a man sitting on it | *Keelmen*, 61-78 %, 81-92 % | 1.3, -8.2, 1.3 | 8.4, -4.3, 1.2 |
| 13 | High blue clouds, scumbled, the first cool color of the evening | *Keelmen*, 10-60 %, 0-12 %, as an overlay | -2, 8.6, 1.8 | -6, 4.2, 1.6 |
| 14 | Dutch barge in full sail, becalmed, people on deck: the largest ship | *Dort*, 26-48 %, 29-92 % | -3.6, 4.1, 3.9 | -8.6, -1.4, 4.6 |
| 15 | Three gulls low over the water, loose white touches | 3 strokes each | -1.6, -5, 0.5 | -6.4, -1.9, 0.5 |
| 16 | Forest of masts and rigging, right | *Keelmen*, 72-100 %, 17-68 % | 4.6, 4.4, 4 | 9.6, 0.4, 4.4 |
| 17 | **Fires of the coal boats**: three small flames, rose smoke, a red trail on the water under each | glow sprites on 16 | on 16 | on 16 |
| 18 | Baskets and a round float on a tongue of wet mud | *Teignmouth*, 69-91 %, 88-97 % | -3.8, -9, 1 | -9.4, -4.6, 0.9 |
| 19 | Long smoke of a steamer already out of sight, drawn across the sky | *Staffa*, 47-70 %, 50-60 %, stretched | -1.2, 7.3, 1.1 | -6.6, 2.7, 1.1 |
| 20 | Fishing smack, yellow sail with a patch | *Shipping* (YCBA), 30-52 %, 20-76 % | 1.7, 4.5, 1.9 | 6, -0.4, 2 |
| 21 | Red in the water under the sun, wide warm washes, almost still | shader | right, below | right, below |
| 22 | Great ship at anchor, gray sails loosed, half out of the frame | *Keelmen*, 0-13 %, 33-70 % | -4.9, 4, 4.2 | -9.9, -1, 4.8 |
| 23 | Keelmen rowing home, black against the light | *Keelmen*, 62-68 %, 64-72 % | 0.6, -4.9, 0.8 | -5.9, -1.6, 0.8 |
| 24 | Riding lights: one lantern on each anchored ship, with its thread on the water | 5 tiny sprites | on 2, 14, 16, 22 | same |
| 25 | Anchor and chain on the mud, close | *Keelmen*, 94-100 %, 84-89 % | 4.3, -8.8, 1 | 9.3, -4.8, 0.9 |
| 26 | Evening blue coming down from the top of the sky | shader | top | top |
| 27 | Thin **moon**, scraped out of the paint, with a white trail on the left | sprite and dashes | -3.4, 8, 0.6 | -7, 4, 0.6 |

Draw order follows depth. Where a ship and the forest of masts meet, the mist of each depth keeps them apart.

**The finished painting:** the sun touches the water and spreads along the horizon. Then, far behind the canvas, a pale three-master made of nothing but light crosses the river from left to right: the Temeraire herself, cut out of the painting without her tug. On the canvas she is towed to her end; here she leaves the other way, toward the open sea, alone and without smoke. She takes 40 seconds and thins out in the sun. Eight bells ring once: on a ship, the end of the watch.

**What moves, and how:** drift. Everything that floats moves sideways by 0.03 to 0.08, in 9 to 14 seconds, each in its own time, and turns by less than half a degree. Mist slides from right to left, 0.1 unit per second. Smoke leans with it. Still: canvas, piles, hull, bank, mud.

## Music and ambience

One family: what Mendelssohn brought back from his journey to Britain in 1829. He went to Fingal's Cave by steamboat; Turner did the same in 1831 and painted the boat, which is our tug. Full orchestra, low strings and clarinets in front: no other painting has an orchestra.

- **Painting:** *Symphony No. 3 "Scottish"*, III. Adagio, A major. Musopen Symphony Orchestra.
- **Title:** *The Hebrides*, from 7:36 to 9:20 (two clarinets over still strings), 2 s fades, B minor and D major. Measured: this passage stays within 10 dB.
- **Finale:** *The Hebrides*, opening, 0:00 to 1:10, then a 6 s fade.
- **Dynamics:** an hour with headphones needs an even level. Bring the loud passages down before `loudnorm` (slow compressor: threshold about 6 dB above the median, ratio 3, attack 400 ms, release 3 s), low-pass at 6 kHz.
- **Measured on the Adagio** (5 s windows, against the median of -28 dB): calm song almost everywhere, but three march passages rise by 10 to 13 dB, at 2:25-3:05, 4:00-4:25 and 6:22-7:05. They are too dramatic here. Keep 0:00-2:22, 4:27-6:20 and 7:07-9:32, joined in the quiet moments with crossfades of 3 s: about 6:35 of music. Compare the pitch on both sides of each join (chroma of 2 s before and after): if two keys clash, keep the first and the last part only.
- **Ambience:** tide against wood. Low-passed noise under 500 Hz in slow unequal swells of 5 to 11 s, with rare soft drops on the piles (a 300 to 600 Hz blip, falling, at most 4 per minute, never at regular moments). No gulls, no creaking rope, no horn: anything recognizable gets tiring. It must not resemble the surf of The Great Wave: no breaking, no foam, no long silence.
- **Chimes:** all made of one bronze bell, muffled, as if heard through fog (partials 0.5, 1, 1.2, 1.5, 2, low-passed at 1.8 kHz), tuned to A. *Color finished:* two strokes, A3 and E4, over a breath of steam. *Awakening:* the breath of steam alone, 1.6 s. *Painting finished:* eight bells, in four pairs, 7 s, with a soft A major chord of strings under the last pair.

**Closing line:** see the card. It is Turner's own sentence about this painting, from the draft of a letter (about 1845), and not the verses of 1839 that were planned here.

**What to avoid:** storms, waves, rain, speed. A red "sunset wallpaper": the sky stays chalky, the crimson covers less than a tenth of it. Sharp cut-outs. A second Temeraire on the river: she is on the canvas, and once, as a ghost, at the end. From other paintings: the rail, boats and surf of The Great Wave (our boats have no outline and never enter from the side), the stars and lantern of The Starry Night.

## Sources

| Work | Page on Commons | License |
| --- | --- | --- |
| *Keelmen Heaving in Coals by Moonlight*, 1835, National Gallery of Art, Washington | `File:Joseph Mallord William Turner, Keelmen Heaving in Coals by Moonlight, 1835, NGA 1225.jpg`, 4000 x 2972 | CC0 |
| *The Approach to Venice*, 1844, NGA | `File:Joseph Mallord William Turner, Approach to Venice, 1844, NGA 117.jpg`, 4000 x 2651 | CC0 |
| *Whalers*, about 1845, The Met | `File:Whalers MET DP169567.jpg`, 3915 x 2938 | CC0 |
| *Dort or Dordrecht: The Dort Packet-Boat from Rotterdam Becalmed*, 1818, Yale Center for British Art | `File:Joseph Mallord William Turner - Dort or Dordrecht- The Dort Packet-Boat from Rotterdam Becalmed - Google Art Project.jpg`, 8377 x 5603 | Public domain |
| *Staffa, Fingal's Cave*, 1831-32, YCBA | `File:Joseph Mallord William Turner - Staffa, Fingal's Cave - Google Art Project.jpg`, 5259 x 3889 | Public domain |
| *Teignmouth, Devonshire*, YCBA | `File:Joseph Mallord William Turner - Teignmouth, Devonshire - Google Art Project.jpg`, 4879 x 3307 | Public domain |
| *Off the Nore*, YCBA | `File:Joseph Mallord William Turner - Off the Nore - Google Art Project.jpg`, 5281 x 3553 | Public domain |
| Mendelssohn, *The Hebrides*, Musopen Symphony Orchestra | `File:Mendelssohn - Hebrides Overture Fingal's Cave.ogg`, 11:23 (also as `... Op. 26 (Musopen Symphony).flac`) | Public domain, composition and recording |
| Mendelssohn, *Symphony No. 3*, III. Adagio, Musopen Symphony Orchestra | `File:Mendelssohn - Symphony No. 3 in A minor, Op. 56 'Scottish' - III. Adagio (Musopen Symphony).flac`, 9:32 | Public domain, composition and recording |

Facts (tow, tugs, masts, invented sunset, verses): Judy Egerton's catalogue, [National Gallery](https://www.nationalgallery.org.uk/paintings/catalogues/egerton-2000/the-fighting-temeraire). Commons limits fast downloads: one file at a time, and wait as long as the `Retry-After` answer says.

Copies 1280 wide of every picture are in `~/paint-by-number-night/notes/briefs-work/img/`. The percentages above were read on them: take them as a start, then draw the outline.

## Risks

- **Rigging that keeps a halo of the old sky.** Plan B: draw the far ships (2, 16, 22) by hand as one-color silhouettes in wash, traced over the picture, and keep cut pieces for 8, 10, 12 and 14, whose edges are solid.
- **Mud instead of mist.** Too many half-transparent layers over a warm sky turn brown. Keep the mist lighter and cooler than what it covers, and the number of haze planes at two.
- **An empty start that looks unfinished.** The pale sky must already show brushwork and scraping at full size, and the disc must be visible.
- **The sun close to the canvas** can fight with the numbers. Its halo stops 0.4 from the edge, and the sky is never brighter than the paper of the canvas.

## What was built, where it differs from the plan

The order of the elements and their places are in `elements.ts` and `fleet.ts`: the table above is the plan.

- **The evening** (`evening.ts`) is one object. Its hour is the share of elements that have arrived, so every color moves the sun, the sky, the water and the light on the ships. All ships read the same air as the river: that is what veils them.
- **The river** (`river.ts`) is the only large plane, and it is opaque. Sky, clouds, sun, moon, far bank, water, path of light, red water and mist are all in it. Nothing transparent covers the whole screen.
- **Five skies and waters from photographs, one light.** The clouds are ratios (middle gray changes nothing), so they never look pasted.
- **6, 20:** brown sail and smack both come from *Dort*. The sail in *Shipping* kept a dark sky between its ropes.
- **7:** the crimson bank is cut out of the painting itself.
- **19:** golden clouds instead of the long smoke, which read as a stain.
- **18, 23, 25 are gone:** baskets, keelmen and anchor were small and scattered. 24 elements remain, one for each color of Detailed.
- **The near water obeys one large thing (10):** the hull, seen close, cut by the left edge of the screen. The men on her mud, in the boat and on the raft are all about 0.4 to 0.9 units tall. The boat ends at its keel and gets the reflection of the game.
- **Near things hang from the lower spar**, so a tablet shrinks them together and the spar never cuts them.
- **The finale:** the mist takes the far ships back, then the Temeraire of the canvas itself, free of her tug, passes in front of where they were, whole for two thirds of 44 s. Her masts and yards are Turner's own strokes turned into light. The sails of *Whalers*, tried first, looked cut out of paper. On a phone she crosses above the canvas. On a wide screen she comes out from behind the canvas itself, as if she left the painting.
- **Bells:** one octave higher than planned (A4 and E5), so the small speaker of a phone can play them.
- **The far bank** is the skyline of Dordrecht in one wash, not Rotherhithe.
- **Music:** the Adagio is three parts joined on A major chords, 5 min 36 s. `flow` has no glow: it drew rings in the pale sky of the finished painting.

## Review checklist of `ART_DIRECTION.md`

- [x] **Recognizable without its title.** The steam tug, the pale three-master, the low sun and Turner's own skies. On the first pearl screen, before any color, it is only "a Turner".
- [x] **Signature idea clear after two colors.** The mist turns gold, then a ship takes shape in it.
- [x] **No shared toolkit visible.** No wall, easel, rail or clothes-peg: a sail laced between two piles, in the water.
- [x] **Phone and wide, standing and lying.** Seen in pictures only.
- [ ] **Numbers easy to read.** The tool measures 14 px (Cosy) and 11 px (Detailed) at the closest zoom, and they look clear in the pictures. Nobody has played it on a phone.
- [ ] **Colorblind, largest numbers, reduced motion.** Seen in pictures, not tried by hand.
- [ ] **Frame rate on a mid-range phone.** Not measured. One opaque screen-wide shader, then 11 pieces, 9 small lights, gulls and the sail. The shader reads up to about a dozen textures per pixel of water: look there first if the Galaxy A34 is slow.
- [ ] **Sounds heard a hundred times.** Only measured (level, peaks, highs, loops). Listen to the two joins of the Adagio, at about 2:01 and 3:21, and to the bells.
- [x] **Texts in French and English.** Read on a phone-sized screen.
- [x] **Sources and licenses in `CREDITS.md`.** One point for a human: the National Gallery claims rights on its photographs.
- [ ] **Play tested to the end.** Only by a script, which painted every region of both cuts through the same code as a tap. Not by a person.

## State and next step

Built and complete on the branch `night/fighting-temeraire`. Next: a person plays it on the phone, listens to it, and measures `bun run profile:android`.

Known limits: on a wide screen the great ship is cut by the left edge while painting, and is whole only in the last view. Weight: 10.2 MB, with 5.1 MB of sound.
