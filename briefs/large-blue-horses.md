# The Large Blue Horses, Franz Marc, 1911

**In one sentence:** the hills around your canvas are breathing, and one after the other you understand that they are animals asleep.

**Mood and time of day:** the first warm light of a summer morning in the foothills of the Alps. Deep rest. The player ends up breathing at the same pace.

**Light:** no source. Each form carries its own light: it goes from dark at the edge to bright on its back, as if lit from the inside. Colors do not describe, they have a character.

**Drawing language:** Marc's great curves. A hill, a neck and a croup are the same line. Paint is brushed along the form in wide visible strokes; the edge is a dark broken line, never a regular outline. Pure colors touch each other without mixing.

**Palette:** cobalt `#2f4fa8`, cadmium yellow `#f0c02e`, vermilion `#d23c2a`, emerald `#1f8a5b`. The accent is a creamy white `#f4ead8`, for tree trunks and a few crests. Marc gave the three first ones a part to play (letter to August Macke, 12 December 1910): blue is the male principle, severe and spiritual; yellow the female, gentle, cheerful and sensual; red is matter, brutal and heavy. Blue is the rarest color around the canvas: only horses have it.

**What holds the painting:** a hill. A long dark blue hill, the largest thing in the scene, lies under and behind the canvas, which rests in the hollow of its back, upright, held by the slope on both sides. On a phone the hill fills the whole space under the canvas. On a wide screen it rises on both sides of it. The canvas never moves; the hill breathes around it. At the last color the player sees what it is: a horse, lying down, with its head folded against its flank.

**Signature idea: the land breathes.** At first there is a blue hill, a bare warm sky, and a slow movement: the hill rises and falls. Each color fills its lungs with something new: a yellow hill, a red one, then a hollow where a fox sleeps curled up, a ridge that has the ears of a deer. Everything is round, everything rests, and one single breath goes through the whole country, from near to far, like wind through a field. After two colors (two hills, yellow and red, that swell out of the horizon and go on breathing) the idea is clear. Later comes the second idea, hidden in the first: a hill is an animal.

**How elements arrive: they inhale.** The shape is flat under the horizon line or under its neighbor, then swells up in one long breath (2.8 s), a little too high, sinks back (1.4 s), and joins the common rhythm. Color is dark at first and gets brighter as the form fills. No sliding, no fading.

## How it is made

**Canvas and screen** (the canvas is 10 x 5.9, its middle is 0). Phone: plenty of room, free strips from 2.9 to 9.1 and from -2.9 to -9.1: this is the painting that gives the most space to its world on a phone. Wide: x from -8 to 8, y from -4.8 to 4.2, pots below -3.4: only 3 units on each side and 1.3 above, so there everything is cut by the edge of the screen, large and close.
**Horizon:** 3.6 on a phone; 0.8 on a wide screen.

- **Forms painted by code (`tools/pipeline/scenes/large-blue-horses.py`).** One function draws every hill: a closed Bezier curve, a light side, three colors (edge, body, crest). Compute the distance to the edge; the direction of the strokes follows the lines of equal distance; color goes from edge to crest with the distance, plus a second warm tint on one flank. Use `BrushCanvas.scatter` with long strokes (length 90 to 160, width 14 to 26), then 20 to 40 very long single strokes along the crest, almost white, and last the broken dark line: the curve cut in pieces of unequal length, width 3 to 9, leaving a third of it open. It must look like the hills behind *Blue Horse I*. Compare side by side.
- **Breathing (`Breathing`, vertex shader on a grid of 12 x 8):** each piece has a line where it touches the ground and a center of its chest. Displacement upward = `reach * breath(time - delay) * height above the ground * bell around the chest`, reach 0.035 to 0.06 of its height, plus a third of it sideways, outward. `breath` is not a sine: 2.6 s in, 0.4 s held, 4 s out. `delay` = 0.25 s per unit of distance from the canvas. Arrival uses the same function with a reach of 1.
- **Sky:** one opaque plane of wide curved strokes, rose, orange and pale yellow, which answers the hills with arcs. It starts as warm bare canvas with a thin wash, and gains its arcs with elements 8 and 18.

## Elements

Phone and wide places as `x, y, width`; y is the line where it touches the ground. K = cut out of a work of Marc, C = painted by code.

