# Red Balloon, Paul Klee, 1922

**In one sentence:** one line goes for a walk and draws a whole town around your canvas, without ever lifting the pen.

**Mood and time of day:** no hour. The quiet of a child who draws and forgets the room. Precise, light, a little funny.

**Light:** none. This world is flat: a sheet. Light is the chalk ground that shows through thin color.

**Drawing language:** Klee's oil transfer. He covered a sheet with black printer's ink or oil, laid it face down on the clean one, and drew on the back with a needle: the line comes out dark, furry on its edges, broken here and there, with black smudges where his hand rested. Then he added watercolor, which runs around the greasy line. No perspective, no shadow, no volume.

**Palette:** chalked gauze `#d9cdab`, ink brown-black `#2b211c`, slate blue `#5f7482`, moss `#7d8a55`, rose `#c99384`. The accent is red `#c43a22`: it stays on the canvas alone until the last second.

**What holds the painting:** four strips of brown gummed paper, torn by hand, one at each corner. The canvas lies flat on the same large sheet of chalked gauze as the drawing. There is no furniture, no wall, nothing that carries it: it is simply one more thing on the paper. The line goes around it, and sometimes passes under it.

**Signature idea: one line, never lifted.** *A line that goes for a walk* is how Klee opens his book for the students of the Bauhaus. Here this walk is real. At the start: an empty sheet and one black dot. At the first color the dot starts to walk, turns a corner, climbs a gable, comes down, and goes on to the right: that was a house. At the second color it goes on **from exactly where it stopped**: a stair, then a flag. It never jumps. When it has finished one side it slips under the canvas and comes out on the other, and the player looks for where it will appear. At the end one can put a finger on the dot and follow the same line through the whole town.

**How elements arrive: drawn.** 2 to 5 seconds each, at the speed of a hand: fast on straight parts, slower in curves, a short stop at each corner. A soft smudge stays where it rested. Then, after a pause of half a second, a wash of watercolor spreads inside the figure, from its lowest corner, stopping at the line (1.8 s), with a darker rim where it dries. The line first, the color after, always.

## How it is made

**Canvas and screen** (the canvas is 10 x 10.2, its middle is 0). Phone: two strips, from 5.2 to 9 and from -5.2 to -9; the sides are 0.3 wide, just enough for the line to run up along the canvas. Wide: 8.5 free on each side (x from 5.5 to 13.7), 1.6 above, pots below -6.

- **One drawing per layout, two textures.** `line-phone.webp`, `line-wide.webp`: red = darkness of the line, green = the moment at which it is drawn (0 at the dot, 1 at the end; 16 bits with blue), alpha not used. `wash-*.webp`: color of the washes, alpha their strength; a small texture gives each pixel the moment at which the color arrives (distance from the lowest corner of its figure, plus the number of the figure). Everything is **one opaque plane with one shader**: the cheapest scene of the game.
- **The route** is written in Python as one list of points for each layout: straight parts and Catmull-Rom curves, with the figures as functions that take the pen at one place and give it back at another (`house(pen, width, height) -> pen`). An automatic test checks that the distance between two successive points is never more than 0.05: this is how the promise is kept.
- **The line itself:** stamp discs of 3 to 6 px every pixel; darkness = pressure x paper noise; 8 % of the length nearly missing; a halo of grain (scattered dots up to 14 px away, density falling fast); smudges 60 to 150 px wide of broken horizontal grain, about fifteen, beside the line and never on the canvas side. Compare with the lithograph *The Tightrope Walker* and with *Twittering Machine* at 100 %.
- **The sheet:** woven gauze: two sets of threads 3 px apart, uneven, chalk filling the holes, yellowed edges, one fold. Straight from the look of the canvas picture itself.
- **The pen:** a small black dot with a wet shine (a separate sprite) at the head of the line. Between two colors it waits there, and swells a little like a drop of ink (size 1 to 1.15, 3 s). It is the only living thing, and one looks for it.

