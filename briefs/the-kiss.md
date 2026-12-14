# The Kiss, Gustav Klimt, 1907-1908

[Selected motion study · The Hanging Meadow](the-kiss-v2/meadow/README.md) · [Play the sequence](the-kiss-v2/meadow/index.html) · [Three concepts](the-kiss-v2/README.md)

## Current game

**In one sentence:** above your canvas, in the dark, two golden trees grow toward each other, and you are the one who brings them together.

**Mood and time of day:** outside of time. A bronze night without sky. Warm, precious, held breath.

**Light:** none, only what gold gives back. One invisible lamp stands behind the player, and gold answers the hand: when the phone tilts (or the camera drifts), each leaf of gold catches the light in its turn, like a real gilded picture when one walks past it. Nothing else shines.

**Drawing language:** Klimt's own ornament. Thin even brown contours, flat enamel colors, gold laid in small squares whose joints stay visible, spirals pressed into it. No perspective, no shading, no cast shadow: everything is a surface. The ornaments come from his nine full-size working drawings for the Stoclet dining room (1910-1911), where he glued real gold and platinum.

**Palette:** bronze dark `#3b2e1a` (the void, speckled), leaf gold `#cfa23a`, ivory and black for *him*, and for *her* the enamels: red `#c8402c`, violet `#7d4fa0`, green `#3f8f5d`. One accent only, the silver-white of platinum, for a few dots.

**What holds the painting:** it is set like a stone in a jewel. A narrow band of beaten brass, hammered by hand, runs along its edges (0.35 wide above and below, 0.22 at the sides), with eight small claws folded over it, in the spirit of the metal frames that Georg Klimt made for his brother's *Judith* and *Pallas Athena*. It stands in the grass, at the very edge of the flower meadow. Behind it, nothing.

**Signature idea: the scene performs the kiss.** In the painting he is made of rectangles, black, white and silver; she of circles and flowers. The same is true around it. From the left comes his tree, with black and white blocks; from the right hers, with rings, eyes and flowers. Colors give in turn to one and to the other, and both lean over the canvas. Until the last color, a gap of bare darkness stays between the two highest branches. When the painting is finished they touch. After two colors (one golden branch from the left, one from the right, reaching for each other above the canvas) the idea is clear.

**How elements arrive: they are gilded.** First a thin brown contour fades in (0.6 s). Then the leaf is laid: small squares (0.22 unit), slightly turned, drop on the shape one after the other along the branch, each with a flash of light as it is pressed flat. Last, the enamel colors and the dots. 3 to 4 seconds, no movement of the shape itself. Nothing grows, nothing walks in: gold is applied by hand.

## How it is made

What was built. The first plan of the art director is in the history of this file (commit `a9ecba5`).

- **Canvas and screen** (the canvas is 10 x 10, its middle is 0). Phone: x from -5.3 to 5.3, y from -9.6 to 10.9. Wide: x from -13.7 to 13.7, y from -8.2 to 7.2. One plan of the trees for each shape of screen, `LANDSCAPE` and `PORTRAIT` in `treePlan.ts`. On a phone the two trunks stand at the edges and show at full width only in the finished scene, when the camera steps back.
- **The void and the meadow** are sewn from the paint of the canvas itself, piece by piece, along the line where two pieces agree (image quilting, `scenes/the_kiss.py`). The meadow is drawn as two sheets, behind and in front of the trunks, and its flowers open color family by color family.
- **Gold** (`goldLight.ts`): each leaf has its own slope and a crumpled surface. It shines when its slope meets the angle between the eye and the lamp. The eye is the camera, so the tilt of the phone moves the glints. The lamp also swings by itself, very slowly (26 and 37 s), so the glints live without a gyroscope and with reduced motion.
- **Branches** (`tendril.ts`, `goldRibbon.ts`): ribbons of leaf with a dark contour. All contours are drawn before all the gold, so two branches join like one drawing.
- **Canvas:** he and she are two areas with their own golds, and nothing moves on the finished canvas: `glow` draws waves on large bright surfaces.
- **Ornaments:** 57 pieces of enamel and gold cut out of five working drawings, on one picture. They are set in a branch, sit on it, hang from it or stand in the grass. Only the butterflies fly.

## Elements

He = left, she = right. Each color brings one or two.

