import { strict as assert } from "node:assert";
import { withBrowser, watchProblems } from "./gameBrowser";
import { reachGameServer } from "./gameServer";

const server = await reachGameServer();
try {
  await withBrowser(async browser => {
    const page = await browser.newPage({ viewport: { width: 1360, height: 940 } });
    const problems = new Set<string>();
    watchProblems(page, problems);
    await page.goto(server.address + "tests/visual/pictures/wave-music/index.html?progress=75&cue=3");
    await page.evaluate(() => document.fonts.ready);
    const capture = async (name: string) => {
      await page.screenshot({path: "/tmp/wave-" + name + ".png", fullPage: true});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    };
    const levels = () => page.locator("#sections output").allTextContents();
    assert.equal(await page.textContent("#current"), "The current turns");
    assert.equal(await page.textContent("#percent"), "75%");
    await capture("wide");
    await page.click("#play");
    await page.waitForSelector("#play[aria-label=Pause]");
    await page.click("#surf");
    await page.click("#reset");
    await page.locator("#seek").fill("236");
    await page.waitForFunction(() => Number(document.querySelector<HTMLInputElement>("#seek")!.value) < 3);
    assert.deepEqual(await levels(), ["61%", "0%", "0%"]);
    await page.locator("#level-flute").fill("67");
    await page.locator("#paint").fill("100");
    assert.deepEqual(await levels(), ["100%", "100%", "67%"]);
    await page.click("#compare");
    assert.deepEqual(await levels(), ["100%", "100%", "100%"]);
    await page.click("#resetMix");
    for (const mode of ["shore", "sakura"]) {
      await page.click("[data-mode=" + mode + "]");
      assert(await page.isVisible("#guide"));
      const previous = await page.inputValue("#seek");
      await page.waitForFunction(value => document.querySelector<HTMLInputElement>("#seek")!.value !== value, previous);
    }
    await page.click("#cues button:last-child");
    assert.equal(await page.textContent("#current"), "A small bow");
    await page.setViewportSize({ width: 390, height: 844 });
    await capture("phone");
    await page.selectOption("#duration", "60");
    await page.click(".auto label");
    await page.waitForFunction(() => document.querySelector("#percent")!.textContent === "2%");
    await page.click("#play");
    const percent = await page.textContent("#percent");
    await page.waitForTimeout(800);
    assert.equal(await page.textContent("#percent"), percent);
    assert.deepEqual([...problems], []);
    console.log("Cue links, loop, manual mix, recordings, mobile layout and auto-paint passed");
  });
} finally { await server.stop(); }
