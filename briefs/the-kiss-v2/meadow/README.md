# The Kiss · The Hanging Meadow

[Play the motion study](index.html) · [Four moments](study.jpg) · [Compare the three original settings](../index.html) · [Current level](../../../src/levels/the-kiss/level.ts)

The couple kneels at the edge of a field. In the first two colors a ledge grows out from the left and a gold thread drops into empty space. The flowers make the shelf seem substantial. The chains underneath show how little is holding it up.

## Play the pilot

The user approved the motion study. Run `bun run dev --mode meadow-study` in this worktree and open [The Kiss](http://localhost:3000/?painting=the-kiss) on the port Vite prints. The preview has separate saves and a **»** button for completing a whole color. Normal development uses the same scene with regular saves. Standard release builds still use the golden trees.

Pick a color out of order and complete it. Leave after a few colors and reopen the same cut. Each piece of the garden should be in place immediately. Compare the last two colors in both cuts. The Adagio and room ambience continue during painting. Ordinary rewards leave the glass voices for the finale. The Andantino returns as the camera moves to the quotation.

The [scene](../../../src/levels/the-kiss/hangingMeadow.ts) reads [22 entrances](../../../src/levels/the-kiss/elements.ts). The last spark lands below the flowers. The closing chime starts a separate three-second clock for the moon, so its two ends can meet at the chord even while the spark is travelling. The camera pulls back within the painted field for the inscription.

The [shader](../../../src/levels/the-kiss/meadowShader.ts) uses the original study paintings at full detail. To regenerate the two small mask sheets after changing the drawing, run `bun tools/studies/meadowMasks.ts`. The masks store stroke coverage and timing, with the glint applied separately at runtime.

## Review the standalone motion study

Choose **Sound** and **Play** to follow a whole cut. The arrows advance or undo a color. For the last gesture alone, jump to **Finish**, go back one color and advance with the right arrow. **Scene only** shows where the flowers continue behind the panel. **Finished** holds the finished painting in place while the garden grows. **Show control positions** sketches the room needed for buttons and pots.

| Moment | Cosy | Detailed | What to look for |
| --- | ---: | ---: | --- |
| Opening | 0/21 | 0/22 | A cool field of brushed teal around the warm paper. |
| First drop | 2/21 | 2/22 | The underside of the ledge comes into view. A thread falls past the lilac bells. |
| Quarter | 5/21 | 6/22 | The right ledge answers the left. Detailed has just grown its first gilded bough. |
| Three fifths | 13/21 | 13/22 | The second bough reaches in. There is still a gap beneath the couple. Cosy has an extra cluster of olives. |
| Penultimate color | 20/21 | 21/22 | The long central spray falls below the mosaic. The sky between the branches stays open. |
| Finish | 21/21 | 22/22 | A crescent appears above the couple. Its curve repeats in a gold chain beneath the meadow. Both come to rest. |

## Staging

The phone composition brings the flowers close to the lower edge of the painting. The wide one follows the slope up to the corners. The [drawing paths](meadow.js) follow each painted contour separately. A broken edge carries the moss across, boughs grow along their trunks and the hanging clusters descend at slightly different rates.

The [sequence](study.js) has 22 entrances. Cosy combines falling petals and hanging chains at color 11. The last five colors in either cut earn the eastern crown, wisteria, the right branch, the long cascade and the crescent with its answering chain. With reduced motion enabled, each color goes straight to its settled state.

The study plays the existing Brahms Adagio and room ambience. The last color starts the [glass arrangement](../../../tools/pipeline/build_glass_audio.py). The arcs meet at the chord about 2.05 seconds in. The glint fades by three seconds. The finished garden is still.

## Scope and sources

The [phone](../garden-phone.webp) and [wide](../garden-wide.webp) paintings come from concept B. The 43 numbered panels are captures of the game in palette order. The completed panel uses the [existing finished painting](../../../public/paintings/the-kiss/thumbnail.webp). See [Credits](../../../CREDITS.md) for the artwork and recordings.

The pilot preserves the game’s region maps and both translations. Device listening, Galaxy A34 performance and the release art review remain open.