| # | Who | Element | Place |
| --- | --- | --- | --- |
| 1, 2 | he, she | First great branch, with one large spiral | both sides of the canvas, then above it |
| 3 | | The meadow, only grass | from the left edge to the cliff |
| 4 | he | Black, white and silver blocks, two eyes, and the seal of nested triangles | set in his trunk |
| 5 | she | Rings, and the red disc | set in her trunk |
| 6 | | Blue flowers open in the meadow | |
| 7, 9 | he, she | Second branches, with small spirals | outside of the first; on a phone, above the canvas |
| 8 | he | The black falcon | on top of his great spiral, the only thing that sits on a branch |
| 10 | | Blue and violet bellflowers | at the foot of his tree |
| 11 | | Yellow, white and red flowers open | |
| 12, 13 | he, she | The thin arms that reach over the canvas. The gap stays between them | above the canvas |
| 14 | she | Butterflies, blue and red | around her tree |
| 15 | she | A golden eye in the heart of each of her spirals | |
| 16 | | Violet flowers open | |
| 17 | | Daisies and roses on stems | at the foot of her tree |
| 18, 20 | he, she | Moons, half black and half white, along his arm; green leaves along hers, with white roses set in it | above the canvas |
| 19, 23 | | Bush of roses; bush of violet buds | in front of the meadow |
| 21 | | Star flowers | in the grass |
| 22 | | Golden ivy on threads | over the edge of the cliff |
| 24 | | The aureole: gold splashed from a brush, denser near the canvas, and the dust that floats off it | behind the canvas |

A test keeps every ornament after the branch that carries it. Each color changes at least about a thousand pixels on a phone of 390 x 844.

Dropped from the first plan, because they floated or crowded the strip above the canvas: the colored bars, the squares with a fish and a bird, the hanging banner, the row of triangles and the claws of the setting. Dropped after the first review, because nobody could tell what they were: the black butterfly, and the eyes that sat on the branches.

**The finished painting:** the two thin arms grow the last 0.7 unit and wind around each other in one double spiral, as one ribbon of gold. From that point a slow wave of light runs down both trees to the meadow (5 s), leaf after leaf. Then single squares of gold come loose and fall in front of the void, turning, never in front of the canvas, for as long as the player looks.

**What moves, and how:** almost nothing, and that is the point: the *light* moves, not the things. Glints travel with the camera. Gold dust sinks 0.07 unit per second. The falcon never moves. About every 31 s, each butterfly in its turn folds its wings twice.

## Music and ambience

Brahms, *Clarinet Trio in A minor*, op. 114 (1891), by Paul Pitman (piano), Bang-Eun Lee (cello) and Michael Arnold (clarinet). Vienna, Klimt's city. Brahms's friend Eusebius Mandyczewski wrote to him that it is as though the instruments were in love with each other. Two voices, clarinet and cello, that answer each other and join: the music does what the scene does. The clarinet is the lead, and belongs to this painting alone.

- **Painting:** II. Adagio, D major, 7:44, whole. Measured: even (80 % of it stays within 10 dB), dark and round (center of the spectrum at 660 Hz, almost nothing above 3 kHz). The last 15 s fade by themselves. The silences at both ends of the recording are cut, and the first bars come back under the last chord: a silence would sound like a fault while one paints.
- **Title:** I. Allegro, from the start to 0:43 (cello alone, then clarinet), A minor, 4 s fade. The loud part begins at 0:45.
- **Finale:** III. Andantino grazioso, 0:00 to 1:12, A major, a slow waltz, 5 s fade.
- **Ambience:** a great quiet room: low air under 250 Hz, very soft, and at long unequal intervals (9 to 25 s) a faint rustle of gold leaf (noise of 2 to 4 kHz, 0.3 s, -45 dB). If the rustle can be recognized, lower it again.
- **Chimes:** rubbed glass, like a glass harmonica (sines with slow attack of 80 ms, partials 1, 2.0, 3.01, low-passed at 3 kHz), in D. *Color finished:* two notes that meet, A4 then F#4, over a soft D3; he is the low one, she the high one. *Awakening:* a brush laying leaf, two light strokes. *Painting finished:* two lines in contrary motion, D4 E4 F#4 going up and D5 C#5 A4 going down, ending together on F#4 with a wide D major chord, 6 s.

**Closing line:** "Whoever wants to know something about me, as an artist, the only notable thing, should look carefully at my pictures." Klimt, undated typescript, known as *Commentary on a non-existent self-portrait*. The German wording was read on the scan of the Wienbibliothek im Rathaus (AT-WBR-113407).

**What to avoid:** a gold frame with shine effects, glitter, lens flares, yellow instead of gold (gold is brown in the shade). The lovers from the working drawings (*Fulfilment* shows an embrace): take the ornaments of the robe only, never the figures, or the scene would tell the painting twice. Spirals that look like those of The Starry Night: Klimt's are even ribbons with a clear contour, flat, and they stand still.

## Sources

