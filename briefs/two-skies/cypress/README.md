# The Cypress and the Wind

[Play the game preview](https://test.moinvaziri.fr/tests/visual/pictures/cypress/index.html?painting=starry-night) · [Human-reviewed level](../../starry-night.md) · [Open the responsive study](index.html) · [Approved composition](../index.html#night-d) · [Layer sources and prompts](prompts.md)

![A 390 by 844 phone beside a 1280 by 720 desktop with the same painted objects](comparison.jpg)

## Try the layout

- Choose **Compare**. The left view stays at 390 × 844. Drag **Width** to change the right view at a fixed height of 720. Choosing a device preset also changes the height.
- Choose **Easel**, **Cypress** or another item under **All layers** to see that file in both views. Inspection brings the scene to completion. The other layers stay faintly visible.
- **Fit screen** uses the actual browser viewport. Rotate the device or resize the window. Tap the scene or press Escape to return.
- Press **Replay** to build the scene. The arrow buttons move by one color. **Controls** shows approximate space for the pots and buttons. **Sound** plays the game’s piano and night ambience.

## What changes with space

The [renderer](scene.js) uses the approved 1280 × 720 scene as its ruler. At that size the canvas is about 591 pixels wide, the chair is 187 pixels tall and the lantern is 100 pixels tall. A single scale fits the 720-pixel height and limits the canvas to 94% of the viewport width. At 390 × 844 the same three measurements are about 367, 116 and 62 pixels. The tree grows by the same fractions at the same steps on every screen.

The frame changes what is visible. At narrow widths the side groups move inward and the edges crop. A tall phone reveals the feet of the easel and a longer stretch of grass. The village, haystack and ridge move together into the space above the paper. On a square screen the paper can hide part of the village or chair. Wider views continue the sky and field beyond the original edges.

All views use [thirteen shared images](../../../public/paintings/starry-night/scene/). The chair and hat share a silhouette. Wheat, flowers and stars recur at different angles and sizes, with each instance retaining its size relative to the picture. The artwork takes about 2.7 MiB before decoding. The numbered panels are separate review material.

## Progress

Thirty changes follow the same rounded boundaries as [shareOut](../../../src/scene/unfolding.ts). Cosy shares them over 18 colors. Detailed has one per color. The scene starts with the easel and lantern. Irises and wheat appear first, the village and growing tree occupy the middle, and the chair, lit steeple, last flowers and moon close the sequence. Reduced motion skips the transitions.

The study uses [numbered game captures](panels/) in palette order and the original thumbnail at completion. It runs in a browser without writing a save. The regular game implements the approved environment in Three.js with the playable canvas, camera, parallax, audio transitions and saved progression. The separate `cypress-study` game build adds isolated progress and the **»** whole-color shortcut. Physical phone performance remains unmeasured.
