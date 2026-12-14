# The Water-Lily Pond (Le Bassin aux nymphéas), Claude Monet, 1899

> Offered for the next night. This brief works with the version of the National Gallery in London, which has a good public-domain picture: `File:Claude Monet, The Water-Lily Pond (National Gallery, London).jpg`, 6000 x 5821. The version planned first has none. The choice belongs to the user.

**In one sentence:** loose touches of color drift on a pond, and float together into a garden around your canvas.

**Mood and time of day:** early morning, before the visitors, when the flowers are still closed. Cool, wet, unhurried.

**Light:** no sun, no beam: only what the water sends back. Pale violet and blue in the open water, green and gold where trees stand behind us.

**Drawing language:** touches. Monet's strokes near the canvas mean nothing; three steps back they are a willow. Flat strokes for the pads, long hanging ones for the reflections, thick dabs for flowers. No outline, no black.

**Palette:** water violet `#7f86b8`, pond blue `#3f6f8f`, willow green `#6f9a55`, pad green `#a9bf8a`. The accent is the pink of the flowers, `#e58fa0`.

**What holds the painting:** the water. The canvas floats, lying almost flat to us on its surface, with a ring of pads pressed against its four sides. It is the biggest leaf of the pond. Nothing above it, nothing under it.

**Signature idea: the touches gather.** The whole screen is the surface of the pond, seen from the edge, with no bank, no sky and no horizon, as in Monet's last pictures. Scattered touches of pure color float on it, meaning nothing, like leaves after the wind. Each color of the canvas sends a ring through the water, and some of the touches drift together, slowly, and *are* something: a raft of pads, the hanging hair of the willow, the arc of a bridge. After two colors the player looks at the touches that are still loose, and guesses.
The story under it is true: Monet dug this pond, fought the village council to fill it, and kept a gardener whose work was to go out in a boat and clean the leaves, so that they would be perfect to paint.

**How elements arrive: by drifting.** 40 to 200 touches per element leave their loose places, follow the slow current in curves, and close up in 4 to 6 seconds, the last ones late. They touch, push each other once, and lie still. At no moment does anything fade in.

## How it is made

**Canvas and screen** (canvas 10 x 9.7, its middle is 0). Phone: strips from 4.9 to 9.1 and from -4.9 to -9.1. Wide: x from -13.1 to 13.1, y from -7.8 to 6.9, pots below -5.5.

- **Water:** one opaque plane with a shader: a small picture of soft color (violet, blue, green) read through three slow waves, plus the rings (at most 6 at a time: centre, age).
- **Touches:** one instanced mesh, 3000 strokes on a wide screen, 1800 on a phone, from an atlas of 16 strokes of `BrushCanvas`. Each has a loose place, a final place, a color, a size, an angle, a start time. All the movement is in the vertex shader (no work for the processor).
- **Where the final places come from:** a Python script reads a cut piece of a Monet, lays strokes on it along the direction of its paint, and writes place, color and angle. So each thing is made of his own colors. Large flowers stay whole cut pieces.
- Keep alpha hard (`alphaTest`) on the touches: thousands of soft edges would be too slow on the mid-range phone.

## Elements

A = *Water Lilies*, Chicago 1906; M = *Water Lilies*, Met; B = *Water Lily Pond*, Chicago 1900. Places: `x, y, width`.

