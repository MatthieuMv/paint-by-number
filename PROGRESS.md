# Progress

The task list lives in `PLAN.md` (checkboxes under each milestone). This file holds decisions and known issues.

## Decisions

- bun replaces npm and Node.js everywhere (user request). Dev server on port 3000.
- Caddy already proxies `https://test.moinvaziri.fr` to port 3000, so that host is used for phone tests.
- The camera never moves on to the next region by itself (removed on user request). Tapping the selected color again still shows one.
