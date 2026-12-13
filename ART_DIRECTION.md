# Art direction

Every painting must feel designed by an artist, never generated from a template.
The craft is shared: brush tools, scene modules, sounds. The art direction is made by hand, each time.

## Rules

1. **One signature idea.** Each painting wakes up in a way that belongs to it alone. In The Starry Night, the empty field fills with Van Gogh's world, stroke by stroke. In The Great Wave, people from other prints come to look at your sheet. If the idea would also work for another painting, it is not the right one yet.
2. **Nothing is inherited by default.** Composition, light, palette, motion and music are chosen for the painting. A module is used because the brief asks for it, not because it exists.
3. **The scene speaks the language of the painter.** Thick strokes for Van Gogh, flat color and cut lines for Hokusai. The world around the canvas is drawn the way the canvas is.
4. **Rewards never move the camera or interrupt painting.** They happen around the player, who is free to miss them.
5. **What repeats must be quiet.** Painting a region happens hundreds of times: its sound and particles stay slight. Surprise is kept for what is rare.
6. **The canvas comes first.** The scene is darker, softer or calmer than the painting, and never competes with the numbers.
7. **A few excellent paintings are better than a large catalog.**

## From painting to level

1. Look at the painting for a long time. Read about it: where, when, why, with which tools.
2. Write the brief, one page, in `briefs/`. Nothing is built before it.
3. Sketch the scene on a phone screen and a wide one. The canvas keeps its place in both.
4. Build it: settings of the cuts, scenery script, level file, music, texts in French and English.
5. Go through the review checklist. Ship only when every box is honest.

## Brief template

```
# <Painting>, <painter>, <year>

**In one sentence:** what the player should feel.
**Mood and time of day:**
**Light:** where it comes from, what it touches, its color.
**Drawing language:** how the painter makes marks, and how the scene does the same.
**Palette:** the three or four colors that carry the scene, and the one accent.
**Depth layers:** from far to near, on a phone and on a wide screen.
**What holds the painting:** easel, wall, table, something from its world.
**Signature idea:** how the world arrives, color after color.

**Elements:** the finished scene first, the same for both cuts. Then its list of elements, in order, at least as many as the largest palette. Each one is a different thing. Begin almost empty, keep large things for single colors (a mountain, a sky, a sea), and alternate large and small, near and far. More of the same is not an element.
**The finished painting:** how it comes alive.
**What moves, and how:** rhythm, direction, speed. What stays still.
**Music and ambience:** piece, instruments, source and license.
**What to avoid:** the clichés, and what already belongs to another painting.
```

## Review checklist

- [ ] Recognizable without its title, from the scene alone
- [ ] The signature idea is clear after two finished colors, without explanation
- [ ] Side by side with the other paintings, nobody would guess they share a toolkit
- [ ] Looks right on a phone and on wide screens, standing up and lying down
- [ ] Numbers are easy to read on the canvas, in Cosy and in Detailed
- [ ] Works with colorblind mode, the largest numbers and reduced motion
- [ ] Holds the frame rate on a mid-range phone
- [ ] Every sound can be heard a hundred times without getting tiring
- [ ] Texts read well in French and in English
- [ ] Every source and license is in `CREDITS.md`
- [ ] Play tested to the end in Cosy and in Detailed
