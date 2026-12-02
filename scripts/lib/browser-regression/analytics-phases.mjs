import { expect } from "../check-assertions.mjs";

export async function checkAnalyticsAndPhases({ page, origin, testCase, prefix }) {
  expect(await page.evaluate(() => window.__analyticsCalls.length === 0 &&
    !document.querySelector('[data-analytics-loader]')),
    `${prefix}: service visits must not initialize analytics or send goals`);

  if (testCase.name === "RU 1440×900") {
    const phaseCases = [
      ["near-unconfirmed", "/?phase=near#distance"],
      ["near-confirmed", "/?phase=near&calendar=confirmed#distance"],
      ["active", "/?phase=active#distance"],
      ["finished", "/?phase=finished#distance"],
    ];
    const calendarPhases = [];

    for (const [name, path] of phaseCases) {
      await page.goto(`${origin}${path}`, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready);
      calendarPhases.push(
        await page.evaluate((phaseName) => {
          const details = document.querySelector("[data-calendar-details]");
          const current = details?.querySelector('[aria-current="step"]');
          return {
            calendarPhase: document.body.dataset.calendarPhase,
            calendarReady: document.body.dataset.calendarReady,
            currentCount: document.querySelectorAll(
              '.calendar-program__row[aria-current="step"]',
            ).length,
            todayVisible: current?.querySelector("[data-calendar-today]")?.hidden === false,
            todayId: current?.id,
            todayValue: current?.querySelector(".calendar-program__distance")?.textContent.replace(/\s+/g, " ").trim(),
            name: phaseName,
            open: details?.open ?? false,
            projectPhase: document.body.dataset.projectPhase,
            title: details?.querySelector("[data-calendar-phase-copy]")?.textContent.trim(),
          };
        }, name),
      );
    }

    const [nearUnconfirmed, nearConfirmed, active, finished] = calendarPhases;
    expect(
      nearUnconfirmed.calendarPhase === "near" &&
        nearUnconfirmed.calendarReady === "false" &&
        nearUnconfirmed.open === true &&
        nearUnconfirmed.title === "План декабря" &&
        nearConfirmed.calendarPhase === "near" &&
        nearConfirmed.calendarReady === "true" &&
        nearConfirmed.open === true &&
        active.projectPhase === "active" &&
        active.calendarPhase === "active" &&
        active.open === true &&
        active.currentCount === 1 &&
        active.todayVisible === true &&
        active.todayId === "calendar-segment-06" &&
        active.todayValue === "333 км в день" &&
        active.title === "План и результаты" &&
        finished.projectPhase === "finished" &&
        finished.calendarPhase === "finished" &&
        finished.open === true &&
        finished.currentCount === 0 &&
        finished.todayVisible === false &&
        finished.title === "Архив плана декабря",
      `${prefix}: calendar phase contract regressed (${JSON.stringify(calendarPhases)})`,
    );
  }
}
