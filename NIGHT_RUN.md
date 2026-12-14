# Night run

How AI agents build the paintings of `PAINT_ROADMAP.md` in one night, for a human review the next afternoon.

## Goal

- **All 60 `todo` paintings get their canvas:** picture, regions in both moods, texts in French and English, credits.
- **As many as possible get their whole scene**, in the order below. Expect 25 to 40 in 10 hours. This is an estimate: the pilot gives the real pace.
- Only a painting with its scene, which passed every check, enters the game and becomes `implemented`. The others stay `todo`, with "canvas ready" in their notes. Ten good scenes are worth more than forty alike.

## What limits the speed (measured on this machine: 4 cores, 15 GB)

| Step | Time | Consequence |
| --- | --- | --- |
| Regions of both moods | 21 s | Try several settings freely |
| Build and tests | 3 s | Run them after every change |
| Full set of 16 pictures of a painting | 2 min 24 s, and the processor is full | The real bottleneck: agents must take turns |
| Frame rate | Cannot be measured here, there is no graphics card | One pass on the Galaxy A34 in the morning |

So: **5 builders at once, at most 2 browsers at once** (a lock), and a quick set of 4 pictures (phone and wide, start and finished) while working. The full set is taken once, at the end.

## Order

1. *La Jeune Fille à la perle*, alone: the pilot. She is also the icon of the game.
2. One painting for each other movement that has none yet, so that the whole wall is open (16 paintings).
3. The others, going round the movements again.

## Steps

### 1. Preparation, one agent (about 1 h 30)

Nothing runs in parallel before this is done.

- `bun run check:painting <name>`: one command that says yes or no. Files present, sizes, number of regions, smallest number, at least one element per color, texts in both languages, credits, no error in the browser, then the pictures on one sheet.
- The quick set of pictures, the browser lock, and the browser setup inside the script.
- Unit tests that read the catalog instead of a list of names.
- Music: one set per movement, made once and shared by its paintings. One set per painting would take the whole night. A painting can get its own later.
- The pilot, from the brief to the game, with these tools. Its problems are fixed in the tools, not only in the painting.

### 2. Canvases, 5 agents (about 2 h, while the first scenes start)

For each painting: find the picture, write its source and license, crop, choose the settings of both moods, write the card. Regions are judged on the picture, not only on the figures: faces and hands must stay recognizable.

**Gate:** a picture from Wikimedia Commons or a museum with open access, at least 2000 pixels wide. Otherwise the painting is skipped and the reason is written in the roadmap. No agent decides that a doubtful license is fine.

### 3. Briefs, one art director (about 1 h)

One agent writes all the briefs, so that it can compare them: one signature idea each, no idea used twice, no two neighbors with the same light or the same way to hold the canvas. Building starts only from a brief.

### 4. Scenes, 5 builders (the rest of the night)

One agent, one painting, one `git worktree`. A builder:

- writes only in its own files: `src/levels/<name>/`, `tools/pipeline/paintings/<name>.json`, `tools/pipeline/scenes/<name>.py`, `public/paintings/<name>/`, `briefs/<name>.md`;
- uses the shared modules but never changes them. A new module stays in its level folder;
- has 75 minutes. After that it delivers what passes, or gives up and says why.

### 5. Review, one agent that did not build it

It sees the pictures and the brief, never the explanations of the builder. It follows the checklist of `ART_DIRECTION.md` and answers: pass, or at most five precise corrections. **Two rounds at most**, then the painting is set aside.

### 6. Integration, one agent at a time

The only one that edits shared files: `catalog.ts`, `CREDITS.md`, `PAINT_ROADMAP.md`. For each painting: merge, build, tests, one commit. The two validated paintings are compared with their reference pictures every ten merges: they must not change.

## Through the night

- Work happens on the branch `night-run`. `master` stays as it was until the human has reviewed.
- The state of each painting is on disk (its commit, and its line in the roadmap). If the session stops or reaches a usage limit, the run starts again from there.
- The same failure on three paintings stops the builders: the tool is fixed first.
- The last scene starts 2 hours before the review. Then: full build, full set of pictures, phones, summary.
- No push, no store, no purchase, no message to anyone.

## The review

One page on the dev server, with a line per painting: the sheet of pictures, the brief in one sentence, the doubts of the reviewer, a link to play, and three answers: **validated**, **redo** (with a comment), **remove**. The strongest come first, so that stopping early costs nothing.

Count 3 minutes per painting: about 2 hours for 40. Developer mode paints a whole color at once. Playing all of them to the end is not possible in one afternoon: the review sheet says what was not played.

The comments become the work of the next night. Only the human sets `human validated`.

## Before launching

- [ ] The pictures need the missing browser libraries. Until `sudo bunx playwright install --with-deps chromium` is run by the user, a copy in `~/.cache/pw-libs` works
- [ ] The two phones are charged, with Wi-Fi, Tailscale and Wireless debugging on, for the morning

Later, before the stores: sixty paintings weigh about 300 MB, and a third more with their music. They will have to be downloaded when needed instead of shipped inside the app.