| # | Element | How | Phone | Wide |
| --- | --- | --- | --- | --- |
| 1 | **Yellow hill**, round, large, bright on its back | C | 2.4, 3.4, 8 | 7, 0.4, 6 |
| 2 | **Red hill**, longer, behind the yellow one | C | -2.6, 3.5, 9 | -7, 0.5, 6.5 |
| 3 | **Fox curled up**, red on red: one sees it late | K, *Three Animals*, 36-82 %, 4-43 % | -3, 4.3, 2.8 | -6.7, 1.6, 2.6 |
| 4 | Three blades of grass like flames, green and blue, close, bending | C, after *Blue Horse I*, lower right | 4.5, -9.2, 2.2 | 7.6, -4.6, 2.2 |
| 5 | **Violet mountain**, far, calm, the slowest breath | C | 0.4, 4.4, 10 | 0, 1.6, 14 |
| 6 | White tree trunk, one long curve, leans with each breath | C: 12 strokes in cream, rose shade on one side | -4.7, -3.2, height 8, behind the canvas | -6.1, -3.2, height 8 |
| 7 | **White dog asleep**, nose on its paws | K, *Dog Lying in the Snow*, the dog | 2.6, -7.2, 4.6 | 6.6, -2.9, 3 |
| 8 | Sky: a great rose arc from one side to the other | C | top | top |
| 9 | **Emerald hill**, low, in front on the left | C | -3.4, -8.9, 6 | -7.4, -4.3, 4.4 |
| 10 | Two black and blue peaks, sharp, the only angles | K, *The Yellow Cow*, 30-68 %, 2-22 % | 3.4, 5, 3.2 | 4.6, 2, 2.8 |
| 11 | **Red deer lying down**, long neck, back like a hill | K, *Deer in the Forest II*, 8-58 %, 55-98 % | -3, -7.7, 3.2 | -6.8, -2.7, 2.6 |
| 12 | Round stones, cream and lilac, four | C | 0.6, -8.8, 2.4 | 3.6, -4.1, 2 |
| 13 | **Orange hill** between yellow and red | C | 0.2, 3.1, 5 | 5.6, -0.7, 4 |
| 14 | Crescent of still green water | C, flat strokes; it is the only thing that does not breathe | -0.4, 3.4, 3 | -5.7, -0.6, 2.6 |
| 15 | **Two small blue horses lying side by side**, far | K, *Two Blue Horses before a Red Rock*, horses only | 2.3, 5.6, 2.2 | 6.4, 2.2, 1.9 |
| 16 | Red flowers, five, on thin stems, close | C, 3 strokes each | -4.6, -9.1, 1.6 | -7.8, -4.6, 1.4 |
| 17 | **Great red cow at rest**, a whole hillside | K, *The World Cow*, the animal | -1.8, 6, 4.6 | -5.8, 2.6, 3.2 |
| 18 | Sky: pale yellow disc behind the arc, with two rings of strokes | C | -2.6, 8.4, 2.6 | 2.6, 3.8, 1.8 |
| 19 | Second white trunk, thinner, other curve | C | 4.9, -3, height 7.4 | 5.9, -3.4, height 7.2 |
| 20 | **Family of deer** in a hollow, four heads | K, *Deer in the Forest I*, 14-60 %, 50-90 % | 1.4, 6.5, 2 | 7.4, 1.9, 1.8 |
| 21 | Blue-green fir hill, dark, behind the cow | C | 2.6, 6.4, 6 | -7.6, 2.3, 4 |
| 22 | One sleeping bird, yellow, on the back of the blue hill | C, 9 strokes | 1.7, -3.6, 0.7 | 5.3, -1, 0.6 |
| 23 | **Tiger asleep in the far range**, all angles softened by distance | K, *The Tiger*, 18-75 %, 12-72 %, lightened toward the violet of 5 | -3.8, 6.9, 2 | -3.4, 3.2, 1.8 |
| 24 | Foals' tracks and dew: short cream strokes on every crest, the morning light | C, one layer | everywhere | everywhere |
| 25 | Rainbow, broad and low, three colors only: yellow, red, blue | C, after his mountain landscape with a rainbow | 0, 5, 9 | 0, 2.4, 15 |
| 26 | **The blue hill is a horse:** along its slope appear a mane, an ear, a closed eye, the long nose laid on the knee | C, painted on the same drawing as the hill, revealed by wet strokes | head at -2.6, -5.4 | head at -6.4, -1.6 |

On a phone, 3, 17, 20 and 23 sit on the slopes above the canvas and 7, 11, 12, 16 below, in front of the great blue back.

**The finished painting:** the horse lifts its head by a hand's width, its eye still closed, as one turns over in sleep (the eyes that open belong to *Autumn*). From behind the yellow hill and the red hill, two more blue heads come up, slowly, on an inhalation, and turn to the same side, as on the canvas. Everything takes one deep breath together. Then they lay their heads down again, and the land goes on breathing, a little slower.

**What moves, and how:** one breath every 7 seconds, passing from the canvas to the horizon. Blades and trunks lean with it. Nothing else: no wind, no walking, no clouds.

