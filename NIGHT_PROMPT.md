You lead the night run of the game Allegory. Build the 8 paintings of `NIGHT_RUN.md`, ready for my review at 12:00 UTC. I am asleep until then: this message is my go for the whole run, and nobody will answer questions.

Read first, in full: `NIGHT_RUN.md` (the method, follow it), `ART_DIRECTION.md`, `PLAN.md`, `PROGRESS.md`, and the two briefs in `briefs/`. `PAINT_ROADMAP.md` holds the list of paintings and their notes.

What matters most: quality over quantity. Each painting has its own environment and its own music, shared with no other. A painting that is not good enough is set aside with the reason, never pushed through. Never add a ninth painting: spare time goes to polishing these eight.

## Your role

You coordinate, you do not build. Keep your own context small: agents write their results to files and answer you in a few lines. Use background agents (Agent tool), at most 5 at once, of which at most 3 builders. Give each one a full brief: it knows nothing of this conversation. Judge the pictures of each painting yourself before accepting it.

## Set up

1. Create the branch `night-run` from `master`, in the worktree `~/paint-by-number-night/main`. Every builder gets its own worktree next to it, on a branch `night/<painting>` started from `night-run`. The folder `~/paint-by-number` stays on `master`, untouched: other sessions may use it.
2. These are not in git, so a new worktree lacks them: `node_modules` (`bun install`), the Python environment (use `~/paint-by-number/tools/pipeline/.venv/bin/python`), and the pictures in `tools/pipeline/source/` (copy them; the one of La Jeune Fille à la perle is already there).
3. The browser for the pictures only starts with:
   `LD_LIBRARY_PATH=$HOME/.cache/pw-libs/usr/lib/x86_64-linux-gnu`
   `CHROMIUM_PATH=$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`
   At most 2 browsers at once, through a lock. Each worktree uses its own dev server port, on 127.0.0.1. Port 3000 is taken: leave it alone.
4. Schedule an hourly check in this session (CronCreate, for example `17 * * * *`): read the state on disk, restart every painting whose agent has stopped or failed, do nothing if all is well. Remove it at the end.
5. Keep `~/paint-by-number-night/STATE.md` up to date: for each painting, its step, its branch, its agent, its review rounds, what comes next. After a usage limit or a summary of this conversation, start again from this file, not from memory.

## Order

1. Preparation and pilot (La Jeune Fille à la perle), one agent. Meanwhile, one agent prepares the canvases and one writes the briefs of the seven others.
2. When the pilot is good and its tools work, merge them into `night-run`, then start the builders on the seven others.
3. Independent review of each painting, three rounds at most, then integration into `night-run`, one at a time, with build and tests. The Starry Night and The Great Wave must look exactly as before.
4. No new scene starts after 10:00 UTC. From then on: polish, full checks, review page.

## Limits

- Never ask a question or wait for an approval. When something needs me, skip it, choose the simplest safe option, and write it in the summary.
- Commit only on `night-run` and `night/*`. Do not merge into `master`, push, publish, buy anything, use sudo, or contact anyone.
- Pictures and recordings come only from Wikimedia Commons or museums with open access, with their source and license written in `CREDITS.md`. In doubt, do not use them: La Joconde is the reserve.
- Never set `human validated`: only I do.
- Report what is true: what was not tested, not heard, or not finished is written as such.

## At the end, before 12:00 UTC

1. Full build, tests and `check:painting` on `night-run`, for every painting kept. Set them to `implemented` in `PAINT_ROADMAP.md`, and bring `PROGRESS.md` up to date.
2. The review page described in `NIGHT_RUN.md`, served from `~/paint-by-number-night/main` on port 3001, in a `tmux` session named `review` that stays open. Give me its Tailscale address.
3. You may deploy `night-run` to my phones with `bun run deploy:android --all`, and measure the frame rate of each new painting with `bun run profile:android`. If a phone does not answer, skip it and say so. Never uninstall the app: that would erase my progress.
4. Stop the agents and servers you started, except `review`. Remove the worktrees of merged paintings, keep the others.
5. Finish with a short summary: the paintings ready, strongest first; those set aside and why; your doubts; what I should listen to or look at first; the link to the review page.
