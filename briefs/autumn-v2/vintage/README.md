# Autumn · The Last Vintage

[Play Autumn](https://test.moinvaziri.fr/tests/visual/pictures/vintage/index.html?painting=autumn) · [Watch the motion study](index.html) · [Four moments](study.jpg) · [Compare the easels](../../easels/choose.html#box-c) · [Three original settings](../index.html)

The player works at a stone table overlooking the vineyard. Two lengths of raw vine meet above the portrait, lashed together with twine. Both feet stand at the same depth behind the straight table edge. The shelf holds the panel from the opening through the final pullback.

In the playable preview, select a pot and use **»** to finish its color. The preview keeps separate saves. Development and the `vintage-study` build use the [playable scene](../../../src/levels/autumn/lastVintage.ts). The standard release keeps the harvest giant pending play review, art clearance and phone measurements.

In the study, choose **Sound** and **Play** to follow a whole cut. Step forward with the right arrow. **Controls** marks the buttons and palette. Switch **Vine easel** off to see the earlier vineyard. **Scene only** shows where the setting continues behind the panel. **Finished** holds the portrait in place as the garden grows.

| Moment | Cosy | Detailed | Look for |
| --- | ---: | ---: | --- |
| Opening | 0/18 | 0/23 | The knot, shelf, feet and their shadows on the stone. |
| First leaf | 2/18 | 2/23 | The vine twists up from the left. A leaf opens and Cosy adds a fork. |
| Quarter | 5/18 | 6/23 | A sliver of sky above the hills. The first wickerwork appears in the wide view. |
| Three fifths | 11/18 | 14/23 | A russet leaf touches the twine. The ewer and loose grapes are still to come. |
| Just before the end | 17/18 | 22/23 | Grapes spill between the feet. The last bunch hangs from the vine. |
| Finish | 18/18 | 23/23 | A swallow sweeps across the warm sky. |

## Drawing and sound

The [sequence](study.js) groups 23 arrivals by completed color. The [drawing](vineyard.js) follows the vine, leaves and sill on each canvas. The upright view brings the knot and the landscape above the panel closer. The wide view opens out to the basket and copper ewer. The bird flies in opposite directions in the two layouts. Reduced motion goes straight to the settled image.

After editing the strokes in `vineyard.js`, run `bun tools/studies/vineyardMasks.ts` at the repository root. This records the opening and every color in the two PNGs used by the game. Keep the [reward positions](../../../src/levels/autumn/vintageLayout.ts) and [painted details](../../../src/levels/autumn/vintageShader.ts) aligned with the study.

The pilot keeps the existing dulcimer arrangement of *Innsbruck, ich muss dich lassen*. With the first leaf, quiet rustling replaces the old cellar ambience. The dance begins as the swallow crosses. The bird has no sound effect.

The 41 numbered panels are game captures in palette order. The completed panel is the existing [portrait](../../../public/paintings/autumn/thumbnail.webp). The [phone](../../easels/painted/box-c-front-phone.webp) and [wide](../../easels/painted/box-c-front-wide.webp) compositions include the revised easel in the still life. **Scene only** uses the original [phone](../vine-phone.webp) and [wide](../vine-wide.webp) paintings from concept C. See the [credits](../../../CREDITS.md) for sources.
