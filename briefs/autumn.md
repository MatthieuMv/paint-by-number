# Autumn, from The Four Seasons, Giuseppe Arcimboldo, 1573

**In one sentence:** a giant puts himself together out of the harvest, one fruit at a time, around the painting he is holding, and opens his eyes when it is finished.

**Mood and time of day:** evening in a wine cellar after the last cart came in. Generous, silent, a little absurd. The player smiles.

**Light:** one broad soft light from the upper left, the light of a still life. It models every fruit, with a white point on each grape. The rest sinks into a dark the color of wine lees.

**Drawing language:** oil paint of the 16th century, exact and polished: each thing is painted for itself, with its own skin, bloom, stalk and bruise. The pieces are Arcimboldo's own fruits, cut out of two other heads he painted. Their edges are clean, each one throws a soft dark shadow on its neighbor, and a piece only makes sense with the others around it.

**Palette:** lees of wine `#2a1418` (background), straw gold `#c79a45`, cabbage green `#7fa36a`, peach skin `#c65f45`. The accent is the pale yellow-green of white grapes held against the light, `#bcc665`. Red stays inside the fruits: it is already the accent of three other paintings.

**What holds the painting:** a vat. Broad oak staves, two hoops of split willow, the rim just under the canvas: it stands in the vat like grapes ready to be pressed. In the painting Autumn wears a broken barrel as a doublet; here the same barrel is the doublet of the giant, and the canvas is his chest. On a phone: rim at -6.2, staves down to the bottom of the screen. On a wide screen the vat is 12 wide, from -6.2 to -9.8.

**Signature idea: everything is a fruit until it is a face.** Each color brings a thing from the harvest. It falls or rolls in with its true weight, bumps its neighbors, and settles in the one place where it is also a part of somebody: a melon is a forehead, a pear is a nose, two peaches are cheeks, pea pods are closed eyelids. His head rises above the canvas, as if he were looking over its top edge, but he is asleep. His shoulders and sleeves are on both sides, his doublet below. After two colors (a melon, then a pear between two peaches) the player sees the beginning of a face, and waits for the next piece.
It is the god Vertumnus, as Arcimboldo painted him in 1591 with the features of his emperor Rudolf II. The painting on the canvas is a profile; the giant is seen from the front, so the two never repeat each other.

**How elements arrive:** by gravity. Falls from above (0.5 s, accelerating), one low bounce, then the neighbors give way by 0.04 and come back. Round things roll in along the top edge of the canvas or along the floor and stop against what is there. Straw and leaves fall slower and swing. Nothing fades in, nothing grows.

## How it is made

**Canvas and screen** (the canvas is about 10 x 12, its middle is 0). Phone: free strips from 6 to 9.1 and from -6 to -9.1; the scene continues behind the buttons up to 10.9. Wide: x from -16.4 to 16.4, y from -9.8 to 8.7, pots below -6.9.

- **The head.** Use the geometry of *Vertumnus* as it is, so the face is Arcimboldo's and cannot fail. Place the whole picture so that its line at 32 % of the height falls on the top edge of the canvas, with the middle of the nose (45 % of the width) at x 0. Phone: picture 12.4 wide and 15.3 high. Wide: 10 wide and 12.3 high. Below that line it is hidden by the canvas. Then cut the pieces one by one at these places, and each one knows where to land: `x = (px - 45) * width / 100`, `y = edge + (32 - py) * height / 100`.
- **Holes.** When one fruit is taken away, what is behind it must exist. Order the layers from back to front, paint the missing part of each piece with `cv2.inpaint` (radius 12) and a few strokes of `BrushCanvas` in its own colors, and check by showing the pieces alone.
- **Shadows between pieces:** each piece carries a soft contact shadow (its own alpha, blurred, moved 0.06 down and to the right, lees color, 55 %), drawn just behind it.
- **Background:** one opaque plane, lees of wine, slightly lighter at the left, with the brown craquelure and the vertical brush of an old panel. No wall, no shelf, no window.
- **The vat:** drawn by code. 13 staves with long grain strokes, darker at the joints, a scar or a nail here and there; hoops of two twisted willow stems with bark, as in the painting.

## Elements

V = *Vertumnus*, S = *Four Seasons in One Head*; `px` then `py` in % of the picture. Head pieces go to their place by the formula above. Others: phone and wide places as `x, y, height`.

