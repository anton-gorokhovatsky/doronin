import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, devices, webkit } from "playwright";
import { publishedEditions } from "../src/content/december/index.mjs";
import { selectBrowserEngines } from "./lib/check-runtime.mjs";
import { startSiteServer } from "./lib/site-server.mjs";

const [target = "site", publicUrl] = process.argv.slice(2);
if (target === "--url" && !publicUrl) throw new Error("Pass a public URL after --url.");
const server = target === "--url" ? null : await startSiteServer(target);
const base = new URL(server?.origin ?? publicUrl);
const output = "artifacts/gate/automated/december";
const profiles = [
  { width: 1440, height: 900, lang: "ru" },
  { width: 402, height: 874, lang: "ru" },
  { width: 320, height: 820, lang: "en", enlarged: true },
];

try {
  await mkdir(output, { recursive: true });
  for (const [name, engine] of selectBrowserEngines({ chromium, webkit })) {
    const browser = await engine.launch();
    try {
      for (const profile of profiles) await checkRelease(browser, name, profile);
    } finally { await browser.close(); }
  }
} finally { await server?.close(); }

async function checkRelease(browser, engine, { width, height, lang, enlarged }) {
  const phone = width < 500;
  const page = await browser.newPage({
    ...(phone ? devices["iPhone 13"] : {}), viewport: { width, height }, deviceScaleFactor: 1,
    reducedMotion: "reduce", timezoneId: "Asia/Dubai",
  });
  const prefix = `${engine}-${lang}-${width}${enlarged ? "-200" : ""}`;
  const errors = [];
  const requestedMedia = new Set();
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    const path = new URL(request.url()).pathname;
    if (/\.(mp4|webm)$/iu.test(path)) requestedMedia.add(path);
  });
  const shot = name => page.screenshot({ path: `${output}/${prefix}-${name}.png`, scale: "css" });
  async function captureAt(locator, name, inset) {
    await locator.evaluate((node, offset) => {
      scrollTo({ top: node.getBoundingClientRect().top + scrollY - offset, behavior: "instant" });
    }, inset);
    await shot(name);
  }
  try {
    await page.route("https://api.met.no/**", route => route.abort());
    const url = new URL(base);
    url.pathname = lang === "ru" ? "/" : "/en/";
    url.hash = "";
    url.searchParams.delete("frame");
    url.searchParams.set("service", "check");
    if (enlarged) url.searchParams.set("text", "200");
    assert((await page.goto(url.href, { waitUntil: "domcontentloaded" }))?.ok());

    const hero = page.locator("#top.start-hero");
    if (!(await hero.count()) && server &&
      await page.locator('#top.hero [data-race-homepage-mode="preparation"]').count() === 1) {
      console.log(`[december] ${prefix}: skipped on the local preparation page`);
      return;
    }
    assert.equal(await hero.count(), 1, `${url.href}: December cover not found`);
    const date = await hero.locator(".start-hero__meta time").getAttribute("datetime");
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/u);
    await page.evaluate(() => {
      const updates = JSON.parse(document.querySelector("#project-updates-data").textContent);
      const ids = updates.filter(item => item.kind === "diary").map(item => item.id);
      localStorage.setItem("11111-seen-updates-v1", JSON.stringify({ version: 1, ids }));
    });
    await page.clock.setFixedTime(new Date(`${date}T12:00:00+04:00`));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.evaluate(() => document.fonts.ready);
    if (!phone) await checkProfileBaselines(hero);
    const still = hero.locator(".start-hero__still");
    if (await still.count()) await still.evaluate(image => image.decode());
    await shot("cover");

    const mainAction = hero.locator(".action-primary");
    const href = await mainAction.getAttribute("href");
    assert.match(href, /^#race-day-\d{2}$/u);
    await mainAction.click();
    const episode = page.locator(href);
    await episode.waitFor({ state: "visible" });
    const day = await episode.locator(".lab-day time").getAttribute("datetime");
    if (await hero.getAttribute("data-day-plan-only") === null) {
      assert.equal(day, date, "The cover opens the materials of the same date");
      const results = episode.locator(".stage-episode__references");
      if (await hero.locator("[data-stage-complete]").count()) {
        const distance = hero.locator(".start-hero__measure");
        const rideDistance = results.locator(".stage-episode__figures .diary__fact strong").first();
        const normalized = value => value.replace(/\s+/gu, " ").trim();
        assert.equal(normalized(await distance.textContent()), normalized(await rideDistance.textContent()),
          "A completed ride has the same distance on the cover and in its results");
      } else {
        assert.equal(await results.count(), 0, "An unconfirmed ride has no results card");
      }
    }

    await checkGallery(page, episode, () => shot("viewer"));
    const story = await checkStory(episode, day, lang);
    await revealResults(episode);
    await captureAt(episode.locator(".lab-day"), "current-day", phone ? 62 : 80);
    if (story) await captureAt(story, "story", phone ? 225 : 370);

    const today = page.locator('#distance .calendar-program__row[aria-current="step"]');
    await today.waitFor({ state: "visible" });
    const start = await today.getAttribute("data-calendar-start");
    const end = await today.getAttribute("data-calendar-end");
    assert(start <= date && date <= end, "Today marks the calendar row for the date on the cover");
    const badge = today.locator("[data-calendar-today]");
    assert(await badge.isVisible(), "Today is visible in the calendar row");
    assert.equal(await badge.innerText(), lang === "ru" ? "Сегодня" : "Today");
    await today.scrollIntoViewIfNeeded();
    await shot("calendar");

    const archive = page.locator("#december-archive");
    const previousDateLink = archive.locator(".calendar-past-days__dates a").first();
    if (await previousDateLink.count()) {
      await captureAt(archive.getByRole("heading", { level: 3 }), "archive-dates", phone ? 62 : 80);
      const dayHref = await previousDateLink.getAttribute("href");
      await previousDateLink.click();
      const archived = archive.locator(dayHref);
      await archived.waitFor({ state: "visible" });
      await archive.locator('a[aria-current="location"]').waitFor({ state: "visible" });
      assert.equal(await previousDateLink.getAttribute("aria-current"), "location");
      const previousDate = await archived.locator(".lab-day time").getAttribute("datetime");
      assert(previousDate < date, "The archive starts with an earlier day");
      if (previousDate !== day) {
        await checkGallery(page, archived);
        await checkStory(archived, previousDate, lang);
      }
      await revealResults(archived);
      await captureAt(archived.locator(".lab-day"), "archive", phone ? 62 : 80);
      const results = archived.locator(".stage-episode__references");
      if (await results.count()) await captureAt(results, "archive-results", phone ? 170 : 310);
      await archived.locator("..").getByRole("link", { name: lang === "ru" ? "К списку дат" : "Back to dates" }).click();
      await archived.waitFor({ state: "hidden" });
      assert.equal(await previousDateLink.getAttribute("aria-current"), null);
    }

    const goal = page.locator("#about > .section-label");
    await goal.scrollIntoViewIfNeeded();
    assert.match(await goal.innerText(), lang === "ru" ? /Цель проекта/iu : /Project goal/iu);
    assert(await page.locator("#about [data-return-update]").isHidden(),
      "A returning reader who has read the diary sees the project goal without a duplicate distance link");
    await shot("goal");
    const deferredVideos = await page.locator(".lab-episode video[src], video[data-story-video] source")
      .evaluateAll(sources => sources.map(source => new URL(source.src).pathname));
    assert.deepEqual(deferredVideos.filter(path => requestedMedia.has(path)), [],
      "Browsing the gallery and archive does not fetch clips before playback");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
    console.log(`[december] ${prefix}: ${date} from the cover to the project goal`);
  } finally { await page.close(); }
}

