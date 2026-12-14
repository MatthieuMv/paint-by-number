# The Kiss, Gustav Klimt, 1907-1908

**In one sentence:** above your canvas, in the dark, two golden trees grow toward each other, and you are the one who brings them together.

**Mood and time of day:** outside of time. A bronze night without sky. Warm, precious, held breath.

**Light:** none, only what gold gives back. One invisible lamp stands behind the player, and gold answers the hand: when the phone tilts (or the camera drifts), each leaf of gold catches the light in its turn, like a real gilded picture when one walks past it. Nothing else shines.

**Drawing language:** Klimt's own ornament. Thin even brown contours, flat enamel colors, gold laid in small squares whose joints stay visible, spirals pressed into it. No perspective, no shading, no cast shadow: everything is a surface. The ornaments come from his nine full-size working drawings for the Stoclet dining room (1910-1911), where he glued real gold and platinum.

**Palette:** bronze dark `#3b2e1a` (the void, speckled), leaf gold `#cfa23a`, ivory and black for *him*, and for *her* the enamels: red `#c8402c`, violet `#7d4fa0`, green `#3f8f5d`. One accent only, the silver-white of platinum, for a few dots.

**What holds the painting:** it is set like a stone in a jewel. A narrow band of beaten brass, hammered by hand, runs along its edges (0.35 wide above and below, 0.22 at the sides), with eight small claws folded over it, in the spirit of the metal frames that Georg Klimt made for his brother's *Judith* and *Pallas Athena*. It stands in the grass, at the very edge of the flower meadow. Behind it, nothing.

**Signature idea: the scene performs the kiss.** In the painting he is made of rectangles, black, white and silver; she of circles and flowers. The same is true around it. From the left comes his tree, with black and white blocks; from the right hers, with rings, eyes and flowers. Colors give in turn to one and to the other, and both lean over the canvas. Until the last color, a gap of bare darkness stays between the two highest branches. When the painting is finished they touch. After two colors (one golden branch from the left, one from the right, reaching for each other above the canvas) the idea is clear.

**How elements arrive: they are gilded.** First a thin brown contour fades in (0.6 s). Then the leaf is laid: small squares (0.22 unit), slightly turned, drop on the shape one after the other along the branch, each with a flash of light as it is pressed flat. Last, the enamel colors and the dots. 3 to 4 seconds, no movement of the shape itself. Nothing grows, nothing walks in: gold is applied by hand.

## How it is made

**Canvas and screen** (the canvas is 10 x 10, its middle is 0). Phone: x from -5.3 to 5.3, free strips from 5 to 9.1 and from -5 to -9.1. There is nothing at the sides, so the kiss happens *above* and the meadow lies *below*. Wide: x from -13.7 to 13.7, y from -8.2 to 7.2, pots below -5.8: trunks on both sides, crowns above, the gap over the middle of the canvas at y 6.1.

- **The void:** one opaque plane. Bronze brown with square cloudy patches of 1.5 units (tarnished leaf, exactly the ground of the painting), and a spray of gold specks in three sizes, denser near the canvas. Painted once in Python: 1024 x 1024, `numpy` noise on a jittered grid, then 9000 specks with a log-normal size.
- **Gold (`GoldLeaf`, one shader for all pieces).** Each piece has a color picture and a small data picture: red and green give the slope of each leaf square (random, at most 9 degrees), blue gives the order of laying. The light of a pixel is `base * (0.55 + 0.75 * pow(max(dot(normal, halfway), 0), 24))`, with the real position of the camera, so the drift and the gyroscope make the squares glint one by one. With reduced motion the gold keeps the slow drift of the camera. Clamp at the brightness of the canvas paper.
- **Branches:** spirals drawn by code, not cut out. A branch is an arc that ends in a spiral of 2.5 to 4 turns, thick at the root (0.5 unit), thin at the tip (0.08), with two to four smaller spirals leaving it on the outside of the curve. Contour brown `#6b4a1e`, 2 pixels, wobbling by half a pixel. His spirals end in a square, hers in a ring. Klimt's branches never cross: they touch and turn away. Check this on the drawing of both layouts.
- **Ornaments:** cut out of the working drawings below, at high resolution, with clean edges (they are enamels, not mist). Remove the tan paper between the parts by color distance; where gold dots are faded, lay `GoldLeaf` over them with the same shape.
- Two layouts of the trees, `portrait` and `landscape`, at 2048 wide each, drawn from the same functions. Only one is loaded.

