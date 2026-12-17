# The Starry Night · The Cypress and the Wind

**Human reviewed.** The user approved the responsive scene and its proportions. This is the reference for the [shared artwork method](../ART_DIRECTION.md#one-scene-across-screen-sizes).

[Play in the browser](https://test.moinvaziri.fr/tests/visual/pictures/starry-music/index.html?painting=starry-night) · [Resize and inspect the layers](two-skies/cypress/index.html) · [Approved study](two-skies/cypress/comparison.jpg) · [Prompts](two-skies/cypress/prompts.md) · [Original alternatives](two-skies/index.html#night-blue)

## At the easel

Alone in a field at night, you paint the sky you stand under. The lantern brings amber light to the brush, shelf and left foot. The spiral in the sky curves around a dark cypress. Keep the two yellows distinct, warm glass at hand and cool stars high above. The field begins with blue hills, the easel and a single lantern.

The paper sets the scale. In the approved 1280 × 720 composition the sheet measures about 591 × 466 pixels. The cypress reaches 538 pixels, the chair 187 and the lantern 100. The top clamp and shelf stay attached to the sheet. All painting regions remain accessible.

## Arrange the thirteen images

- The sky, moon and stars share the same brush direction. Extend the wind past the frame when the camera retreats.
- The hills and grass form one field. Plant the village, lit steeple and haystack on its ridge. The tall layout brings the ridge into the strip above the canvas. A square screen can hide part of it.
- The cypress cuts into the left curl. Place the hat and chair beside the right foot of the stand. On a tall screen expose the feet and carry the shadows across the grass.
- Keep the stand and lantern rigid. Irises, wheat and poppies soften the edges. Crop the outer flowers when the sides close in.

## Unfolding

[Thirty entrances](../src/levels/starry-night/elements.ts) use the same order for 18 Cosy and 30 Detailed colors. The first gestures bring irises and wheat. Alternate sky and meadow, then grow the cypress in four stages. Reserve the chair and bright steeple for the last stretch. The crescent comes just before the final moonlight. A shower of meteors accompanies the living painting.

Keep the piano on the title screen, the night wind and the chimes. During painting, [Trio to orchestra](../MUSIC.md#the-starry-night) opens with viola, cello and plucked bass. Let the score breathe between phrases. Every part reaches full level on the last color and continues through the closing words. [Credits](../CREDITS.md#the-starry-night) identify the recordings and samples.

## Implementation and review

The [level](../src/levels/starry-night/scene.ts) uses the [same WebP layers](../public/paintings/starry-night/scene/) in the regular build and the preview. [Placement](../src/levels/starry-night/composition.ts) uses one scale and corrects for perspective at each depth. [Landscape shaders](../src/levels/starry-night/landscape.ts) carry the sky and field beyond the visible view. The camera reserves space for the actual controls.

Use the preview's **»** button to complete a color. Preview saves are isolated. In the regular game the existing identifier, cuts, region data and save keys are unchanged. Run [the proportion tests](../tests/unit/cypress.test.ts) and `bun run check:painting starry-night` after changes. Physical phone performance for the new environment is still unmeasured.
