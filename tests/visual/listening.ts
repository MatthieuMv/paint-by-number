import { withBrowser, watchProblems } from "./gameBrowser";
import { reachGameServer } from "./gameServer";
import { strict as assert } from "node:assert";

const server = await reachGameServer();
try {
  await withBrowser(async browser => {
    const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    const problems = new Set<string>();
    watchProblems(page, problems);
    await page.addInitScript(() => {
      const Context = window.AudioContext;
      const meters: Record<string, number> = {};
      Object.assign(window, { meters, AudioContext: class extends Context {
        constructor() {
          super();
          const analyser = this.createAnalyser();
          const createGain = this.createGain.bind(this);
          this.createGain = () => {
            const master = createGain();
            master.connect(analyser);
            this.createGain = createGain;
            return master;
          };
          const samples = new Float32Array(analyser.fftSize);
          setInterval(() => {
            analyser.getFloatTimeDomainData(samples);
            const mode = document.querySelector("[aria-pressed=true]")?.getAttribute("data-mode") ?? "";
            const rms = Math.sqrt(samples.reduce((sum, sample) => sum + sample ** 2, 0) / samples.length);
            meters[mode] = Math.max(meters[mode] ?? 0, rms);
          }, 50);
        }
      } });
    });
    await page.goto(server.address + "tests/visual/pictures/music/index.html?performance=adaptive");
    await page.evaluate(() => document.fonts.ready);
    const capture = async (name: string) => {
      await page.screenshot({path: "/tmp/listening-" + name + ".png", fullPage:true});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    };
    assert(await page.isVisible("#orchestra"));
    assert.equal(await page.textContent("#percent"), "0%");
    const mixLevels = () => page.locator("#sections output").allTextContents();
    const opening = ["69%", "88%", "0%", "0%", "0%", "0%"];
    assert.deepEqual(await mixLevels(), opening);
    // At 04:17 the second pass used to introduce the harp at 0% progress.
    for (const seconds of [257, 272, 620, 3599, 0]) {
      await page.locator("#seek").fill(String(seconds));
      assert.deepEqual(await mixLevels(), opening);
    }
    await page.click("#passages");
    assert(await page.isVisible("#guide"));
    assert(await page.isHidden("#mix"));
    await page.click("#backMix");
    await page.locator("#paint").fill("65");
    await capture("wide");
    await page.click("#passages");
    await page.click("#cues button:nth-child(4)");
    assert.match((await page.textContent("#current"))!, /Bar 22$/);
    await page.waitForSelector("#play[aria-label=Pause]", {timeout: 10000});
    await page.click("#backMix");
    await page.waitForTimeout(1000);
    const partial = await mixLevels();
    await page.locator("#seek").fill("257");
    assert.deepEqual(await mixLevels(), partial);
    await page.locator("#paint").fill("0");
    assert.deepEqual(await mixLevels(), opening);
    await page.locator("#paint").fill("65");
    assert.deepEqual(await mixLevels(), partial);
    await page.click("#part-winds");
    assert.equal(await page.textContent("#sections .channel:nth-child(5) output"), "Off");
    await page.click("#part-winds");
    await page.locator("#paint").fill("100");
    assert.equal(await page.textContent("#sections .channel:nth-child(4) output"), "100%");
    assert.equal(await page.textContent("#sections .channel:nth-child(2) output"), "0%");
    // Isolate the added duet and measure its actual audio at full painting progress.
    const complete = await mixLevels();
    for (const id of ["foundation", "ripples", "violins", "winds", "horns"]) await page.click("#part-" + id);
    await page.click("#restart");
    await page.waitForTimeout(500);
    await page.evaluate("window.meters.adaptive = 0");
    await page.waitForTimeout(250);
    assert(await page.evaluate("window.meters.adaptive < .001"));
    await page.locator("#level-duo").fill("64");
    await page.waitForFunction("window.meters.adaptive > .004", undefined, {timeout: 3000});
    await page.click("#compare");
    assert.deepEqual(await mixLevels(), complete);
    await page.click("#compare");
    assert.deepEqual(await mixLevels(), ["Off", "64%", "Off", "Off", "Off", "Off"]);
    await page.click("#resetMix");
    assert.deepEqual(await mixLevels(), complete);
    await page.locator("#level-duo").fill("64");
    await page.click("#part-duo");
    assert.equal((await mixLevels())[1], "Off");
    await page.click("#part-duo");
    await page.locator("#seek").fill("257");
    await page.locator("#paint").fill("65");
    assert.deepEqual(await mixLevels(), partial.with(1, "64%"));
    await page.click("#reset-duo");
    assert.deepEqual(await mixLevels(), partial);
    assert(await page.isDisabled("#compare"));

    // Keep the passage and progress while switching between the two live balances.
    const trio = '[data-mode="trio"]';
    const layered = '[data-mode="layered"]';
    const adaptive = '[data-mode="adaptive"]';
    await page.click(layered);
    assert(await page.isVisible("#play[aria-label=Pause]"));
    assert.equal(await page.textContent("#percent"), "65%");
    assert.deepEqual(await mixLevels(), ["55%", "74%", "53%"]);
    await page.locator("#paint").fill("100");
    assert.deepEqual(await mixLevels(), ["55%", "100%", "100%"]);
    await page.locator("#level-harmony").fill("52");
    await page.click("#part-orchestra");
    await page.click(adaptive);
    assert.deepEqual(await mixLevels(), complete);
    await page.click(layered);
    assert.deepEqual(await mixLevels(), ["55%", "52%", "Off"]);
    await page.click(trio);
    assert.deepEqual(await mixLevels(), ["100%", "100%", "100%"]);
    await page.click("#part-strings");
    await page.click(layered);
    assert.deepEqual(await mixLevels(), ["55%", "52%", "Off"]);
    await page.click("#resetMix");
    await page.click(trio);
    assert.deepEqual(await mixLevels(), ["Off", "100%", "100%"]);
    await page.click("#resetMix");
    await page.click(layered);
    assert(await page.isVisible("#play[aria-label=Pause]"));
    await page.click("#play");
    const layeredTime = await page.textContent("#elapsed");
    await page.click(adaptive);
    assert.equal(await page.textContent("#elapsed"), layeredTime);
    await page.locator("#paint").fill("65");
    const adaptiveTime = await page.textContent("#elapsed");
    await page.click('[data-mode="debussy"]');
    assert.equal(await page.textContent("#elapsed"), adaptiveTime);
    assert(await page.isVisible("#download"));
    await page.click("#play");
    for (const mode of ["original","virtual","debussy","adaptive","layered","trio","evolving"]) {
      await page.click('[data-mode="' + mode + '"]');
      await page.click("#forward");
      await page.waitForTimeout(1500);
    }
    const meters: Record<string,number> = await page.evaluate("window.meters");
    console.log("Peak RMS by mode", meters);
    for (const mode of ["original","virtual","debussy","adaptive","layered","trio","evolving"]) assert(meters[mode]! > .004);
    await page.click("#play");
    const elapsed = await page.textContent("#elapsed");
    await page.click('[data-mode="debussy"]');
    assert.equal(await page.textContent("#elapsed"), elapsed);
    assert(await page.isHidden("#mix"));
    await page.click("#cues button:last-child");
    await page.waitForSelector("#play[aria-label=Pause]");
    assert.equal(await page.textContent("#current"), "Bar 70 of 78");
    await page.click("#play");
    await page.locator("#seek").fill("200");
    await page.click("#cues button:nth-child(5)");
    await page.waitForSelector("#play[aria-label=Pause]");
    assert.equal(await page.textContent("#current"), "Bar 52 of 78");
    assert.equal(await page.textContent("#elapsed"), "04:54");
    await page.click("#play");
    await page.click('[data-mode="evolving"]');
    assert(await page.isVisible("#mix"));
    await page.click("#restart");
    await page.click("#reset");
    await page.click("#auto");
    await page.click("#play");
    await page.click("#forward");
    await page.click("#forward");
    assert.equal(await page.textContent("#percent"), "50%");
    await page.click("#mute");
    await page.click("#mute");
    await page.click("#channels button");
    await page.click("#restore");
    await page.click("#forward");
    await page.click("#forward");
    assert.equal(await page.textContent("#percent"), "100%");
    await page.click("#play");
    await page.locator("#paint").press("Home");
    await page.locator("#paint").press("End");
    assert.equal(await page.textContent("#percent"), "100%");
    assert.equal(await page.isChecked("#auto"), false);
    await page.click('[data-mode="adaptive"]');
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(650);
    await page.locator("#level-duo").fill("52");
    await capture("phone");
    await page.click("#resetMix");
    await page.click("#about");
    await page.click("#close");
    await page.locator("#seek").press("End");
    await page.click("#play");
    await page.waitForTimeout(400);
    assert.equal(await page.textContent("#elapsed"), "00:00");
    if (process.env.FULL_RUN) {
      await page.click("#reset");
      await page.click("#auto");
      for (const stage of ["Evening star", "The village", "The cypress", "The spiral", "The steeple", "A last gust", "Moonlight"]) {
        await page.waitForFunction(name => document.querySelector("#stage")?.textContent === name, stage, {timeout: 20000});
        console.log(stage, await page.textContent("#elapsed"));
      }
    }
    await page.goto(server.address + "tests/visual/pictures/music/index.html?performance=layered");
    assert.deepEqual(await mixLevels(), ["55%", "0%", "0%"]);
    await page.click("#passages");
    assert(await page.isHidden("#download"));
    await page.click("#backMix");
    await page.click("#auto");
    await page.locator("#seek").fill("18");
    assert.deepEqual(await mixLevels(), ["55%", "38%", "7%"]);
    await page.locator("#seek").fill("42");
    assert.deepEqual(await mixLevels(), ["55%", "78%", "60%"]);
    await capture("layers-phone");
    await page.setViewportSize({width:1360,height:940});
    await capture("layers-wide");
    await page.goto(server.address + "tests/visual/pictures/music/index.html?performance=layered&bar=52&progress=94");
    assert.equal(await page.textContent("#current"), "Bar 52 of 78");
    assert.equal(await page.textContent("#percent"), "94%");
    assert.deepEqual(await mixLevels(), ["55%", "96%", "92%"]);
    await page.click(adaptive);
    assert.deepEqual(await mixLevels(), ["64%", "81%", "39%", "13%", "20%", "9%"]);
    assert.match((await page.textContent("#current"))!, /Bar 52$/);
    await page.goto(server.address + "tests/visual/pictures/music/index.html?bar=52");
    assert.equal(await page.getAttribute(trio, "aria-pressed"), "true");
    assert.equal(await page.textContent("#current"), "Bar 52 of 78");
    assert.deepEqual(await mixLevels(), ["55%", "0%", "0%"]);
    await page.locator("#paint").fill("50");
    assert.deepEqual(await mixLevels(), ["66%", "60%", "33%"]);
    await page.locator("#paint").fill("100");
    assert.deepEqual(await mixLevels(), ["100%", "100%", "100%"]);
    await capture("trio-wide");
    await page.setViewportSize({width:390,height:844});
    await capture("trio-phone");
    assert.deepEqual([...problems], []);
  });
} finally { await server.stop(); }
