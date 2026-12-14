# Autumn, from The Four Seasons, Giuseppe Arcimboldo, 1573

[Playable pilot · The Last Vintage](autumn-v2/vintage/README.md) · [Three settings for the second pass](autumn-v2/README.md) · [Compare the canvases](autumn-v2/index.html)

Development and the [preview](https://test.moinvaziri.fr/tests/visual/pictures/vintage/index.html?painting=autumn) use The Last Vintage with the front-facing vine easel. The game keeps both original region maps.

## Standard release

**In one sentence:** a giant puts himself together out of the harvest, one fruit at a time, around the painting he is holding, and opens his eyes when it is finished.

**Mood and time of day:** evening in a wine cellar after the last cart came in. Generous, silent, a little absurd. The player smiles.

**Light:** one broad soft light from the upper left, the light of a still life. It models every fruit, with a white point on each grape. The rest sinks into a dark the color of wine lees.

**Drawing language:** oil paint of the 16th century, exact and polished: each thing is painted for itself, with its own skin, bloom, stalk and bruise. The pieces are Arcimboldo's own fruits, cut out of two other heads he painted. Their edges are clean, each one throws a soft dark shadow on its neighbor, and a piece only makes sense with the others around it.

**Palette:** lees of wine `#2a1418` (background), straw gold `#c79a45`, cabbage green `#7fa36a`, peach skin `#c65f45`. The accent is the pale yellow-green of white grapes held against the light, `#bcc665`. Red stays inside the fruits: it is already the accent of three other paintings.

**What holds the painting:** a vat. Broad oak staves, a hoop of split willow, and an old plank across the rim: the canvas stands on the plank, the fruits lie under it. In the painting Autumn wears a broken barrel as a doublet; here a vat of the same wood waits under him. The grain of the wood is sampled from that barrel, everything else is drawn by code.

**Signature idea: everything is a fruit until it is a face.** Each color brings a thing from the harvest. It falls or rolls in with its true weight, bumps its neighbors, and settles in the one place where it is also a part of somebody: a melon is a forehead, a pear is a nose, two peaches are cheeks, pea pods are closed eyelids. His head rises above the canvas, as if he were looking over its top edge, but he is asleep. Nothing says so at first: a melon with black grapes, then millet and a pomegranate, are only a heap of beautiful fruit behind the canvas. Around the middle of the game two peaches and a pear arrive at once, and somebody is there.
It is the god Vertumnus, as Arcimboldo painted him in 1591 with the features of his emperor Rudolf II. The painting on the canvas is a profile; the giant is seen from the front, so the two never repeat each other.

**How elements arrive:** by gravity. Falls from above (0.5 s, accelerating), one low bounce, then the neighbors give way by 0.04 and come back. Round things roll in along the top edge of the canvas or along the floor and stop against what is there. Straw and leaves fall slower and swing. Nothing fades in, nothing grows.

## How it is made

**The head** is the geometry of *Vertumnus* itself: every piece keeps the place Arcimboldo gave it, in hundredths of the width of that portrait, and the whole portrait is placed on the screen. The face is his, and it was composed whole on both screens before it was cut into elements. Tables of every piece and its place: `src/levels/autumn/harvest.ts`. Outlines of the cuts: `tools/pipeline/scenes/autumn_shapes.py`.

- **Phone:** he is behind the canvas and looks over its upper edge, 12.1 wide. While painting one sees the crown, the brow, the closed eyes and the top of the nose. At the end he **rises by 2.35**, and the nose, the moustache and the mouth come out: the player sees the whole face only then.
- **Wide screen:** he is a bust at the left of the canvas, leaning from behind it, face to face with the profile of Autumn. The chest is a gourd, the shoulders are cabbage leaves, the neck is made of squash and celery. At the right, a great sheaf of wheat, two apples and an artichoke on a bed of cabbages balance him. Until the neck and the cheeks come together, he is only a low heap. (First plan: a body 20 wide with the canvas on its chest. The head was too small and hidden: refused.)
- **A pile obeys weight.** While the cheeks, the beard or the neck are missing, what lies on them lies lower. When they slip in, the head is pushed up.
- **Holes:** what is behind a piece is painted with `cv2.inpaint` and its own colors spread under the edge. Each piece carries its contact shadow in its own picture.
- **Background:** one opaque plane, lees of wine, with the weave of an old canvas. No wall, no shelf, no window.

## Elements

In this order (24, the detailed cut has 23 colors). One color brings one or two of them.

| # | What falls | What it is for him | Phone | Wide |
| --- | --- | --- | --- | --- |
| 1 | **Ribbed melon**, rolls in from the left | forehead | head | head, and the gourd of his chest |
| 2 | Two apples | | in the vat | at the foot of the sheaf |
| 3 | Savoy cabbage | shoulder | in the vat | great leaf, pale cabbage, savoy; two more carry the fruits at the right |
| 4 | **Black grapes**, two bunches | hair on both temples | head | head |
| 5 | Two onions | shoulder | in the vat | shoulder |
| 6 | **Golden millet** | hair on the brow | head | head |
| 7 | Pomegranate, green pears | side of the hat | head | head |
| 8 | Green grapes | side of the hat | head | head |
| 9 | Artichoke, and the husk of a chestnut | chin | in the vat | on the cabbages, and the chin |
| 10 | Squash, celery, turnip, pale onion | neck: only now, or he would stand there too early on a wide screen | in the vat | neck |
| 11 | **Two peaches and a pear** | cheeks and nose: somebody is there | head | head |
| 12 | **Sheaf of wheat** | | on his hat, and three ears on the rim | the whole right side |
| 13 | Maize | ear | head | head |
| 14 | Bunch of grapes with its leaves | | over the rim | shoulder |
| 15 | White grapes, plums | top of the hat | head | head |
| 16 | Black grapes, or leeks | collar | grapes over the rim | leeks, collar |
| 17 | **Pea pods** | eyelids, closed: he sleeps | head | head |
| 18 | Olives, yellow grapes | side of the hair | head | head |
| 19 | Ears of wheat, like arrows | rays of his crown | head | head |
| 20 | Peppers, and two roots | moustache | peppers on the rim | peppers on the rim, moustache |
| 21 | Ears of wheat | eyebrows, last rays | head | head |
| 22 | Cherries, rowan | mouth, jewels | head | head |
| 23 | Fig, rosehips | earring | head | head |
| 24 | Ivy | feather of the hat | head, and over the rim | head |

**The finished painting:** he raises his head, and the light reaches him a little better. The pea pods lift. Under them are two black cherries with a wet light on them: he looks at the painting, then at the player, and the peaches and the moustache rise, which is a smile. Then a few vine leaves come down, one by one, very slowly, behind everything. He blinks once in a while. He says nothing, and he does not come nearer.

**What moves, and how:** weight. While he sleeps, everything is perfectly still between two arrivals, like a still life. Nothing breathes: breathing belongs to *The Large Blue Horses*. Only now and then, every 21 s, one thing gives way under its own weight: a grape turns on its stalk, an ear of wheat sinks and springs back.

## Music and ambience

Heinrich Isaac, *Innsbruck, ich muss dich lassen*, about 1495, the farewell song of the court of Maximilian I. Arcimboldo worked for Maximilian's descendants in Vienna and Prague. One family made from one melody, rendered by code. Lead: the **hammered dulcimer** (Hackbrett), the instrument of the Alpine countryside. Transposed to **E flat major**: the notes below are written in F, as in the source; play everything two half-tones lower. (F belongs to *Red Balloon*, and the lower pitch is rounder.)

- **Exact notes:** the four voices are written out in the score of the [Wikipedia article](https://en.wikipedia.org/wiki/Innsbruck,_ich_muss_dich_lassen) (LilyPond, read with `?action=raw`). The music is in the public domain; type the notes again from it. Upper voice, in half notes = 1: `F4 2, F4 1, G4 1, A4 2, C5 2, Bb4 2, A4 2, rest 1, A4 1, C5 1.5, Bb4 .5, G4 2, A4 2, F4 2, E4 2, rest 1, F4 1, G4 1, F4 1, E4 1, F4 1, G4 2, rest 1, G4 1, F4 1, G4 1, A4 2, C5 2, Bb4 2, A4 2, rest 1, A4 1, C5 1.5, Bb4 .5, G4 2, A4 2, F4 2, E4 2`, then the closing phrase, sung twice: `rest 1, E4 1, F4 1, G4 1, A4 2, Bb4 1.5, A4 .5, G4 1, F4 1, G4 1.5, F4 .5, F4 2, E4 1, F4 2`.
- **Painting:** like the giant, the music puts itself together. Half note = 61. Verse 1: melody alone. Verse 2: with the bass, plucked by a deep wire-strung instrument. Verse 3: the two middle voices join on a soft harp. Verse 4: middle voices only, the melody is left out and remembered. Verse 5: melody in small running notes (passing notes between the main ones, the usual "divisions" of the time). About 7 min 30, loop on the rest.
- **Title:** verse 1 and the last phrase of verse 3. **Finale:** the same tune turned into a dance in three beats, with a small drum and all instruments: German musicians of the time often did this with a dance, and called the second part *Proporz*.
- **Rendering the dulcimer:** a sum of harmonics (`tools/pipeline/build_dulcimer_audio.py`), two strings per note 1.4 cents apart (more, and they cancel each other), struck by a soft leather hammer, long ring (5 to 6 s), gentle double stroke on long notes (the second at 60 %). Soft low-pass at 5.6 kHz. It must be darker and rounder than the koto, with no bending of notes and no empty silences.
- **Ambience:** the cellar. Deep room tone under 180 Hz, and casks that settle: one soft wooden knock (90 to 160 Hz, 80 ms) every 12 to 35 s, with a short echo. No dripping, no crackling fire.
- **Chimes**, in E flat: *Color finished:* a soft thud, then `Eb3 G3 Bb3` on the dulcimer. *Awakening:* three apples rolling on wood. *Painting finished:* a run up the dulcimer from Eb3 to Eb5, a chord, and a small drum roll that ends on one stroke.

**Closing line:** Gregorio Comanini, *Il Figino*, Mantua 1591, where the painted god himself speaks: "Vario son da me stesso, / E pur, sì vario, un solo / Sono". Read in the transcription of the Fondazione Memofonte. The poem is about the *Vertumnus*, so the credit says "another of these heads". Our translation.

**What to avoid:** a cartoon: no mouth that talks, no googly eyes, no bouncing in rhythm. Baskets, a table, a shelf, a rustic kitchen: that would be a still life, not a person. Fruits and flowers of other seasons that catch the eye (the lilies and roses of *Vertumnus* stay out). Pieces of the painting itself around the canvas.

## Sources

| Work | Page on Commons | License |
| --- | --- | --- |
| *Vertumnus*, 1591, Skokloster Castle, Sweden | `File:Vertumnus årstidernas gud målad av Giuseppe Arcimboldo 1591 - Skoklosters slott - 91503.jpg`, 11795 x 14623 (ask for 3840 wide) | Public domain |
| *Four Seasons in One Head*, about 1590, National Gallery of Art, Washington | `File:Giuseppe Arcimboldo, Four Seasons in One Head, c. 1590, NGA 142008.jpg`, 2904 x 4000 | CC0 |

No work from an Italian museum. Copies 1280 wide are in `~/paint-by-number-night/notes/briefs-work/img/`.

## Review checklist

Answered by the builder from pictures and measures. Nobody has played it on a real phone, and nobody has heard it.

- [x] Recognizable without its title: the giant is made of Arcimboldo's own fruits, at the places he gave them.
- [ ] The signature idea is clear after two finished colors: **no, on purpose.** Two colors show that fruits roll and fall into a heap. The face comes with the cheeks and the nose (color 8 of 18, 11 of 23), the whole of it only at the end.
- [x] Side by side with the other paintings, nobody would guess they share a toolkit.
- [x] Looks right on a phone, a wide screen, a phone lying down and a standing tablet. On the tablet and on short phones the top of the crown is out of the screen.
- [x] Numbers are easy to read in Cosy. In Detailed the smallest ones need the zoom, like in the other paintings.
- [x] Works with colorblind mode, the largest numbers and reduced motion (pictures).
- [ ] Holds the frame rate on a mid-range phone: **not measured.** About 55 small transparent pieces from two pictures, and one large opaque ground.
- [ ] Every sound can be heard a hundred times: **not heard**, only measured (loudness, peaks, high sounds, seams).
- [x] Texts read well in French and in English.
- [x] Every source and license is in `CREDITS.md`.
- [ ] Play tested to the end: by the picture tool in both cuts, not by a person.

## State and next step

Round 1 of the review is applied, except its point 7 (eyes wider open and bags that rise less on a phone): the coordinator asked to leave the face and the awakening as they are. It is the user's choice.

Finished by the builder, not validated by a person. Next: listen to the seven sounds, then play it on both test phones and look at the frame rate when several fruits land together.

Doubts: the giant could frighten a young player (then hide more of him, `PHONE.rise` in `giantPlaces.ts`); the dulcimer is computed and may sound thin on a small speaker.
