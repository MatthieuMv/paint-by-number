/** Exercise the real session history, including Back presses while the room is moving. */
import assert from "node:assert/strict";
import { withBrowser } from "./gameBrowser";
import { reachGameServer } from "./gameServer";

const server = await reachGameServer();
try {
  await withBrowser(async (browser) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.addInitScript(() => {
      if (location.protocol.startsWith("http") && !localStorage.getItem("painted-atmospheres:settings")) {
        localStorage.setItem("painted-atmospheres:settings", JSON.stringify({ muted: true }));
      }
    });
    const wall = ".wall:not(.is-hidden)";
    const title = ".is-current .title-screen:not(.is-loading, .is-hidden)";
    const canvas = ".palette:not(.is-hidden)";
    const settings = ".sheet:not(.is-hidden) .settings-panel";
    const story = ".sheet:not(.is-hidden) .story-panel";
    const historyLength = () => page.evaluate(() => history.length);
    const check = async (selector: string, route = "") => {
      await page.waitForSelector(selector);
      assert.equal(page.url(), server.address + "?source=test" + route + "#visit");
    };
    const painting = "&painting=the-kiss";
    await page.goto(server.address + "?source=test#visit");
    await check(wall);
    const root = await historyLength();
    await page.tap(".settings-button");
    await check(settings, "&panel=settings");
    await page.goBack();
    await check(".rooms:not([inert]) .wall");

    await page.tap('[data-movement="post-impressionism"]');
    await check(title, "&painting=starry-night");
    await page.tap(".page-arrow.is-next");
    await check('[data-painting="the-kiss"].is-current .title-screen:not(.is-loading)', painting);
    await page.mouse.move(70, 400);
    await page.mouse.down();
    await page.mouse.move(310, 400, { steps: 4 });
    await page.mouse.up();
    assert.equal(new URL(page.url()).searchParams.get("painting"), "starry-night");
    await page.keyboard.press("ArrowRight");
    await check(title, painting);
    assert.equal(await historyLength(), root + 1);
    await page.tap(".is-current .story-button");
    await check(story, painting + "&panel=story");
    await page.goBack();
    await check(".rooms:not([inert]) " + title, painting);
    await page.goForward();
    await check(story, painting + "&panel=story");
    await page.locator(story).evaluate(async (panel) => {
      await Promise.all(panel.getAnimations().map((animation) => animation.finished));
    });
    await page.tap(".story-panel .sheet-close");
    await check(".rooms:not([inert]) " + title, painting);

    await page.tap(".is-current .main-button");
    await check(canvas, painting + "&view=canvas");
    await page.tap(".settings-button");
    await check(settings, painting + "&view=canvas&panel=settings");
    assert.equal(await historyLength(), root + 3);
    await page.reload();
    await check(canvas, painting + "&view=canvas&panel=settings");
    await check(settings, painting + "&view=canvas&panel=settings");
    assert.equal(await historyLength(), root + 3);
    await page.goBack();
    await check(".rooms:not([inert]) " + canvas, painting + "&view=canvas");
    await page.goBack();
    await check(title, painting);
    await page.goForward();
    await check(canvas, painting + "&view=canvas");
    await page.tap(".back-button");
    await check(title, painting);
    await page.goBack();
    await check("html:not([data-painting]) " + wall);
    console.log("Settings, story, sibling paintings, canvas, reload and return to wall passed.");

    await page.goForward();
    await page.goBack();
    await check("html:not([data-painting]) " + wall);
    await page.tap('[data-movement="post-impressionism"]');
    await check(title, painting);
    await page.keyboard.press("Escape");
    await check("html:not([data-painting]) " + wall);
    assert.equal(await historyLength(), root + 1);
    await page.goBack();
    assert.equal(page.url(), "about:blank");

    await page.goto(server.address + "?source=test" + painting + "#visit");
    await check(title, painting);
    await page.goBack();
    await check("html:not([data-painting]) " + wall);
    assert.deepEqual(errors, []);
    console.log("Rapid Back, Escape, normal exit at the wall and direct painting links passed.");
  });
} finally {
  await server.stop();
}