async function checkProfileBaselines(hero) {
  const lines = await hero.locator(".start-hero__profile-caption :is(p, li > span)").evaluateAll(labels => labels.map(label => {
    const probe = document.createElement("span");
    probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    label.prepend(probe);
    const baseline = probe.getBoundingClientRect().top;
    probe.remove();
    return { baseline, lineHeight: Number.parseFloat(getComputedStyle(label).lineHeight) };
  }));

  lines.sort((first, second) => first.baseline - second.baseline);
  for (let index = 1; index < lines.length; index += 1) {
    const { baseline, lineHeight } = lines[index];
    const gap = baseline - lines[index - 1].baseline;
    // Wrapped rows have at least one full line of vertical separation.
    if (gap < lineHeight) assert(gap <= 0.5, `The profile captions on one row differ by ${gap}px at the baseline`);
  }
}

async function checkGallery(page, episode, capture) {
  const frames = episode.locator(".lab-frame");
  const sources = await frames.evaluateAll(items => items
    .sort((a, b) => Number(a.dataset.labIndex) - Number(b.dataset.labIndex))
    .map(frame => frame.querySelector(".lab-photo")?.href).filter(Boolean));
  if (!sources.length) return;
  const active = episode.locator('.lab-frame[data-current="true"] .lab-photo');
  const next = episode.locator("[data-lab-next]");
  await episode.locator(".lab-controls").waitFor({ state: "visible" });
  for (let remaining = await frames.count(); remaining > 0 && !(await active.count()); remaining -= 1) {
    await next.click();
  }
  const opened = await active.evaluate(link => link.href);
  await active.click();
  const viewer = episode.locator("dialog.lab-viewer[open]");
  await viewer.waitFor({ state: "visible" });
  const expected = sources[(sources.indexOf(opened) + 1) % sources.length];
  if (sources.length > 1) await viewer.locator("[data-lab-viewer-next]").click();
  const section = await episode.elementHandle();
  await page.waitForFunction(({ section, expected }) => {
    const image = section.querySelector(".lab-viewer[open] img");
    return image?.src === expected && image.complete && image.naturalWidth > 0;
  }, { section, expected });
  await capture?.();
  await viewer.locator("[data-lab-close]").click();
  await viewer.waitFor({ state: "hidden" });
  await page.waitForFunction(({ section, expected }) => {
    const link = section.querySelector('.lab-frame[data-current="true"] .lab-photo');
    return link === document.activeElement && link.href === expected;
  }, { section, expected });
}

async function checkStory(episode, date, lang) {
  const story = episode.locator(".lab-story");
  const edition = publishedEditions.find(edition => edition.date === date);
  if (edition?.voice) {
    assert(await episode.locator("[data-voice-toggle]").isVisible(), `${date}: the recording can be played`);
  }
  if (edition?.story || edition?.voice || edition?.savedFirstStage) {
    assert(await story.isVisible(), `${date}: the prepared story or recording is visible`);
  }
  if (!(await story.count())) return null;

  if (edition?.story || edition?.savedFirstStage) {
    assert(await story.locator(".lab-story__title").isVisible());
    const paragraphs = await story.locator(".lab-story__body > p").all();
    assert(paragraphs.length > 0);
    if (edition.story) assert.equal(paragraphs.length, edition.story[lang].paragraphs.length);
    for (const paragraph of paragraphs) assert(await paragraph.isVisible() && (await paragraph.innerText()).trim());
  }
  return story;
}

async function revealResults(episode) {
  const details = episode.locator(".stage-episode__details");
  if (!(await details.count())) return;
  if (!(await details.evaluate(section => section.open))) await details.locator("summary").click();
  assert((await details.locator(".stage-episode__detail-groups dd:visible").count()) > 0);
}
