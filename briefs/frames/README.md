# Four frames

[Compare the frames](index.html) · [See the sheet](comparison.jpg) · [Try the oak frame in motion](../autumn-v2/vintage/index.html)

Use **Frames on** to take the frame away and bring it back. Compare the finished painting, the numbered paper and the half-painted panel. Choose **Wide** for a closer look at joinery. The controls keep the panel at exactly the same position and size.

## Why the old scenes felt different

The first set of rooms gave the panel a physical place. Vermeer leaned on a carpeted table. Leonardo’s panel stood between wooden posts. Klimt had a band of hammered brass. Arcimboldo’s panel rested on the plank of an oak vat. The new studies kept the canvas and its contact shadow, but the redesign dropped those material connections.

Give the player a support from the first color. A player should be able to pick out a frame by its silhouette, grain and the way its edge catches light. Keep it still during painting so each earned object gets its moment.

| Setting | Material and profile | Detail to watch |
| --- | --- | --- |
| The Room of Light | Dark ebonized wood, shallow ripples and a pale inner lip in the light from the left. | Keep the lower rail clear of the pearl strand. The window and the face should still carry the brightest light. |
| The Loggia of Two Horizons | Carved walnut with a line of small gilt beads and rosettes at the four joints. | Let the warm wood set off the cool distance. Keep the bridge visible on upright screens. |
| The Hanging Meadow | Hammered brass with wider horizontal bands, little enamel squares and green corner settings. | Keep a dark line against the gold robes. The original [brass shader](../../src/levels/the-kiss/jewelSetting.ts) is a useful starting point for the metal. |
| The Last Vintage | Oak with copper straps and round rivets. | Match the coat’s staves and the ewer. Let the wood fall into shadow on the right. |

## Moving into play

The [drawing](mounts.js) constructs four mitred rails around an open aperture. Side rails occupy at most 2.6% of panel width on the phone, leaving a sliver of room even when the picture occupies 94% of the screen width. Ornament and shadow stay outside the number field.

For a playable version, attach a shallow open frame to the panel in world space. Keep the opening fixed to the painted area when zooming or leaning. Give the frame its own material and the shadow a small depth offset. Place it behind the paint surface and leave region checks, label sizes and color rewards unchanged. Test the first numbered corner, the most crowded edge and the pulled-back quotation view before adopting a frame.

These are reversible visual studies. The six backgrounds for Vermeer, Leonardo and Klimt are captures of the finished development scenes with the board hidden. Autumn uses the selected vineyard pair. All four use existing game panels and original procedural frame drawings. The playable pilots are unchanged.
