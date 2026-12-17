# Allegory

A paint-by-number game ("Allégorie" in French): TypeScript, Vite, Three.js, wrapped for Android with Capacitor 8.

- `PLAN.md`: roadmap, workflow rules, coding conventions, legal rules, performance budget. Read it before changing code.
- `PROGRESS.md`: decisions already made, known issues. Keep it up to date.
- For music and sound review, follow [Music direction](MUSIC.md).
- Before adding or reworking any painting, read [One scene across screen sizes](ART_DIRECTION.md#one-scene-across-screen-sizes), `ART_DIRECTION_V2.md` and `PAINT_ROADMAP.md`. Follow the human-reviewed [Cypress reference](briefs/starry-night.md). Reuse one set of elements and one scale relative to the canvas across all screens.

Use bun, never npm or Node.js. Check every change with `bun run build` and `bun run test`.

Several Claude sessions may work in this folder at the same time. Commit only the files you changed, by name (`git commit -- <files>`), and leave the uncommitted work of others alone.

## Language requirements

- Write all Linear content in **French**. Use the 4M team's [Allégorie project](https://linear.app/4mmmm/project/allegorie-c8a00e87130c).
- Write all repository documentation and code, including identifiers and comments, in **English**.

## Deploy to the Android phones

When the user asks to deploy to their phone or phones:

```sh
bun run deploy:android --all
```

It finds the paired phones through Tailscale, connects adb again, builds once, installs and opens the app on each, and prints one result per phone. Allow 10 minutes for the command. Add `--live` only when the user wants the app to load the dev server. `README.md` lists the other options.

- **A phone is not reached:** ask the user to check Wi-Fi, Tailscale and Wireless debugging on the phone, then run the command again. Nothing on this machine can turn these on. Do not ask for a new pairing or a port first: pairing lasts.
- **A new phone:** only the user can pair it, see "Android" in `README.md`.
- **The build fails in files another session is changing:** do not fix them. Tell the user, and offer to deploy the last commit from a temporary `git worktree`.
- **`INSTALL_FAILED_UPDATE_INCOMPATIBLE`:** the installed app was signed by another machine. Uninstalling it erases the player's progress, so ask first.
- adb is `~/Android/Sdk/platform-tools/adb`. Use it only for this app: do not read other data on the phone or change its settings unless the user asks.
