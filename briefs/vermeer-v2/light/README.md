# The Room of Light

**Human validated.** The user approved the playable version after the mobile composition and pearl lighting revisions. The release build still uses the camera obscura.

*Girl with a Pearl Earring* · Johannes Vermeer · about 1665 · [Original concepts](../README.md)

[Open the study locally](index.html) · [See the four stages together](study.jpg) · [Current level](../../../src/levels/girl-with-a-pearl-earring/level.ts)

**One window explains the light on her face.** The player finds it high on the left, again on the curved glaze of a jug, and finally in the tiny white stroke of the earring. Keep the rest of the room still enough to see the direction of that light.

## Play the pilot

Run `bun run dev --mode room-study` in this worktree and open [Vermeer](http://localhost:3000/?painting=girl-with-a-pearl-earring). If the usual port is busy, add `--port 3002` and use the address Vite prints. The study mode gives the test its own saves. Select any pot and press **»** to finish that color, or paint normally. Allow a few seconds for the spark to travel and the object to settle. Try changing the order, zooming in as an object arrives, and leaving halfway through.

The development scene starts with plaster and a bare canvas. The original four painted studies below used a fully furnished room throughout. They remain references for lighting and the final composition. The player now assembles the room, one material at a time.

| Detailed | What arrives |
| --- | --- |
| 1–3 | A wooden jamb rises. Clear leaded panes fill in and a sill slides under them. |
| 4–6 | The shutter lowers, swings on its hinge and casts a broken rectangle of daylight on plaster. |
| 7–10 | Oak spreads across the room. Its front edge drops into place. Linen unrolls and settles over the edge. |
| 11–14 | The jug takes shape from its foot. The handle curves into place, a pewter lid settles and the pane appears in the glaze. |
| 15–18 | Blue velvet falls and gathers on the table. Cobalt and amber return separately to the glass. |
| 19–22 | Sunlight reaches the grain. A thread curves across the wood, the pearls roll into place and a gold clasp closes the strand. |
| 23–24 | A glint follows the strand. The room warms and the finale admits the last daylight. |

[The entrance order](../../../src/levels/girl-with-a-pearl-earring/elements.ts) follows completed colors in any order. [Unfolding](../../../src/scene/unfolding.ts) pairs adjacent gestures for Cosy and restores each earned object immediately on return. The [scene](../../../src/levels/girl-with-a-pearl-earring/roomOfLight.ts) reads one shared texture, with separate geometry for the furnishings and instanced spheres for the pearls. The palette, region maps, camera and soundtrack are unchanged.

## Earlier lighting studies

Start with the numbered paper. Switch on **Include the two-color proof**. Can you find the same pane above and below the phone canvas? Try **Detailed**. Then choose **Hold finished portrait** to see whether the strongest light pulls you away from her eyes at any stage. **Room only** shows where the uninterrupted areas of shadow belong.

| Study | Cosy | Detailed | Look for |
| --- | ---: | ---: | --- |
| Dawn | 0/18 | 0/24 | Cool slit, warm umber wall, a lid just visible against the dark |
| First reply | 2/18 | 2/24 | One leaded pane and its curved reflection |
| About a quarter | 5/18 | 6/24 | Blue on cream glaze, a small soft patch on plaster |
| About three fifths | 11/18 | 14/24 | Light grazes the linen. The far end of the oak stays dark. |
| Finish | 18/18 | 24/24 | Amber in the window, a short strand of pearls in half-light, the face above |

## Composition for the pilot

- **From back to front.** Leaded glass, shutter and limewashed wall. A bare panel hangs on the wall with a narrow contact shadow down and right. A dark ultramarine curtain falls on the far right. The jug stands behind a loose fold of linen on the oak. The strand rests flat. Keep the uninterrupted expanse of wall around the head.
- **Edges and color.** Scumble warm grey over raw umber. Lose the handle in its own shadow. Make the inside edge of the small reflection crisp, break its outside edge around the curve. Use blue in the shadow of the glaze and soft ochre on the wood. Save the smallest sharp white for the portrait. The finished study cools the bright linen and subdues the far left of the window.
- **Phone.** Keep the game’s canvas and touch targets in place. Frame the window at just over a third of the width and let its light continue behind the panel. Crop the jug handle at the left edge, keeping the lid and reflected pane visible. Let the tray hide the lower folds until the finish. Light the far edge of the oak when the front is under the pots. Keep the necklace on the open wood between the jug and the curtain.
- **Wide.** Center the panel at 46.8% of the height, width 30.78% at 16∶9. Keep the slant of the window light short of the panel. Separate the linen from the collar in value. Keep the right curtain darker and less saturated than the scarf.
- **Motion.** Build from one fixed drawing with separate masks for each lit surface. The paintings here vary slightly in shape between stages. Use them as value references. Let each patch settle in about half a second, with no camera movement. On restore, show the earned state immediately. The current reduced motion setting turns off tilt and retains entrance animations. Leave the picture untouched throughout.

## Sound and words to try in play

Keep the existing lute arrangements of *Daphne* and *Wat zal men op den avond doen* for painting, then *Engels Nachtegaeltje* for the finish. The [credited public-domain melodies and original recordings](../../../CREDITS.md#girl-with-a-pearl-earring) already give the room its scale. Try a soft wooden sound at the shutter, quiet room air and the existing brush variants. Let the first high note of the finishing tune carry the reveal alone. Listen through a full loop and several fast color completions on a phone speaker.

The [release card](../../../src/levels/girl-with-a-pearl-earring/card.ts) describes an inverted town and closes with Proust on *View of Delft*. The pilot uses original text in both languages and credits the closing line to Allegory. Review the closing text against the gallery’s use of sourced quotations before shipping.

| | English | Français |
| --- | --- | --- |
| Room | Look at the little window in the glaze of the jug. Follow the light across her cheek to the pearl. How much of its outline can you see? | Regardez la petite fenêtre qui se reflète dans l’émail de la cruche. Suivez la lumière sur sa joue, jusqu’à la perle. Où en devinez-vous le contour ? |
| Close | A touch of white, and the pearl hangs in the air. | Une touche de blanc, et la perle reste en suspens. |

## Scope of the study

The six earlier room paintings are OpenAI image generation edits of the chosen [phone](../light-phone.webp) and [wide](../light-wide.webp) paintings. The two-color proof borrows the pane and glaze from the quarter study over the opening. The numbered canvases are game captures in palette order. The finished image is the existing [portrait](../../../public/paintings/girl-with-a-pearl-earring/thumbnail.webp). The studies omit controls, sound and animation. They live outside the game. The pilot reuses the wide painting as a texture in development only. Before a release, review the art sources and finish the [in-game review](../../../ART_DIRECTION_V2.md#from-study-to-game), including other color orders and screen shapes.