| # | What falls | What it is for him | Cut | Phone | Wide |
| --- | --- | --- | --- | --- | --- |
| 1 | **Ribbed melon**, rolls along the edge of the canvas and stops in the middle | forehead | V 35-58, 12-25 | head | head |
| 2 | **A pear between two peaches** | nose and cheeks, half hidden | V 31-63, 24-38 | head | head |
| 3 | Savoy cabbage, a heavy thud | at his foot | V 18-34, 85-100 | -3.7, -9, 2.3 | -7.6, -9.4, 3 |
| 4 | **Black grapes**, two big bunches | hair on both temples | V 57-71, 14-31 and 27-33, 17-31 | head | head |
| 5 | Two pea pods | eyelids, closed: he sleeps | V 34-42, 24-27 and 49-60, 24-28, lowered by 1.5 % to cover the eyes | head | head |
| 6 | **Sheaf of wheat**, large, swings as it lands | left sleeve | S 15-40, 67-100 | -4.6, -7.6, 1.6, lying on the rim | -8.3, -7.2, 8 |
| 7 | Ear of maize in its leaves | right ear | V 66-79, 21-36 | head | head |
| 8 | Two big onions with their roots, roll in from the right | buttons of the doublet | V 62-80, 57-69 | 3.2, -8.4, 1.5 | 7.4, -9, 2.1 |
| 9 | Golden millet, a whole fringe at once | hair on the brow | V 32-51, 0-13 | head | head |
| 10 | **Great green cabbage leaf** | left shoulder | V 0-21, 60-88 | hidden, only its edge at -5.2, -5.9 | -7.6, 1.6, 6 |
| 11 | White grapes with their leaf | bunch over the left ear | S 7-24, 13-33 | -3.9, 7.4, 2.6 | -3.9, 6.2, 2.4 |
| 12 | Head of garlic | a button | V 45-53, 53-60 | 0.2, -7.3, 0.9 | 0.4, -7.6, 1.1 |
| 13 | Ten ears of wheat, one after the other, like arrows | rays of his crown | V 9-30, 8-30 and 68-90, 18-26 | head | head |
| 14 | **Artichoke**, dark, large | right shoulder | V 78-94, 62-81 | 4.4, -9.3, 1.9 | 7.6, 2.2, 5 |
| 15 | Pomegranate and green pear | side of the hat | V 22-38, 8-19 | head | head |
| 16 | **Second sheaf** | right sleeve | S 56-86, 63-100 | 2.2, -7.5, 1.4, lying on the rim | 8.5, -7.2, 8 |
| 17 | Branch of olives with its leaves | left ear | V 18-32, 29-38 | head | head |
| 18 | Two red apples, bounce twice | at his foot | S 47-62, 21-31 and 65-77, 28-38 | -1.6, -9.2, 1.2 | -3.6, -9.6, 1.7 |
| 19 | Ribbed squash with a long neck, lies down slowly | belt | V 53-66, 49-67 | 0.6, -9, 1.4 | 3.4, -9.2, 2 |
| 20 | Bunch of pale grapes and three plums | top of the hat | V 49-63, 0-19 | head | head |
| 21 | Leeks, thrown over the shoulder | collar | V 66-91, 45-63 | on the rim, 4.2, -6.5, 1 | 5.9, 3.2, 3.2 |
| 22 | Fig, splits a little when it stops | earring | V 63-73, 31-45 | head | head |
| 23 | Two red peppers on their stalk | hung on the hoop | V 32-42, 83-99 | -0.9, -7.9, 1.2 | -1.6, -8.4, 1.6 |
| 24 | Ears of wheat, two, placed with care | eyebrows | V 33-59, 21-25 | head | head |
| 25 | Chestnut in its open husk | brooch | V 40-54, 44-55 | 1.8, -6.6, 0.9 | 2, -6.9, 1.2 |
| 26 | Ivy, falls in one long garland | feather of the hat | S 38-70, 5-22 | 2.8, 8.9, 2, turned | 2.4, 7, 1.8, turned |

On a wide screen, shoulders, sleeves and collar make a body about 20 wide, with the canvas on its chest and the head above it. This is the picture to check first.

**The finished painting:** the pea pods lift. Under them are two black cherries with a wet light on them: he looks down at the painting, then at the player, and the peaches rise by 0.1, which is a smile. Then a few vine leaves come down, one by one, very slowly, behind everything. He blinks once in a while. He says nothing, and he does not come nearer.

**What moves, and how:** weight. While he sleeps, everything is perfectly still between two arrivals, like a still life. Nothing breathes: breathing belongs to *The Large Blue Horses*. Only now and then, every 15 to 40 s, something gives way under its own weight: a grape turns on its stalk, an ear of wheat sinks and springs back. When the phone tilts, the grapes and the fig hang a little off the vertical and swing back twice.

## Music and ambience

Heinrich Isaac, *Innsbruck, ich muss dich lassen*, about 1495, the farewell song of the court of Maximilian I. Arcimboldo worked for Maximilian's descendants in Vienna and Prague. One family made from one melody, rendered by code. Lead: the **hammered dulcimer** (Hackbrett), the instrument of the Alpine countryside. Transposed to **E flat major**: the notes below are written in F, as in the source; play everything two half-tones lower. (F belongs to *Red Balloon*, and the lower pitch is rounder.)

