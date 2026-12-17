import { strict as assert } from "node:assert";
import { withBrowser, watchProblems } from "./gameBrowser";
import { reachGameServer } from "./gameServer";

interface Room {
  slug: string;
  cue: string;
  last: string;
  opening: string;
  channel: string;
}

export async function checkListeningRoom(room: Room) {
  const server = await reachGameServer();
  try {
    await withBrowser(async browser => {
      const page = await browser.newPage({ viewport: { width: 1360, height: 940 } });
      const problems = new Set<string>();
      watchProblems(page, problems);
      const recordings = new Set<string>();
      page.on("request", request => {
        if (request.url().endsWith(".mp3")) recordings.add(request.url());
      });
      await page.goto(server.address + "tests/visual/pictures/" + room.slug + "-music/index.html?progress=75&cue=3");
      await page.evaluate(() => document.fonts.ready);
      const capture = async (name: string) => {
        await page.screenshot({path: "/tmp/" + room.slug + "-" + name + ".png", fullPage: true});
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      };
      const levels = () => page.locator("#sections output").allTextContents();
      assert.equal(await page.textContent("#current"), room.cue);
      assert.equal(await page.textContent("#percent"), "75%");
      await capture("wide");
      await page.click("#play");
      await page.waitForSelector("#play[aria-label=Pause]");
      assert.equal(recordings.size, 2, "Only the live bank and ambience should load on the first play");
      await page.click("[data-ambience]");
      await page.click("#reset");
      const length = Number(await page.getAttribute("#seek", "max"));
      await page.locator("#seek").fill(String(Math.floor(length)));
      await page.waitForFunction(() => Number(document.querySelector<HTMLInputElement>("#seek")!.value) < 3);
      assert.deepEqual(await levels(), [room.opening, "0%", "0%"]);
      await page.locator("#level-" + room.channel).fill("67");
      await page.locator("#paint").fill("100");
      assert.deepEqual(await levels(), ["100%", "100%", "67%"]);
      await page.click("#compare");
      assert.deepEqual(await levels(), ["100%", "100%", "100%"]);
      await page.click("#resetMix");
      for (const mode of ["painting", "finale"]) {
        await page.click("[data-track=" + mode + "]");
        assert(await page.isVisible("#guide"));
        const previous = await page.inputValue("#seek");
        await page.waitForFunction(value => document.querySelector<HTMLInputElement>("#seek")!.value !== value, previous);
      }
      assert.equal(recordings.size, 4);
      await page.click("#cues button:last-child");
      assert.equal(await page.textContent("#current"), room.last);
      await page.setViewportSize({ width: 390, height: 844 });
      await capture("phone");
      await page.setViewportSize({ width: 320, height: 720 });
      await capture("small");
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
}