## Elements, in the order of the walk

The line goes: lower strip, under the canvas, upper strip, and back, five times. On a wide screen: left side, under the canvas, right side. Places as `x, y, height` of the figure.

| # | What the line draws | Color that follows | Phone | Wide |
| --- | --- | --- | --- | --- |
| 1 | **A house:** wall, gable, wall, and the floor goes on | rose | -3.9, -7.4, 2.8 | -11.6, -3.6, 4.2 |
| 2 | Stair, seven steps up | none | -2.1, -7.2, 1.4 | -9, -3.2, 2 |
| 3 | **A church:** tower, cross on top, a round window made with one loop | slate blue | -0.5, -7, 3.4 | -7, -2.4, 6.4 |
| 4 | Three arches of a bridge | pale ocher | 2, -8.2, 1.2 | -8.6, -5.6, 1.2 |
| 5 | Fir tree, like a fishbone, from the foot to the top and down again | moss | 4.4, -7, 3 | -12.9, 0.4, 3.4 |
| | *under the canvas* | | | |
| 6 | **The sun:** a circle closed twice, not quite round | yellow ocher | -3.4, 7.6, 2.2 | 8.6, 4.2, 3 |
| 7 | Telegraph poles and their wires, with six birds that are only knots | none | -1, 6.6, 1.6 | 11.2, 1.8, 2 |
| 8 | **A large kite**, divided in four | one quarter blue, one rose | 1.6, 7.9, 2.4 | 12.4, 4.8, 3 |
| 9 | The tail of the kite: eight small bows | one green | 3.4, 6.2, 1.4 | 10.6, 3, 1.6 |
| 10 | A ladder, which leads to nothing | none | 4.6, 7.4, 2.8 | 6.4, 1.8, 5 |
| | *under the canvas* | | | |
| 11 | **A ship:** hull, mast, two sails, a wave that goes on | slate blue and white | 2.8, -6.5, 2 | -8.6, 1.6, 3.4 |
| 12 | Fish under the wave, with a smiling eye | gray green | 0.9, -8.9, 0.8 | -6.6, 0, 1 |
| 13 | Wheel with eight spokes | rose rim | -1.6, -8.8, 1 | -10.8, -5.8, 1.6 |
| 14 | **Cart and the horse in front of it**, the horse in eleven strokes | ocher | -3.4, -9, 1.4 | -12.8, -5.4, 2 |
| 15 | Small flag on the roof of the house, by going up its own wall again | green | -3.9, -5.8, 0.8 | -11.6, -0.9, 1 |
| | *under the canvas* | | | |
| 16 | **A bird on a crank:** the wire becomes a neck, a beak, an eye | blue shadow | 0.2, 8.6, 1.4 | 8, 0, 3 |
| 17 | The crank itself and its handle | none | 2.6, 5.7, 0.8 | 10.2, -1.2, 1 |
| 18 | **Town on a hill:** nine roofs, as one zigzag | five roofs, five colors | -2.6, 5.8, 1.4 | 11.2, -3, 2.8 |
| 19 | Five stars, each drawn in one go | one yellow | 4.2, 9, 0.7 | 6.6, 5.6, 1 |
| 20 | Spiral of smoke from the highest chimney | gray | -4.6, 6.7, 1.8 | 13, -0.6, 2.4 |
| | *under the canvas* | | | |
| 21 | **A garden:** rows of beds, cross-hatched, each with its plant | moss, rose, ocher | 1.9, -5.7, 0.9 | -8, -4.6, 1.2 |
| 22 | A cat on the garden wall, seen from behind | none: it stays ink | 3.6, -5.6, 0.8 | -6.3, -4.6, 1.2 |
| 23 | Lamp post with its circle of light | pale yellow | -2.4, -5.9, 1.6 | -10, 0.4, 3.6 |
| 24 | **A large fermata**, the sign of a rest that lasts as long as one likes: an arc and a dot (Klee the violinist used signs of music in his pictures) | slate blue | 4.9, -8.9, 1 | -10.6, 4.6, 2.2 |
| 25 | Long road: two turns around the whole canvas, very slow, like a hem | dry wash along it | all around | all around |
| 26 | **A little walker** with a hat, one step in the air; his hand is the end of the line | his coat, slate blue | 0.4, 5.9, 1.4 | 7.4, -3.6, 2.2 |