- **Exact notes:** the four voices are written out in the score of the [Wikipedia article](https://en.wikipedia.org/wiki/Innsbruck,_ich_muss_dich_lassen) (LilyPond, read with `?action=raw`). The music is in the public domain; type the notes again from it. Upper voice, in half notes = 1: `F4 2, F4 1, G4 1, A4 2, C5 2, Bb4 2, A4 2, rest 1, A4 1, C5 1.5, Bb4 .5, G4 2, A4 2, F4 2, E4 2, rest 1, F4 1, G4 1, F4 1, E4 1, F4 1, G4 2, rest 1, G4 1, F4 1, G4 1, A4 2, C5 2, Bb4 2, A4 2, rest 1, A4 1, C5 1.5, Bb4 .5, G4 2, A4 2, F4 2, E4 2`, then the closing phrase, sung twice: `rest 1, E4 1, F4 1, G4 1, A4 2, Bb4 1.5, A4 .5, G4 1, F4 1, G4 1.5, F4 .5, F4 2, E4 1, F4 2`.
- **Painting:** like the giant, the music puts itself together. Half note = 50. Verse 1: melody alone. Verse 2: with the bass, plucked by a deep wire-strung instrument. Verse 3: the two middle voices join on a soft harp. Verse 4: middle voices only, the melody is left out and remembered. Verse 5: melody in small running notes (passing notes between the main ones, the usual "divisions" of the time). Verse 6: as 2, an octave lower. About 7 min, loop on the rest.
- **Title:** verse 1 and the last phrase of verse 3. **Finale:** the same tune turned into a dance in three beats, with a small drum and all instruments: German musicians of the time often did this with a dance, and called the second part *Proporz*.
- **Rendering the dulcimer:** the Karplus-Strong string of `build_wave_audio.py`, two strings per note tuned 4 cents apart, struck by a soft leather hammer: excitation low-passed at 1.6 kHz, longer ring (5 to 7 s), gentle double stroke on long notes (the second at 60 %). Low-pass everything at 4 kHz. It must be darker and rounder than the koto, with no bending of notes and no empty silences.
- **Ambience:** the cellar. Deep room tone under 180 Hz, and casks that settle: one soft wooden knock (90 to 160 Hz, 80 ms) every 12 to 35 s, with a short echo. No dripping, no crackling fire.
- **Chimes**, in E flat: *Color finished:* a soft thud, then `Eb4 G4 Bb4` on the dulcimer. *Awakening:* three apples rolling on wood. *Painting finished:* a run up the dulcimer from Eb3 to Eb5, a chord, and a small drum roll that ends on one stroke.

**Closing line:** to take from Gregorio Comanini's poem about the *Vertumnus* (printed in *Il Figino*, Mantua, 1591), where the painted god himself speaks to the visitor. Check the Italian text in a digitized copy before quoting it. Fact for the card: Comanini also tells that Arcimboldo looked for a way to write music with colors, and had them played on a harpsichord at the court.

**What to avoid:** a cartoon: no mouth that talks, no googly eyes, no bouncing in rhythm. Baskets, a table, a shelf, a rustic kitchen: that would be a still life, not a person. Fruits and flowers of other seasons that catch the eye (the lilies and roses of *Vertumnus* stay out). Pieces of the painting itself around the canvas.

## Sources

| Work | Page on Commons | License |
| --- | --- | --- |
| *Vertumnus*, 1591, Skokloster Castle, Sweden | `File:Vertumnus årstidernas gud målad av Giuseppe Arcimboldo 1591 - Skoklosters slott - 91503.jpg`, 11795 x 14623 (ask for 3840 wide) | Public domain |
| *Four Seasons in One Head*, about 1590, National Gallery of Art, Washington | `File:Giuseppe Arcimboldo, Four Seasons in One Head, c. 1590, NGA 142008.jpg`, 2904 x 4000 | CC0 |

No work from an Italian museum. Copies 1280 wide are in `~/paint-by-number-night/notes/briefs-work/img/`.

## Risks

- **The face looks at the player for an hour.** He sleeps with his lids down, and the head stays 20 % darker than the canvas. If the reviewers find him frightening, tilt the head forward: hide more of it (edge of the canvas at 29 %), so that only the forehead, the lids and the crown remain.
- **Crumbling cut-outs** (halos of the green-black background around the wheat). For the ears of wheat and millet, keep a dark edge: the background of the scene has the same value, so a soft matte is enough.
- **Order of layers when pieces arrive in another order than depth.** Draw by depth, not by arrival, and let pieces that land behind slide down from above.
- **Wide screen, head too small for the body.** Enlarge the crown (4, 13, 20) by up to 25 % around the forehead before changing the face.