## Music and ambience

At the end of 1911 Kandinsky, Marc's companion in the Blue Rider, published *Concerning the Spiritual in Art*. He writes there (chapter on the language of forms and colors; check the page before showing it) that a light blue is like a flute, a darker one like a cello, a still darker one like a double bass, and the deepest like an organ. So the music of the blue horses is led by a **cello**. Borodin was the Russia of Kandinsky's youth. Real recordings, Musopen String Quartet.

- **Painting:** Borodin, *String Quartet No. 2*, III. Notturno, A major, 9:07. The cello sings first, then the violin answers. Measured: median -23 dB, 80 % within 9 dB. One short rise at 3:15-3:25 and one at 4:40-4:55: 3 dB of slow compression is enough.
- **Title:** Borodin, *String Quartet No. 1*, II. Andante con moto, 0:00 to 1:02.
- **Finale:** the same movement, from 5:44 (after a silence) to the end at 8:37.
- **Ambience:** mountain air: very low noise under 200 Hz that follows the breath of the land at a quarter of its strength, and every 40 to 90 s one far bell, dark (350 to 700 Hz, 4 s), as from another valley. No birds, no hooves, no animal sounds: a recorded breath would be unpleasant.
- **Chimes:** in A, low strings plucked by a finger (double bass, Karplus-Strong, long and dark) and a wooden bar. *Color finished:* `A2`, then `E3` and `C#4` together. *Awakening:* a breath of air and a soft low drum skin (55 Hz). *Painting finished:* `A2 E3 A3 C#4 E4` rising in one breath of 2.6 s, held, and let go in 4 s.

**Closing line:** from Marc's notes, his question of how a horse sees the world (*How does a horse see the world, or an eagle, a deer, or a dog?*, notes of 1911-1912). Checked in the edition of 1920: “Wie sieht ein Pferd die Welt? oder ein Adler, ein Reh oder ein Hund?” ([Project Gutenberg](https://www.gutenberg.org/ebooks/53845)). Not the letter about the three colors: one of its sentences has aged badly.

**What to avoid:** cute sleepers: no "z", no smile. Hills that jump like jelly: the breath is slow and small. Blue used anywhere else than in horses (and one line in the rainbow). Sharp cubist splinters from Marc's last years. The thick parallel strokes and the swirls of The Starry Night: here strokes are wide, smooth and follow a body.

## Sources

Marc died in 1916. All pictures are marked public domain on Commons.

| Work | Page on Commons |
| --- | --- |
| *Dog Lying in the Snow*, 1911, Städel Museum | `File:Dog Lying in the Snow by Franz Marc (SM 2085).png`, 5754 x 3416 |
| *Three Animals (Dog, Fox and Cat)*, 1912, Kunsthalle Mannheim | `File:Franz Marc Drei Tiere.jpg`, 3000 x 2252 |
| *The White Cat*, 1912, Kunstmuseum Moritzburg, Halle | `File:Franz Marc - Kater auf gelbem Kissen.jpg`, 1000 x 875 |
| *The White Bull*, 1911, Guggenheim | `File:Marc-bull.jpg`, 2703 x 1977 |
| *The World Cow*, 1913, MoMA | `File:The World Cow by Franz Marc.jpg`, 1600 x 789 |
| *The Yellow Cow*, 1911, Guggenheim | `File:Marc die-gelbe-kuh.jpg`, 2390 x 1767 |
| *Blue Horse I*, 1911, Lenbachhaus: model for the hills, and the two heads of the finale (20-62 %, 2-36 %) | `File:Marc, Franz - Blue Horse I - Google Art Project.jpg`, 3881 x 5180 |
| Borodin, *Quartet No. 2*, III. Notturno, Musopen String Quartet | `File:Borodin - String Quartet No. 2 in D major - III. Notturno. Andante (Musopen String Quartet).flac`, 9:07, public domain (composition and recording) |
| Borodin, *Quartet No. 1*, II. Andante con moto, Musopen String Quartet | `File:Borodin - String Quartet No. 1 in A major - II. Andante con moto (Musopen String Quartet).flac`, 8:38, public domain (composition and recording) |

Mp3 versions made by Commons are already in `~/paint-by-number-night/notes/briefs-work/audio/` (`notturno.mp3`, `borodin-andante.mp3`), the pictures at 960 or 1280 wide in `img/`.

## Risks

- **Hills that look like vector drawings.** Everything depends on the stroke function. Give it the first 40 minutes and one picture: the yellow hill beside the hill of *Blue Horse I*. Plan B: cut the hills themselves out of *Blue Horse I* (right half, four hills) and extend them with strokes.
- **Animals from different years do not match.** Repaint their edge with the same broken dark line, and shift the darks of *Deer II* and *The Tiger* toward violet.
- **Too colorful beside the canvas.** The scene keeps 80 % of the saturation of the canvas, and the strip that touches it is always the dark blue hill or the violet mountain.
- **Breathing that gives seasickness.** The horizon line itself, the water and the canvas never move.