## Elements

Phone places as `x, y, height` (y is the foot). He = left, she = right.

| # | Who | Element | How, from where | Phone | Wide |
| --- | --- | --- | --- | --- | --- |
| 1 | he | **First great branch**, one large spiral | code | enters at the left edge at 5.6, spiral at -2.7, 7 | trunk from -11.5, -5.5; spiral at -8.6, 2.5 |
| 2 | she | **First great branch**, one large spiral, opening toward his | code | enters at the right at 5.8, spiral at 2.8, 7.3 | trunk from 11.3, -5.5; spiral at 8.4, 3 |
| 3 | | **The meadow:** a band of grass that stops on a ragged edge, large | short vertical dabs in five greens and one ocher; the edge is a cliff, straight down into the dark | 0, -7.3, 2.4, whole width | 0, -7.8, 2.8, from -13.7 to 10.5 |
| 4 | he | Tall column of black and white blocks, hanging like a banner | *Knight*, center, 50-66 % down, 44-56 % across | -4.5, 5.2, 2.4 | -11.9, -3.2, 5 |
| 5 | she | Red disc with rings inside rings | *Fulfilment*, robe, oval groups at 18-24 % down | 4.4, 5.4, 1.5 | 11.6, 0.4, 2 |
| 6 | | Blue bellflowers in a dense clump | *Tree of Life, part 4*, 0-40 % across, 88-98 % down | -3.6, -6.9, 1.4 | -8.2, -6, 1.9 |
| 7 | he | **The black falcon**, still, on a branch | *Tree of Life, part 4*, 74-84 %, 44-60 % | -4.2, 7.4, 1.5 | -7, 3.6, 2.2 |
| 8 | she | Three butterflies, red and blue, wings folded then open | *Rosebush*, top right and left edge at 32 % | 3.6, 8.5, 0.6 each | 7, 5.6, 0.7 each |
| 9 | he | Second branch, with three small spirals | code | -1.9, 8.6 | -11.8, 4.6 |
| 10 | | Golden ivy falling over the edge of the cliff, small triangles on threads | code, after the painting (70-82 % across, 68-95 % down) | 2.6, -9.1, 2 | 8.6, -8.2, 3 |
| 11 | she | Second branch, with three small spirals | code | 1.8, 8.8 | 11.7, 5 |
| 12 | he | The eyes: four half-moon eyes, blue and white, on short stems | *Expectation*, *Tree of Life*: the repeated eye flowers | on 1 and 9 | same |
| 13 | she | Garland of green triangles with white roses, three rows | *Rosebush*, 30-55 % down | 3.6, 5.1, 1.9 | 10.2, -3.4, 4.6 |
| 14 | | White daisies with red hearts, scattered, close | *Tree of Life, part 4*, 67-80 %, 84-88 % | 3.4, -7.4, 0.9 | 5.9, -6.2, 1.1 |
| 15 | he | Square of nested triangles, black, gold and blue, like a seal | *Knight*, 82-100 % down | -2.9, 5.1, 1.5 | -9.4, -3.9, 2.8 |
| 16 | she | Two black squares, one with a white fish, one with a bird | *Fulfilment*, 41-48 % down | 2, 5.15, 0.9 | 8, -0.9, 1.3 |
| 17 | | Gold dust: forty flakes that sink very slowly in the void | points | above and below | both sides |
| 18 | he | Colored bars, violet, blue, yellow, like a folded cloth | *Knight*, 9-50 % down, side bands | -3.6, 5.2, 1.7 | -13, -1.6, 3.6 |
| 19 | | Star flowers, blue and violet with a yellow heart, large, very close | *Expectation*, bottom edge; the stars of the painting | -1.4, -8.3, 1.1 | -4.5, -6.6, 1.2 |
| 20 | she | Ovals of gold with one black eye each, five of them | *Fulfilment*, robe, 28-60 % | 4.6, 7.2, 1.3 | 13, -2, 4 |
| 21 | he | Moons, half black and half white, on a string | *Knight*, side columns | -0.9, 5.2, 1 | -6.6, -1.8, 3.4 |
| 22 | | Round bush of yellow and violet buds | *Expectation*, 65-78 %, 90-100 % | 4.5, -7, 1.3 | 9.2, -5.9, 1.6 |
| 23 | he | Third branch: a thin arm that reaches over the canvas | code | tip at -0.7, 7.2 | tip at -0.9, 6.1 |
| 24 | she | Third branch: a thin arm that reaches over the canvas | code | tip at 0.7, 7.2 | tip at 0.9, 6.1 |
| 25 | | Green square with a long-tailed bird, hung on her branch | *Fulfilment*, 28-36 % down, 70-80 % across | 1.3, 5.2, 0.9 | 6.3, 1.9, 1.5 |
| 26 | | Row of triangles, black and white, at the foot of the frame, half in the flowers | *Fulfilment*, 18-22 % down | -2, -5.9, 0.6 | -2.5, -5.9, 0.7 |
| 27 | | **The aureole:** a bell of dull gold behind the canvas, with pressed spirals, like the one around the lovers; it shows 0.5 above and at the sides, low in contrast | code | behind | behind |