**The finished painting:** the walker holds the end of the line. The dot leaves his hand, goes up, makes one circle, and closes it. The circle fills with **red**, the first red outside the canvas. It is a balloon. For the only time, the line lets go of the paper: the balloon and its string rise slowly, with the walker's hat in tow, over the edge of the screen. Then all washes become a third brighter, and the smudges, the birds and the wheel tremble once, as after a gust.

**What moves, and how:** the line, and almost nothing else. Between colors the dot waits. Every 20 s or so the last thing drawn is drawn again: a second, thinner line passes over it (a *boiling* line, 2 frames a second for one second), as if the hand thought about it. When the phone tilts, the washes slide by 0.03 against the line, like a bad print.

## Music and ambience

Johann Sebastian Bach, **two-part Inventions** (about 1720-1723): two lines that walk, one behind the other. Klee was a trained violinist, and in January 1922, in his lessons at the Bauhaus, he drew two bars of Bach as lines on a grid (Adagio of the sonata BWV 1019). That is this painting's year. Rendered by code on **wooden bars** (a soft marimba): short round notes, like dots along a line. No other painting uses wooden bars, or two equal voices.

- **Exact notes:** typed by Mutopia from the old Bach-Gesellschaft edition, with the mention *Public Domain*. Page: `https://www.mutopiaproject.org/ftp/BachJS/BWV785/bach-invention-14/` and the same for the others. The `.ly` and `.mid` files are already in `~/paint-by-number-night/notes/briefs-work/music/`. Do **not** use numbers 1, 6, 9 and 12: their license is CC BY-SA.
- **Painting:** slow, each time like a new walk, with 4 s of rest between them.

| Invention | Key | Beats | Quarter note = | Length |
| --- | --- | --- | --- | --- |
| 14, BWV 785 | B flat major | 80 | 44 | 1:49 |
| 11, BWV 782 | G minor | 92 | 54 | 1:42 |
| 5, BWV 776 | E flat major | 128 | 62 | 2:04 |
| 2, BWV 773 | C minor | 108 | 48 | 2:15 |

  The right-hand voice sits a little to the left, the left-hand voice a little to the right: two lines on the sheet. The second voice has softer mallets.
- **Title:** Invention 8, BWV 779, F major, the first 12 bars at quarter = 60, upper voice alone for the first four. **Finale:** the whole of number 8 at quarter = 84 (1:11), doubled at the octave by small stopped organ pipes.
- **The instrument, by code:** a bar is three sine waves at 1, 4 and 10 times the pitch, ringing 0.9 s, 0.12 s and 0.03 s at C4 (longer below, shorter above), through a resonance at the pitch itself; stroke: 4 ms of noise under 700 Hz. Velocity follows the line: rising notes a little stronger. Timing is free by 8 ms, and each phrase slows down by 4 % at its end. Low-pass at 3.5 kHz.
- **Ambience:** almost nothing: the grain of a quiet studio, -52 dB. And **the sound of the line while it is being drawn**: a soft point on paper (noise from 600 to 2200 Hz, -36 dB), whose strength follows the real speed of the pen in the scene. It is silent when the pen waits. The scene drives it; it is not in the loop.
- **Chimes**, in F: *Color finished:* four notes of the next bar of Invention 8 each time, so the player plays the piece, color after color. *Awakening:* pen on paper, then one low bar, F3. *Painting finished:* the arpeggio that opens Invention 8, `F4 A4 F4 C5 F4 F5`, and a long low F with its octave.

