# The Swing (Les Hasards heureux de l'escarpolette), Jean-Honoré Fragonard, about 1767-1768

**In one sentence:** your canvas sits on the swing, the whole garden rocks around it, and each color parts the leaves on something you were not supposed to see.

**Mood and time of day:** a warm afternoon under thick trees, close to a storm that will not come. Light, secret, amused.

**Light:** behind the leaves, never on them: a park in full sun, blue-green and gold, seen through holes. The foliage itself is nearly black. Light enters where the leaves open, and falls on the flowers below.

**Drawing language:** lace. Fragonard draws foliage with a fast loose brush that curls back on itself: small commas, loops, light green on dark green, never a solid edge. The foreground is made of these curls and works like a lace curtain. Everything behind it is his own painting.

**Palette:** thicket green `#14251d`, leaf light `#7c9a63`, storm blue `#7fa3ad`, sun gold `#d9b766`. The accent is the pink of the dress, `#e79a8b`, and it is kept for one thing only, at the very end.

**What holds the painting:** the swing. The canvas stands on a crimson velvet seat with a carved gilded edge (under it, 0.7 high), and two thick ropes wound with a faded ribbon rise from its upper corners into the dark leaves, leaning toward each other. On a phone the seat fills the width just below the canvas and the ropes cross the upper strip. On a wide screen one also sees their knot on a gnarled branch at the top.

**Signature idea: the canvas stays still, so it is the garden that swings.** Whoever sits on a swing sees the world come and go. Trees, flowers and statues move together from side to side in one slow pendulum, far things a little, near leaves more, while the canvas, the seat and the ropes do not move. And the garden is closed at first: only dark leaves. Each color makes them part somewhere, and shows a secret of the park: a Cupid on his globe, a lover climbing a wall, a letter, a fountain, somebody else's swing, very far away. After two colors (a hole of blue sky, then a Cupid caught in a second hole) the idea is clear. The scene goes from closed to open, the opposite of all the others, which go from empty to full.

**How elements arrive: the leaves part.** The thing was already there. Four to six sprays of leaves around the place turn back on their stems, like curtains drawn by two hands, and stay as a frame (1.6 s, starting on a beat of the swing, small leaves trembling after). Light comes through and the flowers under it brighten.

## How it is made

**Canvas and screen** (the canvas is 10 x 12.6, its middle is 0). Phone: free strips from 6.3 to 9.1 and from -7 (under the seat) to -9.1; behind buttons and pots the scene goes on from -12.1 to 10.9. Wide: x from -17.4 to 17.4, y from -10.4 to 9.2, pots below -7.4: 12 units of park on each side, the best place of this painting.

- **The park, one opaque picture per layout,** put together from the sources below. Wide: 2048 x 1152; left, the round trees and little figures of *The Swing* (NGA), right, the cypresses, trellis and table of *Blindman's Buff* (NGA), and one sky of white and violet clouds across both; what stands behind the canvas is only plain foliage. Phone: 1024 x 2048 with sky, treetops and cascade in the upper fifth, terrace, figures and flowers in the lower fifth. Join the parts in foliage, with strokes of `BrushCanvas`. Bring all to the light of the *The Swing* (NGA): same blue of the sky, same gold.
- **Secrets that move or stand nearer** are separate pieces, cut from the same works.
- **The lace (`PartingLeaves`).** Eight sprays painted in Python, 512 x 512: a stem, then 60 to 90 comma strokes that taper and curl, in three passes (thicket green, middle green, a few touches of leaf light on the upper left), with real holes between them. About 44 sprays on a phone and 60 on a wide screen, as one instanced mesh, cover the whole park at the start. Each has a pivot at its stem, an opening (which color parts it) and the angle to which it turns back, from 60 to 110 degrees, with a small elastic end. Behind them, a plain dark plane with the same openings as soft holes, so no light leaks before its time. Two more rows of leaves in the corners never open: they are the frame.
- **The swing of the garden:** one uniform, `sway = sin(2 * pi * time / 8)`. Shift at depth: far park 0.05, pieces 0.12, lace 0.28, corner leaves 0.4, plus a rise at both ends (a quarter of the shift, squared sine) so it is an arc and not a slide. It fades to zero when the player zooms past 1.3, so tiny regions never have anything moving beside them.

## Elements

What the leaves uncover, in order. Phone and wide places are the middle of the opening and its diameter.

