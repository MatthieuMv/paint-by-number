import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { chromium, type Browser, type Page } from "playwright";
import { takeBrowserSlot } from "./browserSlot";

/** Copies of the system libraries that Chromium needs, for a machine where nobody could install them. */
const SPARE_LIBRARIES = `${homedir()}/.cache/pw-libs/usr/lib/x86_64-linux-gnu`;
const INSTALLED_BROWSERS = `${homedir()}/.cache/ms-playwright`;
const SOFTWARE_GRAPHICS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];

/** The browser that Playwright expects, or the newest one that is installed: undefined lets Playwright choose. */
function findBrowser(): string | undefined {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const found = existsSync(INSTALLED_BROWSERS) ? [...new Bun.Glob("chromium_headless_shell-*/*/chrome-headless-shell").scanSync(INSTALLED_BROWSERS)].sort() : [];
  return found.length > 0 ? `${INSTALLED_BROWSERS}/${found.at(-1)}` : undefined;
}

/** Runs some work with a browser, inside one of the slots of the machine. */
export async function withBrowser<Result>(work: (browser: Browser) => Promise<Result>): Promise<Result> {
  const freeSlot = await takeBrowserSlot();
  try {
    const libraries = process.env.LD_LIBRARY_PATH ?? (existsSync(SPARE_LIBRARIES) ? SPARE_LIBRARIES : undefined);
    const environment = { ...process.env, ...(libraries ? { LD_LIBRARY_PATH: libraries } : {}) } as Record<string, string>;
    const browser = await chromium.launch({ executablePath: findBrowser(), args: SOFTWARE_GRAPHICS, env: environment });
    try {
      return await work(browser);
    } finally {
      await browser.close();
    }
  } finally {
    freeSlot();
  }
}

/** Collects everything that goes wrong in a page. Warnings of the graphics driver are not errors. */
export function watchProblems(page: Page, problems: Set<string>): void {
  page.on("pageerror", (error) => problems.add(`error: ${error.message}`));
  page.on("console", (message) => message.type() === "error" && problems.add(`console: ${message.text()}`));
  page.on("requestfailed", (request) => problems.add(`request failed: ${request.url()} ${request.failure()?.errorText ?? ""}`));
  page.on("response", (response) => response.status() >= 400 && problems.add(`${response.status()}: ${response.url()}`));
}