| # | What gathers | From | Phone | Wide |
| --- | --- | --- | --- | --- |
| 1 | **First raft of pads**, wide, pale green | A, right, 22-32 % | 2.2, 6.4, 6 | 9, 3.4, 7.4 |
| 2 | **Willow**, long hanging touches, in the water | M, left half | -3.6, 7.6, 3.4 | -10.6, 3, 5 |
| 3 | One closed bud, close | A, 78 %, 76 % | 1, -6.4, 0.9 | 7, -4, 1.1 |
| 4 | **Pool of blue light** opening between the touches | A, middle | 0.6, 8.6, 5 | 6, 0.4, 6 |
| 5 | Large round pads, near | M, lower middle | -3.4, -7.8, 3.6 | -9.6, -4.4, 5 |
| 6 | Iris leaves, blue-green, upright | B, left | 4.8, -7, 1.4 | 12.4, -4.6, 2.4 |
| 7 | **Arc of the bridge**, only as a broken band of blue-green in the water | B, middle | 0, 7.2, 9.6 | 0, 5.8, 22 |
| 8 | Dragonfly on a pad, three touches | by hand | -2.2, -6, 0.5 | -6.6, -2.6, 0.6 |
| 9 | Second raft, dark green and yellow | A, right, 38-50 % | -2.4, 5.6, 4.4 | -8.4, 0, 5.6 |
| 10 | Two closed buds, red | M, 38-48 %, 60 % | 3.2, -5.9, 1.2 | 9.6, -2.4, 1.4 |
| 11 | **Poplars**, two tall violet shadows in the water | by hand, vertical touches | 3.6, 8.2, 1.6 | 11.6, 1, 2 |
| 12 | Little pads, a string of eleven | A, lower middle | 0.4, -8.4, 5 | 0, -6.6, 8 |
| 13 | Pink cloud under the surface | by hand, wide touches | -0.6, 6.2, 3.6 | -5.8, 5.4, 4 |
| 14 | **The gardener's boat**, seen from above: a long almond, dark blue, empty | by hand | 3.4, -8.2, 3.4 | 10.4, -6, 4.8 |
| 15 | His net, left on the boat | by hand | 2.6, -7.4, 1 | 9.2, -5, 1.4 |
| 16 | Purple pads turned by the light | M, middle top | -4.4, -5.8, 1.8 | -12, -1.8, 3 |
| 17 | Wisteria hanging into the picture, reflected | B, upper right, recolored | 1.8, 8.9, 2.4 | 3.4, 6.2, 3.6 |
| 18 | Ducklings' wake: a thin V that stays | two rows of touches | -1.2, -7.2, 1.6 | -4.4, -5.8, 2.2 |
| 19 | **Third raft, with seven buds** | A, left, 60-75 % | -4, -8.9, 3 | -11.4, -6.6, 4.6 |
| 20 | Yellow light of the bank | B, middle, 70 % | -1.8, 8.8, 2.4 | -3, 6.4, 5 |
| 21 | A frog: two green dabs and an eye | by hand | 4.4, -5.6, 0.5 | 6.2, -5.6, 0.6 |
| 22 | Bamboo, fine straight touches | by hand | 4.9, 6.2, 1 | 12.8, 5, 1.6 |
| 23 | Fallen petals, white, following the current | 20 touches | around | around |
| 24 | One white flower bud against the edge of the canvas, the largest | A, enlarged strokes | -1.6, -5.5, 1.6 | -6, -0.6, 2 |
| 25 | **A shadow with a straw hat** on the water, at the bottom | by hand: one soft dark shape | 1.6, -9, 2.4 | 3, -7.4, 3 |

The last one is an old photograph taken over the pond, which shows the shadow of a man with a hat; the art historian Victor Stoichita believes that it is Monet himself (see the Art Institute's catalogue). Write "perhaps".

**The finished painting:** the buds open, all of them, one after the other from the canvas outward, pink, white and red. Water lilies do open in the morning. Rings cross each other, the touches of the whole pond loosen by a finger's width, as if everything took a breath of air, and come together again.

**What moves, and how:** the current: 0.02 unit, very slow, always to the left, and the rings. When the phone tilts, what floats and what is reflected slide against each other.

## Music and ambience

Debussy, *Danse sacrée et danse profane* (1904), for **harp** and strings, by the U.S. Marine Chamber Orchestra, Karen Grimsey, harp, conducted by Jason K. Fettig. The recording is the work of the United States government, so in the public domain, and Debussy died in 1918.

- **Painting:** *Danse sacrée*, whole, 4:50 (median -31 dB, very soft: raise by 8 dB), then the *Danse profane* from 0:00 to 4:35, before it becomes loud. **Title:** the opening of the *Danse sacrée*, 0:00 to 0:50. **Finale:** *Danse profane*, 4:40 to the end (8 to 10 dB louder: bring it down by 5).
- **Ambience:** still water: soft low laps, slow and irregular, under 500 Hz; one drop every 15 to 40 s. No frogs, no birds: they would be recognized when they come back.
- **Chimes:** harp by code, in the mode of the *Danse sacrée* (white keys from D): `D4 A4 D5`, a drop, a slow glide of the whole octave.

**Closing line:** a sentence by Monet from a dated letter or interview, checked by the builder. Beware of famous false quotes.

**What to avoid:** a postcard: frogs in front, sparkles, a green bridge with two sides. An upside-down garden that can be read too well: the projected town of *Girl with a Pearl Earring* already does that, here reflections are only touches. The stroke streams of *The Starry Night*: these strokes float, and stop.

## Sources

| Work | Page on Commons | License |
| --- | --- | --- |
| *Water Lilies*, 1906, Art Institute of Chicago | `File:Claude Monet - Water Lilies - 1933.1157 - Art Institute of Chicago.jpg`, 3000 x 2887 | CC0 / public domain |
| *Water Lilies*, 1916-1919, Metropolitan Museum | `File:Water Lilies MET DT1856.jpg` | CC0 |
| *Water Lily Pond*, 1900, Art Institute of Chicago | `File:Claude Monet - Water Lily Pond - 1933.441 - Art Institute of Chicago.jpg` | CC0 / public domain |
| Debussy, two dances | `File:Danse Sacrée.ogg` (4:50), `File:Danse Profane.ogg` (5:40) | Public domain (US government; composition too) |

## Risks

- **Three thousand touches on the mid-range phone.** Measure first with plain strokes. Plan B: gather groups of touches (300 pieces of ten strokes).
- **Loose touches look like confetti.** At the start show only a third of them, in the colors of the water, and let the others drift in from outside the screen.
- **The canvas has the same subject as the scene.** A dark ring of water, 0.6 wide, stays free around it, and the scene keeps less contrast.