| # | Secret | From | Phone | Wide |
| --- | --- | --- | --- | --- |
| 1 | **Blue sky with the edge of a white cloud**, large | NGA *Swing*, upper right | 2.4, 8.4, 3.6 | 10.5, 6, 6 |
| 2 | A **Cupid leaning over his globe**, on top of a column | *Reverie* (Frick), 35-70 % across, 19-40 % down | -2.9, 8, 2.6 | -9.4, 3.4, 4.4 |
| 3 | Roses at the foot of the swing, close, they take the light | *The Meeting* (Frick), bottom right | 3.4, -8.6, 2.4 | 8, -8.6, 3.6 |
| 4 | The little **fountain** with its jet | *Blindman's Buff*, 2-14 %, 68-100 % | -3.5, -8, 2 | -13.6, -4.6, 5 |
| 5 | **The two great cypresses**, far, very tall | *Blindman's Buff*, 42-75 %, 22-85 % | 0, 8.2, 2.6 | 12.8, 1, 9 |
| 6 | A letter with a red seal, slipped into the bark of a branch | by hand: four strokes of white, one fold, one red dot | -4.6, 6.9, 0.8 | -6.6, 5.6, 1 |
| 7 | White ladies sitting in the grass, tiny | NGA *Swing*, 42-65 %, 88-100 % | 1, -8.4, 1.6 | -8.6, -5.8, 3.2 |
| 8 | Stone **cascade with dolphins**, spray in the shade | *The Pursuit* (Frick), 72-100 %, 25-55 % | 4.6, 7.2, 2 | 15.6, -1.4, 5 |
| 9 | Straw hat with a blue ribbon, caught on a twig | by hand | -1.2, 6.9, 0.9 | -5.9, -1.9, 1.3 |
| 10 | **A second swing, far away:** a lady in yellow and red, who goes up when the garden goes down | NGA *Swing*, 34-43 %, 80-92 %; its ropes are redrawn | -1.4, -7.7, 1.4 | -11.6, -2.4, 3 |
| 11 | Stone vase with sharp leaves | *The Pursuit*, 2-22 %, 44-66 % | 4.4, -7.9, 1.8 | 6.8, -4.4, 4 |
| 12 | **Storm cloud**, violet, tall as a tower | NGA *Swing*, 55-100 %, 40-75 % | -0.4, 10.2, 3.4 | 3, 8, 5 |
| 13 | A guitar left on the bench, its ribbon hanging | by hand | -0.2, -8.9, 1.1 | 5.8, -7.4, 1.8 |
| 14 | Players of blindman's buff, arms stretched out | *Blindman's Buff*, 19-40 %, 80-96 % | 2.8, -7.6, 1.3 | 9.6, -5.4, 3 |
| 15 | Venus of stone, seen from behind, between two trees | *The Meeting*, 32-50 %, 23-58 % | 4.6, 8.8, 1.8 | -15.6, 2, 6 |
| 16 | Sunbeam full of dust, slanted, through the widest hole | 2 soft planes and 30 points | from 1 | from 12 |
| 17 | White rock on the horizon, in full sun | NGA *Swing*, 58-90 %, 76-86 % | 0.9, 6.9, 1.2 | -13.2, 0.4, 3 |
| 18 | Two turtledoves on one branch; one moves over a little | by hand, eight strokes each | -3, 6.8, 0.9 | 6.6, 6.2, 1.3 |
| 19 | Trellis covered with small roses | *Blindman's Buff*, 40-64 %, 82-95 % | -4.7, -8.9, 1.8 | 13.4, -6.4, 4 |
| 20 | **The lover in the red coat climbing over the wall** | *The Meeting*, 68-92 %, 61-82 % | 1.9, -8.9, 1.5 | -6.4, -5.4, 3.4 |
| 21 | Bent tree with yellow leaves, against the sky | *Horse and Rider* (NGA), 60-100 %, 5-60 % | -4.4, 9.8, 2.6 | -16.4, 6.4, 6 |
| 22 | Supper table and its guests, on the terrace | *Blindman's Buff*, 73-92 %, 84-96 % | -2.4, -8.6, 1.5 | 15.6, -6.8, 3.2 |
| 23 | Hat full of flowers, spilled in the grass | *The Pursuit*, 80-100 %, 88-98 % | -0.7, -7.6, 1 | -8.2, -8.4, 2 |
| 24 | Grove of umbrella pines, lit from the side | NGA *Swing*, 37-62 %, 67-85 % | 2.3, 6.8, 1.3 | -10.4, 0.4, 4 |
| 25 | Garland of ribbon and flowers tied on both ropes | by hand, with roses of 3 | on the ropes | on the ropes |
| 26 | **The pink slipper.** It hangs by its heel from a twig, above the canvas | by hand: satin in six strokes, one white light | 0.6, 7, 0.8 | 1.8, 7.2, 1 |

The slipper is last: on the canvas it has just flown off the lady's foot, and nobody in the picture is looking for it. The player finds it.

**The finished painting:** all the leaves open one after the other from the middle outward, on three beats, and the park stands in full sun around the canvas. The swing of the garden becomes twice as wide for four beats, then comes back. A shower of rose petals crosses, thrown from the left, following the arc; none passes in front of the canvas. The second lady, far away, has stopped, and she waves her hat.

