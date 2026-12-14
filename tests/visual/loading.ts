/** Run against a production preview with GAME_URL, or the local development build. */
import assert from "node:assert/strict";
import { MOVEMENTS } from "../../src/levels/catalog";
import { withBrowser, watchProblems } from "./gameBrowser";
import { reachGameServer } from "./gameServer";

const server = await reachGameServer();
const ready = ".is-current .title-screen:not(.is-loading)";
const viewport = { width: 390, height: 844 };
try {
  await withBrowser(async (browser) => {
    const problems = new Set<string>();
    const page = await browser.newPage({ viewport });
    watchProblems(page, problems);
    const requests: string[] = [];
    page.on("request", (request) => requests.push(new URL(request.url()).pathname));
    await page.addInitScript(() => localStorage.setItem("painted-atmospheres:settings", JSON.stringify({ muted: true })));
    await page.goto(server.address);
    await page.waitForFunction(() => performance.getEntriesByName("gallery-ready").length > 0);
    const visible = requests.filter((path) => path.endsWith("/gallery.webp"));
    assert(visible.length > 0 && visible.length < MOVEMENTS.length);
    assert(!requests.some((path) => /thumbnail\.webp|regions\.png|brush-|wrong\.wav|\/three\.|\/stage-/.test(path)));
    await page.locator(".movement").last().scrollIntoViewIfNeeded();
    await page.waitForFunction(() => Array.from(document.querySelectorAll<HTMLImageElement>(".frame-picture")).at(-1)!.naturalWidth === 480);
    await page.locator('[data-movement="post-impressionism"]').click();
    await page.waitForFunction(() => performance.getEntriesByName("painting-first-frame").length > 0);
    assert.equal(await page.locator(".error-message").count(), 0);
    console.table(await page.evaluate(() => performance.getEntriesByType("measure").map(({ name, duration }) => ({ name, ms: Math.round(duration) }))));
    assert(!requests.some((path) => /^\/audio\/(music|ambience)\//.test(path)));
    const audible = Promise.all(["music", "ambience"].map((kind) => page.waitForRequest(`**/audio/${kind}/*`)));
    await page.keyboard.press("m");
    await audible;
    await page.close();

    for (const { card } of MOVEMENTS.flatMap((movement) => movement.paintings)) {
      const linked = await browser.newPage({ viewport });
      watchProblems(linked, problems);
      linked.on("request", (request) => {
        if (request.url().endsWith("/gallery.webp")) problems.add(`Hidden gallery loaded for ${card.identifier}`);
      });
      await linked.addInitScript(() => localStorage.setItem("painted-atmospheres:settings", JSON.stringify({ muted: true })));
      await linked.goto(`${server.address}?painting=${card.identifier}`);
      await linked.waitForSelector(ready);
      await linked.locator(".is-current .cut-choice button").last().click();
      await linked.waitForSelector(ready);
      assert.equal(await linked.locator(".is-current .cut-choice button").last().getAttribute("aria-pressed"), "true");
      assert.equal(await linked.locator(".stage").count(), 1);
      console.log(card.identifier, "cosy and detailed");
      await linked.close();
    }
    assert.deepEqual([...problems], []);
  });
} finally {
  await server.stop();
}