## What was built, where it differs from the plan

The order of the elements is in `elements.ts`, their places in `land.ts`: the table above is the plan.

- **The brush** (`tools/pipeline/scenes/marc_brush.py`) models a form from its edge inward, lays bristle strokes that wrap it, melts them, and adds the threads of a real canvas, taken from the photograph of *Blue Horse I*. Every hill, the clouds and the body of the horse come from it.
- **A sleeper is made of its hill** (`land` in `large_blue_horses.py`): the light and dark of Marc's animal are kept, its colors are those of the hill it lies in, its paint is pulled along its forms by the same strokes, and its belly goes into the ground. No shadow, no outline. Yellow cat in the yellow hill, rose bull in the rose hill, green cow in the fir hill, red fox in the red hill. The backs of the cat, the bull and the cow are the crest. Only the dog keeps some of its white.
- **The great horse** is one drawing for a phone and another for a wide screen. Its head is the head of a horse in *The Little Blue Horses*, turned to one blue. It comes in two steps: a mane, then at once the sleeping head with the last color.
- **The canvas leans in front of the body.** It is not held by the two slopes: on a phone there was no room for them.
- **Added:** a plum hill under the dog, a fir hill under the cow, a rose hill under the bull, two clouds. What carries always comes before what it carries.
- **Left out:** stones and water (both looked pasted on the land), flowers, bird, tiger (angles too sharp for this land), every deer (awake, or cut by their neighbors), the two small blue horses (unreadable at that size).
- **Cat and bull:** *The White Cat* (1912) and *The White Bull* (1911), two whole animals asleep whose backs are hills already. They replace the deer.
- **Colors:** the land keeps 76 % of its saturation and 90 % of its light while the player paints (`uAwake`), and gets everything back with the last color.
- **The blue hill** has the fold of a thigh and strokes that fall like a coat: level strokes looked like the sea.
- **Finale:** the two heads stay. Sending them away again after the last color felt like a loss. The left one is *Blue Horse I*, the right one comes from *Grazing Horses IV*, its orange turned into blue.
- **Closing line:** the question about the horse and the world, not the letter about the colors.
- **Glow of the finished canvas:** none. It draws waves in broad areas of one color.
- **Music:** cut, evened out and made less bright by `tools/pipeline/build_marc_audio.py`: the Notturno whole while painting (9:07, loop joined in a silence), the opening of the Andante for the title, its last page for the finished painting.

## Review checklist of `ART_DIRECTION.md`

- [x] **Recognizable without its title.** Marc's own animals, his hills with a dark line melting into a light core, his birches and his rainbow.
- [ ] **Signature idea clear after two colors.** Two hills swell out of the ground and go on breathing with the blue one. Judged from still pictures at several times: somebody must feel the rhythm of seven seconds on a phone.
- [x] **No shared toolkit visible.** No wall, easel or rail. The canvas leans against a body.
- [x] **Phone and wide, standing and lying.** Seen in pictures only, with a tablet too.
- [ ] **Numbers easy to read.** 15.8 px (Cosy) and 9.6 px (Detailed) at the closest zoom. Nobody has played it on a phone.
- [ ] **Colorblind, largest numbers, reduced motion.** Seen in pictures, not tried by hand.
- [ ] **Frame rate on a mid-range phone.** Not measured. About 25 flat pieces with one cheap shader; the sky and the great body are the only large ones. 159 MB of textures. If the Galaxy A34 is slow, look first at the morning light in `landPiece.ts` (seven more reads of the picture per pixel on the hills, only once the morning has come, never on the great body).
- [ ] **Sounds heard a hundred times.** Only measured (level, peaks, highs, loops). Listen first to the loop of the Notturno, the far bell and the three chimes. Wooden bars two octaves above the bass carry them on a small speaker (-20 LUFS above 300 Hz).
- [x] **Texts in French and English.** The closing line was read in the German edition of 1920.
- [x] **Sources and licenses in `CREDITS.md`.**
- [ ] **Play tested to the end.** Only by the picture tool, not by a person.

## State and next step

Built and complete on the branch `night/large-blue-horses`. Next: a person plays it on the phone, listens to it, and measures `bun run profile:android`.

Known limits: on a tablet the great body hides the lower half of the fox and of the cat. On a very large screen the great body is a little soft (2000 pixels for 32 units). Weight: 10.4 MB, with 6.9 MB of sound.