**The finished painting:** the two thin arms grow the last 0.7 unit and wind around each other in one double spiral, half squares, half rings. From that point a slow wave of light runs down both trees to the meadow (5 s), leaf after leaf. Then single squares of gold come loose and fall in front of the void, turning, never in front of the canvas, for as long as the player looks.

**What moves, and how:** almost nothing, and that is the point: the *light* moves, not the things. Glints travel with the camera. Gold dust sinks 0.05 unit per second. The falcon never moves. Every 20 to 40 s, one butterfly opens its wings once.

## Music and ambience

Brahms, *Clarinet Trio in A minor*, op. 114 (1891), by Paul Pitman (piano), Bang-Eun Lee (cello) and Michael Arnold (clarinet). Vienna, Klimt's city. Brahms's friend Eusebius Mandyczewski wrote to him that it is as though the instruments were in love with each other. Two voices, clarinet and cello, that answer each other and join: the music does what the scene does. The clarinet is the lead, and belongs to this painting alone.

- **Painting:** II. Adagio, D major, 7:55, whole. Measured: even (80 % of it stays within 10 dB), dark and round (center of the spectrum at 660 Hz, almost nothing above 3 kHz). The last 15 s fade by themselves: loop after 4 s of silence.
- **Title:** I. Allegro, from the start to 0:43 (cello alone, then clarinet), A minor, 4 s fade. The loud part begins at 0:45.
- **Finale:** III. Andantino grazioso, 0:00 to 1:12, A major, a slow waltz, 5 s fade.
- **Ambience:** a great quiet room: low air under 250 Hz, very soft, and at long unequal intervals (9 to 25 s) a faint rustle of gold leaf (noise of 2 to 4 kHz, 0.3 s, -45 dB). If the rustle can be recognized, lower it again.
- **Chimes:** rubbed glass, like a glass harmonica (sines with slow attack of 80 ms, partials 1, 2.0, 3.01, low-passed at 3 kHz), in D. *Color finished:* two notes that meet, A4 then F#4, over a soft D3; he is the low one, she the high one. *Awakening:* a brush laying leaf, two light strokes. *Painting finished:* two lines in contrary motion, D4 E4 F#4 going up and D5 C#5 A4 going down, ending together on F#4 with a wide D major chord, 6 s.

**Closing line:** "Whoever wants to know something about me, as an artist, the only notable thing, should look carefully at my pictures." Klimt, undated typescript, known as *Commentary on a non-existent self-portrait*. The builder checks the German wording before using it.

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
