# The Cypress and the Wind

[Open the responsive study](index.html) · [Approved composition](../index.html#night-d) · [Layer sources and prompts](prompts.md)

![A 390 by 844 phone beside a 1280 by 720 desktop with the same painted objects](comparison.jpg)

## Try the layout

- Choose **Compare**. The left view stays at 390 × 844. Drag **Width** to change the right view at a fixed height of 720. Choosing a device preset also changes the height.
- Choose **Easel**, **Cypress** or another item under **All layers** to see that file in both views. Inspection brings the scene to completion. The other layers stay faintly visible.
- **Fit screen** uses the actual browser viewport. Rotate the device or resize the window. Tap the scene or press Escape to return.
- Press **Replay** to build the scene. The arrow buttons move by one color. **Controls** shows approximate space for the pots and buttons. **Sound** plays the game’s piano and night ambience.

## What changes with space

[One renderer](scene.js) places the picture first. The clamp and shelf of the same wooden stand follow opposite edges of the sheet. The central joint stays behind the paper. The leg length adjusts to reach the lower edge. The lantern hangs from the left end of the shelf at every width.

The margin beside the picture determines how far to move the tree, chair and horizon. On a tall phone the tree is mostly out of sight behind the canvas. Its tip cuts into the wind above the paper. The chair and the lit windows sit below it. On a wide screen the full cypress stands to the left and the church rises behind the chair. Check the transition through a square viewport, where both the top and side margins are small.

All views use [thirteen shared images](art/). There is one sky, aligned on the eye of its largest spiral. The field extends beyond the edges of a phone. Groups such as the chair and hat share a silhouette. Wheat, flowers and stars recur at different angles and scales. The artwork takes about 2.8 MiB before decoding. The numbered panels are separate review material.

## Progress

Thirty changes follow the same rounded boundaries as [shareOut](../../../src/scene/unfolding.ts). Cosy shares them over 18 colors. Detailed has one per color. The scene starts with the easel and lantern. Irises and wheat appear first, the village and growing tree occupy the middle, and the chair, lit steeple, last flowers and moon close the sequence. Reduced motion skips the transitions.

The study uses [numbered game captures](panels/) in palette order and the original thumbnail at completion. It runs in a browser without writing a save. Painting, zoom, parallax, the final music transition and phone performance remain for a game pilot. The validated field remains playable.
