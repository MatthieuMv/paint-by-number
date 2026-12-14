# The Loggia of Two Horizons

*Mona Lisa* · Leonardo da Vinci · [Concepts](../README.md) · [Current level](../../../src/levels/mona-lisa/level.ts)

**Playable pilot.** The user approved the rebalanced motion study. [Play the sequence](index.html) in a browser or [see four moments together](study.jpg). The standard release still uses the dry valley.

An ochre road on the left answers a pale river on the right. Each disappears behind the portrait at a different height. The last arch appears twice, once in stone and once in broken strokes of reflected light.

## Play the pilot

Run `bun run dev --mode loggia-study` in this worktree and open [Mona Lisa](http://localhost:3000/?painting=mona-lisa). Use the port printed by Vite if it differs. This mode keeps its own saves and enables **»** to complete a color. Ordinary development also shows the loggia, with the usual saves and controls.

Choose any pot and paint it or use **»**. Leave after a few colors and reopen the same cut. The earned objects should be in place immediately. Compare the crags, right column and bridge at the end in both cuts. The score continues under the brush. The stream enters after two colors. The pilot omits the three reward chimes, including the two mechanical effects.

The [scene](../../../src/levels/mona-lisa/loggia.ts) reads the [entrance order](../../../src/levels/mona-lisa/elements.ts) through the game's normal color and save logic. The shader blends three paintings using a small tile per step, with a separate timing channel for the path of the stroke. If the study changes, run `bun tools/studies/loggiaMasks.ts` to rebuild both mask sheets from the drawing on solid colors. The phone and wide layouts keep their own reward destinations. The panel and the closing quotation are unchanged.

## Review the standalone study

Press **Play** for the complete sequence. The arrows move one color at a time. **2 colors** checks the first reward pair. **Portrait** holds the finished face throughout. **Scene only** exposes the parts that disappear behind the panel. **Show control positions** approximates the space taken by the buttons and palette during play. **Sound** adds the existing music and stream.

| Moment | Cosy | Detailed | Look for |
| --- | ---: | ---: | --- |
| Mist | 0/18 | 0/23 | A warm, empty sill under numbered paper. The light is diffuse. |
| First water | 2/18 | 2/23 | A silver spring runs down from a blue ridge. Cosy also opens the first pool. |
| Quarter | 5/18 | 6/23 | The first stretch of road curls around the bluff. The lower bend and right crags are still in mist. |
| Three fifths | 11/18 | 14/23 | The western slope reaches the first carved base. Both shafts and the right crags are still to come. |
| Finish | 18/18 | 23/23 | A sprig lies across the ledge. The bridge and its reflection remain after the final phrase. |

## Entrance order

| Detailed color | What arrives |
| --- | --- |
| 1–3 | The far ridge emerges through haze. A spring follows a cleft in the rock. The pool widens at the bend. |
| 4–6 | An ochre bluff rises at left. Distant fields connect the slopes. The high road winds along the bluff. |
| 7–10 | Cypresses appear. The lower road comes forward. A rocky bank emerges opposite and the stream rounds a second bend. |
| 11–13 | The western woods, the grove below and the near slope emerge in succession. |
| 14–17 | The left plinth and moulding settle on the sill. The column rises. A woody stem reaches across the stone and opens into a fan of needles. |
| 18–20 | The limestone crags emerge at right. The near trees and stone base frame the east bank. The right column rises. |
| 21–23 | As the mist lifts along the river, the abutments and piers appear. A second spray of rosemary flowers on the sill. The arches close in from both banks and their reflection settles in the water. |

**Pacing check.** Hold the portrait still and compare Cosy steps 5–7 and 14–18. Step 6 adds cypresses and one stretch of road. The crags wait until 14. The last five steps alternate between near and far, with the entire bridge crossing reserved for the last color. The finished composition stays the same.

The study uses the same rounded boundaries as [Unfolding](../../../src/scene/unfolding.ts). Cosy pairs adjacent entrances on colors 2, 6, 9, 13 and 17. The stroke masks follow the slope, river, masonry and sprig independently. The art stays registered to the panel. A system preference for reduced motion skips the animated strokes. The playback speed lets a reviewer see the whole sequence in under a minute.

## Composition and pilot notes

- **Depth.** Start with haze behind a bare ledge. Keep the more distant blue ridge soft. Bring the crags and warm trees forward before the columns. Keep the near stem sharp enough to cast a contact shadow. The strongest small accents on the finished screen belong to the face and hands.
- **Phone.** Keep the game’s 390 × 844 canvas footprint. Crop into the upright painting at 105% with the sill held low. Let the buttons cover the far corners. Keep the bridge between the settings button and the panel, and the rosemary above the pots. Test the narrow clearance under the reflection on shorter devices.
- **Wide.** Keep the panel 24.15% of the width at 16∶9, centered at 46.8% of the height. The two sides of the valley should read across the gap. Separate the dark verticals from the numbered face by leaving broad passages of middle distance either side.
- **Sound.** The study plays the current mirrored viola organista arrangement. The stream enters at the second color. The closing music takes over at the finish. For play, try the reply farther away in the mix. Let the jingle and mechanical clicks rest under the last phrase. Keep the current bilingual card and closing quotation.
- **Checks for play.** Aim the color reward at the clearing river as the piers appear. Verify the arch closes before its reflection arrives. Keep the spring distinct from the first pool. Check alternate pot orders, re-entry, zoom, quick successive completions, tilt and the final words on both cuts. Keep the existing regions, color IDs and saves.

## Sources and scope

The two [phone](../loggia-phone.webp) and [wide](../loggia-wide.webp) paintings supply the finished surfaces. Four OpenAI image generation edits supply the mist and open valley behind them. The 41 numbered panels are game captures in palette order with the current pot highlight turned off. The finished panel uses the [existing portrait](../../../public/paintings/mona-lisa/thumbnail.webp). See [Credits](../../../CREDITS.md) for portrait and music sources.

This standalone review uses Canvas 2D and the current audio files. The buttons and pots drawn inside each composition are placement guides. The pilot adds brush input, the game camera, save handling and reward particles. Review production sources and measure on the Galaxy A34 before release.
