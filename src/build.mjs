import { renderCurrentDaySection } from "../prototypes/five-days/current-day.mjs";
import { renderRideFilm } from './ride-film.mjs';
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createDiaryContent } from "./content/diary/index.mjs";
import { missedStartPeriods, publishedEditions } from "./content/december/index.mjs";
import { validateProjectPlan } from "./project-plan-validation.mjs";
import { validateProjectStatus, currentProjectStatus } from "./project-status-validation.mjs";
import { dubaiClock, lightPalette } from "./assets/dubai-light.js";

const outputName = process.argv[2] || "preview";
const allowedOutputRoots = new Set([resolve("preview"), resolve("site")]);
const outputRoot = resolve(outputName);
if (!allowedOutputRoots.has(outputRoot)) {
  throw new Error("Build output must be either preview or site.");
}
const assetSource = resolve("src/assets");
const assetOutput = resolve(outputRoot, "assets");
const currentDayAssets = "five-days";
const currentDayAssetRoot = resolve("public-previews/december/assets", currentDayAssets);
const currentDayAssetFiles = ["current-day.js", "current-day-layout.js"];
const currentDayCss = await readFile(resolve(currentDayAssetRoot, "current-day.css"), "utf8");
const currentDayAssetsVersion = createHash("sha256")
  .update((await Promise.all(currentDayAssetFiles.map(file => readFile(resolve(currentDayAssetRoot, file), "utf8")))).join("\n"))
  .digest("hex")
  .slice(0, 10);