**What moves, and how:** everything on one clock of 8 seconds, like a breath taken on a swing: garden, petals, ribbon ends (a quarter beat late), the far lady (half a beat late). The jet and the cascade have their own small shimmer. Still: canvas, seat, ropes.

## Music and ambience

François Couperin, *L'Art de toucher le clavecin* (1716-1717): the preludes he wrote to loosen the fingers before playing, free in their rhythm, like somebody improvising in the next room. A real **harpsichord**, played by David Joseph Stith on an instrument built by Gerald Self. The only harpsichord of the game. This was the music a rich French house had on its instrument when Fragonard was young.

The recording lasts 14:03 and has clear silences. Measured: very even, 80 % of it within 6 dB.

- **Painting:** 0:00 to 9:58, whole, then 3 s of silence and loop. Ten minutes before anything comes back.
- **Title:** 12:27 to 14:00, the last and most tender one.
- **Finale:** 10:00 to 12:24.
- **Treatment:** the mirror of the strings is bright (7 % of the energy above 3 kHz, more than any other track of the game). Low-pass at 5 kHz with a gentle slope, 2 dB less around 2.5 kHz, a short soft room, and 2 dB quieter than the other paintings: a harpsichord is heard more than it measures.
- **Ambience:** leaves. Noise between 500 and 1800 Hz, -38 dB, whose volume follows the same 8 second arc, strongest when the swing passes the middle, with a slow random change over it. No birds, no crickets, no creaking rope.
- **Chimes:** the instrument is tuned low (A near 415 Hz, measured): the chimes must use the same pitch, or they will sound false. Harpsichord with its buff stop (the same plucked string, damped in 0.4 s). *Color finished:* `G4 B4 D5 G5`, quickly spread, and a rustle of leaves. *Awakening:* the rustle alone, from left to right. *Painting finished:* a spread chord up and down over three beats of the swing, then small round bells, low-passed at 3 kHz.

**Closing line:** none of Fragonard's own words survive about this picture. Use a line of the story instead, told as a fact and without quotation marks: the painter Doyen was asked first, refused, and sent the patron to Fragonard (Charles Collé, *Journal*, October 1767). The builder checks it in Collé's published journal.

**What to avoid:** candy rococo: gold scrolls, pastel hearts, Cupids with bows everywhere. Green that is too bright: the lace stays almost black. The figures of the painting itself. A vertical seam between two park pictures. Motion sickness: keep the numbers above, never add a rotation.

## Sources

| Work | Page on Commons | License |
| --- | --- | --- |
| *The Swing*, about 1775-1780, National Gallery of Art, Washington (another picture than ours) | `File:Jean Honoré Fragonard, The Swing, c. 1775-1780, NGA 46116.jpg`, 3422 x 4000 | CC0 |
| *Blindman's Buff*, about 1775-1780, NGA | `File:Jean Honoré Fragonard, Blindman's Buff, c. 1775-1780, NGA 46115.jpg`, 3661 x 4000 | CC0 |
| *A Game of Horse and Rider*, NGA | `File:Jean Honoré Fragonard, A Game of Horse and Rider, c. 1775-1780, NGA 32683.jpg`, 3010 x 4000 | CC0 |
| *The Progress of Love: The Pursuit*, *The Meeting*, *Reverie*, Frick Collection, New York | `File:The Progress of Love - The Pursuit - Fragonard 1771-72.jpg` (2490 x 3681), `File:Jean-Honoré Fragonard - Les Progrès de l'amour - Le rendez-vous - Google Art Project.jpg` (5036 x 6501), `File:The Progress of Love - Reverie - Fragonard 1771-72.jpg` (2184 x 3558) | Public domain |
| Couperin, *L'Art de toucher le clavecin*, D. J. Stith, harpsichord | `File:François Couperin "L'Art de toucher le Clavecin".wav`, 14:03 | CC0 (own work of the performer) |

An mp3 of the recording made by Commons is in `~/paint-by-number-night/notes/briefs-work/audio/couperin.mp3`; take the WAV for the final version if the server allows it. Pictures 1280 wide are in `img/` beside it.

## Risks

- **The painter's figures are tiny and real:** a bad cut makes stickers. Keep them *inside* the park picture, not as pieces, unless they move (10 only).
- **The start looks like a dark hedge.** The lace must be beautiful alone: visible curls, three greens, a little sky dust between the leaves. If it is dull, let 4 % of light through from the first second.
- **Leaves that turn like cardboard.** Each spray turns with a delay along its stem (a bend in the vertex shader on 4 segments), not as a rigid sheet.
- **Phone:** the openings are small. Plan B: on a phone, show twelve larger openings, and let two colors bring things into the same one.