**Closing line:** Klee, *Pädagogisches Skizzenbuch*, Bauhaus book no. 2, Munich 1925, first page: "Eine aktive Linie, die sich frei ergeht, ein Spaziergang um seiner selbst willen, ohne Ziel." (An active line that moves freely: a walk for its own sake, without a goal.) Read word for word on page 6 of a [scan of the first edition](https://luc.devroye.org/Bauhaus/PaulKlee-PaedagogischesSkizzenbuch-195.pdf). Its page 5 says that the book is the base of a part of his teaching at the Bauhaus in Weimar.

**What to avoid:** a children's book: no smiles on houses, no balloons in the sky before the end. Clean vector lines of constant width. Any figure that is not linked to the line. Copies of one known Klee picture: take his signs, not his compositions. Red.

## Sources

Klee died in 1940: his work is in the public domain in Europe since 2011. Nothing is cut out of his pictures; these are models for the hand:

| Work | Page on Commons |
| --- | --- |
| *The Tightrope Walker*, lithograph, 1923 (line, smudges) | `File:Paul Klee Seiltänzer 1923 Litho.jpg`, 3354 x 5436 |
| *Twittering Machine*, 1922 (bird, crank, wash around a line) | `File:Paul-klee-twittering-machine-1.jpg`, 4581 x 6144 |
| *Drawing Knotted in the Manner of a Net*, 1920 (wires, knots), Metropolitan Museum | `File:Drawing Knotted in the Manner of a Net MET DT7790.jpg`, CC0 |
| *Miraculous Landing*, 1920 (house, ladder, hatching), Metropolitan Museum | `File:Miraculous Landing, or the "112!", 1920 - Paul Klee, MET DT1766.jpg` |
| *Sketch for a harbor picture*, 1920 (one line, boats) | `File:Paul Klee Skizze zu einem Hafenbild 1920.jpg` |
| Lesson with the two bars of Bach | C. Probst, [*Pen, Paper, Steel: Visualizing Bach's Polyphony at the Bauhaus*](https://mtosmt.org/ojs/index.php/mto/article/view/510), Music Theory Online 26.4 (2020) |

The museum itself puts a question mark behind "oil transfer drawing" for *Red Balloon* (oil, and perhaps oil transfer, on chalk-primed gauze on board, 31.7 x 31.1 cm). In the notes of the game write: "probably".

In the **United States**, works of Klee published from 1931 on may still be protected; all the models above are older.

## Risks

- **The line looks like a computer.** The route must have errors: corners that overshoot by 0.04, circles that miss their start, verticals that lean by 2 degrees. Draw the house and the sun first, compare, and only then the rest.
- **Two-part Bach is busier than the other music.** It plays 2 dB lower, with soft mallets. Plan B: numbers 14 and 11 only, 15 % slower, with 8 s of rest between them.
- **Twenty-six figures on a phone are small.** If it is crowded, make 2, 12, 17, 19 and 22 smaller, never the bold ones; the empty chalk between figures matters more than their number.
- **Colors that do not finish in order.** The route is always drawn in the same order; a finished color only says "go on until the next stop".

## What the build changed

- **The order of the figures.** The route goes where the line can really go without crossing itself too much, so a few figures swapped places. The numbers of the table above are not the numbers of `elements.ts`.
- **Three drawings instead of two:** phone, wide, and one for standing tablets and short phones, where the strips above and below the canvas are very low. Only the one that the screen needs is loaded.
- **The line is geometry, not a picture.** Small pieces drawn one after the other, broken against the weave of the gauze by the shader. A picture would have been blurred on a large screen and could not tremble.
- **The balloon leaves the town, not the screen.** It rises out of the walker's hand with his hat, by more than its own width, to the torn upper edge of the sheet, and stays there. The plan let it leave the screen, and the finished scene lost its only red.
- **The finished town unfolds.** Once the pots are gone, the low strips of a tablet take the empty part of the sheet, at the moment when the balloon leaves. While painting they cannot: an iPad leaves about one unit between the canvas and the pots.
- **One chime for every finished color**, not the next notes of the piece each time: the game knows a single sound for it.
- **No organ** behind the last Invention: the wooden bars alone.
- **Never lifted, measured:** the pen moves by at most 0.05 between two points. The file of the game keeps one point out of two, so its longest step is 0.12. The script refuses a larger jump, and a unit test refuses it in the file.

## State and next step

Built from the scenery to the music. What is left needs a person:

1. **Listen.** Nobody has heard these sounds, they were only measured. Begin with the Bach on wooden bars (8 minutes in a loop): hands 8 to 10 ms apart, each note 11 to 15 ms away from its exact place, levels spread over 11 to 13 dB, and a low note that rings five times longer than a high one. These numbers say that it is not mechanical. They do not say that it is beautiful.
2. **Hear the pen.** Its sound is driven by the speed of the line in the scene. It was read in the code, never heard.
3. **Hold it on the Galaxy A34:** frame rate, and how far the colors slide when the phone tilts.

The picture frames of the drawing are in `~/paint-by-number-night/shots/red-balloon/try/f/`: the line at work, and the balloon.

`bun run check:painting red-balloon --pictures full` passes, with one remark: 10.8 MB, for a budget of about 10. That counts the three drawings, of which a screen loads one.

### After the first review

- **Music:** nearly all its energy was under 400 Hz, which a phone cannot play. The lowest tones went down, and the overtones of the low and middle bars went up, in the music, in the finale and in the chimes. Measured above 500 Hz, see `notes/red-balloon/bands.py` of the night run.
- **Balloon and tablet:** see "What the build changed".
- **Lower right corner of the phone:** the fish swims alone between the garden and the cart, the cart has fewer planks, the bridge and the garden are narrower, and the line to the ship no longer crosses them.
- **Wide:** the line of stars goes around the kite, and the handle of the crank is drawn with fewer strokes.
- **Pen:** one recording stays in memory, instead of one more at each visit.

### When colors finish faster than the hand walks

The whole line takes almost two minutes at the pace of a hand. With one drawing to do, it keeps this pace. When others wait, it goes faster, the more it is behind, always in order and without a jump. Once every color is finished, whatever is left is drawn in 5 seconds, and the balloon starts only then. It does not wait more than 1.5 seconds for sparks still in the air. On a machine so slow that the stage clips its frames, the line follows the real time, because the end of the painting does too.

## Review checklist

Answered by the builder, from pictures and measurements. A box stays open where only a person or a phone can answer.

- [x] Recognizable without its title: the furry line, the chalked gauze and the thin washes are Klee's.
- [x] The signature idea is clear after two colors: the dot has drawn a house, gone up a stair, and waits at the foot of a church. Pictures taken during the drawing show the line growing and the color that follows it.
- [x] Side by side, nobody would guess a shared toolkit: no other painting is a flat sheet, or is drawn by one line.
- [x] Phone, wide, lying phone and tablet. The weakest is the standing tablet while painting: the figures are small and low there, until the finished town unfolds.
- [x] Numbers are easy to read in both cuts: 15.3 px in Cosy and 9.6 px in Detailed for the smallest, at the closest zoom.
- [x] Colorblind mode, the largest numbers and reduced motion, in pictures of a phone in Detailed. Reduced motion stops the tilt of the phone; the line is still drawn and the balloon still wanders.
- [ ] Frame rate on a mid-range phone: not measured. The sheet is one opaque plane; the many small pieces of the line are what to watch.
- [ ] Sounds that can be heard a hundred times: nobody has heard them, only measured them.
- [x] Texts in French and in English, read again. The quote was read in German on the scan; both translations are ours.
- [x] Every source and license is in `CREDITS.md`.
- [ ] Play tested to the end: the picture tool fills the regions through the code, and taps one like a player. Nobody played it whole.