const morphiconsEntry = fileURLToPath(import.meta.resolve("morphicons/dom"));
const morphiconsDist = dirname(morphiconsEntry);
const morphiconsPackage = JSON.parse(
  await readFile(resolve(morphiconsDist, "../package.json"), "utf8"),
);
const morphiconsAssetPath = `vendor/morphicons-${morphiconsPackage.version}`;
// The DOM entry imports the two shared chunks; no framework bindings ship.
const morphiconsFiles = new Set([
  "dom.js",
  ...[...(await readFile(morphiconsEntry, "utf8")).matchAll(/from "\.\/([^"/]+\.js)"/gu)]
    .map((match) => match[1]),
]);
const styleModulesRoot = resolve(assetSource, "styles");
const styleModuleNames = [
  "00-foundations-navigation.css",
  "10-hero-audio.css",
  "20-editorial-distance-story.css",
  "21-diary-responsive.css",
  "24-disclosures.css",
  "25-bike-calendar.css",
  "30-proof-adventures-interviews.css",
  "31-proof-responsive.css",
  "40-partners-footer.css",
  "50-responsive.css",
  "55-editorial-menu.css",
  "60-themes-accessibility.css",
  "65-dubai-light.css",
  "70-journey.css",
  "75-birthday.css",
  "76-ride-film.css",
  "80-optical-alignment.css",
];
const styleBundle = (
  await Promise.all(
    styleModuleNames.map((file) => readFile(resolve(styleModulesRoot, file), "utf8")),
  )
).join("") + "\n" + currentDayCss;
const projectHistory = JSON.parse(
  await readFile(resolve("src/project-status.json"), "utf8"),
);
let rideRecord = null;
try { rideRecord = JSON.parse(await readFile(resolve('src/assets/ride-2024.json'), 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const rideTiming = JSON.parse(await readFile(resolve('src/ride-2024-laps.json'), 'utf8'));
const projectPlan = JSON.parse(
  await readFile(resolve("src/project-plan.json"), "utf8"),
);
const projectPlanErrors = validateProjectPlan(projectPlan);
if (projectPlanErrors.length) {
  throw new Error(
    `Invalid project plan:\n${projectPlanErrors.map((error) => `- ${error}`).join("\n")}`,
  );
}
const projectStatusErrors = validateProjectStatus(projectHistory);
if (projectStatusErrors.length) {
  throw new Error(
    `Invalid project status:\n${projectStatusErrors.map((error) => `- ${error}`).join("\n")}`,
  );
}
const projectStatus = currentProjectStatus(projectHistory);
const analyticsRegistry = JSON.parse(
  await readFile(resolve("src/analytics-goals.json"), "utf8"),
);
const analyticsRegistryJson = JSON.stringify(analyticsRegistry).replace(
  /</g,
  "\\u003c",
);
const assetVersion = createHash("sha256")
  .update(styleBundle)
  .update(morphiconsPackage.version)
  .update(await readFile(resolve(assetSource, "app.js")))
  .update(await readFile(resolve(assetSource, "hero-media.js")))
  .update(await readFile(resolve(assetSource, "birthday-page.js")))
  .update(await readFile(resolve(assetSource, "theme-init.js")))
  .update(await readFile(resolve(assetSource, "solar-clock.js")))
  .update(await readFile(resolve(assetSource, "dubai-light.js")))
  .update(await readFile(resolve(assetSource, "journey.js")))
  .update(await readFile(resolve(assetSource, "ride-replay.js")))
  .update(await readFile(resolve(assetSource, "ride-film.js")))
  .update(await readFile(resolve(assetSource, "ride-film/sources.json")))
  .update(JSON.stringify(rideRecord))
  .digest("hex")
  .slice(0, 10);
const heroVideoVersion = createHash("sha256")
  .update(await readFile(resolve(assetSource, "hero-loop.mp4")))
  .update(await readFile(resolve(assetSource, "hero-loop-mobile.mp4")))
  .digest("hex")
  .slice(0, 10);
async function raceHeroVersion(directory, mobilePoster) {
  const files = ["hero.mp4", "hero-mobile.mp4", "hero-poster.jpg"];
  if (mobilePoster) files.push(mobilePoster);
  const hash = createHash("sha256");
  for (const asset of await Promise.all(files.map(file => readFile(resolve(assetSource, directory, file))))) {
    hash.update(asset);
  }
  return hash.digest("hex").slice(0, 10);
}
const birthdayVideoVersion = createHash("sha256")
  .update(await readFile(resolve(assetSource, "birthday-2026-film.mp4")))
  .update(await readFile(resolve(assetSource, "birthday-2026-film-mobile.mp4")))
  .digest("hex").slice(0, 10);
const birthdayIcon = `<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor"><path d="M111.49,52.63a15.8,15.8,0,0,0-26,5.77L33,202.78A15.83,15.83,0,0,0,47.76,224a16,16,0,0,0,5.46-1l144.37-52.5a15.8,15.8,0,0,0,5.78-26Zm-8.33,135.21-35-35,13.16-36.21,58.05,58.05Zm-55,20,14-38.41,24.45,24.45ZM156,168.64,87.36,100l13-35.87,91.43,91.43ZM160,72a37.8,37.8,0,0,1,3.84-15.58C169.14,45.83,179.14,40,192,40c6.7,0,11-2.29,13.65-7.21A22,22,0,0,0,208,23.94,8,8,0,0,1,224,24c0,12.86-8.52,32-32,32-6.7,0-11,2.29-13.65,7.21A22,22,0,0,0,176,72.06,8,8,0,0,1,160,72ZM136,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm101.66,82.34a8,8,0,1,1-11.32,11.31l-16-16a8,8,0,0,1,11.32-11.32Zm4.87-42.75-24,8a8,8,0,0,1-5.06-15.18l24-8a8,8,0,0,1,5.06,15.18Z"/></svg>`;
const editorialVideoVersion = createHash("sha256")
  .update(await readFile(resolve(assetSource, "story-recovery.mp4")))
  .digest("hex")
  .slice(0, 10);

await rm(outputRoot, { recursive: true, force: true });

const shared = {
  email: "anesterova88@gmail.com",
  telegramHref: "https://t.me/alraunean",
  viktorTelegramHref: "https://t.me/doroninvdele",
  viktorStravaHref: "https://www.strava.com/athletes/786744",
  viktorInstagramHref: "https://www.instagram.com/victordoronin/",
  filmHref: "https://vkvideo.ru/video-224465212_456239107",
  everestingFilmHref: "https://www.youtube.com/watch?v=Bi8rY8Qs7IY",
  everestingActivityHref: "https://www.strava.com/activities/6101598144",
  project1111InterviewHref: "https://youtu.be/4H2fddBQ6VQ",
  project1111Activities: {
    swim: "https://www.strava.com/activities/13181645645",
    ride: "https://www.strava.com/activities/13190277378",
    run: "https://www.strava.com/activities/13193011479",
  },
  raceResults: {
    mds2024: "https://utmb.world/utmb-index/races/192.le38ememarathondessableslemds.2024?page=4",
    kona2016: "https://www.btu-info.de/images/stories/2016/Ergebnisse/Ergebnis_2016_10_08_Ironman_Hawaii.pdf#page=23",
    kona2017: "https://www.endurance-data.com/en/result/90/1685-victor-doronin/",
    kona2018: "https://www.btu-info.de/images/stories/2018/Ergebnisse/Ergebnis_2018_10_13_Ironman_Hawaii.pdf#page=12",
    kona2024: "https://btu-info.de/images/stories/2024/Ergebnisse/Ergebnis_2024_10_26_Ironman_Kona_Hawaii.pdf#page=14",
  },
  serialHrefs: [
    "https://vkvideo.ru/video-224465212_456239087",
    "https://vkvideo.ru/video-224465212_456239090",
    "https://vkvideo.ru/video-224465212_456239091",
    "https://vkvideo.ru/video-224465212_456239094",
    "https://vkvideo.ru/video-224465212_456239097",
  ],
  dustyDumbbellsHref: "https://dustydumbbells.com/",
  gastrodinamikaHref: "https://www.instagram.com/gstrdnmc/",
  photoHref: "https://khanayphoto.ru/",
  designHref: "https://gorokhovatsky.tech/",
  startDate: "2026-12-01",
  endDate: "2026-12-31",
  calendarNearStartDays: 30,
  // Use "coverage" when the homepage is ready to publish fresh material from the course.
  raceHomepageMode: process.env.DORONIN_HOMEPAGE_FIXTURE === "preparation" ? "preparation" : "coverage",
};

const hasVerifiedProjectStatus =
  projectStatus.verified === true &&
  typeof projectStatus.updatedAt === "string" &&
  projectStatus.updatedAt.length > 0 &&
  Number.isFinite(projectStatus.distanceKm) &&
  projectStatus.distanceKm >= 0 &&
  ["ru", "en"].every(
    (lang) =>
      typeof projectStatus.discipline?.[lang] === "string" &&
      projectStatus.discipline[lang].length > 0,
  );

const locales = {
  ru: {
    lang: "ru",
    outputPath: "index.html",
    assetBase: "./",
    alternateHref: "./en/",
    alternateLabel: "EN",
    canonical: "https://11111.life/",
    alternateCanonical: "https://11111.life/en/",
    title: "11 111 км на велосипеде за 31 день — Виктор Доронин",
    description: "Виктор Доронин проедет 11 111 км на велосипеде за 31 день: от базовых 333 км до финальных 1111 км.",
    socialImage: "https://11111.life/assets/share-ru-bike-20260817-3.jpg",
    socialAlt: "11 111 км на велосипеде за 31 день. Виктор Доронин. Старт 1 декабря 2026 года.",
    skip: "Перейти к содержанию",
    homeLabel: "11 111 — на главную",
    menu: "Меню",
    menuClose: "Закрыть меню",
    navLiveKicker: "Сейчас",
    navLiveLabel: "Дневник",
    navRouteKicker: "Разделы",
    navDiaryLabel: "Дневник пути к старту",
    navDiaryNote: "Оставшиеся дни, тренировки и решения Виктора",
    nav: [
      ["#top", "Проект"],
      ["#distance", "Календарь"],
      ["#diary", "Дневник"],
      ["#viktor", "О Викторе"],
      ["#proof", "Фильм «1111»"],
      ["#adventures", "Испытания"],
      ["#interviews", "Интервью"],
      ["#partners", "Партнёрам"],
    ],
    headerCta: "Обсудить участие",
    hero: {
      kicker: "1–31 декабря 2026",
      lineOne: ["11 111", "км"],
      lineTwo: ["31", "день"],
      accent: "НА ВЕЛОСИПЕДЕ",
      intro:
        "В декабре 2024 года Виктор преодолел 1111 км без сна в трёх дисциплинах. Впереди — новое испытание.",
      imageAlt: "Виктор Доронин на велосипеде во время скоростного заезда",
      videoPlay: "Включить видео",
      videoPause: "Пауза",
      primaryCta: "План декабря",
      secondaryCta: "Дневник подготовки",
      statusFallback: "Старт 1 декабря 2026",
      statusMeta: "11 111 км · 31 день",
      beforeForms: ["день до старта", "дня до старта", "дней до старта"],
      startedLabel: "Витя вышел на старт!",
      stageAction: "Этапы челленджа",
      stagePeaks: "Пять специальных этапов декабря",
      stageGoalLabel: "Цель этапа",
      dailyPlanLabel: "План на день",
      stageCompleteLabel: "Этап завершён",
      distanceRiddenLabel: "Проехал",
      stageStoryLabel: "Фото и история дня",
      datedStoryLabel: date => `Фото и история ${date}`,
      projectIdentity: (distance, days) => `Виктор Доронин · ${distance} км за ${days} день`,
      activeLabel: "день из 31",
      finishedLabel: "Плановый период проекта завершён",
      latestUpdate: "Последнее подтверждённое обновление",
      sourceLabel: "Источник",
      statusPending:
        "Подтверждённые данные появятся после обновления команды",
      footLabel: "Одна дистанция · пять вершин",
      peaksLabel:
        "Пять специальных этапов по нарастающей: 333, 555, 777, 999 и 1111 километров",
    },
    diary: createDiaryContent("ru"),
    manifesto: {
      eyebrow: "Цель проекта",
      title: "Показать, что человек может больше, чем думает",
      text:
        "11 111 км — не авантюра, а новый масштаб уже работающей формулы: предельная дистанция, честный герой и история, за которой хочется следить до конца.",
    },
    distance: {
      eyebrow: "Декабрь 2026",
      title: "Каждый этап длиннее",
      stravaCta: "Виктор в Strava",
      intro:
        "Между специальными этапами у Виктора 20 дней по 333 км и два по 338 км. Каждый из трёх самых длинных этапов он проходит за один непрерывный заезд без ночного сна.",
      totalLabel: "Общая дистанция",
      totalValue: "11 111",
      totalUnit: "км",
      specialLabel: "Специальный этап",
      baseLabel: "Межэтапный блок",
      baseDayLabel: "Базовый день",
      plannedTotalLabel: "Всего по плану",
      plannedLabel: "По плану",
      plannedEndLabel: "к",
      calendarDateColumn: "Дата",
      calendarDistanceColumn: "Дистанция, км",
      plannedMonthLabel: "По плану за декабрь",
      openStageLabel: "Открыть этап в календаре",
      continuousLabel: "Один непрерывный заезд",
      oneDayLabel: "Один день",
      dailyLabel: "в день",
      totalBlockLabel: "за блок",
      baseSummary: "22 базовых дня",
      specialSummary: "5 специальных этапов",
      calendarFarTitle: "Полный календарь декабря",
      calendarFarMeta: "1–31 декабря",
      calendarNearTitle: "План декабря",
      calendarNearMeta: "1–31 декабря",
      calendarActiveTitle: "План и результаты",
      calendarActiveMeta: "1–31 декабря",
      calendarFinishedTitle: "Архив плана декабря",
      calendarFinishedMeta:
        "Для сравнения с подтверждённым результатом",
      pastDays: "Прошедшие дни",
      archiveSpecial: "Спецэтап",
      archiveReturn: "К списку дат",
      riddenLabel: "пройдено",
      missedStartLabel: "Не стартовал",
      todayLabel: "Сегодня",
      formulaLabel: "7336 плюс 3775 равно 11 111 километров",
      formulaBase: "7336",
      formulaSpecial: "3775",
      formulaResult: "11 111",
    },
    viktor: {
      eyebrow: "О герое",
      title: "Виктор Доронин",
      lead: "47 лет. Не создаёт образ — живёт в нём.",
      body: `Идеолог сообществ <a href="${shared.dustyDumbbellsHref}" target="_blank" rel="noopener noreferrer">«Пыльные гантели»</a> и&nbsp;<a href="${shared.gastrodinamikaHref}" target="_blank" rel="noopener noreferrer">«Гастродинамика»</a>, друг, мотиватор и один из сильнейших любителей в триатлоне.`,
      imageAlt: "Виктор Доронин на дистанции в пустыне",
      achievements: [
        ["4×", "участник чемпионата мира WC Ironman Kona"],
        ["252,8 км", "Marathon des Sables в Сахаре"],
        ["17 758 м", "двойной Everesting за один заезд"],
        ["58 часов", "ультратриатлон 1111 км без сна"],
      ],
    },
    story: {
      label: "Тренировки, усилие и люди рядом",
      videoPlay: "Включить фрагмент",
      videoPause: "Пауза",
      credit: "Фото — Женя Ханай",
      dates: "22 мая — 19 июня 2026",
      items: [
        {
          image: "story-leads-community.jpg",
          width: "1800",
          height: "1200",
          alt: "Виктор Доронин стоит спиной к камере перед большой группой бегунов на стадионе",
          caption: "Сообщество",
          date: "2026-06-02",
          dateLabel: "2 июня 2026",
        },
        {
          image: "story-pace-close.jpg",
          width: "1400",
          height: "1800",
          alt: "Виктор Доронин бежит в группе по залитой солнцем дорожке",
          caption: "Темп",
          date: "2026-05-22",
          dateLabel: "22 мая 2026",
        },
        {
          image: "story-recovery.jpg",
          video: "story-recovery.mp4",
          width: "1600",
          height: "900",
          alt: "Виктор Доронин восстанавливается сразу после тяжёлого усилия",
          caption: "Цена усилия",
        },
        {
          image: "story-support.jpg",
          width: "1400",
          height: "1800",
          alt: "Улыбающийся Виктор Доронин пожимает руки участникам тренировки",
          caption: "Поддержка",
          date: "2026-05-31",
          dateLabel: "31 мая 2026",
        },
        {
          image: "story-motion-city-1800.jpg",
          width: "1800",
          height: "1200",
          alt: "Виктор Доронин бежит рядом с другими спортсменами по залитой солнцем дорожке",
          caption: "Движение",
          date: "2026-06-19",
          dateLabel: "19 июня 2026",
        },
        {
          image: "story-community-wide.jpg",
          width: "1800",
          height: "1200",
          alt: "Виктор Доронин и большая группа участников тренировки позируют на стадионе",
          caption: "Вместе",
          date: "2026-06-02",
          dateLabel: "2 июня 2026",
        },
      ],
    },
    proof: {
      eyebrow: "Документальный фильм · 2024",
      title: "«1111. Обратная сторона»",
      body:
        "В декабре 2024 года Виктор прошёл 10 км вплавь, 1001 км на велосипеде и 100 км бегом — за 58 часов без сна. В фильме — дистанция изнутри и люди рядом с ним.",
      metrics: [
        ["≈1,3 млн", "просмотров пяти серий и фильма"],
        ["+310%", "рост аудитории героя"],
        ["25+", "федеральных СМИ"],
      ],
      filmCta: "Смотреть фильм",
      filmAlt: "Виктор в плавательной шапочке и очках у бортика бассейна — кадр из фильма «1111»",
      filmPlatform: "VK Видео · откроется в новой вкладке",
      resultsLabel: "Записи Strava и протоколы соревнований",
      reachTitle: "Медийный результат «1111»",
      externalLabel: "Откроется ВКонтакте в новой вкладке",
      sourcesTitle: "Факты и источники",
      sourcesUpdated: "Просмотры проверены 9 сентября 2026",
      sourceLabel: "Источники",
      sources: [
        {
          title: "1111 км без сна · декабрь 2024",
          body:
            "Записи Виктора в Strava за 24–26 декабря 2024 года подтверждают дистанции трёх этапов. История прохождения без сна — в фильме «1111».",
          linkLabel: "Записи в Strava",
          links: [
            ["Плавание · 10 км", shared.project1111Activities.swim],
            ["Велосипед · 1001 км", shared.project1111Activities.ride],
            ["Бег · 100,01 км", shared.project1111Activities.run],
          ],
          contextLink: ["Фильм «1111»", shared.filmHref],
        },
        {
          kind: "media",
          title: "≈1,3 млн просмотров",
          body:
            "Пять серий — 233, 239, 231, 231 и 273 тыс.; фильм — 92,8 тыс. Сумма округлённых счётчиков VK Видео — около 1,3 млн просмотров.",
          links: [
            ["Серия 1", shared.serialHrefs[0]],
            ["Серия 2", shared.serialHrefs[1]],
            ["Серия 3", shared.serialHrefs[2]],
            ["Серия 4", shared.serialHrefs[3]],
            ["Серия 5", shared.serialHrefs[4]],
            ["Фильм", shared.filmHref],
          ],
        },
        {
          title: "Marathon des Sables · 2024",
          body:
            "Виктор завершил 38-й Marathon des Sables: 252,8 км за 34:07:29, 81-е место в общем зачёте.",
          linkLabel: "Результат гонки",
          stackLinks: true,
          links: [["MDS 2024 · UTMB Index", shared.raceResults.mds2024]],
        },
        {
          title: "IRONMAN · Кона",
          body:
            "Виктор четырежды финишировал на чемпионате мира IRONMAN в Коне: в 2016, 2017, 2018 и 2024 годах.",
          linkLabel: "Архивы результатов",
          stackLinks: true,
          links: [
            ["2016 · BTU (PDF)", shared.raceResults.kona2016],
            ["2017 · Endurance Data", shared.raceResults.kona2017],
            ["2018 · BTU (PDF)", shared.raceResults.kona2018],
            ["2024 · BTU (PDF)", shared.raceResults.kona2024],
          ],
        },
        {
          title: "Двойной Everesting · 2021",
          body:
            "Двойной Everesting — две высоты Эвереста, 17 696 м набора за один заезд. Виктор стартовал в Красной Поляне 10 октября 2021 года в 23:50; Strava зафиксировала 17 758 м набора высоты.",
          stackLinks: true,
          links: [
            ["Заезд в Strava", shared.everestingActivityHref],
            ["Everesting X2 · Veter sport", shared.everestingFilmHref],
          ],
        },
        {
          kind: "media",
          title: "+310% и 25+ СМИ",
          body:
            "Результаты коммуникационной кампании проекта «1111» по данным команды проекта.",
          links: [],
        },
        {
          title: "Новый проект «11 111»",
          body:
            "Дистанция 11 111 км — отдельный велосипедный проект. Его календарный план опубликован выше; фактический результат будет зафиксирован после старта.",
          links: [],
        },
      ],
    },
    adventures: {
      eyebrow: "Не первый предел",
      title: "Что уже пройдено",
      watch: "Смотреть на YouTube",
      items: [
        {
          title: "Marathon des Sables 2024",
          meta: "252 км по пустыне Сахара",
          image: "adventure-marathon.jpg",
          href: "https://www.youtube.com/watch?v=OxE1IAUpjlc",
        },
        {
          title: "Tour de Kamyshin 2024",
          meta: "Виктор Доронин и супергерои · 500 км на велосипеде",
          image: "adventure-kamyshin.jpg",
          href: "https://www.youtube.com/watch?v=TtEKqOWKDV0",
        },
        {
          title: "Ладога",
          meta: "Трёхдневное велопутешествие по Ленинградской области",
          image: "adventure-ladoga.jpg",
          href: "https://www.youtube.com/watch?v=vxilFkecjYk",
        },
      ],
    },
    interviews: {
      eyebrow: "Интервью",
      title: "Своими словами",
      intro:
        "Разговоры, в которых видны опыт больших дистанций, работа над собой и способность собирать вокруг движения людей.",
      watch: "Смотреть интервью",
      archiveTitle: "Ещё четыре разговора",
      archiveHint: "Открыть архив интервью",
      items: [
        {
          title: "Проект «1111»: 58 часов без сна",
          source: "SPORTFERMA",
          image: "interview-01.jpg",
          href: shared.project1111InterviewHref,
        },
        {
          title: "252 км по Сахаре",
          source: "Спорт-Марафон",
          image: "interview-02.jpg",
          href: "https://youtu.be/YKywKAqJF4I",
        },
        {
          title: "Гастродинамика: триатлон со вкусом",
          source: "Siberman",
          image: "interview-03.jpg",
          href: "https://youtu.be/FyYYLrvR-Hc",
        },
        {
          title: "Как трижды попасть на Кону",
          source: "Бег Вреден live",
          image: "interview-04.jpg",
          href: "https://youtu.be/Iggevbibf8w",
        },
        {
          title: "Dusty Диалоги",
          source: "Пыльные гантели",
          image: "interview-05.jpg",
          href: "https://youtu.be/FuHM9yD1fa4",
        },
        {
          title: "Пыльные гантели: как устроено сообщество",
          source: "SPORTFERMA",
          image: "interview-06.jpg",
          href: "https://youtu.be/xrOSk5OpYCA",
        },
        {
          title: "Зачем бегуну плавать и ездить на велосипеде",
          source: "RUN FAQ",
          image: "interview-07.jpg",
          href: "https://youtu.be/-tTE9Wk-kIo",
        },
        {
          title: "Полезные виды спорта для бегуна",
          source: "RUN FAQ",
          image: "interview-08.jpg",
          href: "https://youtu.be/c4Q4KwM5oVQ",
        },
      ],
    },
    partners: {
      eyebrow: "Партнёрам",
      title: "Пройти вместе",
      imageAlt: "Виктор Доронин среди участников бегового старта.",
      lead: "Не интеграция.<br>Общий путь.",
      body:
        "11 111 км начинаются задолго до первого километра. Мы приглашаем тех, кто хочет не наблюдать со стороны, а пройти эту историю вместе с Виктором — до старта, все 31 день и после финиша.",
      formatsLabel: "Направления участия",
      formats: [
        [
          "Экипировка",
          "Продукт становится частью ежедневной дистанции и честно показывается в работе.",
        ],
        [
          "Технологии",
          "Данные, связь и контроль помогают сделать 31 день понятными аудитории.",
        ],
        [
          "Медиа",
          "Вместе фиксируем реальный ход проекта и превращаем его в последовательную медийную историю.",
        ],
      ],
      processText: "Обсудим задачу партнёра и согласуем формат участия, ресурсы, контент и критерии результата.",
      proofLabel: "Опыт уже подтверждён",
      proofCta: "Смотреть результаты прошлого проекта",
      cta: "Обсудить участие",
      mailSubject: "Партнёрство с проектом 11 111",
      contacts: "Контакт",
      emailLabel: "Написать Анне Нестеровой",
      telegramLabel: "Написать Анне Нестеровой в Telegram",
      emailCta: "Написать по почте",
      telegramCta: "Написать в Telegram",
      person: "Анна Нестерова",
    },
    footer: {
      titleLineOne: "История начинается через",
      titleFallback: "Старт проекта",
      titleActive: "История идёт",
      titleFinished: "История продолжается",
      diaryCta: "Читать дневник",
      afterCredits: "Дневник в Telegram",
      navLabel: "Навигация",
      contactLabel: "Связаться",
      utilityLabel: "Сайт",
      languageLabel: "Язык",
      languageCurrent: "Русский",
      languageAlternate: "English",
      themeLabel: "Тема",
      themeSystem: "Авто",
      themeAutoHint: "По времени в Дубае",
      themeLight: "Светлая",
      themeDark: "Тёмная",
      settingsLabel: "Настройки",
      motionLabel: "Движение",
      motionSystem: "По системе",
      motionReduced: "Без анимации",
      analyticsLabel: "Аналитика",
      analyticsOn: "Вкл",
      analyticsOff: "Выкл",
      emailCta: "Написать по почте",
      telegramCta: "Написать в Telegram",
      partnerCta: "Обсудить участие",
      languageCta: "English version",
      legal: "2026 ИП Доронин В. В. · ИНН 344 406 202 270",
      authorName: "Антон Гороховатский",
      designCredit: "Дизайн и разработка",
      top: "Наверх",
    },
  },
  en: {
    lang: "en",
    outputPath: "en/index.html",
    assetBase: "../",
    alternateHref: "../",
    alternateLabel: "RU",
    canonical: "https://11111.life/en/",
    alternateCanonical: "https://11111.life/",
    title: "11,111 km by bike in 31 days — Victor Doronin",
    description: "Victor Doronin will ride 11,111 km in 31 days: from a 333 km base rhythm to a final 1111 km stage.",
    socialImage: "https://11111.life/assets/share-en-bike-20261106-victor.jpg",
    socialAlt: "11,111 km by bike in 31 days. Victor Doronin. Starts December 1, 2026.",
    skip: "Skip to content",
    homeLabel: "11 111 — home",
    menu: "Menu",
    menuClose: "Close menu",
    navLiveKicker: "Now",
    navLiveLabel: "Diary",
    navRouteKicker: "Sections",
    navDiaryLabel: "Road-to-start diary",
    navDiaryNote: "The remaining days, Victor’s training and decisions",
    nav: [
      ["#top", "Project"],
      ["#distance", "Calendar"],
      ["#diary", "Diary"],
      ["#viktor", "About Victor"],
      ["#proof", "Film “1111”"],
      ["#adventures", "Challenges"],
      ["#interviews", "Interviews"],
      ["#partners", "Partners"],
    ],
    headerCta: "Discuss a partnership",
    hero: {
      kicker: "December 1–31, 2026",
      lineOne: ["11,111", "km"],
      lineTwo: ["31", "days"],
      accent: "BY BIKE",
      intro:
        "In December 2024, Victor covered 1111 km across three disciplines without sleep. A new challenge lies ahead.",
      imageAlt: "Victor Doronin riding at speed during a cycling event",
      videoPlay: "Play video",
      videoPause: "Pause",
      primaryCta: "December plan",
      secondaryCta: "Preparation diary",
      statusFallback: "Starts December 1, 2026",
      statusMeta: "11,111 km · 31 days",
      beforeForms: ["day to start", "days to start", "days to start"],
      startedLabel: "Victor has started!",
      stageAction: "Challenge stages",
      stagePeaks: "Five special stages in December",
      stageGoalLabel: "Stage goal",
      dailyPlanLabel: "Daily target",
      stageCompleteLabel: "Stage complete",
      distanceRiddenLabel: "Distance ridden",
      stageStoryLabel: "Photos and story",
      datedStoryLabel: date => `Photos and story · ${date}`,
      projectIdentity: (distance, days) => `Victor Doronin · ${distance} km in ${days} days`,
      activeLabel: "day of 31",
      finishedLabel: "The scheduled project period has ended",
      latestUpdate: "Latest verified update",
      sourceLabel: "Source",
      statusPending: "Verified figures will appear after the team’s update",
      footLabel: "One distance · five peaks",
      peaksLabel:
        "Five escalating special stages: 333, 555, 777, 999 and 1111 kilometres",
    },
    diary: createDiaryContent("en"),
    manifesto: {
      eyebrow: "Project goal",
      title: "To show that a person can go further than they think",
      text:
        "11,111 km is not a stunt. It is the next scale of a model that already works: an extreme distance, an honest protagonist, and a story worth following to the end.",
    },
    distance: {
      eyebrow: "December 2026",
      title: "Each stage is longer",
      stravaCta: "Victor on Strava",
      intro:
        "Between special stages, Victor has 20 days of 333 km and two of 338 km. He rides each of the three longest stages in one continuous effort, without sleeping overnight.",
      totalLabel: "Total distance",
      totalValue: "11,111",
      totalUnit: "km",
      specialLabel: "Special stage",
      baseLabel: "Base block",
      baseDayLabel: "Base day",
      plannedTotalLabel: "Planned total",
      plannedLabel: "Plan",
      plannedEndLabel: "by",
      calendarDateColumn: "Date",
      calendarDistanceColumn: "Distance, km",
      plannedMonthLabel: "Planned for December",
      openStageLabel: "Open this stage in the calendar",
      continuousLabel: "One continuous ride",
      oneDayLabel: "One day",
      dailyLabel: "per day",
      totalBlockLabel: "for the block",
      baseSummary: "22 base days",
      specialSummary: "5 special stages",
      calendarFarTitle: "Full December calendar",
      calendarFarMeta: "December 1–31",
      calendarNearTitle: "December plan",
      calendarNearMeta: "December 1–31",
      calendarActiveTitle: "Plan and results",
      calendarActiveMeta: "December 1–31",
      calendarFinishedTitle: "December plan archive",
      calendarFinishedMeta: "For comparison with the verified result",
      pastDays: "Previous days",
      archiveSpecial: "Special stage",
      archiveReturn: "Back to dates",
      riddenLabel: "ridden",
      missedStartLabel: "Did not start",
      todayLabel: "Today",
      formulaLabel: "7336 plus 3775 equals 11,111 kilometres",
      formulaBase: "7336",
      formulaSpecial: "3775",
      formulaResult: "11,111",
    },
    viktor: {
      eyebrow: "About Victor",
      title: "Victor Doronin",
      lead: "47. He doesn’t craft an image — he lives it.",
      body: `A driving force behind the <a href="${shared.dustyDumbbellsHref}" target="_blank" rel="noopener noreferrer">Dusty Dumbbells</a> and&nbsp;<a href="${shared.gastrodinamikaHref}" target="_blank" rel="noopener noreferrer">Gastrodinamika</a> communities, a friend, a source of motivation and one of the strongest amateur triathletes.`,
      imageAlt: "Victor Doronin racing through the desert",
      achievements: [
        ["4×", "Ironman World Championship Kona participant"],
        ["252.8 km", "Marathon des Sables in the Sahara"],
        ["17,758 m", "Double Everesting elevation gain in one ride"],
        ["58 hours", "1111 km ultra-triathlon without sleep"],
      ],
    },
    story: {
      label: "Training, effort and the people around him",
      videoPlay: "Play clip",
      videoPause: "Pause",
      credit: "Photography — Zhenya Khanai",
      dates: "May 22–June 19, 2026",
      items: [
        {
          image: "story-leads-community.jpg",
          width: "1800",
          height: "1200",
          alt: "Victor Doronin stands with his back to the camera before a large group of runners on a track",
          caption: "Community",
          date: "2026-06-02",
          dateLabel: "June 2, 2026",
        },
        {
          image: "story-pace-close.jpg",
          width: "1400",
          height: "1800",
          alt: "Victor Doronin runs with a group along a sunlit track",
          caption: "Pace",
          date: "2026-05-22",
          dateLabel: "May 22, 2026",
        },
        {
          image: "story-recovery.jpg",
          video: "story-recovery.mp4",
          width: "1600",
          height: "900",
          alt: "Victor Doronin recovering immediately after a hard effort",
          caption: "The cost of effort",
        },
        {
          image: "story-support.jpg",
          width: "1400",
          height: "1800",
          alt: "A smiling Victor Doronin clasps hands with people after training",
          caption: "Support",
          date: "2026-05-31",
          dateLabel: "May 31, 2026",
        },
        {
          image: "story-motion-city-1800.jpg",
          width: "1800",
          height: "1200",
          alt: "Victor Doronin runs alongside other athletes on a sunlit path",
          caption: "Motion",
          date: "2026-06-19",
          dateLabel: "June 19, 2026",
        },
        {
          image: "story-community-wide.jpg",
          width: "1800",
          height: "1200",
          alt: "Victor Doronin and a large training group pose together on a track",
          caption: "Together",
          date: "2026-06-02",
          dateLabel: "June 2, 2026",
        },
      ],
    },
    proof: {
      eyebrow: "Documentary · 2024",
      title: "“1111. The Other Side”",
      body:
        "In December 2024, Victor swam 10 km, cycled 1001 km and ran 100 km — in 58 hours without sleep. The film follows the challenge from the inside and the people alongside him.",
      metrics: [
        ["≈1.3M", "views across five episodes and the film"],
        ["+310%", "growth in Victor’s audience"],
        ["25+", "federal media outlets"],
      ],
      filmCta: "Watch the film",
      filmAlt: "Victor in a swimming cap and goggles at the pool edge — a still from the film “1111”",
      filmPlatform: "VK Video · opens in a new tab",
      resultsLabel: "Strava records and race results",
      reachTitle: "The audience for “1111”",
      externalLabel: "Opens VK in a new tab",
      sourcesTitle: "Facts and sources",
      sourcesUpdated: "View counts checked September 9, 2026",
      sourceLabel: "Sources",
      sources: [
        {
          title: "1111 km without sleep · December 2024",
          body:
            "Victor’s Strava records from December 24–26, 2024 document the distances of all three legs. The film “1111” tells the story of completing them without sleep.",
          linkLabel: "Strava records",
          links: [
            ["Swim · 10 km", shared.project1111Activities.swim],
            ["Ride · 1001 km", shared.project1111Activities.ride],
            ["Run · 100.01 km", shared.project1111Activities.run],
          ],
          contextLink: ["Film “1111”", shared.filmHref],
        },
        {
          kind: "media",
          title: "≈1.3M views",
          body:
            "The five episodes have 233k, 239k, 231k, 231k and 273k views; the film has 92.8k. VK Video’s rounded counters add up to approximately 1.3M views.",
          links: [
            ["Episode 1", shared.serialHrefs[0]],
            ["Episode 2", shared.serialHrefs[1]],
            ["Episode 3", shared.serialHrefs[2]],
            ["Episode 4", shared.serialHrefs[3]],
            ["Episode 5", shared.serialHrefs[4]],
            ["Film", shared.filmHref],
          ],
        },
        {
          title: "Marathon des Sables · 2024",
          body:
            "Victor completed the 38th Marathon des Sables: 252.8 km in 34:07:29, placing 81st overall.",
          linkLabel: "Race result",
          stackLinks: true,
          links: [["MDS 2024 · UTMB Index", shared.raceResults.mds2024]],
        },
        {
          title: "IRONMAN · Kona",
          body:
            "Victor has crossed the finish line at the IRONMAN World Championship in Kona four times: in 2016, 2017, 2018 and 2024.",
          linkLabel: "Results archives",
          stackLinks: true,
          links: [
            ["2016 · BTU (PDF)", shared.raceResults.kona2016],
            ["2017 · Endurance Data", shared.raceResults.kona2017],
            ["2018 · BTU (PDF)", shared.raceResults.kona2018],
            ["2024 · BTU (PDF)", shared.raceResults.kona2024],
          ],
        },
        {
          title: "Double Everesting · 2021",
          body:
            "Double Everesting means twice the height of Everest: 17,696 metres of elevation gain in a single ride. Victor started in Krasnaya Polyana on October 10, 2021 at 23:50; Strava recorded 17,758 metres of elevation gain.",
          stackLinks: true,
          links: [
            ["Ride on Strava", shared.everestingActivityHref],
            ["Everesting X2 · Veter sport", shared.everestingFilmHref],
          ],
        },
        {
          kind: "media",
          title: "+310% and 25+ media outlets",
          body:
            "Communication results from Project “1111”, as reported by the project team.",
          links: [],
        },
        {
          title: "The new “11 111” project",
          body:
            "The 11,111 km distance is a separate cycling project. Its calendar plan is published above; the actual result will be documented after the start.",
          links: [],
        },
      ],
    },
    adventures: {
      eyebrow: "Not his first limit",
      title: "What Victor has already completed",
      watch: "Watch on YouTube",
      items: [
        {
          title: "Marathon des Sables 2024",
          meta: "252 km across the Sahara",
          image: "adventure-marathon.jpg",
          href: "https://www.youtube.com/watch?v=OxE1IAUpjlc",
        },
        {
          title: "Tour de Kamyshin 2024",
          meta: "Victor Doronin and superheroes · 500 km by bike",
          image: "adventure-kamyshin.jpg",
          href: "https://www.youtube.com/watch?v=TtEKqOWKDV0",
        },
        {
          title: "Ladoga",
          meta: "A three-day cycling journey across the Leningrad Region",
          image: "adventure-ladoga.jpg",
          href: "https://www.youtube.com/watch?v=vxilFkecjYk",
        },
      ],
    },
    interviews: {
      eyebrow: "Interviews",
      title: "In his own words",
      intro:
        "Conversations that reveal his experience of long-distance challenges, work on himself, and ability to bring people together through movement.",
      watch: "Watch the interview",
      archiveTitle: "Four more conversations",
      archiveHint: "Open the interview archive",
      items: [
        {
          title: "Project “1111”: 58 hours without sleep",
          source: "SPORTFERMA",
          image: "interview-01.jpg",
          href: shared.project1111InterviewHref,
        },
        {
          title: "252 km across the Sahara",
          source: "Sport-Marafon",
          image: "interview-02.jpg",
          href: "https://youtu.be/YKywKAqJF4I",
        },
        {
          title: "Gastrodynamics: triathlon with flavour",
          source: "Siberman",
          image: "interview-03.jpg",
          href: "https://youtu.be/FyYYLrvR-Hc",
        },
        {
          title: "How to qualify for Kona three times",
          source: "Running Is Bad Live",
          image: "interview-04.jpg",
          href: "https://youtu.be/Iggevbibf8w",
        },
        {
          title: "Dusty Dialogues",
          source: "Dusty Dumbbells",
          image: "interview-05.jpg",
          href: "https://youtu.be/FuHM9yD1fa4",
        },
        {
          title: "Dusty Dumbbells: how the community works",
          source: "SPORTFERMA",
          image: "interview-06.jpg",
          href: "https://youtu.be/xrOSk5OpYCA",
        },
        {
          title: "Why runners should swim and cycle",
          source: "RUN FAQ",
          image: "interview-07.jpg",
          href: "https://youtu.be/-tTE9Wk-kIo",
        },
        {
          title: "Cross-training for runners",
          source: "RUN FAQ",
          image: "interview-08.jpg",
          href: "https://youtu.be/c4Q4KwM5oVQ",
        },
      ],
    },
    partners: {
      eyebrow: "For partners",
      title: "Take the journey together",
      imageAlt: "Victor Doronin among runners before the start.",
      lead: "Not an integration.<br>A shared journey.",
      body:
        "11,111 km begin long before the first kilometre. We invite those who want to do more than watch from the sidelines — to follow this story with Victor before the start, through all 31 days and beyond the finish.",
      formatsLabel: "Ways to participate",
      formats: [
        [
          "Equipment",
          "The product becomes part of the daily distance and is shown honestly at work.",
        ],
        [
          "Technology",
          "Data, connectivity and monitoring make all 31 days legible to the audience.",
        ],
        [
          "Media",
          "Together, we document the project as it unfolds and shape it into one coherent media story.",
        ],
      ],
      processText: "We’ll discuss your goals and agree on the format, resources, content and how to measure the outcome.",
      proofLabel: "Proven experience",
      proofCta: "See the previous project’s results",
      cta: "Discuss a partnership",
      mailSubject: "Partnership with Project 11 111",
      contacts: "Contact",
      emailLabel: "Email Anna Nesterova",
      telegramLabel: "Message Anna Nesterova on Telegram",
      emailCta: "Send an email",
      telegramCta: "Message on Telegram",
      person: "Anna Nesterova",
    },
    footer: {
      titleLineOne: "The story begins in",
      titleFallback: "Project start",
      titleActive: "The story is unfolding",
      titleFinished: "The story continues",
      diaryCta: "Read the diary",
      afterCredits: "Diary on Telegram",
      navLabel: "Navigation",
      contactLabel: "Get in touch",
      utilityLabel: "Website",
      languageLabel: "Language",
      languageCurrent: "English",
      languageAlternate: "Русский",
      themeLabel: "Theme",
      themeSystem: "Auto",
      themeAutoHint: "Following Dubai time",
      themeLight: "Light",
      themeDark: "Dark",
      settingsLabel: "Settings",
      motionLabel: "Motion",
      motionSystem: "System",
      motionReduced: "No animation",
      analyticsLabel: "Analytics",
      analyticsOn: "On",
      analyticsOff: "Off",
      emailCta: "Send an email",
      telegramCta: "Message on Telegram",
      partnerCta: "Discuss a partnership",
      languageCta: "Русская версия",
      legal: "2026 · Sole proprietor Victor Doronin · TIN 344 406 202 270",
      authorName: "Anton Gorokhovatsky",
      designCredit: "Design and development",
      top: "Back to top",
    },
  },
};

// Menu-only film stills come from the project folder supplied by the client;
// section media below keeps its own editorial crop and loading contract.
const navigationPreviews = {
  "#top": { file: "hero.jpg", position: "50% 50%" },
  "#diary": { file: "diary-2026-03-10.jpg", position: "50% 100%", mobilePosition: "50% 70%" },
  "#distance": { file: "nav-adventures-film.jpg", position: "57% 50%" },
  "#viktor": { file: "portrait.jpg", position: "62% 50%" },
  "#proof": { file: "nav-film-detail.jpg", position: "50% 50%" },
  "#adventures": { file: "nav-adventures-aerial-straight.jpg", position: "50% 50%" },
  "#interviews": { file: "nav-interview-studio.jpg", position: "58% 50%" },
  "#partners": { file: "partner-community-motion.jpg", position: "50% 50%" },
};

function renderChapterLabel(l, href, label, light = false) {
  const index = l.nav.findIndex(([target]) => target === href);
  if (index < 0) throw new Error(`Chapter ${href} is missing from ${l.lang} navigation`);
  return `<div class="section-label${light ? " section-label--dark" : ""}" data-chapter-label="${href}">
    <span><b class="section-label__number">${String(index + 1).padStart(2, "0")}</b></span>
    <p>${label}</p>
  </div>`;
}

function renderNav(items, { track = false, assetBase = "", previews = navigationPreviews } = {}) {
  return items
    .map(([href, label], index) => {
      const analyticsGoal = ["#top", "#distance"].includes(href)
        ? "project_explore"
        : href === "#partners"
          ? "partner_interest"
          : "";
      const analyticsAttribute = analyticsGoal
        ? ` data-analytics-goal="${analyticsGoal}"`
        : "";
      const preview = previews[href];
      const trackingAttributes = track
        ? ` data-nav-track data-nav-title="${label}" data-nav-index="${String(index + 1).padStart(2, "0")}" data-nav-image="${assetBase}assets/${preview.file}" data-nav-position="${preview.position}" data-nav-mobile-position="${preview.mobilePosition || preview.position}"`
        : "";

      return `<a class="site-nav__link" href="${href}"${analyticsAttribute}${trackingAttributes}>${label}</a>`;
    })
    .join("");
}

function renderThemeSwitcher(l) {
  return `
    <div class="theme-switcher" role="group" aria-label="${l.footer.themeLabel}">
      <span class="theme-switcher__label">${l.footer.themeLabel}</span>
      <div class="theme-switcher__options">
        <button type="button" data-theme-option="auto" aria-pressed="true" aria-describedby="theme-auto-hint">${l.footer.themeSystem}</button>
        <button type="button" data-theme-option="light" aria-pressed="false">${l.footer.themeLight}</button>
        <button type="button" data-theme-option="dark" aria-pressed="false">${l.footer.themeDark}</button>
      </div>
      <p class="theme-switcher__hint" id="theme-auto-hint">${l.footer.themeSystem} — ${l.footer.themeAutoHint.replace(/^./u, (letter) => letter.toLocaleLowerCase(l.lang))}</p>
    </div>`;
}

function renderMotionSwitcher(l) {
  return `
    <div class="theme-switcher motion-switcher" role="group" aria-label="${l.footer.motionLabel}">
      <span class="theme-switcher__label">${l.footer.motionLabel}</span>
      <div class="theme-switcher__options">
        <button type="button" data-motion-option="system" aria-pressed="true">${l.footer.motionSystem}</button>
        <button type="button" data-motion-option="reduced" aria-pressed="false">${l.footer.motionReduced}</button>
      </div>
    </div>`;
}

function renderMenuSettings(l) {
  return `
    <div class="site-nav__settings" aria-label="${l.footer.settingsLabel}">
      <div class="site-nav__setting site-nav__setting--language">
        <span class="site-nav__setting-label">${l.footer.languageLabel}</span>
        <div class="site-nav__setting-options">
          <span data-language-code="${l.lang.toUpperCase()}" aria-current="page">${l.footer.languageCurrent}</span>
          <a data-language-switch href="${l.alternateHref}" hreflang="${l.lang === "ru" ? "en" : "ru"}">${l.footer.languageAlternate}</a>
        </div>
      </div>
      <div class="site-nav__setting" role="group" aria-label="${l.footer.themeLabel}">
        <span class="site-nav__setting-label">${l.footer.themeLabel}</span>
        <div class="site-nav__setting-options site-nav__setting-options--theme">
          <button type="button" data-theme-option="auto" aria-pressed="true" aria-describedby="menu-theme-auto-hint">${l.footer.themeSystem}</button>
          <button type="button" data-theme-option="light" aria-pressed="false">${l.footer.themeLight}</button>
          <button type="button" data-theme-option="dark" aria-pressed="false">${l.footer.themeDark}</button>
        </div>
        <p class="site-nav__setting-hint" id="menu-theme-auto-hint">${l.footer.themeSystem} — ${l.footer.themeAutoHint.replace(/^./u, (letter) => letter.toLocaleLowerCase(l.lang))}</p>
      </div>
    </div>`;
}

const icons = {
  close: `
    <svg class="icon icon--close" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3 3l10 10M13 3L3 13"></path>
    </svg>`,
  external: `
    <svg class="icon icon--external" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M4 12 12 4M6 4h6v6"></path>
    </svg>`,
  down: `
    <svg class="icon icon--down" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M8 3v10M4.5 9.5 8 13l3.5-3.5"></path>
    </svg>`,
  up: `
    <svg class="icon icon--up" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M8 13V3M4.5 6.5 8 3l3.5 3.5"></path>
    </svg>`,
  disclosure: `
    <svg class="icon icon--disclosure" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="m4.5 6.5 3.5 3.5 3.5-3.5"></path>
    </svg>`,
  newer: `
    <svg class="icon icon--newer" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M13 8H3m3.5-3.5L3 8l3.5 3.5"></path>
    </svg>`,
  earlier: `
    <svg class="icon icon--earlier" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3 8h10m-3.5-3.5L13 8l-3.5 3.5"></path>
    </svg>`,
};

const mediaIcons = {
  play: `
    <svg class="media-play-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="m4.25 2.75 8.5 5.25-8.5 5.25Z"></path>
    </svg>`,
  toggle: `
    <svg class="media-toggle-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path class="media-toggle-icon__play" d="m4.25 2.75 8.5 5.25-8.5 5.25Z"></path>
      <path class="media-toggle-icon__pause" d="M4.5 3h2.25v10H4.5zM9.25 3h2.25v10H9.25z"></path>
    </svg>`,
};

function formatProjectNumber(value, lang) {
  if (value < 10000) return lang === "ru" ? String(value).replace(".", ",") : String(value);
  return new Intl.NumberFormat(lang === "ru" ? "ru-RU" : "en-US").format(value);
}

function formatCalendarDate(dateValue, lang) {
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-US", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${dateValue}T00:00:00Z`));
}

function formatCalendarRange(segment, lang) {
  if (segment.startDate === segment.endDate) {
    return formatCalendarDate(segment.startDate, lang);
  }
  const startDate = new Date(`${segment.startDate}T00:00:00Z`);
  const endDate = new Date(`${segment.endDate}T00:00:00Z`);
  const startDay = Number(segment.startDate.slice(-2));
  const endDay = Number(segment.endDate.slice(-2));

  if (startDate.getUTCMonth() === endDate.getUTCMonth()) {
    const month = new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-US", {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    })
      .formatToParts(endDate)
      .find((part) => part.type === "month")?.value;
    return lang === "ru"
      ? `${startDay}–${endDay} ${month}`
      : `${month} ${startDay}–${endDay}`;
  }

  return `${formatCalendarDate(segment.startDate, lang)}–${formatCalendarDate(segment.endDate, lang)}`;
}

function renderCalendarSegments(plan, l, raceDays, firstRowShowsTotal) {
  let cumulativeDistance = 0;
  const missedStarts = raceDays.length ? missedStartPeriods : [];

  return plan.segments
    .map((segment, index) => {
      cumulativeDistance += segment.totalDistanceKm;
      const base = segment.kind === "base";
      const recordedDays = raceDays.filter(day => day.result && day.date >= segment.startDate && day.date <= segment.endDate);
      const completed = !base && recordedDays.find(day => day.date === segment.endDate)?.result;
      const hasDailyResults = base && recordedDays.length > 0;
      const value = formatProjectNumber(completed?.distanceKm ?? (base ? segment.dailyDistanceKm : segment.totalDistanceKm), l.lang);
      const cumulative = formatProjectNumber(cumulativeDistance, l.lang);
      const label = segment.kind === "special" ? l.distance.specialLabel : l.distance.baseLabel;
      const continuous = segment.kind === "special" && segment.calendarDays > 1;
      const calendarDate = formatCalendarRange(segment, l.lang);
      const endDate = formatCalendarDate(segment.endDate, l.lang);
      const missedStartNotes = missedStarts
        .filter(period => period.startDate >= segment.startDate && period.endDate <= segment.endDate)
        .map(period => `<p class="calendar-program__missed-start"><s>${formatCalendarRange(period, l.lang)}</s> <span>${l.distance.missedStartLabel}</span></p>`)
        .join("");
      const daily = base ? ` ${l.distance.dailyLabel}` : "";
      const unit = `<span class="calendar-program__unit-measure"> ${l.distance.totalUnit}</span>`;
      const completion = completed ? ` <span class="calendar-program__ridden">${l.distance.riddenLabel}</span>` : "";
      const distance = `<p class="calendar-program__distance"${completed && firstRowShowsTotal ? ' id="distance-history"' : ""}>
        <strong${segment.kind === "special" && !raceDays.length ? " data-optical-start" : ""}>${value}</strong><span>${unit}${daily}</span>${completion}
      </p>`;
      const dailyResults = hasDailyResults ? `<ul class="calendar-program__day-results" role="list">${recordedDays.map(day => `
        <li><span class="calendar-program__distance"><strong>${formatProjectNumber(day.result.distanceKm, l.lang)}</strong><span>${unit}</span></span>
        <span class="calendar-program__ridden">${l.distance.riddenLabel} <time datetime="${day.date}">${formatCalendarDate(day.date, l.lang)}</time></span></li>`).join("")}</ul>` : "";
      const dailyPlan = hasDailyResults ? `<p class="calendar-program__daily-plan">${l.distance.plannedLabel} ${value}${unit}${daily}</p>` : distance;

      return `
        <article
          class="calendar-program__row calendar-program__row--${segment.kind}"
          id="calendar-segment-${String(index + 1).padStart(2, "0")}"
          data-calendar-kind="${segment.kind}"
          data-calendar-start="${segment.startDate}"
          data-calendar-end="${segment.endDate}"
        >
          <div class="calendar-program__event">
            <div class="calendar-program__when">
              <time class="calendar-program__date" datetime="${segment.startDate}">${calendarDate}</time>
              <span class="calendar-program__today" data-calendar-today hidden>${l.distance.todayLabel}</span>
            </div>
            <p class="calendar-program__name${segment.kind === "base" || continuous ? " sr-only" : ""}">${label}</p>
            ${continuous ? `<p class="calendar-program__note">${l.distance.continuousLabel}</p>` : ""}
            ${missedStartNotes}
          </div>
          <div class="calendar-program__reading">${dailyResults}${dailyPlan}</div>
          <p class="calendar-program__cumulative" data-plan-cumulative="${cumulativeDistance}">
            <strong><span>${cumulative}</span><span class="calendar-program__total-unit">\u00a0${l.distance.totalUnit}</span></strong>
            <span class="calendar-program__cumulative-caption${segment.calendarDays === 1 ? " calendar-program__cumulative-caption--single" : ""}"><span class="calendar-program__cumulative-label">${l.distance.plannedLabel}</span> ${l.distance.plannedEndLabel} <time datetime="${segment.endDate}">${endDate}</time></span>
          </p>
        </article>`;
    })
    .join("");
}

function renderSpecialSequence(plan, l) {
  const stages = plan.segments.filter((segment) => segment.kind === "special");

  return stages
    .map(
      (stage, index) => `
        <li class="calendar-poster__row${index === stages.length - 1 ? ' calendar-poster__row--final' : ''}" style="--poster-scale:${5 + index * 2.25};--poster-cap:${5 + index * 2}rem">
          <a class="calendar-poster__date" href="#calendar-segment-${String(plan.segments.indexOf(stage) + 1).padStart(2, '0')}" aria-label="${escapeAttribute(`${formatCalendarRange(stage, l.lang)}. ${l.distance.openStageLabel}: ${stage.totalDistanceKm} ${l.distance.totalUnit}`)}"><time datetime="${stage.startDate}">${formatCalendarRange(stage, l.lang)}</time></a>
          <p class="calendar-poster__value"><strong data-optical-start>${formatProjectNumber(stage.totalDistanceKm, l.lang)}</strong><span> ${l.distance.totalUnit}</span></p>
        </li>`,
    )
    .join("");
}

function renderMetrics(items, className, separateUnit = false) {
  return items
    .map(
      ([value, label]) => {
        const glyphCount = Array.from(value.replaceAll(/\s/g, "")).length;
        const density = glyphCount <= 3 ? "short" : glyphCount <= 5 ? "medium" : "long";
        const diaryMetric = separateUnit || className === "diary__fact";
        const unitValue = diaryMetric && value.match(/^(≈)?([+−]?[\d.,\u00a0\u202f]+)\s+([^\d]+)$/u);
        const duration = diaryMetric && value.match(/^(\d+)\s+(ч|h)\s+(\d+)\s+(мин|min)$/u);
        let visibleValue = value;
        if (unitValue) {
          const [, approximate, number, unit] = unitValue;
          visibleValue = `${approximate ? '<small class="diary__metric-prefix">≈ </small>' : ''}<span class="diary__metric-atom" data-optical-start>${number}<small class="diary__metric-unit">${unit === "%" ? "" : " "}${unit}</small></span>`;
        }
        if (duration) {
          const [, hours, hourUnit, minutes, minuteUnit] = duration;
          visibleValue = `<span class="diary__metric-atom" data-optical-start>${hours}<small class="diary__metric-unit"> ${hourUnit}</small></span> <span class="diary__metric-atom" data-optical-start>${minutes}<small class="diary__metric-unit"> ${minuteUnit}</small></span>`;
        }

        return `
        <div class="${className}" data-metric-density="${density}">
          <strong${unitValue || duration ? ` class="diary__metric-value${duration ? " diary__metric-value--duration" : ""}"` : ' data-optical-start'}>${visibleValue}</strong>
          <span>${label}</span>
        </div>`;
      },
    )
    .join("");
}

function renderDiaryText(text, className, layout) {
  return text
    .replace(/<\/?(?:strong|b)\b[^>]*>/giu, "")
    .split(/\n{2,}/u)
    .map((group) => group.trim())
    .filter(Boolean)
    .map((group) => {
      const lines = group.split("\n").map((line) => line.trim());
      if (layout === "activity-report" && /^\p{Extended_Pictographic}/u.test(lines[0])) {
        const title = lines[0].replace(/^[^\p{L}\p{N}]+/u, "");
        return `<h4 class="diary__subheading" data-author-copy>${title}</h4>${renderDiaryText(lines.slice(1).join("\n"), className, layout)}`;
      }
      const listStart = lines.findIndex((line) => line.startsWith("• "));

      if (listStart === -1) {
        return `<p class="${className}" data-author-copy>${lines.join("<br>")}</p>`;
      }

      const introduction = lines.slice(0, listStart).join("<br>");
      const items = lines.slice(listStart).map((line) => line.replace(/^•\s+/u, ""));
      const distances = layout === "activity-report"
        ? items.map((item) => item.match(/^(\d+)\s+(км|km)$/u))
        : [];
      if (distances.length && distances.every(Boolean)) {
        return `${introduction ? renderDiaryText(introduction, className, layout) : ""}<div class="diary__facts diary__facts--rides">${renderMetrics(distances.map((match) => [match[1], match[2]]), "diary__fact")}</div>`;
      }

      return `
        <div class="${className} ${className}--list">
          ${introduction ? `<p data-author-copy>${introduction}</p>` : ""}
          <ul class="diary-copy-list">
            ${items.map((item) => `<li data-author-copy>${item}</li>`).join("")}
          </ul>
        </div>`;
    })
    .join("");
}

function renderDiaryNote(entry) {
  if (!entry.notePresentation) return renderDiaryText(entry.note, "diary__note", entry.noteLayout);
  return entry.notePresentation.map((block) => {
    if (block.kind === "heading") {
      return `<h4 class="diary__subheading${block.afterIntro ? " diary__subheading--after-intro" : ""}" data-author-copy>${block.text}</h4>`;
    }
    if (block.kind === "metrics") {
      return `<div class="diary__facts diary__facts--rides diary__facts--report">${renderMetrics(block.facts.map((fact) => [fact.value, fact.label]), "diary__fact", true)}</div>`;
    }
    return renderDiaryText(block.text, "diary__note");
  }).join("");
}

function renderDisclosureCommand(label, { meta, labelAttributes = "", metaAttributes = "" } = {}) {
  return `<summary class="disclosure-command">
    <span${labelAttributes}>${label}</span>
    ${meta === undefined ? "" : `<small${metaAttributes}>${meta}</small>`}
    ${icons.disclosure}
  </summary>`;
}

function renderExternalLinkLabel(label) {
  const tail = label.match(/\S+$/u)?.[0] || label;
  const lead = label.slice(0, label.length - tail.length);
  return `<span><span class="text-link__label">${lead}</span><span class="text-link__tail"><span class="text-link__label">${tail}</span>${icons.external}</span></span>`;
}

function renderDiaryLinks(entries, l) {
  return entries
    .map((entry) => {
      const title = entry.tabLabel.replaceAll("\n", " ");
      const preview = entry.media.find((media) => media.kind === "image") || entry.media[entry.featuredMedia];
      const previewSrc = preview.kind === "image" ? preview.src : preview.poster || entry.image;
      return `
        <a
          class="diary-archive__link"
          href="#diary-entry-${entry.date}"
          data-diary-story-link
          data-analytics-goal="diary_explore"
        >
          <span class="diary-archive__preview" aria-hidden="true"${entry.archiveImagePosition ? ` style="--diary-preview-position:${entry.archiveImagePosition}"` : ""}>
            <img src="${l.assetBase}assets/${previewSrc}" alt="" width="${preview.width}" height="${preview.height}" loading="lazy" decoding="async">
          </span>
          <time datetime="${entry.date}">${entry.dateLabel}</time>
          <strong class="diary-archive__name">${title}</strong>
          ${icons.up}
        </a>`;
    })
    .join("");
}

function renderDiaryIndex(l) {
  return `<details class="diary-index" id="diary-index">
    ${renderDisclosureCommand(l.diary.indexLabel, { meta: l.diary.rangeCount })}
    <ol class="diary-index__list">
      ${l.diary.entries.map(entry => `<li>
        <a class="diary-index__link" href="#diary-entry-${entry.date}" data-diary-index-link data-analytics-goal="diary_explore">
          <time datetime="${entry.date}">${entry.fullDateLabel}</time>
          <span class="diary-index__entry"><span>${escapeAttribute(entry.tabLabel.replaceAll("\n", " "))}</span></span>
          <small class="diary-index__current" data-diary-index-current hidden>${l.diary.indexCurrentLabel}</small>
          ${icons.up}
        </a>
      </li>`).join("")}
    </ol>
  </details>`;
}

function renderDiaryGallery(entry, entryIndex, l) {
  const galleryLabel = l.diary.mediaGalleryLabel;
  const hasMultipleMedia = entry.media.length > 1;
  const activeMediaIndex = entry.featuredMedia;
  const activeMedia = entry.media[activeMediaIndex];
  const mediaPanels = entry.media
    .map((media, mediaIndex) => {
      const isActive = mediaIndex === activeMediaIndex;
      const panelId = `diary-media-${entry.date}-${mediaIndex + 1}`;
      const tabId = `diary-media-tab-${entry.date}-${mediaIndex + 1}`;
      const relationship = hasMultipleMedia
        ? `role="tabpanel" aria-labelledby="${tabId}"`
        : "";

      return `
        <div
          class="diary-media__panel diary-media__panel--${media.kind}"
          id="${panelId}"
          ${relationship}
          ${isActive ? "" : "hidden"}
          data-diary-media-panel
        >
          ${
            media.kind === "image"
              ? `<img
                  src="${l.assetBase}assets/${media.src}"
                  alt="${escapeAttribute(media.alt)}"
                  width="${media.width}"
                  height="${media.height}"
                  ${
                    media.fit || media.position
                      ? `style="--diary-image-fit:${media.fit || "contain"};--diary-image-position:${media.position || "50% 50%"}"`
                      : ""
                  }
                  loading="${entryIndex === 0 && isActive ? "eager" : "lazy"}"
                  decoding="async"
                  data-diary-image
                >`
              : `<video
                  src="${l.assetBase}assets/${media.src}"
                  poster="${l.assetBase}assets/${media.poster}"
                  width="${media.width}"
                  height="${media.height}"
                  preload="none"
                  controls
                  playsinline
                  aria-label="${escapeAttribute(media.alt)}"
                  data-diary-video
                ></video>
                <button
                  class="diary__play"
                  type="button"
                  aria-label="${escapeAttribute(media.playLabel)}"
                  data-diary-video-play
                >
                  <span class="diary__play-label">${entry.videoPlayCta}</span>
                  <span class="diary__play-meta">
                    <time datetime="${media.durationIso}">${media.duration}</time>
                    ${mediaIcons.play}
                  </span>
                </button>`
          }
        </div>`;
    })
    .join("");

  const mediaNavigation = hasMultipleMedia
    ? `
      <div class="diary-media__navigation">
        <div class="diary-media__status">
          <span class="diary-media__position" aria-hidden="true">
            <strong data-diary-media-position-current>${String(
              activeMediaIndex + 1,
            ).padStart(2, "0")}</strong>
            <span>/</span>
            <span>${String(entry.media.length).padStart(2, "0")}</span>
            <span class="diary-media__kind" data-diary-media-kind>${activeMedia.statusLabel}</span>
          </span>
          <span
            class="sr-only"
            aria-live="polite"
            data-diary-media-position
            data-diary-media-position-template="${escapeAttribute(
              l.diary.mediaPositionTemplate,
            )}"
          >${l.diary.mediaPositionTemplate
            .replace("{current}", String(activeMediaIndex + 1))
            .replace("{total}", String(entry.media.length))
            .replace("{label}", activeMedia.statusLabel)}</span>
          <div class="diary-media__controls" role="group" aria-label="${escapeAttribute(
            galleryLabel,
          )}">
            <button
              type="button"
              aria-label="${escapeAttribute(l.diary.mediaPreviousLabel)}"
              data-diary-media-previous
              ${activeMediaIndex === 0 ? "disabled" : ""}
            >${icons.newer}</button>
            <button
              type="button"
              aria-label="${escapeAttribute(l.diary.mediaNextLabel)}"
              data-diary-media-next
              ${activeMediaIndex === entry.media.length - 1 ? "disabled" : ""}
            >${icons.earlier}</button>
          </div>
        </div>
        <div
          class="diary-media__rail"
          role="tablist"
          aria-label="${escapeAttribute(galleryLabel)}"
          data-diary-media-tabs
        >
          ${entry.media
            .map((media, mediaIndex) => {
              const isActive = mediaIndex === activeMediaIndex;
              const thumbnail = media.poster || media.src;

              return `
                <button
                  class="diary-media__tab diary-media__tab--${media.kind}"
                  id="diary-media-tab-${entry.date}-${mediaIndex + 1}"
                  type="button"
                  role="tab"
                  aria-controls="diary-media-${entry.date}-${mediaIndex + 1}"
                  aria-selected="${isActive ? "true" : "false"}"
                  aria-label="${escapeAttribute(media.tabLabel)}"
                  data-diary-media-label="${escapeAttribute(media.statusLabel)}"
                  data-diary-media-tab
                  draggable="false"
                  tabindex="${isActive ? "0" : "-1"}"
                >
                  <img
                    src="${l.assetBase}assets/${thumbnail}"
                    alt=""
                    width="${media.width}"
                    height="${media.height}"
                    loading="lazy"
                    decoding="async"
                    draggable="false"
                  >
                  <span class="diary-media__tab-index" aria-hidden="true">${String(
                    mediaIndex + 1,
                  ).padStart(2, "0")}</span>
                  <span class="diary-media__tab-kind" aria-hidden="true">
                    ${
                      media.kind === "video"
                        ? `${mediaIcons.play}<time datetime="${media.durationIso}">${media.duration}</time>`
                        : media.kindLabel
                    }
                  </span>
                </button>`;
            })
            .join("")}
        </div>
      </div>`
    : "";

  return `
    <div
      class="diary__gallery${hasMultipleMedia ? " diary__gallery--multiple" : ""}"
      data-diary-gallery
    >
      <figure
        class="diary__media diary__media--${entry.mediaKind}"
        style="--diary-media-aspect:${entry.mediaAspect || activeMedia.aspect}"
        aria-label="${escapeAttribute(galleryLabel)}"
      >
        ${mediaPanels}
      </figure>
      ${mediaNavigation}
    </div>`;
}

function renderDiaryEntries(entries, l) {
  const titleDistance = new RegExp(
    `(?<![\\p{L}\\d])\\d(?:[\\d,.\\u202f\\u00a0 ]*\\d)?\\s+${l.distance.totalUnit}(?!\\p{L})`,
    "gu",
  );
  return entries
    .map((entry, index) => {
      const title = entry.title.replace(titleDistance, distance =>
        `<wbr><span class="diary-story__distance">${distance}</span>`);
      const facts = entry.facts.length ? `<div class="diary__facts${entry.facts.length === 3 || entry.factsPlacement === "after-note" ? " diary__facts--summary" : ""}">
        ${renderMetrics(entry.facts, "diary__fact")}
      </div>` : "";
      return `
        <article
          class="diary-story"
          id="diary-entry-${entry.date}"
          aria-labelledby="diary-entry-title-${entry.date}"
          tabindex="-1"
          data-diary-story-panel
        >
          <header class="diary-story__heading">
            <time class="diary-story__date" datetime="${entry.date}">${entry.fullDateLabel}</time>
            <h3 id="diary-entry-title-${entry.date}" data-author-copy>${title}</h3>
          </header>
          ${renderDiaryGallery(entry, index, l)}
          <div class="diary__copy">
            ${entry.lead ? renderDiaryText(entry.lead, "diary__lead") : ""}
            ${entry.factsPlacement !== "after-note" ? facts : ""}
            ${renderDiaryNote(entry)}
            ${entry.factsPlacement === "after-note" ? facts : ""}
            <a
              class="text-link text-link--dark diary__source"
              href="${entry.href}"
              data-analytics-goal="diary_open"
              target="_blank"
              rel="noopener noreferrer"
            >
              ${renderExternalLinkLabel(entry.cta)}
              <span class="sr-only">${entry.externalLabel}</span>
            </a>
          </div>
        </article>`;
    })
    .join("");
}

function renderPartnerFormats(partners) {
  return partners.formats
    .map(
      ([title, body], index) => `
        <li class="partner-format">
          <span>${String(index + 1).padStart(2, "0")}</span>
          <strong>${title}</strong>
          <p>${body}</p>
        </li>`,
    )
    .join("");
}

function renderProofSources(proof, kind = "sport") {
  return proof.sources
    .filter(source => (source.kind || "sport") === kind)
    .map(
      (source, index) => `
        <article class="proof-source">
          <span class="proof-source__index" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
          <h3>${source.title}</h3>
          <p>${source.body}</p>
          ${
            source.links.length
              ? `<div class="proof-source__links${source.contextLink || source.stackLinks ? " proof-source__links--records" : ""}">
                  <span>${source.linkLabel || proof.sourceLabel}</span>
                  <div>
                    ${source.links
                      .map(
                        ([label, href]) =>
                          `<a href="${href}" target="_blank" rel="noopener noreferrer"><span>${label}</span>${icons.external}</a>`,
                      )
                      .join("")}
                  </div>
                  ${source.contextLink ? `<a class="proof-source__context" href="${source.contextLink[1]}" target="_blank" rel="noopener noreferrer"><span>${source.contextLink[0]}</span>${icons.external}</a>` : ""}
                </div>`
              : ""
          }
        </article>`,
    )
    .join("");
}

function renderProjectPhases(diary) {
  return diary.phases
    .map(
      ([phase, title, body]) => `
        <li data-project-phase-item="${phase}">
          <span>${title}</span>
          <p>${body}</p>
        </li>`,
    )
    .join("");
}

function renderAdventures(items, l) {
  return items
    .map(
      (item) => `
        <a class="adventure-card" href="${item.href}" target="_blank" rel="noopener noreferrer">
          <div class="adventure-card__media">
            <img src="${l.assetBase}assets/${item.image}" alt="" loading="lazy" width="1280" height="720">
          </div>
          <div class="adventure-card__copy">
            <div>
              <h3>${item.title}</h3>
              <p>${item.meta}</p>
            </div>
            <span class="adventure-card__action">${renderExternalLinkLabel(l.adventures.watch)}</span>
          </div>
        </a>`,
    )
    .join("");
}

function renderInterviews(items, l, startIndex = 0) {
  return items
    .map(
      (item, index) => {
        const itemIndex = startIndex + index;

        return `
        <a
          class="interview-card${itemIndex === 0 ? " interview-card--featured" : " interview-card--index"}"
          href="${item.href}"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="${l.interviews.watch}: ${item.title}"
        >
          <div class="interview-card__media">
            <img
              src="${l.assetBase}assets/${item.image}"
              alt=""
              loading="lazy"
              width="960"
              height="540"
            >
          </div>
          <div class="interview-card__copy">
            <p class="interview-card__meta">
              <span>${String(itemIndex + 1).padStart(2, "0")}</span>
              ${item.source}
            </p>
            <h3>${item.title}</h3>
            <span class="interview-card__action">${renderExternalLinkLabel(l.interviews.watch)}</span>
          </div>
        </a>`;
      },
    )
    .join("");
}

function renderStory(items, l) {
  return items
    .map(
      (item) => `
        <figure
          class="story-frame${item.video ? " story-frame--motion" : ""}${item.caption === "Движение" || item.caption === "Motion" ? " story-frame--movement" : ""}"
          ${item.video ? "data-story-video-frame" : ""}
        >
          <div class="story-frame__media">
            ${
              item.video
                ? `<video
                    data-story-video
                    muted
                    loop
                    playsinline
                    preload="none"
                    poster="${l.assetBase}assets/${item.image}"
                    aria-hidden="true"
                  >
                    <source src="${l.assetBase}assets/${item.video}?v=${editorialVideoVersion}" type="video/mp4">
                  </video>
                  <button
                    class="story-frame__video-toggle"
                    type="button"
                    data-story-video-toggle
                    data-play-label="${l.story.videoPlay}"
                    data-pause-label="${l.story.videoPause}"
                    aria-label="${l.story.videoPlay}"
                    aria-pressed="false"
                  >
                    ${mediaIcons.toggle}
                    <span class="sr-only" data-story-video-toggle-label>${l.story.videoPlay}</span>
                  </button>`
                : `<img
                    src="${l.assetBase}assets/${item.image}"
                    alt="${item.alt}"
                    width="${item.width}"
                    height="${item.height}"
                    loading="lazy"
                  >`
            }
          </div>
          <figcaption>
            <strong>${item.caption}</strong>
            ${
              item.date
                ? `<time datetime="${item.date}">${item.dateLabel}</time>`
                : ""
            }
          </figcaption>
        </figure>`,
    )
    .join("");
}

function renderHeroLine([value, unit]) {
  return `<span data-optical-start>${value}<wbr> ${unit}</span>`;
}

function renderHeroPeaks(plan, l, raceDays = []) {
  const openingStage = raceDays.at(-1)?.stage;
  const stages = plan.segments.filter((segment) => segment.kind === "special");
  const values = stages.map((stage) => stage.totalDistanceKm);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const baseline = 88;
  const routeFloor = 82;
  const firstX = 54;
  const lastX = 538;
  const dayX = (day) => firstX + ((day - 1) / 28.5) * (lastX - firstX);
  const peakPoints = stages.map((stage) => {
    const startDay = Number(stage.startDate.slice(-2));
    const endDay = Number(stage.endDate.slice(-2));
    const calendarPoint = (startDay + endDay) / 2;
    const progress = (stage.totalDistanceKm - minValue) / (maxValue - minValue);

    return {
      date: stage.startDate,
      value: stage.totalDistanceKm,
      x: dayX(calendarPoint),
      y: 59 - progress * 43,
    };
  });
  const terrainPatterns = [
    [[0.13, -7], [0.28, -2], [0.43, -10], [0.58, -5], [0.72, -13], [0.86, 13]],
    [[0.12, -4], [0.25, -11], [0.39, -6], [0.53, -2], [0.67, -9], [0.83, 17]],
    [[0.1, -8], [0.23, -3], [0.37, -12], [0.5, -7], [0.64, -2], [0.79, 19]],
    [[0.11, -5], [0.24, -13], [0.38, -7], [0.52, -3], [0.66, -10], [0.82, 16]],
  ];
  const routePoints = [[0, routeFloor], [18, routeFloor - 6], peakPoints[0]];

  for (let index = 0; index < peakPoints.length - 1; index += 1) {
    const current = peakPoints[index];
    const next = peakPoints[index + 1];
    const gap = next.x - current.x;

    for (const [position, offset] of terrainPatterns[index]) {
      const isApproach = position > 0.75;
      routePoints.push({
        x: current.x + gap * position,
        y: isApproach
          ? Math.min(routeFloor, next.y + offset)
          : Math.min(routeFloor, routeFloor + offset),
      });
    }
    routePoints.push(next);
  }

  routePoints.push({ x: 582, y: 20 }, { x: 600, y: 23 });
  const routePath = routePoints
    .map((point, index) => {
      const x = Array.isArray(point) ? point[0] : point.x;
      const y = Array.isArray(point) ? point[1] : point.y;
      return `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
  const areaPath = `${routePath} L600 ${baseline} L0 ${baseline} Z`;
  let cumulative = 0;
  const checkpoints = [{ distance: 0, x: 0 }];
  for (const segment of plan.segments) {
    cumulative += segment.totalDistanceKm;
    if (segment.kind === 'special') checkpoints.push({ distance: cumulative, x: peakPoints.find(point => point.date === segment.startDate).x });
  }
  const confirmed = projectStatus.distanceKm || 0;
  const next = checkpoints.findIndex(point => point.distance >= confirmed);
  const before = checkpoints[Math.max(0, next - 1)];
  const after = checkpoints[Math.max(0, next)];
  const confirmedX = confirmed >= plan.targetDistanceKm ? 600 : before.x + (after.x - before.x) * (confirmed - before.distance) / Math.max(1, after.distance - before.distance);
  const confirmedLabel = projectStatus.verified ? `${l.lang === 'ru' ? 'Подтверждено' : 'Confirmed'}: ${formatProjectNumber(confirmed, l.lang)} ${l.lang === 'ru' ? 'км' : 'km'}` : '';

  // Use the same calendar axis for the ride intervals and the five peak labels.
  const calendarSpan = ({ startDate, endDate }) => ({
    start: startDate === plan.period.startDate ? 0 : dayX(Number(startDate.slice(-2)) - 0.5),
    end: endDate === plan.period.finishDate ? 600 : dayX(Number(endDate.slice(-2)) + 0.5),
  });
  const riddenSpans = [];
  const unfinishedSpans = [];
  const progressNotes = [];
  for (const { date, stage, result, endedEarly } of raceDays) {
    const base = stage.kind === "base";
    if (!result || (!base && date !== stage.endDate && !endedEarly)) continue;

    const { start, end } = calendarSpan(base ? { startDate: date, endDate: date } : stage);
    const plannedKm = base ? stage.dailyDistanceKm : stage.totalDistanceKm;
    const share = endedEarly ? Math.min(1, result.distanceKm / plannedKm) : 1;
    const riddenEnd = share === 1 ? end : start + (end - start) * share;
    const previous = riddenSpans.at(-1);
    if (previous?.end === start) previous.end = riddenEnd;
    else riddenSpans.push({ start, end: riddenEnd });

    if (share < 1) {
      unfinishedSpans.push({ start: riddenEnd, end });
      const ridden = formatProjectNumber(result.distanceKm, l.lang);
      const planned = formatProjectNumber(plannedKm, l.lang);
      const markup = `<li class="start-hero__profile-partial" style="--ridden-share:${(share * 100).toFixed(2)}%">
        <span><time datetime="${date}">${formatCalendarDate(date, l.lang)}</time> — ${ridden} ${l.lang === "ru" ? "из" : "of"} ${planned} ${l.distance.totalUnit}</span>
      </li>`;
      progressNotes.push({ date, markup });
    }
  }
  const missedStarts = openingStage ? missedStartPeriods : [];
  const missedSpans = missedStarts.map(calendarSpan);
  for (const period of missedStarts) {
    const markup = `<li><span>${formatCalendarRange(period, l.lang)} — ${l.distance.missedStartLabel.toLocaleLowerCase(l.lang)}</span></li>`;
    progressNotes.push({ date: period.startDate, markup });
  }
  const keyMarkup = progressNotes.sort((left, right) => left.date.localeCompare(right.date))
    .map(note => note.markup).join("");

  const spanLayers = [
    ["confirmed", openingStage ? riddenSpans : (projectStatus.verified ? [{ start: 0, end: confirmedX }] : [])],
    ["unfinished", unfinishedSpans],
    ["missed", missedSpans],
  ].filter(([, spans]) => spans.length);

  const labelMarkup = peakPoints
    .map((peak, index) => {
      const stage = stages[index];
      const value = formatProjectNumber(peak.value, l.lang);
      const firstDay = Number(stage.startDate.slice(-2));
      const lastDay = Number(stage.endDate.slice(-2));
      const dayLabel = firstDay === lastDay ? firstDay : `${firstDay}–${lastDay}`;
      const row = `calendar-segment-${String(plan.segments.indexOf(stage) + 1).padStart(2, "0")}`;
      const name = `${formatCalendarRange(stage, l.lang)} · ${value} ${l.distance.totalUnit}`;
      return `
        <li data-date="${peak.date}" style="--peak-x:${((peak.x / 600) * 100).toFixed(3)}%;--peak-y:${((peak.y / 88) * 100).toFixed(3)}%;--peak-order:${index}">
          ${openingStage
            ? `<a href="#${row}" aria-label="${escapeAttribute(name)}"${stage === openingStage ? ' aria-current="step"' : ""}><strong>${value}</strong><span>${dayLabel}${stage === openingStage ? (l.lang === "ru" ? " · сегодня" : " · today") : ""}</span></a>`
            : `<strong>${value}</strong>`}
        </li>`;
    })
    .join("");

  const peaks = `
    <div class="hero-peaks${spanLayers.length ? ' has-confirmed-distance' : ''}"${openingStage ? "" : ` role="img" aria-label="${escapeAttribute(l.hero.peaksLabel + (confirmedLabel ? `. ${confirmedLabel}` : ''))}"`}>
      <svg viewBox="0 0 600 88" aria-hidden="true" focusable="false" preserveAspectRatio="none">
        <defs>
          ${spanLayers.map(([name, spans]) => `<clipPath id="hero-peaks-${name}">${spans.map(({ start, end }) => `<rect x="${start}" width="${end - start}" height="${baseline}"></rect>`).join("")}</clipPath>`).join("")}
          <linearGradient id="hero-peaks-fade" x1="0" y1="0" x2="0" y2="${baseline}" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-opacity="1"></stop>
            <stop offset="1" stop-opacity="0"></stop>
          </linearGradient>
        </defs>
        <path class="hero-peaks__area" d="${areaPath}" fill="url(#hero-peaks-fade)"></path>
        <path class="hero-peaks__route" d="${routePath}" pathLength="1"></path>
        ${spanLayers.map(([name]) => `<path class="hero-peaks__progress hero-peaks__${name}" d="${routePath}" clip-path="url(#hero-peaks-${name})"></path>`).join("")}
      </svg>
      <ol class="hero-peaks__labels"${openingStage ? "" : ' aria-hidden="true"'}>${labelMarkup}</ol>
    </div>`;

  return openingStage ? `<nav class="hero__foot start-hero__profile" aria-label="${l.hero.stagePeaks}">
    <div class="start-hero__profile-caption">
      <p>${l.hero.stagePeaks}</p>
      ${keyMarkup ? `<ul class="start-hero__profile-key" role="list">${keyMarkup}</ul>` : ""}
    </div>
    ${peaks}
  </nav>` : `<div class="hero__foot">
    <span>${l.hero.footLabel}</span>
    ${peaks}
  </div>`;
}

const shortWords = {
  ru: /(?<![\p{L}\p{N}])(а|без|в|во|для|до|за|и|из|к|ко|на|над|не|о|об|от|по|под|при|с|со|у)\s+(?=[\p{L}\p{N}«@])/giu,
  en: /\b(a|an|and|at|by|for|in|of|on|or|the|to)\s+(?=[A-Za-z0-9“@])/giu,
};

const units = {
  ru: /(бассейнов|годах|года|году|год|день|дня|дней|января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря|категориях|километров|километра|километре|километр|км|кругов|лет|марафона|метров|месяцев|месяца|месяц|минуты|минут|минута|мин|млн|м|отрезкам|отрезков|переправы|правила|правил|правило|просмотров|секунды|секунд|секунда|СМИ|человек|часа|часов|час|ч|этапов|этапа|этап|Вт|г)/giu,
  en: /(categories|crossings|days?|hours?|kilometres?|km|laps|lengths|marathons|metres?|minutes?|months?|outlets|seconds?|segments?|splits?|stages?|views|years?|hr|W|g)/giu,
};

function typographText(value, lang, authorCopy = false) {
  let text = value.replace(/\.{3}/g, "…");
  if (authorCopy) {
    // Keep the author's wording and paragraph structure; punctuation glyphs,
    // spacing and number grouping follow the site's editorial typography.
    text = text.replace(/\s+[-–]\s+/gu, "\u00a0— ");
    if (lang === "ru") {
      text = text.replace(/“/gu, "«").replace(/”/gu, "»")
        .replace(/"([^"\n]+)"/gu, "«$1»");
    }
    text = text.replace(/(?<![\p{L}\p{N}])\d{5,}(?![\p{L}\p{N}])/gu,
      (number) => formatProjectNumber(Number(number), lang));
  }
  text = text
    .replace(/\s+—\s+/g, "\u00A0— ")
    .replace(/(\d) (?=\d{3}(?:\D|$))/g, "$1\u202F");

  const unitPattern = new RegExp(
    `(\\d[\\d\\u202F]*(?:[,.]\\d+)?(?:\\+|×)?(?:–\\d+)?)\\s+${units[lang].source}(?!\\p{L})`,
    "giu",
  );
  text = text.replace(unitPattern, "$1\u00A0$2");
  text = text.replace(/(\d)\s+(?=(?:базовых|специальных|base|special)(?!\p{L}))/gu, "$1\u00A0");

  if (lang === "ru") {
    text = text
      .replace(/(\d+-(?:й|я|е|м|го|му))\s+(?=\p{L})/gu, "$1\u00A0")
      .replace(/(?<!\p{L})(ИП|ИНН)\s+(?=[А-ЯA-Z0-9])/gu, "$1\u00A0")
      .replace(/(?<!\p{L})([А-ЯЁ])\.\s+([А-ЯЁ])\./gu, "$1.\u00A0$2.");
  } else {
    text = text.replace(
      /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})(?:,\s+(\d{4}))?/gu,
      (_, month, day, year) => `${month}\u00A0${day}${year ? `,\u00A0${year}` : ""}`,
    );
  }

  for (let pass = 0; pass < 3; pass += 1) {
    text = text.replace(shortWords[lang], "$1\u00A0");
  }

  return text;
}

function escapeAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function typographHtml(html, lang) {
  let authorCopy = false;
  const textNodes = html
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (!part.startsWith("<")) return typographText(part, lang, authorCopy);
      if (/^<(?:p|li|h3|h5)\b[^>]*\bdata-author-copy\b/.test(part)) authorCopy = true;
      if (/^<\/(?:p|li|h3|h5)>/.test(part)) authorCopy = false;
      return part;
    })
    .join("");

  // Inline emphasis must not break a semantic text connection. Block boundaries
  // and explicit line breaks remain untouched.
  const inlineTags = '(?:<\\/?(?:strong|em|b|i|a|span|time|small|mark)\\b[^>]*>)+';
  const shortWordEnd = shortWords[lang].source.split('\\s+')[0];
  const connected = textNodes
    .replace(new RegExp(`${shortWordEnd}([ \\t]+)(${inlineTags})(?=[\\p{L}\\p{N}«“@])`, 'giu'), '$1\u00A0$3')
    .replace(new RegExp(`${shortWordEnd}(${inlineTags})[ \\t]+(?=[\\p{L}\\p{N}«“@])`, 'giu'), '$1$2\u00A0')
    .replace(new RegExp(`(\\d)(${inlineTags})[ \\t]+${units[lang].source}(?!\\p{L})`, 'giu'), '$1$2\u00A0$3')
    .replace(new RegExp(`(\\d)[ \\t]+(${inlineTags})${units[lang].source}(?!\\p{L})`, 'giu'), '$1\u00A0$2$3');

  return connected
    .replace(
      /\b(alt|aria-label|content|data-before(?:-one|-few|-many)?|data-active|data-finished|data-latest-update|data-status-pending|data-live-discipline|data-live-note)="([^"]*)"/g,
      (attribute, name, value) => `${name}="${typographText(value, lang)}"`,
    )
    .replace(/[ \t]+$/gm, "");
}

function renderHeroMedia(l, { birthday = false, episode } = {}) {
  if (episode?.heroImage) {
    const { file, mobileFile, credit } = episode.heroImage;
    return `<figure class="hero__media">
        <picture>
          <source srcset="${l.assetBase}assets/${mobileFile}" media="(max-width: 640px)" width="864" height="1152">
          <img class="start-hero__still" src="${l.assetBase}assets/${file}" width="1920" height="1080" alt="" fetchpriority="high">
        </picture>
      </figure>
      <div class="hero__veil" aria-hidden="true"></div>
      ${credit ? `<p class="hero__media-controls hero__media-controls--credit">${credit[l.lang]}</p>` : ""}`;
  }
  const video = episode ? `${episode.heroAssets}/hero` : birthday ? "birthday-2026-film" : "hero-loop";
  const version = episode ? episode.heroVersion : birthday ? birthdayVideoVersion : heroVideoVersion;
  const poster = episode ? `${episode.heroAssets}/hero-poster.jpg?v=${version}`
    : birthday ? `birthday-2026-film.jpg?v=${version}` : "hero.jpg";
  return `<figure class="hero__media">
        <video
          data-hero-video
          muted
          loop
          playsinline
          preload="metadata"
          poster="${l.assetBase}assets/${poster}"
          ${episode?.mobilePoster ? `data-mobile-poster="${l.assetBase}assets/${episode.heroAssets}/${episode.mobilePoster}?v=${version}"` : ""}
          data-birthday-poster="${l.assetBase}assets/birthday-2026-film.jpg?v=${birthdayVideoVersion}"
          aria-hidden="true"
        >
          <source src="${l.assetBase}assets/${video}-mobile.mp4?v=${version}" data-birthday-src="${l.assetBase}assets/birthday-2026-film-mobile.mp4?v=${birthdayVideoVersion}" type="video/mp4" media="(max-width: 640px)">
          <source src="${l.assetBase}assets/${video}.mp4?v=${version}" data-birthday-src="${l.assetBase}assets/birthday-2026-film.mp4?v=${birthdayVideoVersion}" type="video/mp4">
        </video>
      </figure>
      <div class="hero__veil" aria-hidden="true"></div>
      <div class="hero__media-controls">
        <button
          class="hero__media-toggle"
          type="button"
          data-video-toggle ${birthday ? "hidden" : ""}
          data-play-label="${l.hero.videoPlay}"
          data-pause-label="${l.hero.videoPause}"
          aria-label="${l.hero.videoPlay}"
          aria-pressed="false"
        >
          ${mediaIcons.toggle}
          <span class="sr-only" data-video-toggle-label>${l.hero.videoPlay}</span>
        </button>
      </div>`;
}

const savedStageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../public-previews/december/december-1-saved");
const savedFirstStage = Object.fromEntries(await Promise.all(
  Object.keys(locales).map(async (lang) => {
    const file = lang === "en" ? "en/december-1.html" : "december-1.html";
    const saved = await readFile(resolve(savedStageRoot, file), "utf8");
    const start = saved.indexOf('<div class="start-hero__layout">');
    const end = saved.indexOf('<div\n          class="event-status"', start);
    const storyStart = saved.indexOf('<div class="stage-story" id="life-story-01">');
    const storyEnd = saved.indexOf('</div></div></div></section>', storyStart);
    if ([start, end, storyStart, storyEnd].some(position => position < 0)) {
      throw new Error(`Missing saved first-stage content for ${lang}.`);
    }
    return [lang, {
      opening: saved.slice(start, end),
      storyTitle: saved.slice(storyStart, storyEnd).match(/<h2 id="life-story-title">([^<]+)<\/h2>/u)?.[1],
      storyBody: saved.slice(storyStart, storyEnd).match(/<div class="stage-story__body">(.*)/su)?.[1]
        .replaceAll('<p>', '<p data-author-copy>'),
    }];
  }),
));

function renderStageHeroContent(l, stage, dateLabel, openingDay, storyAction) {
  const date = dateLabel.replace(/\s(?=\d{4}$)/u, " <wbr>");
  const days = projectPlan.segments.reduce((total, segment) => total + segment.calendarDays, 0);
  const identity = l.hero.projectIdentity(formatProjectNumber(projectPlan.targetDistanceKm, l.lang), days);
  const result = openingDay.result;
  const endedEarly = result && openingDay.endedEarly;
  const started = !result && openingDay.startLabel;
  const status = result ? " data-stage-complete" : started ? " data-stage-started" : "";
  const plannedDistance = stage.dailyDistanceKm ?? stage.totalDistanceKm;
  const distance = formatProjectNumber(result?.distanceKm ?? plannedDistance, l.lang);
  const goalLabel = openingDay.goalLabel?.[l.lang] ??
    (stage.kind === "base" ? l.hero.dailyPlanLabel : l.hero.stageGoalLabel);
  const resultLabel = endedEarly ? l.hero.distanceRiddenLabel : l.hero.stageCompleteLabel;
  const stageLabel = result ? resultLabel : started ? started[l.lang] : goalLabel;
  const measure = started ? "" : `<span class="start-hero__measure"><span data-optical-start data-optical-ink data-optical-leading="${distance[0]}">${distance}</span><span> ${l.distance.totalUnit}</span></span>`;
  const planNote = endedEarly ? `<span class="start-hero__target">${goalLabel} — ${formatProjectNumber(plannedDistance, l.lang)} ${l.distance.totalUnit}</span>` : "";
  const previousTitle = endedEarly && stage.kind === "base"
    ? `<p class="start-hero__previous-title" aria-hidden="true"><s>${l.distance.baseDayLabel}</s></p>` : "";
  const opening = openingDay.heroCopy?.[l.lang]?.opening ?? savedFirstStage[l.lang].opening.replace(
    /(<h1 id="hero-title" class="hero__title">)[\s\S]*?(<\/h1>)/u,
    (_, start, end) => start + openingDay.title[l.lang].split(" ")
      .map(word => `<span data-optical-start data-optical-ink>${word}</span>`).join(" ") + end,
  );
  return opening
    .replace('class="start-hero__layout"', 'class="hero__content start-hero__layout"')
    .replace(/(<p class="hero__kicker">[^]*?<\/p>)/u,
      `<div class="start-hero__meta">$1<p class="start-hero__identity">${identity}</p></div>`)
    .replace('<div class="start-hero__opening">', `<div class="start-hero__opening">${previousTitle}`)
    .replace('class="start-hero__today"', `class="start-hero__today"${status}`)
    .replace(/<time datetime="[^"]+">[^<]*<\/time>/u,
      `<time datetime="${openingDay.date}">${date}</time>`)
    .replace(/<p class="start-hero__plan">[^]*?<\/p>/u,
      `<p class="start-hero__plan"><span class="start-hero__planned">${stageLabel}</span>${measure}${planNote}</p>`)
    .replace(/href="#race-day-\d{2}">[^<]+/u, `href="${storyAction.href}" data-analytics-goal="diary_explore"><span class="start-hero__cta-label">${storyAction.label}</span>`)
    .replace(/<a class="stage-link" href="#distance"\s*>/u,
      '<a class="text-link stage-link" href="#distance" data-analytics-goal="project_explore">')
    .replace(' class="stage-link__label"', "")
    .replaceAll("stage-link__copy", "text-link__label")
    .replace("stage-link__tail", "text-link__tail");
}

function renderRideSpeed(speedKmh, lang) {
  return `<span class="ride-speed">${formatProjectNumber(speedKmh, lang)} ${lang === "ru" ? "км/ч" : "km/h"}</span>`;
}

function renderRideVoice(l, voice, assetFolder) {
  const ru = l.lang === "ru";
  const assetRoot = `${l.assetBase}assets/${assetFolder}/`;
  const cues = voice.paragraphs.flat().map(([start, end, russian, english]) => ({
    start, end, text: escapeAttribute(ru ? russian : english),
  }));
  return `<div class="ride-voice" data-ride-voice>
    <audio controls preload="none" aria-label="${ru ? "Запись Виктора" : "Victor’s recording"}">
      <source src="${assetRoot}${voice.file}" type="audio/mp4">
    </audio>
    <div class="ride-voice__player" data-voice-player hidden>
      <div class="diary-media__controls">
        <button type="button" data-voice-toggle data-playing="false" aria-label="${ru ? "Воспроизвести запись" : "Play recording"}"
          data-pause-label="${ru ? "Приостановить запись" : "Pause recording"}"><img class="ride-voice__portrait" src="${l.assetBase}assets/victor-voice.webp" width="224" height="224" alt="" decoding="async" loading="lazy">${mediaIcons.toggle}</button>
      </div>
      <input class="ride-voice__seek" type="range" min="0" max="${voice.duration}" value="0" step="any" data-voice-seek
        aria-label="${ru ? "Позиция в записи" : "Position in recording"}" data-time-of="${ru ? "из" : "of"}">
      <span class="ride-voice__time" aria-hidden="true"><span data-voice-time></span><span> / </span><span data-voice-duration></span></span>
    </div>
    <p class="ride-voice__feedback" role="status" data-voice-feedback hidden
      data-loading="${ru ? "Загружаем запись…" : "Loading recording…"}"
      data-error="${ru ? "Запись не загрузилась. Попробуйте включить её ещё раз." : "The recording could not load. Press play to try again."}"></p>
    <p class="ride-voice__captions" data-author-copy hidden>${cues.map(({start, end, text}, index) =>
      `<span data-cue-start="${start}" data-cue-end="${end}"${index === 0 ? " data-cue-active" : ""}>${text}</span>`).join("")}</p>
  </div>`;
}

function renderRideResults(l, day, result, ride, archived) {
  if (!result) return "";
  const { movingTime, averageSpeedKmh, weather } = ride;
  const ru = l.lang === "ru";
  const isStrava = /(^|\.)strava\.com$/u.test(new URL(result.source.url).hostname);
  const sourceLabel = isStrava ? (ru ? "Данные из Strava" : "Data from Strava") : result.source.label[l.lang];
  const measure = (value, unit) => Number.isFinite(value) ? `${formatProjectNumber(value, l.lang)} ${unit}` : undefined;
  const temperature = value => Number.isFinite(value) ? `${ru && value > 0 ? "+" : ""}${measure(value, "°C")}` : undefined;
  const conditions = [weather?.conditions?.[l.lang], temperature(weather?.temperatureC)].filter(Boolean).join(", ");
  const bpm = ru ? "уд/мин" : "bpm";
  const titleId = day === "01" ? "stage-episode-result-title" : `stage-episode-result-title-${day}`;
  const resultHeading = archived ? "h5" : "h3";
  const detailHeading = archived ? "h6" : "h4";
  const keyStats = [
    [`${formatProjectNumber(result.distanceKm, l.lang)} ${l.distance.totalUnit}`, ru ? "Дистанция" : "Distance"],
    [movingTime, ru ? "Время в движении" : "Moving time"],
    [measure(averageSpeedKmh, ru ? "км/ч" : "km/h"), ru ? "Средняя скорость" : "Average speed"],
  ].filter(([value]) => value);
  const detailGroups = [
    [ru ? "Заезд" : "Ride", [
      [ru ? "Полное время" : "Elapsed time", ride.elapsedTime],
      [ru ? "Набор высоты" : "Elevation gain", measure(ride.elevationGainM, ru ? "м" : "m")],
      [ru ? "Максимальная скорость" : "Max speed", ride.maxSpeedKmh == null ? undefined : renderRideSpeed(ride.maxSpeedKmh, l.lang)],
    ]],
    [ru ? "Нагрузка" : "Effort", [
      [ru ? "Пульс, средний / пик" : "Heart rate, avg / peak", ride.averageHeartRateBpm == null || ride.maxHeartRateBpm == null ? undefined : `${ride.averageHeartRateBpm} / ${measure(ride.maxHeartRateBpm, bpm)}`],
      [ru ? "Средняя мощность (оценка)" : "Estimated average power", measure(ride.estimatedAveragePowerW, ru ? "Вт" : "W")],
      [ru ? "Механическая работа" : "Energy output", measure(ride.workKj, ru ? "кДж" : "kJ")],
      [ru ? "Калории" : "Calories", measure(ride.calories, ru ? "ккал" : "kcal")],
      [ru ? "Относительное усилие" : "Relative effort", ride.relativeEffort],
    ]],
    [ru ? "Погода" : "Weather", [
      [ru ? "Влажность" : "Humidity", weather?.humidityPercent == null ? undefined : `${weather.humidityPercent}%`],
      [weather?.windDirection?.[l.lang] ?? (ru ? "Ветер" : "Wind"), weather?.windSpeedKmh == null ? undefined : renderRideSpeed(weather.windSpeedKmh, l.lang)],
      [ru ? "Ощущается как" : "Feels like", temperature(weather?.feelsLikeC)],
    ]],
    [ru ? "Снаряжение" : "Gear", [
      [ru ? "Велосипед" : "Bike", ride.bike],
      [ru ? "Велокомпьютер" : "Bike computer", ride.bikeComputer],
    ], "text"],
  ].map(([title, stats, format]) => [title, stats.filter(([, value]) => value != null), format]).filter(([, stats]) => stats.length);
  const details = detailGroups.length ? `<details class="stage-episode__details">
    ${renderDisclosureCommand(ru ? "Подробные показатели" : "Detailed ride stats")}
    <div class="stage-episode__detail-groups">
      ${detailGroups.map(([title, stats, format]) => `<section>
        <${detailHeading}>${title}</${detailHeading}>
        <dl${format === "text" ? ' data-values="text"' : ""}>${stats.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
      </section>`).join("")}
    </div>
  </details>` : "";
  return `<section class="stage-episode__references" aria-labelledby="${titleId}">
    <header class="stage-episode__result-heading">
      <${resultHeading} id="${titleId}">${ru ? "Итоги заезда" : "Ride results"}</${resultHeading}>
      <a class="text-link text-link--dark stage-episode__source" href="${escapeAttribute(result.source.url)}" target="_blank" rel="noopener noreferrer">${renderExternalLinkLabel(escapeAttribute(sourceLabel))}</a>
    </header>
    <div class="stage-episode__figures">${renderMetrics(keyStats, "diary__fact")}</div>
    ${conditions ? `<p class="stage-episode__conditions">${conditions}</p>` : ""}
    ${details}
  </section>`;
}

function confirmedRideResult(edition) {
  const ride = edition.ride;
  if (!ride) return null;
  const snapshot = projectHistory.entries.find(entry => entry.updatedAt === ride.snapshotAt);
  if (!snapshot) return null;
  if (!ride.previousSnapshotAt && edition.date === projectPlan.period.startDate) return snapshot;

  // Only subtract a confirmed total from before this ride. A later update
  // in the cumulative log can also describe progress during this ride.
  const previous = projectHistory.entries.find(entry => entry.updatedAt === ride.previousSnapshotAt);
  if (!previous) return null;
  if (Date.parse(previous.updatedAt) >= Date.parse(snapshot.updatedAt)) {
    throw new Error(`${edition.date}: expected an earlier confirmed snapshot for the ride distance.`);
  }
  return {
    source: snapshot.source,
    distanceKm: Number((snapshot.distanceKm - previous.distanceKm).toFixed(2)),
  };
}

const publishedRaceDays = await Promise.all(publishedEditions.map(async (edition, index) => {
  const { date, cover = {} } = edition;
  const stage = projectPlan.segments.find(segment => segment.startDate <= date && date <= segment.endDate);
  if (!stage || !/^\d{4}-\d{2}-\d{2}$/u.test(date) || (index > 0 && date <= publishedEditions[index - 1].date)) {
    throw new Error(`${date}: edition dates must be unique, in the project plan and in chronological order.`);
  }

  const day = date.slice(-2);
  const heroAssets = `december-day-${day}`;
  const titleKey = stage.kind === "base" ? "baseDayLabel" : "specialLabel";
  const heroImage = cover.image ? {
    file: `${heroAssets}/${cover.image}`,
    mobileFile: `${heroAssets}/${cover.mobileImage ?? cover.image}`,
  } : undefined;
  return {
    ...edition,
    day,
    stage,
    title: edition.title ?? { ru: locales.ru.distance[titleKey], en: locales.en.distance[titleKey] },
    result: confirmedRideResult(edition),
    heroAssets,
    heroImage,
    heroVersion: heroImage ? undefined : await raceHeroVersion(heroAssets, cover.mobilePoster),
    heroScrim: cover.scrim,
    mobilePoster: cover.mobilePoster,
    heroCopy: edition.savedFirstStage ? savedFirstStage : undefined,
  };
}));

function raceDayId(episode) {
  return `race-day-${episode.day}`;
}

function renderPastDays(days, l) {
  const recentFirst = [...days].reverse();
  const dates = recentFirst.map(episode => {
    const date = formatCalendarDate(episode.date, l.lang);
    const special = episode.stage.kind === "special";
    const name = special ? `${date}, ${episode.title[l.lang]}` : date;
    return `<li><a href="#${raceDayId(episode)}" aria-label="${escapeAttribute(name)}">
      <time datetime="${episode.date}">${Number(episode.day)}</time>
      ${special ? `<span>${l.distance.archiveSpecial}</span>` : ""}
    </a></li>`;
  }).join("");
  return `<div class="calendar-past-days" id="december-archive" role="group" aria-labelledby="december-archive-title">
    <header class="calendar-past-days__heading">
      <h3 id="december-archive-title">${l.distance.pastDays}</h3>
      <time class="calendar-past-days__month" datetime="${projectPlan.period.startDate.slice(0, 7)}">${l.distance.eyebrow}</time>
    </header>
    <nav class="calendar-past-days__index" aria-labelledby="december-archive-title" hidden>
      <ol class="calendar-past-days__dates" role="list">${dates}</ol>
    </nav>
    <ol class="calendar-past-days__entries" role="list">
      ${recentFirst.map(episode => {
        const label = `<time datetime="${episode.date}">${formatCalendarDate(episode.date, l.lang)}</time> · ${episode.title[l.lang]}`;
        return `<li><details data-linked-disclosure data-archive-day="${raceDayId(episode)}">
          ${renderDisclosureCommand(label)}
          ${renderRaceDay(l, episode, true)}
          <a class="calendar-past-days__return text-link text-link--dark" href="#december-archive"><span class="text-link__tail"><span class="text-link__label">${l.distance.archiveReturn}</span>${icons.up}</span></a>
        </details></li>`;
      }).join("")}
    </ol>
  </div>`;
}

function renderRaceDay(l, episode, archived = false) {
  const { date, day, story, voice, ride, result } = episode;
  const dateLabel = formatCalendarDate(date, l.lang);
  const saved = episode.heroCopy?.[l.lang];
  const written = story?.[l.lang];
  const showStatus = episode.endedEarly || (archived && episode.stage.kind === "special");
  if (saved && (!saved.storyTitle || !saved.storyBody)) throw new Error(`Missing first-stage story for ${l.lang}.`);

  return renderCurrentDaySection({
    lang: l.lang, day, date, dateLabel,
    status: showStatus ? escapeAttribute(episode.title[l.lang]) : undefined,
    mediaLabel: episode.mediaLabel?.[l.lang] ?? (l.lang === "ru" ? `Материалы за ${dateLabel}` : `Media for ${dateLabel}`),
    mediaRoot: `${l.assetBase}assets/${episode.heroAssets}/`, items: episode.photos,
    videoThumbnailIcon: mediaIcons.play,
    published: true, archived, photoRow: episode.photoRow ?? true,
    storyTitle: saved?.storyTitle ?? (written && escapeAttribute(written.title)),
    storyBody: saved?.storyBody ?? written?.paragraphs.map(p => `<p data-author-copy>${escapeAttribute(p)}</p>`).join(""),
    voiceBody: voice && renderRideVoice(l, voice, episode.heroAssets),
    storyLabel: voice?.label[l.lang],
    storySource: story?.source,
    rideResults: renderRideResults(l, day, result, ride, archived),
    source: result?.source.url,
  });
}

function renderBirthdayGreeting(l, diaryHref = "#diary") {
  return `<div class="birthday-stage birthday-greeting">
        <span class="birthday-film-credit">${l.lang === 'ru' ? 'Из фильма «1111» · 2024' : 'From the film “1111” · 2024'}</span>
        <div id="birthday-title" class="birthday-title" role="heading" aria-level="1">
          <span class="birthday-name">${l.lang === 'ru' ? 'Витя,' : 'Victor,'}</span>
          <span class="birthday-salute">${l.lang === 'ru' ? 'с днём рождения!' : 'happy birthday!'}</span>
        </div>
        <div class="birthday-message">
          <p>${l.lang === 'ru' ? 'Пусть здоровья и сил хватает на большие замыслы, а рядом всегда будут свои люди.' : 'May you have the health and strength for your biggest plans, with your people always by your side.'}</p>
          <button class="birthday-replay" type="button" data-birthday-replay hidden><span>${l.lang === 'ru' ? 'Больше праздника!' : 'More celebration!'}</span>${birthdayIcon}</button>
        </div>
        <div class="birthday-context">
          <p><b>${l.lang === 'ru' ? '11 111 км на велосипеде' : '11,111 km by bike'}</b><span>${l.lang === 'ru' ? '1–31 декабря 2026 · Виктор Доронин' : '1–31 December 2026 · Victor Doronin'}</span></p>
          <a class="birthday-diary" href="${diaryHref}" data-analytics-goal="diary_explore"><span>${l.lang === 'ru' ? 'Читать дневник' : 'Read the diary'}</span>${diaryHref === "#diary" ? icons.down : icons.earlier}</a>
        </div>
      </div>`;
}

function renderManifesto(l) {
  return `<section class="manifesto section" id="about" aria-labelledby="manifesto-title">
      <aside class="return-update" data-return-update hidden aria-label="${l.lang === 'ru' ? 'Изменения с прошлого посещения' : 'Updates since your last visit'}">
        <div class="return-update__links" data-return-links></div>
        <template data-return-icon>${icons.down}</template>
        <template data-return-calendar>
          <aside class="return-calendar" aria-label="${l.lang === 'ru' ? 'Последняя запись дневника' : 'Latest diary entry'}">
            <a class="return-calendar__link" data-calendar-link>
              <time class="return-calendar__date" data-calendar-date aria-hidden="true"><span data-calendar-month></span><strong data-calendar-day></strong></time>
              <span class="return-calendar__compact" aria-hidden="true">${l.lang === 'ru' ? 'Дневник' : 'Diary'}</span>
            </a>
            <button class="return-calendar__close" type="button" aria-label="${l.lang === 'ru' ? 'Скрыть виджет дневника' : 'Hide diary widget'}" data-calendar-close>${icons.close}</button>
          </aside>
        </template>
      </aside>
      ${renderChapterLabel(l, "#top", l.manifesto.eyebrow)}
      <div class="manifesto__copy">
        <h2 id="manifesto-title">${l.manifesto.title}</h2>
        <p>${l.manifesto.text}</p>
      </div>
      <div class="project-mark manifesto__mark" aria-hidden="true"></div>
    </section>`;
}

function renderPage(l) {
  const raceDays = shared.raceHomepageMode === "coverage" ? publishedRaceDays : [];
  const openingDay = raceDays.at(-1);
  const daysWithMaterials = raceDays.filter(day => day.photos?.length);
  const latestRaceDay = daysWithMaterials.at(-1);
  const currentRaceDay = openingDay?.photos?.length ? openingDay : null;
  const pastDays = currentRaceDay ? daysWithMaterials.slice(0, -1) : daysWithMaterials;
  const startDate = new Date(`${projectPlan.period.startDate}T12:00:00Z`);
  const startFormatter = new Intl.DateTimeFormat(l.lang, {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  const startParts = startFormatter.formatToParts(startDate);
  const startDay = startParts.find((part) => part.type === "day").value;
  const startMonthYear = startParts
    .filter((part) => part.type === "month" || part.type === "year")
    .map((part) => part.value).join(" ");
  const startDateLabel = l.lang === "ru"
    ? `${startDay} ${startMonthYear}`
    : startFormatter.format(startDate);
  const stageDateLabel = openingDay && (l.lang === "ru"
    ? `${formatCalendarDate(openingDay.date, l.lang)} ${openingDay.date.slice(0, 4)}`
    : startFormatter.format(new Date(`${openingDay.date}T12:00:00Z`)));
  const openingStage = openingDay?.stage;
  const diaryIsPreparation = openingStage && l.diary.entries.every(entry => entry.date < projectPlan.period.startDate);
  const menuPreviews = openingDay ? {
    ...navigationPreviews,
    "#top": openingDay.heroImage
      ? { file: openingDay.heroImage.file, position: "55% 60%" }
      : { file: `${openingDay.heroAssets}/hero-poster.jpg`, position: "42% 26%", mobilePosition: "36% 50%" },
  } : navigationPreviews;
  const initialNavPreview = menuPreviews[l.nav[0][0]];
  const storyAction = latestRaceDay && {
    href: `#${raceDayId(latestRaceDay)}`,
    label: currentRaceDay ? l.hero.stageStoryLabel : l.hero.datedStoryLabel(formatCalendarDate(latestRaceDay.date, l.lang)),
  };
  const firstRowShowsTotal = Boolean(openingStage && projectHistory.entries.length === 1 &&
    raceDays.find(day => day.date === projectPlan.period.startDate)?.result);
  const distanceTotal = firstRowShowsTotal ? "" : renderDistanceTotal(l);
  const footerAction = `<a class="site-footer__cta action-primary" href="${storyAction?.href ?? "#diary"}" data-analytics-goal="diary_explore">
    ${storyAction?.label ?? l.footer.diaryCta}${icons.up}
  </a>`;
  const encodedSubject = encodeURIComponent(l.partners.mailSubject);
  const mailHref = `mailto:${shared.email}?subject=${encodedSubject}`;
  const statusForms = l.hero.beforeForms.map((form) => form.replaceAll('"', "&quot;"));
  const liveStatus = hasVerifiedProjectStatus
    ? {
        updatedAt: projectStatus.updatedAt,
        distanceKm: String(projectStatus.distanceKm),
        discipline: escapeAttribute(projectStatus.discipline[l.lang]),
        note: escapeAttribute(projectStatus.note?.[l.lang] || ""),
        sourceLabel: escapeAttribute(projectStatus.source.label[l.lang]),
        sourceUrl: escapeAttribute(projectStatus.source.url),
      }
    : {
        updatedAt: "",
        distanceKm: "",
        discipline: "",
        note: "",
        sourceLabel: "",
        sourceUrl: "",
      };

  return typographHtml(`<!doctype html>
<html lang="${l.lang}" data-project-start="${projectPlan.period.startDate}"${openingStage ? " data-dubai-live" : ""}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#f1f5ed" media="(prefers-color-scheme: light)" data-theme-color="light">
  <meta name="theme-color" content="#040c0d" media="(prefers-color-scheme: dark)" data-theme-color="dark">
  <title>${l.title}</title>
  <meta name="description" content="${l.description}">
  <link rel="canonical" href="${l.canonical}">
  <link rel="alternate" hreflang="${l.lang}" href="${l.canonical}">
  <link rel="alternate" hreflang="${l.lang === "ru" ? "en" : "ru"}" href="${l.alternateCanonical}">
  <link rel="alternate" hreflang="x-default" href="https://11111.life/">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="11 111">
  <meta property="og:title" content="${l.title}">
  <meta property="og:description" content="${l.description}">
  <meta property="og:url" content="${l.canonical}">
  <meta property="og:image" content="${l.socialImage}">
  <meta property="og:image:secure_url" content="${l.socialImage}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${l.socialAlt}">
  <meta property="og:locale" content="${l.lang === "ru" ? "ru_RU" : "en_US"}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${l.title}">
  <meta name="twitter:description" content="${l.description}">
  <meta name="twitter:image" content="${l.socialImage}">
  <meta name="twitter:image:alt" content="${l.socialAlt}">
  <link
    rel="icon"
    href="${l.assetBase}assets/favicon-adaptive.svg"
    type="image/svg+xml"
    data-favicon
    data-system-href="${l.assetBase}assets/favicon-adaptive.svg"
    data-light-href="${l.assetBase}assets/favicon-light.svg"
    data-dark-href="${l.assetBase}assets/favicon-dark.svg"
  >
  <script src="${l.assetBase}assets/theme-init.js?v=${assetVersion}"></script>
  <link rel="stylesheet" href="${l.assetBase}assets/styles.css?v=${assetVersion}">
  ${openingStage ? `<script type="module" src="${l.assetBase}assets/${currentDayAssets}/current-day.js?v=${currentDayAssetsVersion}"></script>` : ""}
  <script src="${l.assetBase}assets/hero-media.js?v=${assetVersion}" defer></script>
  <script src="${l.assetBase}assets/app.js?v=${assetVersion}" defer></script>
  <script src="${l.assetBase}assets/dubai-light.js?v=${assetVersion}" type="module"></script>
  <script src="${l.assetBase}assets/journey.js?v=${assetVersion}" type="module"></script>
  <script src="${l.assetBase}assets/ride-film.js?v=${assetVersion}" type="module"></script>
  <script src="https://gorokhovatsky.tech/signature/v1/signature.js?v=1.0.2" type="module"></script>
</head>
<body data-project-phase="before">
  <script type="application/json" id="analytics-goal-registry">${analyticsRegistryJson}</script>
  <a class="skip-link" href="#main">${l.skip}</a>

  <header class="site-header is-over-hero">
    <a class="site-logo" href="#top" aria-label="${l.homeLabel}">
      <img src="${l.assetBase}assets/logo.svg" alt="" width="512" height="231">
    </a>

    <div class="header-status" data-menu-status aria-live="polite">
      <span class="header-status__reading">
        <strong data-menu-status-value data-optical-start>…</strong>
        <span data-menu-status-label>${l.hero.statusFallback}</span>
      </span>
      <span class="header-status__rail" aria-hidden="true">
        ${Array.from({ length: 12 }, () => "<i></i>").join("")}
      </span>
    </div>

    <details class="nav-shell">
      <summary
        class="menu-toggle"
        aria-label="${l.menu}"
        data-menu-open-label="${l.menu}"
        data-menu-close-label="${l.menuClose}"
      >
        <span class="menu-toggle__label">${l.menu}</span>
        <span class="menu-toggle__current" data-current-chapter>${l.nav[0][1]}</span>
        <span class="menu-toggle__icon" aria-hidden="true" data-menu-morph-src="${l.assetBase}assets/${morphiconsAssetPath}/dom.js">
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true" focusable="false">
            <path d="M4 34H96M4 66H96" data-open-path="M17.4731 17.4731L82.5269 82.5269M17.4731 82.5269L82.5269 17.4731" vector-effect="non-scaling-stroke" stroke-width="1"/>
          </svg>
        </span>
      </summary>
      <nav class="site-nav" aria-label="${l.menu}">
        <div class="site-nav__chapters">
          <div class="site-nav__preview" aria-hidden="true">
            <figure class="site-nav__preview-media">
              <img
                src="${l.assetBase}assets/${initialNavPreview.file}"
                alt=""
                width="1600"
                height="900"
                style="--menu-preview-position: ${initialNavPreview.position}; --menu-preview-mobile-position: ${initialNavPreview.mobilePosition || initialNavPreview.position}"
                data-menu-preview-image
              >
            </figure>
            <span class="site-nav__preview-kicker">${l.navRouteKicker} · ${String(l.nav.length).padStart(2, "0")}</span>
            <strong class="site-nav__preview-index" data-menu-preview-index>01</strong>
            <span class="site-nav__preview-title" data-menu-preview-title>${l.nav[0][1]}</span>
          </div>
          <div class="site-nav__navigation">
            <div class="site-nav__primary">
              ${renderNav(l.nav, { track: true, assetBase: l.assetBase, previews: menuPreviews })}
            </div>
            ${renderMenuSettings(l)}
          </div>
        </div>
        <div class="site-nav__utility">
          <div class="site-nav__journey">
            <div class="site-nav__status" data-menu-status>
              <span class="site-nav__status-meta">${l.hero.statusMeta}</span>
              <div class="site-nav__status-reading">
                <strong data-menu-status-value>…</strong>
                <span data-menu-status-label>${l.hero.statusFallback}</span>
              </div>
            </div>
            ${renderMenuWeather(l)}
          </div>
          <div class="site-nav__actions">
            <a class="site-nav__cta action-primary" href="#partner-contact" data-analytics-goal="partner_interest"><span>${l.footer.partnerCta}</span>${icons.down}</a>
          </div>
        </div>
      </nav>
    </details>

    <div class="header-actions"${openingStage ? " hidden" : ""}>
      <a class="header-cta" href="#partner-contact" data-analytics-goal="partner_interest">${l.headerCta}</a>
    </div>
  </header>

  <main id="main">
    <section class="hero${openingStage ? " start-hero" : ""}" id="top" aria-labelledby="hero-title"${openingStage && !currentRaceDay ? " data-day-plan-only" : ""}${openingDay?.heroScrim ? " data-hero-scrim" : ""}>
      ${openingStage ? renderHeroMedia(l, { episode: openingDay }) : `${renderHeroMedia(l)}${renderBirthdayGreeting(l)}`}

      <div class="hero__main">
        ${openingStage ? renderStageHeroContent(l, openingStage, stageDateLabel, openingDay, storyAction) : `<div class="hero__content">
          <p class="hero__kicker"><time datetime="${shared.startDate}">${l.hero.kicker}</time></p>
          <h1 id="hero-title" class="hero__title">
            ${renderHeroLine(l.hero.lineOne)}
            ${renderHeroLine(l.hero.lineTwo)}
            <em data-optical-start>${l.hero.accent}</em>
          </h1>
          <div class="hero__reading-actions">
            <div class="hero__evidence">
              <p class="hero__intro">
                <span class="hero__intro-default">${l.hero.intro}</span>
              </p>
            </div>
            <div class="hero__actions">
              <a class="button button--primary action-primary" href="#distance" data-analytics-goal="project_explore">${l.hero.primaryCta}${icons.down}</a>
              <a class="text-link hero__diary-link" href="#diary" data-analytics-goal="diary_explore"><span class="text-link__label">${l.hero.secondaryCta}</span>${icons.down}</a>
            </div>
          </div>
        </div>`}

        <div
          class="event-status"
          data-event-status
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-lang="${l.lang}"
          data-start="${projectPlan.period.startDate}T00:00:00+04:00"
          data-end="${new Date(Date.parse(`${projectPlan.period.finishDate}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)}T00:00:00+04:00"
          data-race-homepage-mode="${shared.raceHomepageMode}"
          data-start-notice-at="${projectPlan.period.startDate}T08:15:00+04:00"
          data-started-label="${escapeAttribute(l.hero.startedLabel)}"
          data-before-one="${statusForms[0]}"
          data-before-few="${statusForms[1]}"
          data-before-many="${statusForms[2]}"
          data-active="${l.hero.activeLabel}"
          data-finished="${l.hero.finishedLabel}"
          data-latest-update="${l.hero.latestUpdate}"
          data-status-pending="${l.hero.statusPending}"
          data-live-verified="${String(hasVerifiedProjectStatus)}"
          data-live-updated="${liveStatus.updatedAt}"
          data-live-distance="${liveStatus.distanceKm}"
          data-live-unit="${l.distance.totalUnit}"
          data-live-discipline="${liveStatus.discipline}"
          data-live-note="${liveStatus.note}"
          data-source-label="${l.hero.sourceLabel}"
          data-live-source-label="${liveStatus.sourceLabel}"
          data-live-source-url="${liveStatus.sourceUrl}"
        >
          <span class="event-status__rail" aria-hidden="true">
            ${Array.from(
              { length: 31 },
              (_, index) =>
                `<span data-status-day="${index + 1}" style="--status-step:${index};--status-heat:${Math.max(8, 80 - index * 6.55).toFixed(2)};--status-rise:${(0.12 + index * 0.006).toFixed(3)}rem"></span>`,
            ).join("")}
          </span>
          <span class="event-status__value" data-status-value data-optical-start>01.12</span>
          <span class="event-status__label" data-status-label>${l.hero.statusFallback}</span>
          <span class="event-status__update" data-status-update hidden>
            <span data-status-update-text></span>
            <a data-status-source hidden target="_blank" rel="noopener noreferrer"></a>
          </span>
        </div>

      </div>

      ${renderHeroPeaks(projectPlan, l, raceDays)}
    </section>

    ${currentRaceDay ? renderRaceDay(l, currentRaceDay) : ""}

    <script type="application/json" id="project-updates-data">${JSON.stringify(l.diary.entries.map(entry => ({
      id: `diary:${entry.date}`,
      kind: 'diary',
      href: `#diary-entry-${entry.date}`,
      date: entry.date,
      dateLabel: entry.fullDateLabel,
      title: entry.tabLabel.replaceAll('\n', ' '),
    })).reverse()).replaceAll('<', '\\u003c')}</script>

    ${openingStage ? "" : renderManifesto(l)}

    <section class="distance section section--light${openingStage ? " distance--coverage" : ""}" id="distance" aria-labelledby="distance-title">
      <div class="section-heading">
        ${renderChapterLabel(l, "#distance", l.distance.eyebrow, true)}
        <div>
          <h2 id="distance-title">${openingStage ? l.hero.stageAction : l.distance.title}</h2>
          <p>${l.distance.intro}</p>
          ${openingStage ? "" : `<a class="text-link text-link--dark" href="${shared.viktorStravaHref}" target="_blank" rel="noopener noreferrer">
            ${renderExternalLinkLabel(l.distance.stravaCta)}
          </a>`}
        </div>
      </div>
      <div class="bike-calendar"${latestRaceDay && !pastDays.length ? ' id="december-archive"' : ""}>
        ${openingStage ? "" : `<ol class="calendar-poster" aria-label="${l.distance.specialSummary}">
          ${renderSpecialSequence(projectPlan, l)}
        </ol>`}
        <div class="bike-calendar__plan">
          ${distanceTotal}
          <details
            class="bike-calendar__details calendar-program"
            open
            data-calendar-details
            data-linked-disclosure
            data-calendar-ready="${String(projectPlan.unconfirmedFacts.length === 0)}"
            data-calendar-near-days="${shared.calendarNearStartDays}"
          >
            ${renderDisclosureCommand(openingStage ? l.distance.calendarActiveTitle : l.distance.calendarFarTitle, {
              meta: openingStage ? undefined : l.distance.calendarFarMeta,
              labelAttributes: ` data-calendar-phase-copy
                data-far="${escapeAttribute(l.distance.calendarFarTitle)}"
                data-near="${escapeAttribute(l.distance.calendarNearTitle)}"
                data-active="${escapeAttribute(l.distance.calendarActiveTitle)}"
                data-finished="${escapeAttribute(l.distance.calendarFinishedTitle)}"`,
              metaAttributes: ` data-calendar-phase-copy
                data-far="${escapeAttribute(l.distance.calendarFarMeta)}"
                data-near="${escapeAttribute(l.distance.calendarNearMeta)}"
                data-active="${escapeAttribute(l.distance.calendarActiveMeta)}"
                data-finished="${escapeAttribute(l.distance.calendarFinishedMeta)}"`,
            })}
            <div class="calendar-program__body">
              <div class="calendar-program__list">
                <div class="calendar-program__columns" aria-hidden="true">
                  <span>${l.distance.calendarDateColumn}</span>
                  <span>${l.distance.calendarDistanceColumn}</span>
                  <span>${l.distance.plannedTotalLabel}, ${l.distance.totalUnit}</span>
                </div>
                ${renderCalendarSegments(projectPlan, l, raceDays, firstRowShowsTotal)}
              </div>
            </div>
          </details>
        </div>
        ${pastDays.length ? renderPastDays(pastDays, l) : ""}
      </div>
      ${renderRideFilm(l, rideRecord, rideTiming, assetVersion, mediaIcons.toggle, icons.external,
        openingStage ? renderDisclosureCommand : null)}
    </section>

    ${openingStage ? renderManifesto(l) : ""}

    <section class="diary section section--light" id="diary" aria-labelledby="diary-title">
      <header class="diary-live section-heading" data-diary-live>
        <div class="diary-live__meta">
          ${renderChapterLabel(l, "#diary", l.diary.eyebrow, true)}
        </div>
        <div class="diary-live__copy">
          ${diaryIsPreparation ? `<h2 id="diary-title">${l.hero.secondaryCta}</h2>` : `<h2
            id="diary-title"
            data-phase-copy
            data-before="${escapeAttribute(l.diary.liveTitleBefore)}"
            data-active="${escapeAttribute(l.diary.liveTitleActive)}"
            data-finished="${escapeAttribute(l.diary.liveTitleFinished)}"
          >${l.diary.liveTitleBefore}</h2>`}
        </div>
      </header>
      <div class="diary-stories" data-diary-stories>
        <div class="diary-stories__panels">
          ${renderDiaryEntries(l.diary.entries, l)}
        </div>
        <nav class="diary-archive" id="diary-archive" aria-labelledby="diary-archive-title">
          <div class="diary-archive__heading">
            <h3 class="diary-archive__title" id="diary-archive-title">${l.diary.archiveLabel}</h3>
            <div class="diary-archive__controls" hidden data-diary-archive-controls>
              <button type="button" aria-label="${l.diary.archiveNewerLabel}" aria-controls="diary-archive-rail" data-diary-archive-newer disabled>${icons.newer}</button>
              <button type="button" aria-label="${l.diary.archiveEarlierLabel}" aria-controls="diary-archive-rail" data-diary-archive-earlier>${icons.earlier}</button>
            </div>
          </div>
          <div class="diary-archive__links" id="diary-archive-rail" data-diary-archive-rail>
            ${renderDiaryLinks(l.diary.entries, l)}
          </div>
          ${renderDiaryIndex(l)}
        </nav>
        <div class="diary-follow" role="group" aria-labelledby="diary-follow-label">
          <p class="diary-follow__label" id="diary-follow-label">${l.diary.followLabel}</p>
          <div class="diary-follow__links">
            <a
              class="text-link text-link--dark diary-follow__telegram"
              href="${shared.viktorTelegramHref}"
              data-analytics-goal="diary_follow"
              target="_blank"
              rel="noopener noreferrer"
            >${renderExternalLinkLabel(l.diary.telegramCta)}</a>
            <a
              class="text-link text-link--dark"
              href="${shared.viktorStravaHref}"
              target="_blank"
              rel="noopener noreferrer"
            >${renderExternalLinkLabel(l.diary.stravaCta)}</a>
          </div>
        </div>
      </div>
      <ol class="project-phases" aria-label="${l.diary.phasesLabel}">
        ${renderProjectPhases(l.diary)}
      </ol>
    </section>

    <section class="athlete section" id="viktor" aria-labelledby="viktor-title">
      <div class="athlete__media">
        <img src="${l.assetBase}assets/portrait.jpg" alt="${l.viktor.imageAlt}" width="1680" height="2102" loading="lazy">
      </div>
      <div class="athlete__copy">
        ${renderChapterLabel(l, "#viktor", l.viktor.eyebrow)}
        <h2 id="viktor-title">${l.viktor.title}</h2>
        <p class="athlete__lead">${l.viktor.lead}</p>
        <p class="athlete__body">${l.viktor.body}</p>
        <div class="achievement-grid">
          ${renderMetrics(l.viktor.achievements, "achievement")}
        </div>
      </div>
    </section>

    <section class="story section section--light" aria-label="${l.story.label}">
      ${renderStory(l.story.items, l)}
      <p class="story__credit">
        <a href="${shared.photoHref}" target="_blank" rel="noopener noreferrer">
          <span class="story__credit-label">${l.story.credit}</span>${icons.external}
        </a>
        <span>${l.story.dates}</span>
      </p>
    </section>

    <div class="velocity-cut velocity-cut--into-proof" aria-hidden="true"></div>

    <section class="proof section" id="proof" aria-labelledby="proof-title">
      <div class="project-mark proof__mark" aria-hidden="true"></div>
      <div class="proof__heading">
        ${renderChapterLabel(l, "#proof", l.proof.eyebrow)}
        <h2 id="proof-title">${l.proof.title}</h2>
      </div>
      <div class="film-view">
        <a class="film-view__frame" href="${shared.filmHref}" data-analytics-goal="film_open" target="_blank" rel="noopener noreferrer" aria-label="${l.proof.filmCta} · ${l.proof.externalLabel}">
          <img src="${l.assetBase}assets/nav-film-detail.jpg" alt="${l.proof.filmAlt}" width="1024" height="576" loading="lazy">
          <span class="film-view__badge" aria-hidden="true">VK ${l.lang === "ru" ? "Видео" : "Video"}${icons.external}</span>
        </a>
        <div class="film-view__intro">
          <p>${l.proof.body}</p>
          <a class="button button--primary" href="${shared.filmHref}" data-analytics-goal="film_open" target="_blank" rel="noopener noreferrer"><span>${l.proof.filmCta}</span>${icons.external}</a>
          <small>${l.proof.filmPlatform}</small>
        </div>
      </div>
      <details class="proof-sources" id="proof-sources">
        ${renderDisclosureCommand(l.proof.sourcesTitle, { meta: l.proof.resultsLabel })}
        <div class="proof-sources__grid">
          ${renderProofSources(l.proof)}
        </div>
      </details>
    </section>

    <div class="velocity-cut velocity-cut--out-of-proof" aria-hidden="true"></div>

    <section class="adventures section section--light" id="adventures" aria-labelledby="adventures-title">
      <div class="section-heading section-heading--compact">
        ${renderChapterLabel(l, "#adventures", l.adventures.eyebrow, true)}
        <h2 id="adventures-title">${l.adventures.title}</h2>
      </div>
      <div class="adventure-grid">
        ${renderAdventures(l.adventures.items, l)}
      </div>
    </section>

    <section class="interviews section" id="interviews" aria-labelledby="interviews-title">
      <div class="interviews__heading">
        ${renderChapterLabel(l, "#interviews", l.interviews.eyebrow)}
        <h2 id="interviews-title">${l.interviews.title}</h2>
        <p class="interviews__intro">${l.interviews.intro}</p>
      </div>
      <div class="interview-grid">
        ${renderInterviews(l.interviews.items.slice(0, 4), l)}
      </div>
      <details class="interviews__archive">
        ${renderDisclosureCommand(l.interviews.archiveTitle, { meta: l.interviews.archiveHint })}
        <div class="interview-grid interview-grid--archive">
          ${renderInterviews(l.interviews.items.slice(4), l, 4)}
        </div>
      </details>
    </section>

    <div class="velocity-cut velocity-cut--into-partners" aria-hidden="true"></div>

    <section class="partners section" id="partners" aria-labelledby="partners-title">
      <div class="partners__stage">
        <figure class="partners__stage-media">
          <img
            src="${l.assetBase}assets/partner-community-motion.jpg"
            alt="${l.partners.imageAlt}"
            width="1800"
            height="1200"
            loading="lazy"
          >
        </figure>
        <div class="partners__intro">
          ${renderChapterLabel(l, "#partners", l.partners.eyebrow)}
          <p class="partners__countdown" data-partner-countdown aria-live="polite">${l.hero.statusFallback}</p>
          <h2 id="partners-title">${l.partners.title}</h2>
        </div>
        <div class="partners__pitch">
          <p class="partners__lead">${l.partners.lead}</p>
          <p class="partners__body">${l.partners.body}</p>
        </div>
      </div>
      <div class="partners__offer">
        <section class="partner-media" id="project-reach" aria-labelledby="project-reach-title">
          <header class="partner-media__heading">
            <h3 id="project-reach-title">${l.proof.reachTitle}</h3>
            <p>${l.proof.sourcesUpdated}</p>
          </header>
          <div class="proof-metrics">${renderMetrics(l.proof.metrics, "proof-metric")}</div>
          <details class="partner-media__sources">
            ${renderDisclosureCommand(l.proof.sourcesTitle)}
            <div class="proof-sources__grid">${renderProofSources(l.proof, "media")}</div>
          </details>
        </section>
        <div class="partner-formats" id="partner-formats">
          <p class="partner-formats__label">${l.partners.formatsLabel}</p>
          <ol class="partner-formats__list">
            ${renderPartnerFormats(l.partners)}
          </ol>
        </div>
      </div>
      <div class="partners__closing" id="partner-contact">
        <div class="partners__contact">
          <div class="partners__contact-intro">
            <h3 class="partners__cta">${l.partners.cta}</h3>
            <p class="partners__process">${l.partners.processText}</p>
          </div>
          <div class="partners__contact-module">
            <p class="partners__person">
              <span>${l.partners.contacts}</span>
              <strong>${l.partners.person}</strong>
            </p>
            <div class="partners__channels">
              <a class="contact-action" href="${mailHref}" data-analytics-goal="contact_email" aria-label="${l.partners.emailLabel}">
                <span>${l.partners.emailCta}</span>${icons.external}
              </a>
              <a class="contact-action" href="${shared.telegramHref}" data-analytics-goal="contact_telegram" aria-label="${l.partners.telegramLabel}" target="_blank" rel="noopener noreferrer">
                <span>${l.partners.telegramCta}</span>${icons.external}
              </a>
            </div>
          </div>
        </div>
        <div class="partner-proof partner-proof--reference">
          <a class="partner-proof__link" href="#proof">
            <span class="partner-proof__label">${l.partners.proofLabel}</span>
            <strong>${l.partners.proofCta}</strong>
            ${icons.up}
          </a>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer" aria-labelledby="footer-title">
    <div class="site-footer__intro">
      <h2 id="footer-title">
        <span
          data-footer-prefix
          data-before="${escapeAttribute(l.footer.titleLineOne)}"
          data-active="${l.footer.titleActive}"
          data-finished="${l.footer.titleFinished}"
        >${l.footer.titleFallback}</span>
        <span data-footer-countdown data-optical-start aria-live="polite"><time datetime="${projectPlan.period.startDate}">${startDateLabel}</time></span>
      </h2>
      ${currentRaceDay && pastDays.length ? `<div class="site-footer__episodes">
        ${footerAction}
        <a class="text-link site-footer__archive" href="#december-archive"><span class="text-link__tail"><span class="text-link__label">${l.distance.pastDays}</span>${icons.up}</span></a>
      </div>` : footerAction}
    </div>

    <div class="site-footer__directory">
      <nav class="site-footer__nav" aria-label="${l.footer.navLabel}">
        <p>${l.footer.navLabel}</p>
        ${renderNav(l.nav)}
      </nav>

      <div class="site-footer__utility">
        <p>${l.footer.utilityLabel}</p>
        ${renderThemeSwitcher(l)}
        ${renderMotionSwitcher(l)}
        <div class="site-footer__utility-links">
          <a data-language-switch href="${l.alternateHref}" hreflang="${l.lang === "ru" ? "en" : "ru"}">${l.footer.languageCta}${icons.external}</a>
          <a href="#top">${l.footer.top}${icons.up}</a>
        </div>
      </div>
    </div>

    ${renderDubaiLight(l, Boolean(openingStage))}

    <div class="site-footer__wordmark" aria-hidden="true">
      <img src="${l.assetBase}assets/logo.svg" alt="" width="512" height="231">
    </div>

    <div class="site-footer__legal">
      <div class="site-footer__publication">
      <a
        class="site-footer__after-credits"
        href="${shared.viktorTelegramHref}"
        data-analytics-goal="diary_follow"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span aria-hidden="true"></span>
        <strong>${l.footer.afterCredits}</strong>
        ${icons.external}
      </a>
      <p>${l.footer.legal}</p>
      </div>
      <div class="site-footer__credits">
        <ag-signature lang="${l.lang}" role-label="${l.footer.designCredit}" theme="dark" controls="external">
          <a href="${shared.designHref}" rel="author"><span>${l.footer.authorName} — ${l.footer.designCredit}</span></a>
        </ag-signature>
      </div>
    </div>
  </footer>
</body>
</html>
`, l.lang);
}

const hourlyPrecipitationLabel = { ru: 'Осадки за час', en: 'Hourly precipitation' };

function renderMenuWeather(l) {
  const w = l.lang === "ru" ? {
    label: "Прогноз для трассы в Дубае", air: "Воздух", wind: "ветер", cloud: "облачность",
  } : {
    label: "Forecast for the Dubai track", air: "Air", wind: "wind", cloud: "cloud cover",
  };
  return `<div class="menu-weather" data-menu-weather aria-label="${w.label}" hidden>
    <a class="menu-weather__forecast-link" href="#dubai-forecast"><span data-menu-weather-time></span>${icons.down}</a>
    <dl class="menu-weather__readings" data-menu-weather-readings hidden>
      <div class="menu-weather__primary"><dt class="sr-only">${w.air}</dt><dd><span data-menu-weather-air></span><small data-menu-weather-heat hidden></small></dd></div>
      <div class="menu-weather__detail" data-menu-weather-feels hidden><dt>${l.lang === 'ru' ? 'ощущается' : 'feels like'}</dt><dd data-menu-weather-feels-value></dd></div>
      <div class="menu-weather__detail"><dt>${w.wind}</dt><dd data-menu-weather-wind></dd></div>
      <div class="menu-weather__detail"><dt>${w.cloud}</dt><dd data-menu-weather-cloud></dd></div>
      <div class="menu-weather__detail" data-menu-weather-precipitation hidden><dt class="sr-only">${hourlyPrecipitationLabel[l.lang]}</dt><dd></dd></div>
    </dl>
    <p class="menu-weather__state" data-menu-weather-state></p>
  </div>`;
}

function renderDistanceTotal(l) {
  if (!projectStatus.verified) return '';
  const ru = l.lang === "ru";
  const date = new Intl.DateTimeFormat(ru ? "ru-RU" : "en-US", {
    day: "numeric", month: "long", timeZone: "Asia/Dubai",
  }).format(new Date(projectStatus.updatedAt));
  return `<p class="calendar-total" id="distance-history">
    <span>${ru ? "Всего пройдено" : "Total ridden"}</span>
    <strong data-optical-start><span class="calendar-total__number">${formatProjectNumber(projectStatus.distanceKm, l.lang)}</span><span class="calendar-total__unit"> ${l.distance.totalUnit}</span></strong>
    <span class="calendar-total__date">${ru ? "на" : "as of"} <time datetime="${projectStatus.updatedAt}">${date}</time></span>
  </p>`;
}

function renderDubaiLight(l, live) {
  const w = l.lang === "ru" ? {
    title: "День в Дубае", time: "Время в Дубае", mode: "Режим света",
    preview: "День старта", current: "Сейчас",
  } : {
    title: "A day in Dubai", time: "Time in Dubai", mode: "Light mode",
    preview: "Start day", current: "Now",
  };
  return `<section class="dubai-light" id="dubai-light" data-dubai-controls data-dust-url="${l.assetBase}assets/dubai-dust.json" data-start-date="${projectPlan.period.startDate}" aria-labelledby="dubai-light-title" hidden>
      <div class="dubai-light__intro">
        <h3 id="dubai-light-title">${w.title}</h3>
        <p id="dubai-hint"><span data-dubai-hint></span></p>
        ${live ? "" : `<div class="dubai-light__modes" role="group" aria-label="${w.mode}">
          <button type="button" data-dubai-mode="current" aria-pressed="true">${w.current}</button>
          <button type="button" data-dubai-mode="preview" aria-pressed="false">${w.preview}</button>
        </div>`}
      </div>
      <div class="dubai-light__controls">
        <p class="dubai-light__mode" id="dubai-mode-label"><span data-dubai-mode-label></span></p>
        <div class="dubai-light__time">
          <time data-dubai-clock></time>
          <span data-dubai-phase></span>
        </div>
        <label class="sr-only" for="dubai-time">${w.time}</label>
        <input id="dubai-time" type="range" min="0" max="1439" step="1" value="720" aria-describedby="dubai-mode-label dubai-hint">
        <div class="dubai-light__sun-times"><span data-dubai-sunrise></span><span data-dubai-sunset></span></div>
        <p class="dubai-light__source"><span class="dubai-light__source-line"><span data-dubai-source></span></span></p>
        <p class="dubai-light__dust" data-dubai-dust><span class="dubai-light__dust-row"><span data-dubai-dust-value></span><a href="https://gmao.gsfc.nasa.gov/gmao-products/geos-fp/" target="_blank" rel="noopener noreferrer" hidden>NASA GEOS-FP${icons.external}</a></span><span class="dubai-light__dust-row dubai-light__dust-reserve" aria-hidden="true"><span>${l.lang === 'ru' ? 'Пыль по модели · 100000 мкг/м³ · 23:59' : 'Modelled dust · 100000 µg/m³ · 23:59'}</span><span>NASA GEOS-FP${icons.external}</span></span></p>
      </div>
      ${renderWeatherOutlook(l)}
    </section>`;
}

function renderWeatherOutlook(l) {
  const ru = l.lang === 'ru';
  const labels = ru
    ? { title: 'Ближайшие 6 часов', air: 'Температура воздуха', feels: 'Ощущается', wind: 'Ветер', humidity: 'Влажность', loading: 'Уточняем прогноз на ближайшие часы' }
    : { title: 'The next 6 hours', air: 'Air temperature', feels: 'Feels like', wind: 'Wind', humidity: 'Humidity', loading: 'Checking the next few hours' };
  labels.precipitation = hourlyPrecipitationLabel[l.lang];
  const reserves = {
    feels: '−99°',
    wind: ru ? '100 м/с, СЗ' : '100 m/s, NW',
    humidity: '100%',
    precipitation: ru ? 'Дождь · 99,9 мм' : 'Rain · 99.9 mm',
  };
  return `<section class="dubai-forecast" id="dubai-forecast" aria-labelledby="dubai-forecast-title">
    <header class="dubai-forecast__heading">
      <h4 id="dubai-forecast-title">${labels.title}</h4>
      <p><span data-outlook-date></span> <span>${ru ? 'Местное время' : 'Local time'}</span></p>
    </header>
    <div class="dubai-forecast__body">
      <ol class="dubai-forecast__list" data-outlook-list aria-hidden="true" style="opacity:0">
        ${[0, 1, 2].map(index => `<li class="dubai-forecast__period" data-outlook-period="${index}">
          <div class="dubai-forecast__reading">
            <time data-outlook-time>00:00</time>
            <span class="dubai-forecast__day" data-outlook-day>${ru ? 'Сегодня' : 'Today'}</span>
            <span class="dubai-forecast__temperature"><span class="sr-only">${labels.air}</span><strong data-outlook-air>…</strong></span>
          </div>
          <dl class="dubai-forecast__metrics">
            ${Object.entries(reserves).map(([key, reserve]) => `<div${key === 'precipitation' ? ' hidden' : ''}><dt>${labels[key]}</dt><dd><span data-outlook-${key}>…</span><span class="dubai-forecast__reserve" aria-hidden="true">${reserve}</span></dd></div>`).join('')}
          </dl>
        </li>`).join('')}
      </ol>
      <p class="dubai-forecast__state" data-outlook-state>${labels.loading}</p>
    </div>
    <p class="dubai-forecast__source"><span class="dubai-forecast__source-row"><span data-outlook-issued></span><a data-dubai-source-link href="https://api.met.no/doc/License" target="_blank" rel="noopener noreferrer" hidden>MET Norway${icons.external}</a></span><span class="dubai-forecast__source-row dubai-forecast__reserve" aria-hidden="true"><span>${ru ? 'Обновлён 30 сентября в 23:59' : 'Updated September 30 at 23:59'}</span><span class="dubai-forecast__credit-reserve">MET Norway${icons.external}</span></span></p>
  </section>`;
}

function renderBirthdayPage(l) {
  const ru = l.lang === "ru";
  const homeHref = ru ? "/" : "/en/";
  const canonical = `https://11111.life${homeHref}birthday/`;
  const alternateHref = ru ? "/en/birthday/" : "/birthday/";
  const title = ru ? "Витя, с днём рождения! · 11 111" : "Happy birthday, Victor! · 11 111";
  const description = ru
    ? "Пусть здоровья и сил хватает на большие замыслы, а рядом всегда будут свои люди. 5 октября 2026."
    : "May you have the health and strength for your biggest plans, with your people always by your side. 5 October 2026.";
  return typographHtml(`<!doctype html>
<html lang="${l.lang}" class="has-birthday-greeting" data-birthday-archive data-project-start="${projectPlan.period.startDate}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#f1f5ed" media="(prefers-color-scheme: light)" data-theme-color="light">
  <meta name="theme-color" content="#040c0d" media="(prefers-color-scheme: dark)" data-theme-color="dark">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="${l.lang}" href="${canonical}">
  <link rel="alternate" hreflang="${ru ? "en" : "ru"}" href="https://11111.life${alternateHref}">
  <link rel="alternate" hreflang="x-default" href="https://11111.life/birthday/">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="11 111">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="https://11111.life/assets/birthday-2026-film.jpg?v=${birthdayVideoVersion}">
  <meta property="og:image:alt" content="${ru ? 'Витю встречают и обнимают. Кадр из фильма «1111», 2024' : 'Victor is welcomed with hugs. A frame from the film “1111”, 2024'}">
  <meta property="og:locale" content="${ru ? 'ru_RU' : 'en_US'}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${l.assetBase}assets/favicon-adaptive.svg" type="image/svg+xml">
  <script src="${l.assetBase}assets/theme-init.js?v=${assetVersion}"></script>
  <link rel="stylesheet" href="${l.assetBase}assets/styles.css?v=${assetVersion}">
  <script src="${l.assetBase}assets/hero-media.js?v=${assetVersion}" defer></script>
  <script src="${l.assetBase}assets/birthday-page.js?v=${assetVersion}" defer></script>
</head>
<body>
  <a class="skip-link" href="#main">${l.skip}</a>
  <header class="site-header is-over-hero birthday-archive-header">
    <a class="site-logo" href="${homeHref}" aria-label="${l.homeLabel}">
      <img src="${l.assetBase}assets/logo.svg" alt="" width="512" height="231">
    </a>
    <a class="button button--ghost birthday-home" href="${homeHref}#about">${icons.newer}<span>${ru ? 'К проекту' : 'Back to project'}</span></a>
  </header>
  <main id="main">
    <section class="hero" id="top" aria-labelledby="birthday-title">
      ${renderHeroMedia(l, { birthday: true })}
      ${renderBirthdayGreeting(l, `${homeHref}#diary`)}
    </section>
  </main>
  <footer class="birthday-archive-footer">
    <time datetime="2026-10-05">${ru ? '5 октября 2026' : '5 October 2026'}</time>
    <a href="${alternateHref}" lang="${ru ? 'en' : 'ru'}" hreflang="${ru ? 'en' : 'ru'}">${ru ? 'English' : 'Русский'}</a>
  </footer>
</body>
</html>`, l.lang);
}

const renderedPages = Object.values(locales).flatMap((locale) => {
  const birthdayLocale = {
    ...locale,
    outputPath: locale.lang === "ru" ? "birthday/index.html" : "en/birthday/index.html",
    assetBase: locale.lang === "ru" ? "../" : "../../",
  };
  return [[locale, renderPage(locale)], [birthdayLocale, renderBirthdayPage(birthdayLocale)]];
});
const productionAssetNames = new Set([
  [null, "solar-clock.js"],
  [null, "ride-replay.js"],
  [null, "ride-film/sources.json"],
  [null, "ride-film/ride-montage.mp4"],
  ...`${styleBundle}\n${renderedPages.map(([, html]) => html).join("\n")}`.matchAll(
    /\bassets\/([a-z0-9][a-z0-9._/-]*)/giu,
  ),
  ...styleBundle.matchAll(/url\(["']?\.\/([a-z0-9][a-z0-9._/-]*)/giu),
].map((match) => match[1]));
const productionAssetDirectories = new Set();
for (const assetName of productionAssetNames) {
  const parts = assetName.split("/");
  for (let index = 1; index < parts.length; index += 1) {
    productionAssetDirectories.add(parts.slice(0, index).join("/"));
  }
}

await mkdir(assetOutput, { recursive: true });
await cp(assetSource, assetOutput, {
  recursive: true,
  filter: (source) => {
    if (source === assetSource) return true;
    const assetName = source.slice(assetSource.length + 1);
    return (
      source !== styleModulesRoot &&
      !source.startsWith(`${styleModulesRoot}/`) &&
      assetName !== "styles.css" &&
      (productionAssetNames.has(assetName) ||
        productionAssetDirectories.has(assetName))
    );
  },
});
if (shared.raceHomepageMode === "coverage") {
  const destination = resolve(assetOutput, currentDayAssets);
  await mkdir(destination, { recursive: true });
  await Promise.all(currentDayAssetFiles.map(file => cp(resolve(currentDayAssetRoot, file), resolve(destination, file))));
}
await writeFile(resolve(assetOutput, "styles.css"), styleBundle, "utf8");
// The head bootstrap and the runtime import the same solar equations. Inline
// only this dependency into a classic script so the first paint has the right contrast.
const solarSource = (await readFile(resolve(assetSource, "solar-clock.js"), "utf8"))
  .replace(/^export /gm, "");
const themeSource = (await readFile(resolve(assetSource, "theme-init.js"), "utf8"))
  .replace(/^import[^\n]+\n/, "");
await writeFile(resolve(assetOutput, "theme-init.js"), `(() => {\n${solarSource}\n${themeSource}\n})();\n`);
const lightSource = (await readFile(resolve(assetSource, "dubai-light.js"), "utf8"))
  .replaceAll("'./solar-clock.js'", `'./solar-clock.js?v=${assetVersion}'`);
await writeFile(resolve(assetOutput, "dubai-light.js"), lightSource);
const filmSource = (await readFile(resolve(assetSource, "ride-film.js"), "utf8"))
  .replaceAll("'./solar-clock.js'", `'./solar-clock.js?v=${assetVersion}'`)
  .replaceAll("'./ride-replay.js'", `'./ride-replay.js?v=${assetVersion}'`);
await writeFile(resolve(assetOutput, "ride-film.js"), filmSource);
const morphiconsOutput = resolve(assetOutput, morphiconsAssetPath);
await mkdir(morphiconsOutput, { recursive: true });
for (const file of morphiconsFiles) {
  await cp(resolve(morphiconsDist, file), resolve(morphiconsOutput, file));
}
await cp(resolve(morphiconsDist, "../LICENSE"), resolve(morphiconsOutput, "LICENSE"));

for (const [locale, html] of renderedPages) {
  const outputPath = resolve(outputRoot, locale.outputPath);
  await mkdir(resolve(outputPath, ".."), { recursive: true });
  await writeFile(outputPath, html, "utf8");
}

await writeFile(resolve(outputRoot, ".nojekyll"), "", "utf8");
await writeFile(
  resolve(outputRoot, "robots.txt"),
  "User-agent: *\nAllow: /\nSitemap: https://11111.life/sitemap.xml\n",
  "utf8",
);
await writeFile(
  resolve(outputRoot, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://11111.life/</loc></url>
  <url><loc>https://11111.life/en/</loc></url>
  <url><loc>https://11111.life/birthday/</loc></url>
  <url><loc>https://11111.life/en/birthday/</loc></url>
</urlset>
`,
  "utf8",
);

console.log(`Built ${outputRoot}`);
