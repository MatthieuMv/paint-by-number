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

## One scene across screen sizes

Use this method for every new or revised environment. The user approved [The Cypress and the Wind](briefs/starry-night.md) as the reference. [Compare the phone and desktop](briefs/two-skies/cypress/index.html), drag **Width**, then isolate the chair or easel. Follow the [roadmap](PAINT_ROADMAP.md) for the current status of each painting.

1. **Compose the whole scene first.** Propose distinct settings rooted in the original work. Show them around the same playable canvas, with the numbers visible. After selection, agree on a finished reference view. Start at 1280 × 720 as in the Cypress study. Record the canvas bounds, horizon, palette, key light, contact points and occlusion order in the brief.
2. **Make one set of painted elements.** Use the approved scene as the common reference for brushwork, perspective and light. Paint or generate each object once. Separate the sky, terrain, architecture, support, light sources and foreground where they need to move or arrive independently. Keep inseparable objects together, like the straw hat and chair. Check cutout edges over bright and dark colors. Export transparent WebP where needed. Store one runtime file per element in `public/paintings/<id>/scene/`. Record prompts, references, exports and credits. Separate AI renders of the same room for phone and desktop cause drift and belong only in concept exploration.
3. **Measure everything against the sheet.** Each object's height divided by the painted sheet's width stays constant at a given step. Compute a single scale from the actual canvas. Apply it to both axes of every object, including its shadow and support. For a plane behind the canvas, multiply its apparent size and offsets about the camera center by the same perspective factor. See [composition and projection](src/levels/starry-night/composition.ts). In the reference, a 591 px sheet has a 187 px chair and 100 px lantern. At 367 px those become about 116 and 62 px.
4. **Reframe around the player.** Move related objects together as the side margins change. Allow cropping and occlusion. Let a tall screen reveal more sky, floor or part of a distant view. Extend terrain and sky with overlapping strokes at the same scale. Avoid stretching the stand, shrinking objects to fit, swapping aspect-specific art or changing the playable surface. Anchor the support from the opening, connect its feet to the floor or its suspension to a visible load-bearing point, and keep every region touchable.
5. **Build the scene as colors finish.** Plan enough visible entrances for the larger palette. Alternate near and far, structures and details. Spend some substantial changes late. Lighting can accompany an entrance. Give players tangible objects from the first two colors onward. Use `ELEMENT_ORDER` and [shareOut](src/scene/unfolding.ts) for both cuts, with the same final composition. Attach each reward flight to its actual arrival point and restore the same state on resume.
6. **Check a continuous range.** Capture opening, two colors, a quarter, three fifths, the last three rewards and completion. Compare the approved view with phone, tablet, square, landscape phone and ultrawide. Drag through the widths between them. Check for shifting scale, repeated edges, floating feet, hidden rewards and collisions with pots or numbers. Inspect title, tilt, zoom, rotation and the final camera pullback. Verify the same files load once. Add a [proportion regression test](tests/unit/cypress.test.ts) and check the production build alongside the study.

Preserve catalog identifiers, region IDs, save versions and existing music during an environment rework unless the user requests changes. Keep review shortcuts and their saves isolated. Human review of a composition and playtesting on a physical device are separate records.

## From painting to level

1. Look at the painting for a long time. Read about it: where, when, why, with which tools.
2. Write the brief, one page, in `briefs/`. Nothing is built before it.
3. Follow [One scene across screen sizes](#one-scene-across-screen-sizes) from the approved composition through device checks.
4. Build the level with its shared layers, cuts, music and texts in French and English.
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
**Music and ambience** — Follow [Music direction](MUSIC.md). Name the piece, instruments, source and license. Describe the opening, how the arrangement grows, and what remains at completion.
**What to avoid:** the clichés, and what already belongs to another painting.
```

## Review checklist

- [ ] Recognizable without its title, from the scene alone
- [ ] The signature idea is clear after two finished colors, without explanation
- [ ] Side by side with the other paintings, nobody would guess they share a toolkit
- [ ] Uses the same art and keeps object-to-canvas proportions on every screen, including intermediate widths
- [ ] Numbers are easy to read on the canvas, in Cosy and in Detailed
- [ ] Works with the default ink stripes, the largest numbers and reduced motion
- [ ] Holds the frame rate on a mid-range phone
- [ ] Every sound can be heard a hundred times without getting tiring
- [ ] Texts read well in French and in English
- [ ] Every source and license is in `CREDITS.md`
- [ ] Play tested to the end in Cosy and in Detailed