Pictures, all in the public domain (Klimt died in 1918). The working drawings belong to the MAK, Vienna, and were scanned for Google Arts & Culture. The originals are up to 50,000 pixels high: **ask Commons for a picture 3840 wide, never for the original.**

| Work | Page on Commons |
| --- | --- |
| *Expectation* | `File:Klimt - Expectation.jpg`, 31198 x 50770 |
| *Fulfilment* | `File:KlimtDieUmarmung.jpg`, 31044 x 50629 |
| *Rosebush* | `File:KlimtRosebush.jpg`, 31318 x 50811 |
| *Knight* (end wall) | `File:Klimt - Ritter Design.jpg`, 23845 x 51767 |
| *Tree of Life, part 4* | `File:Klimt - Nine Cartoons for the Stoclet Frieze- Part 4, Part of the tree of life (1910-11).jpg`, 4746 x 9000 |
| The painting itself, for its ground and its ivy | `File:The Kiss - Gustav Klimt - Google Cultural Institute.jpg`, 7376 x 7401 |

Music, recording CC0: `File:Brahms Clarinet Trio 1.oga` (7:48), `File:Brahms Clarinet Trio 2.oga` (7:55), `File:Brahms Clarinet Trio 3.oga` (4:53). All three are already in `~/paint-by-number-night/notes/briefs-work/audio/`, and the pictures at 1280 wide in `img/` beside it.

The metal frames of Georg Klimt: [Belvedere Research Journal](https://journals.ub.uni-heidelberg.de/index.php/brj/article/view/108089/103679). The sentence of Mandyczewski: [Clarinet Trio](https://en.wikipedia.org/wiki/Clarinet_Trio_(Brahms)).

## Risks

- **A catalog of ornaments** stuck on a brown wall. Everything must belong to one of the two trees or to the meadow: hung, perched, or set in a branch. If an ornament floats alone, remove it and give its color a branch.
- **Crowded above the canvas on a phone** (4 units of height). Look at the phone picture first. Bare darkness must still cover at least a third of the strip, and the gap in the middle must be read at a glance. Plan B: 13, 18 and 21 move to the meadow, as reflections of gold between the flowers.
- **Flat mustard gold.** It is won in the shader: strong differences between neighbor squares, dark joints, and a dark brown in the shade. Judge it on two pictures taken with the camera at two angles.
- **Too bright near the numbers.** The aureole stays under half the brightness of the paper.

## State and next step

Built from the scenery to the music. `bun run check:painting the-kiss` passes, with the `full` and `story` pictures. The `comfort` pictures (colorblind, large numbers, reduced motion) passed before the review, and were not taken again since the canvas was cut anew. What else is left needs a person:

1. **Listen.** Nobody has heard these sounds: they were only measured (loudness, highs, seams of the loops, clicks). First the rustle of gold leaf in the ambience, then the glass chime that ends each color.
2. **Hold it on the Galaxy A34.** Frame rate, and how the glints answer a real hand. They are tuned on pictures taken at fixed angles.
3. **Weight:** 11.6 MB, over the 10 MB of the budget. The whole Adagio is 3.7 MB of it: cutting it is a choice for the user.

Corrected after the first review (`reviews/the-kiss/round-1.md`): the canvas is still and sharp, he and she have their own golds (no region above 8.2 % of the canvas, none of the robes above 4.9 %), the gold behind them is cut into large calm patches, every ornament comes after its branch, every color can be seen on a phone, the music starts at once.

## Review checklist

Answered by the builder, from pictures and measurements. A box stays open where only a person or a phone can answer.

- [x] Recognizable without its title: the gold, the spirals and the flowers are Klimt's own.
- [x] The signature idea is clear after two colors: two golden spirals face each other over the canvas. That they will *touch* becomes clear later, with the two thin arms.
- [x] Side by side, nobody would guess a shared toolkit. The gold, the ribbons and the meadow exist only here.
- [x] Phone, wide, lying phone and tablet. On a phone the trunks show at full width only in the finished scene.
- [x] Numbers are easy to read in both cuts: 11.0 px in Cosy and 9.6 px in Detailed for the smallest, at the closest zoom.
- [ ] Colorblind mode, the largest numbers and reduced motion: seen before the review, not since the canvas was cut anew.
- [ ] Frame rate on a mid-range phone: not measured. There are few large transparent layers: the two sheets of the meadow and the finished scene are the ones to watch.
- [ ] Sounds that can be heard a hundred times: nobody has heard them, only measured them.
- [x] Texts in French and in English, read again. The quote was read in German on the scan.
- [x] Every source and license is in `CREDITS.md`.
- [ ] Play tested to the end: the picture tool fills the regions through the code, and taps one like a player. Nobody played it whole.
