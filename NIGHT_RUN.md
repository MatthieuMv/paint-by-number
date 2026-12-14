# Night run

> This records the original batch. For current work, use the [roadmap](PAINT_ROADMAP.md) and [shared artwork method](ART_DIRECTION.md#one-scene-across-screen-sizes). The Cypress and the Wind is the human-reviewed reference. Historical validation counts and the original pair of reference scenes below describe that earlier run.

How AI agents build paintings of `PAINT_ROADMAP.md` in one night, for a human review the next afternoon.

## Goal

**Quality over quantity (user decision).** Each painting has its own environment and its own music, made for it alone. The first run builds **8 paintings**, few enough to be really played the next day. When the work goes faster than planned, the time left goes to polishing these eight, never to a ninth.

A painting enters the game, and becomes `implemented`, only when it passed every check. The others stay `todo`, with the reason in their notes. Six excellent paintings are a better night than eight average ones.

## The first run

Famous, from eight different movements, with worlds that have nothing in common, and painters free of rights in Spain and in the United States too.

| Painting | Movement | World to explore in the brief |
| --- | --- | --- |
| La Jeune Fille à la perle (pilot) | Baroque | A quiet room in Delft, light from one window |
| Les Quatre Saisons : Automne | Mannerism | Harvest, cellar, fruit: a world that assembles itself |
| Les Hasards heureux de l'escarpolette | Rococo | An overgrown park, lace and leaves |
| Le Dernier Voyage du Téméraire | Romanticism | A wide river at sunset, steam and still water |
| Le Bassin aux nymphéas | Impressionism | A garden seen through its reflections |
| Le Baiser | Symbolism | Gold, and flowers at the edge of the void |
| Les Grands Chevaux bleus | Expressionism | Hills of pure color that breathe like animals |
| Ballon rouge | Abstract art | A city of paper shapes, light and playful |

*La Joconde* is the reserve: she replaces a painting that has no good picture.

## What limits the speed (measured on this machine: 4 cores, 15 GB)

| Step | Time | Consequence |
| --- | --- | --- |
| Regions of both moods | 21 s | Try several settings freely |
| Build and tests | 3 s | Run them after every change |
| Full set of 16 pictures of a painting | 2 min 24 s, and the processor is full | The real bottleneck: agents must take turns |
| Frame rate | Cannot be measured here, there is no graphics card | One pass on the Galaxy A34 in the morning |

So: **3 builders at once, at most 2 browsers at once** (a lock), and a quick set of 4 pictures (phone and wide, start and finished) while working. The full set is taken at each review.

## Steps

### 1. Preparation and pilot, one agent (about 3 h)

No other scene starts before this is done. The canvases and the briefs of the next paintings can.

- `bun run check:painting <name>`: one command that says yes or no. Files present, sizes, number of regions, smallest number, at least one element per color, texts in both languages, credits, no error in the browser, then the pictures on one sheet.
- The quick set of pictures, the browser lock, and the browser setup inside the script.
- Unit tests that read the catalog instead of a list of names.
- *La Jeune Fille à la perle*, from the brief to the game, with these tools. Its problems are fixed in the tools, not only in the painting.

### 2. Canvases, one agent

For each painting: find the picture, write its source and license, crop, choose the settings of both moods, write the card. Regions are judged on the picture, not only on the figures: faces and hands must stay recognizable.

**Gate:** a picture from Wikimedia Commons or a museum with open access, at least 2000 pixels wide. Otherwise the reserve takes its place. No agent decides that a doubtful license is fine.

### 3. Briefs, one art director

One agent writes all the briefs, so that it can compare them: the signature idea, the environment, the light, what holds the canvas, the music. Nothing may look or sound like another painting of the game, the two validated ones included. Building starts only from a brief.

### 4. Scene and music, 3 builders (about 2 h 30 per painting)

One agent, one painting, one `git worktree`, from the scenery to the music. A builder:

- writes only in its own files: `src/levels/<name>/`, `tools/pipeline/paintings/<name>.json`, `tools/pipeline/scenes/<name>.py`, its audio script, `public/paintings/<name>/`, its files in `public/audio/`, `briefs/<name>.md`;
- **draws its own environment.** It shares the engine (entrances, camera, loading, particles) but does not reuse the sky, the easel, the balcony or the landscape of another painting. New modules stay in its level folder;
- **gives the painting its own music:** title, painting and finale, ambience and chimes, in one key. Either a public-domain or CC0 recording with a documented source, or a piece written and rendered by code. The instruments are its own too;
- measures the sound (levels, sharp highs, clean loops). No agent can hear it: the ear is the one of the human.

### 5. Review, one agent that did not build it

It sees the pictures and the brief, never the explanations of the builder. It follows the checklist of `ART_DIRECTION.md`, puts the painting side by side with all the others, and answers: pass, or precise corrections. **Three rounds at most**, then the painting is set aside.

### 6. Integration, one agent at a time

The only one that edits shared files: `catalog.ts`, `CREDITS.md`, `PAINT_ROADMAP.md`. For each painting: merge, build, tests, one commit. After each merge, the two validated paintings are compared with their reference pictures: they must not change.

## Through the night

- Work happens on the branch `night-run`. `master` stays as it was until the human has reviewed.
- The state of each painting is on disk: the builder commits in its worktree after every step that works, and writes the next step in `briefs/<name>.md`. Any agent can take over from there.
- The same failure on two paintings stops the builders: the tool is fixed first.
- The last scene starts 2 hours before the review. Then: full build, full set of pictures, phones, summary.
- No push, no store, no purchase, no message to anyone.

## Usage limits

Nobody has to restart the run by hand:

1. **Claude Code waits by itself.** When a limit of the plan stops the work, the open session waits and continues after the reset (setting `autoContinueAtUsageLimit`, on by default). It does so three times in a row at most, which covers one night. The session stays open in `tmux`, and nobody presses Esc during the wait.
2. **A reminder every hour** in the same session reads the state on disk, and starts again any painting whose agent has stopped. It is the safety net for agents that fail at the limit instead of waiting.
3. **Less to spend:** 3 builders, quick sets of pictures, and one painting finished before the next one starts, so that a stop never leaves eight halves.

It does not cover the **weekly limit**, when its reset is more than 24 hours away. Check it with `/usage` before launching. Only usage credits, with a monthly cap chosen by the user, go past it.

## The review

One page on the dev server, with a line per painting: the sheet of pictures, the brief in one sentence, the doubts of the reviewer, what could not be checked, a link to play, and three answers: **validated**, **redo** (with a comment), **remove**. The strongest come first.

Count 10 to 15 minutes per painting, played on the phone with the sound on: **about 2 hours for the eight**, in two sittings if needed. Developer mode paints a whole color at once.

The comments become the first work of the next night, before any new painting. The size of the next run follows the review: more paintings only if most of these were validated. Only the human sets `human validated`.

## Before launching

- [ ] The pictures need the missing browser libraries. Until `sudo bunx playwright install --with-deps chromium` is run by the user, a copy in `~/.cache/pw-libs` works
- [ ] `/usage`: enough left for the week
- [ ] `/config`: "Continue automatically at usage limit" is on
- [ ] The two phones are charged, with Wi-Fi, Tailscale and Wireless debugging on, for the morning

Later, before the stores: a painting with its own music weighs about 10 MB, so the whole roadmap would reach about 600 MB. Paintings will have to be downloaded when needed instead of shipped inside the app.
