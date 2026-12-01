import { access, readFile, readdir } from "node:fs/promises";
import { posix, resolve } from "node:path";

import { createDiaryContent } from "./content/diary/index.mjs";
import { validateProjectPlan } from "./project-plan-validation.mjs";
import { validateProjectStatus } from "./project-status-validation.mjs";

const outputRoot = resolve(process.argv[2] || "preview");
const pages = [
  ["ru", resolve(outputRoot, "index.html")],
  ["en", resolve(outputRoot, "en/index.html")],
];
const failures = [];
const projectStatus = JSON.parse(
  await readFile(resolve("src/project-status.json"), "utf8"),
);
const projectPlan = JSON.parse(
  await readFile(resolve("src/project-plan.json"), "utf8"),
);
const projectStatusErrors = validateProjectStatus(projectStatus);
const projectPlanErrors = validateProjectPlan(projectPlan);
const analyticsRegistry = JSON.parse(
  await readFile(resolve("src/analytics-goals.json"), "utf8"),
);
const analyticsGoalIds = analyticsRegistry.goals.map(({ id }) => id);
const analyticsGoalIdSet = new Set(analyticsGoalIds);
const analyticsDocumentation = await readFile(
  resolve("docs/analytics-goals.md"),
  "utf8",
);
const documentedAnalyticsGoalIds = analyticsDocumentation.split("\n")
  .filter(line => line.startsWith("|"))
  .flatMap(line => [...line.matchAll(/`([a-z][a-z0-9_]+)`/g)].map(([, goal]) => goal));
const triggeredAnalyticsGoals = new Set();
const requiredAnalyticsGoals = [
  "menu_open",
  "chapter_navigation",
  "project_explore",
  "partner_interest",
  "diary_explore",
  "language_switch",
  "theme_change",
  "hero_video_pause",
  "hero_video_resume",
  "proof_open",
  "diary_video_start",
  "diary_video_complete",
  "diary_open",
  "calendar_open",
  "diary_follow",
  "film_open",
  "contact_email",
  "contact_telegram",
];
const retiredProductionAssets = [
  "audio-scene-01.m4a",
  "audio-scene-02.m4a",
  "audio-scene-03.m4a",
  "audio-scene-04.m4a",
  "audio-scene-05.m4a",
  "distance-bike-motion.mp4",
  "distance-bike-presence.mp4",
  "distance-run-motion.mp4",
  "distance-run-presence.mp4",
  "distance-swim-motion.mp4",
  "distance-swim-presence.mp4",
  "effort-breath.mp3",
];
const diaryByLocale = {
  ru: createDiaryContent("ru"),
  en: createDiaryContent("en"),
};

function expect(condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findAnchorByClass(html, className) {
  return html.match(
    new RegExp(
      `<a\\b[^>]*class="[^"]*\\b${escapeRegExp(className)}\\b[^"]*"[^>]*>[\\s\\S]*?<\\/a>`,
      "u",
    ),
  )?.[0] || "";
}

function compactMarkupText(markup) {
  return markup
    .replace(/<svg[\s\S]*?<\/svg>/gu, " ")
    .replace(/<[^>]+>/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

async function listRelativeFiles(root, relativeRoot = "") {
  const entries = await readdir(resolve(root, relativeRoot), {
    withFileTypes: true,
  });
  const files = [];
  for (const entry of entries) {
    const relativePath = relativeRoot
      ? `${relativeRoot}/${entry.name}`
      : entry.name;
    if (entry.isDirectory()) {
      files.push(...(await listRelativeFiles(root, relativePath)));
    } else if (entry.isFile()) {
      files.push(relativePath);
    }
  }
  return files;
}

for (const asset of retiredProductionAssets) {
  try {
    await access(resolve(outputRoot, "assets", asset));
    failures.push(`production: устаревший файл ${asset} не должен попадать в новую сборку`);
  } catch {
    // Expected: the accepted triathlon assets only live in doronin-og and Git history.
  }
}

for (const [lang, path] of pages) {
  const html = await readFile(path, "utf8");
  const contentDisclosures = [...html.matchAll(/<summary\b([^>]*)>([\s\S]*?)<\/summary>/gu)]
    .filter(([, attributes]) => !attributes.includes("menu-toggle"));
  const disclosurePaths = contentDisclosures.map(([, , body]) =>
    body.match(/class="icon icon--disclosure"[^>]*>\s*<path d="([^"]+)"/u)?.[1],
  );
  expect(
    contentDisclosures.length > 0 &&
      contentDisclosures.every(([, attributes]) => attributes.includes('class="disclosure-command"')) &&
      disclosurePaths.every(Boolean) && new Set(disclosurePaths).size === 1,
    `${lang}: все раскрытия контента используют общий шаблон и шеврон`,
  );
  const stageHomepage = html.includes('data-race-homepage-mode="coverage"');
  const diary = diaryByLocale[lang];
  const diaryFactCount = diary.entries.reduce(
    (total, entry) => total + entry.facts.length + (entry.notePresentation || [])
      .reduce((count, block) => count + (block.kind === "metrics" ? block.facts.length : 0), 0) + (entry.noteLayout === "activity-report"
      ? (entry.note.match(/^•\s+\d+\s+(?:км|km)$/gmu) || []).length
      : 0),
    0,
  );
  const diaryMedia = diary.entries.flatMap((entry) => entry.media);
  const diaryVideoCount = diaryMedia.filter(
    (media) => media.kind === "video",
  ).length;
  const diaryImageCount = diaryMedia.length - diaryVideoCount;
  const diaryMediaTabCount = diary.entries.reduce(
    (total, entry) => total + (entry.media.length > 1 ? entry.media.length : 0),
    0,
  );
  const embeddedAnalyticsRegistry = html.match(
    /<script type="application\/json" id="analytics-goal-registry">([^<]+)<\/script>/,
  )?.[1];
  const staticAnalyticsGoals = [
    ...html.matchAll(/\bdata-analytics-goal="([a-z0-9_-]+)"/g),
  ].map(([, goal]) => goal);
  for (const goal of staticAnalyticsGoals) {
    triggeredAnalyticsGoals.add(goal);
  }
  const textFragments = html
    .replace(/<svg[\s\S]*?<\/svg>/g, " ")
    .split(/<[^>]+>/g);
  const editorialText = html.replace(/<(p|li|h3)\b[^>]*\bdata-author-copy\b[^>]*>[\s\S]*?<\/\1>/gu, "").replace(/<[^>]+>/g, " ");
  const visibleText = html
    .replace(/<svg[\s\S]*?<\/svg>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t\r\n]+/g, " ");
  const normalizedVisibleText = visibleText.replace(/[\u00a0\u202f]/gu, " ");
  const semanticNumberText = [
    html
      .replace(/<(?:script|style)\b[\s\S]*?<\/(?:script|style)>/giu, " ")
      .replace(/<svg[\s\S]*?<\/svg>/giu, " ")
      .replace(/<[^>]+>/g, " "),
    ...[...html.matchAll(/\b(?:alt|aria-label)="([^"]*)"/gu)].map(
      ([, value]) => value,
    ),
  ]
    .join(" ")
    .replace(/[ \t\r\n]+/g, " ");

  expect(
    new RegExp(`<html\\b[^>]* lang="${lang}"(?:\\s|>)`).test(html),
    `${lang}: неверный или отсутствующий lang`,
  );
  expect(
    (html.match(/<h1\b/g) || []).length === 1,
    `${lang}: на странице должен быть ровно один h1`,
  );
  expect(
    (html.match(/<link\b[^>]*\brel="stylesheet"/g) || []).length === 1,
    `${lang}: production должен загружать один собранный CSS`,
  );
  expect(
    [...html.matchAll(/<img\b[^>]*>/g)].every(([image]) =>
      /\balt="[^"]*"/.test(image),
    ),
    `${lang}: у каждого изображения должен быть alt`,
  );
  expect(
    !/[↗↑↓]/u.test(visibleText),
    `${lang}: текстовые стрелки должны быть заменены системными SVG-иконками`,
  );
  expect(
    !/(?:anesterova88@gmail\.com|@alraunean|\+7\s*903)/iu.test(visibleText),
    `${lang}: контактные данные не должны быть видимым текстом`,
  );
  expect(
    !textFragments.some((fragment) => /\d \d{3}(?:\D|$)/u.test(fragment)),
    `${lang}: разряды чисел должны разделяться узким неразрывным пробелом`,
  );
  expect(
    !(lang === "ru"
      ? /(?<!\d)\d[\u00A0\u202F]\d{3}(?!\d)/u
      : /(?<!\d)\d,\d{3}(?!\d)/u
    ).test(semanticNumberText),
    `${lang}: четырёхзначные числа должны писаться слитно`,
  );
  expect(
    !/(?<!\d)\d{5}(?!\d)/u.test(semanticNumberText),
    `${lang}: в пятизначных числах нужен локальный неразрывный разделитель после двух знаков`,
  );
  expect(
    !/ — /u.test(visibleText),
    `${lang}: перед длинным тире нужен неразрывный пробел`,
  );
  expect(!/\.{3}/u.test(editorialText), `${lang}: использовать знак многоточия`);
  expect(
    !html.replace(/<(p|li|h3)\b[^>]*\bdata-author-copy\b[^>]*>[\s\S]*?<\/\1>/gu, "").split(/<[^>]+>/g).some((fragment) => /\s[-–]\s/u.test(fragment)),
    `${lang}: пунктуационное тире должно быть длинным, а дефис оставаться внутри слов`,
  );
  expect(
    lang !== "ru" || !/[“”]/u.test(editorialText),
    "ru: в тексте нужны русские кавычки «ёлочки»",
  );
  expect(
    (html.match(/class="icon icon--/g) || []).length >= 8,
    `${lang}: ожидаются единые SVG-иконки для действий`,
  );
  expect(
    (stageHomepage || /<header\b[\s\S]*?<details class="nav-shell"[\s\S]*?<\/header>[\s\S]*?<section class="hero"[\s\S]*?class="hero__media-toggle"/u.test(
      html,
    )) &&
      !html.match(/<header\b[\s\S]*?<\/header>/u)?.[0].includes('class="hero__media-toggle"'),
    `${lang}: меню относится к шапке, а управление видео — к кадру первого экрана`,
  );
  const headerNavigation =
    html.match(/<nav class="site-nav"[\s\S]*?<\/nav>/u)?.[0] || "";
  const headerChapterTargets = [
    "#top",
    "#distance",
    "#diary",
    "#viktor",
    "#proof",
    "#adventures",
    "#interviews",
    "#partners",
  ];
  expect(
    headerNavigation.includes('href="#diary"') &&
      (headerNavigation.match(/class="site-nav__link"/g) || []).length ===
        headerChapterTargets.length &&
      headerChapterTargets.every((target) =>
        headerNavigation.includes(`href="${target}"`),
      ),
    `${lang}: меню должно содержать восемь реальных разделов страницы, включая дневник`,
  );
  const actionCopy =
    lang === "ru"
      ? {
          plan: stageHomepage ? "Этапы челленджа" : "План декабря",
          diary: "Дневник подготовки",
          diaryTelegram: "Дневник в Telegram",
          discuss: "Обсудить участие",
          email: "Написать по почте",
          telegram: "Написать в Telegram",
        }
      : {
          plan: stageHomepage ? "Challenge stages" : "December plan",
          diary: "Preparation diary",
          diaryTelegram: "Diary on Telegram",
          discuss: "Discuss a partnership",
          email: "Send an email",
          telegram: "Message on Telegram",
        };
  const heroPlanAction = findAnchorByClass(html, stageHomepage ? "stage-link" : "button--primary");
  const heroDiaryAction = findAnchorByClass(html, "hero__diary-link");
  const diaryTelegramAction = findAnchorByClass(
    html,
    "diary-follow__telegram",
  );
  const heroMarkup = html.match(/<section class="hero(?: start-hero)?"[\s\S]*?<\/section>/u)?.[0] || "";
  const planOnlyOpening = heroMarkup.includes("data-day-plan-only");
  const openingDate = heroMarkup.match(/<time datetime="(\d{4}-\d{2}-\d{2})"/u)?.[1];
  const heroActionsMarkup = heroMarkup.match(/<div class="hero__actions"[^>]*>[\s\S]*?<\/div>/u)?.[0] || "";
  const heroStageStoryAction = findAnchorByClass(heroActionsMarkup, "action-primary");
  const heroEvidenceMarkup = heroMarkup.match(/<div class="hero__evidence"[^>]*>[\s\S]*?<\/div>/u)?.[0] || "";
  const interviewMarkup = html.slice(html.indexOf('id="interviews"'), html.indexOf('id="partners"'));
  expect(
    (stageHomepage ? heroMarkup.includes('class="start-hero__today"') && heroMarkup.includes('class="start-hero__measure"') &&
      heroMarkup.includes('class="start-hero__identity"') &&
      compactMarkupText(heroMarkup).includes(lang === "ru" ? "Виктор Доронин" : "Victor Doronin")
      : heroMarkup.includes('class="hero__evidence"') &&
      compactMarkupText(heroMarkup).includes("2024") &&
      compactMarkupText(heroMarkup).includes("1111") &&
      !heroEvidenceMarkup.includes('<a')) &&
      !heroMarkup.includes('class="event-status__meta"') &&
      interviewMarkup.includes('href="https://youtu.be/4H2fddBQ6VQ"') &&
      html.includes('class="proof-sources" id="proof-sources"'),
    `${lang}: первый экран содержит краткий прошлый результат, а интервью и источники доступны в своих разделах`,
  );
  const discussionActions = [
    findAnchorByClass(html, "header-cta"),
    findAnchorByClass(html, "site-nav__cta"),
  ];
  const footerDiaryAction = findAnchorByClass(html, "site-footer__cta");
  const latestRaceDayHref = heroStageStoryAction.match(/href="(#race-day-\d{2})"/u)?.[1];
  const footerArchiveAction = findAnchorByClass(html, "site-footer__archive");
  const publishedDays = [...html.matchAll(/<section\b[^>]*\bdata-published-stage\b/gu)].length;
  const hasPastDays = publishedDays > (planOnlyOpening ? 0 : 1);
  expect(
    (stageHomepage
      ? latestRaceDayHref && footerDiaryAction.includes(`href="${latestRaceDayHref}"`) &&
        compactMarkupText(footerDiaryAction) === compactMarkupText(heroStageStoryAction)
      : footerDiaryAction.includes('href="#diary"') &&
        compactMarkupText(footerDiaryAction) === (lang === "ru" ? "Читать дневник" : "Read the diary")) &&
      footerDiaryAction.includes('data-analytics-goal="diary_explore"') &&
      footerDiaryAction.includes('icon--up'),
    `${lang}: подвал ведёт к последней опубликованной истории, а до старта — к дневнику`,
  );
  expect(
    (hasPastDays
      ? html.includes('class="calendar-past-days" id="december-archive"') &&
        (planOnlyOpening ? !footerArchiveAction :
          footerArchiveAction.includes('href="#december-archive"') &&
          compactMarkupText(footerArchiveAction) === (lang === "ru" ? "Прошедшие дни" : "Previous days"))
      : !footerArchiveAction && !html.includes('class="calendar-past-days"') &&
        (!stageHomepage || html.includes('class="bike-calendar" id="december-archive"'))) &&
      !html.includes('class="december-archive section'),
    `${lang}: в календаре появляются только прошедшие дни, без отдельной полосы`,
  );
  const contactActions = [
    ...html.matchAll(
      /<a\b[^>]*class="[^"]*\bcontact-action\b[^"]*"[^>]*>[\s\S]*?<\/a>/gu,
    ),
  ].map(([anchor]) => anchor);
  expect(
    heroPlanAction.includes('href="#distance"') &&
      heroPlanAction.includes('data-analytics-goal="project_explore"') &&
      heroPlanAction.includes('icon--down') &&
      compactMarkupText(heroPlanAction) === actionCopy.plan &&
      (stageHomepage ? !heroDiaryAction && latestRaceDayHref && html.includes(`id="${latestRaceDayHref.slice(1)}"`) &&
      heroStageStoryAction.includes('icon--down') && (heroActionsMarkup.match(/<a\b/g) || []).length === 2
      : heroDiaryAction.includes('href="#diary"') &&
      heroDiaryAction.includes('data-analytics-goal="diary_explore"') &&
      heroDiaryAction.includes('icon--down') &&
      compactMarkupText(heroDiaryAction) === actionCopy.diary &&
      (heroActionsMarkup.match(/<a\b/g) || []).length === 2),
    `${lang}: главное действие ведёт к плану декабря, рядом остаётся вторичный переход в дневник`,
  );
  expect(
    !html.includes("data-diary-latest") &&
      !html.includes("data-timeline-now") &&
      html.indexOf('class="diary-stories__panels"') < html.indexOf('class="diary-archive"') &&
      html.includes(`class="diary-story__date" datetime="${diary.latest.date}"`),
    `${lang}: дневник должен начинаться с датированной записи, а выбор остальных идти после неё`,
  );
  expect(
    diaryTelegramAction.includes('href="https://t.me/') &&
      diaryTelegramAction.includes(
        'data-analytics-goal="diary_follow"',
      ) &&
      diaryTelegramAction.includes('target="_blank"') &&
      diaryTelegramAction.includes('rel="noopener noreferrer"') &&
      diaryTelegramAction.includes('icon--external') &&
      compactMarkupText(diaryTelegramAction) === actionCopy.diaryTelegram,
    `${lang}: вторичное действие дневника должно явно называть внешний переход в Telegram`,
  );
  expect(
    discussionActions.every(
      (anchor) =>
        anchor.includes('href="#partner-contact"') &&
        anchor.includes('data-analytics-goal="partner_interest"') &&
        compactMarkupText(anchor) === actionCopy.discuss,
    ) &&
      discussionActions[1].includes('icon--down'),
    `${lang}: каждое действие обсуждения участия должно вести в один контактный модуль с направленной SVG-иконкой`,
  );
  expect(
    contactActions.length === 2 &&
      contactActions[0].includes('href="mailto:') &&
      contactActions[0].includes('data-analytics-goal="contact_email"') &&
      compactMarkupText(contactActions[0]) === actionCopy.email &&
      contactActions[1].includes('href="https://t.me/') &&
      contactActions[1].includes('data-analytics-goal="contact_telegram"') &&
      compactMarkupText(contactActions[1]) === actionCopy.telegram,
    `${lang}: почта и Telegram должны оставаться двумя явно названными внешними каналами`,
  );
  expect(
    html.includes('<details class="nav-shell">') &&
      !html.includes('<details class="nav-shell" open>'),
    `${lang}: оглавление должно открываться по запросу, а не занимать шапку списком по умолчанию`,
  );
  const heroMediaControls =
    html.match(
      /<div class="hero__media-controls">([\s\S]*?)<\/div>/u,
    )?.[1] || "";
  expect(
    planOnlyOpening ? !heroMarkup.includes("data-video-toggle") :
      heroMediaControls.includes("data-video-toggle") && !heroMediaControls.includes("data-sound-toggle"),
    `${lang}: управление фоновым видео должно оставаться отдельным контролом первого экрана`,
  );
  const distanceIndex = html.indexOf('id="distance"');
  const rideIndex = html.indexOf('id="ride-2024"');
  const diaryIndex = html.indexOf('id="diary"');
  const athleteIndex = html.indexOf('id="viktor"');
  const diaryMarkup = html.slice(diaryIndex, athleteIndex);
  const filmTag = html.match(/<video\b[^>]*\bdata-film-video\b[^>]*>/su)?.[0] || '';
  expect(
    rideIndex > distanceIndex && diaryIndex > rideIndex && athleteIndex > diaryIndex &&
      (html.match(/\bdata-film-chapter="/g) || []).length === 4 &&
      html.includes('data-film-total') && html.includes('38:36') && html.includes('27:13') &&
      html.includes('data-montage-url=') && html.includes('data-sources-url=') &&
      html.includes('data-film-route points="') && html.includes('ride-film-description') &&
      /\bmuted\b/u.test(filmTag) && /\bplaysinline\b/u.test(filmTag) &&
      /\bpreload="none"/u.test(filmTag) && !/\bautoplay\b/u.test(filmTag) &&
      (stageHomepage === html.includes('<details class="ride-archive" data-linked-disclosure>')) &&
      !html.includes('data-presence-audio') && !html.includes('audio-scene-'),
    `${lang}: архивный заезд стоит между календарём и дневником, сохраняет длительности и маршрут без JavaScript; видео и его родной звук включаются зрителем`,
  );
  const heroVideoTag =
    html.match(/<video\b[^>]*\bdata-hero-video\b[^>]*>/su)?.[0] || "";
  const currentDayTag = html.slice(html.indexOf(heroMarkup) + heroMarkup.length).trimStart()
    .match(/^<section data-current-day\b[^>]+>/u)?.[0] || "";
  expect(
    planOnlyOpening
      ? !heroVideoTag && heroMarkup.includes('class="start-hero__still"') &&
        openingDate && projectPlan.segments.some(segment => segment.startDate <= openingDate && openingDate <= segment.endDate) &&
        !heroMarkup.includes("data-stage-complete") &&
        compactMarkupText(heroMarkup).includes(lang === "ru" ? "Кадр из фильма «1111» · 2024" : "Still from the film “1111” · 2024") &&
        latestRaceDayHref && !currentDayTag &&
        html.indexOf(`id="${latestRaceDayHref.slice(1)}"`) > html.indexOf('id="december-archive"') &&
        html.includes('id="life-story-01"')
      : /\bmuted\b/u.test(heroVideoTag) &&
        /\bplaysinline\b/u.test(heroVideoTag) &&
        /\bposter="[^"]+"/u.test(heroVideoTag) &&
        !/\bautoplay\b/u.test(heroVideoTag) &&
        (!stageHomepage || (
          (latestRaceDayHref !== '#race-day-01' || (
            heroMarkup.includes('assets/december-day-01/hero.mp4') &&
            heroMarkup.includes('assets/december-day-01/hero-mobile.mp4')
          )) &&
          latestRaceDayHref && currentDayTag.includes(`id="${latestRaceDayHref.slice(1)}"`) &&
          html.includes('id="life-story-01"')
        )),
    `${lang}: первый экран с планом указывает происхождение архивного кадра и ведёт к реальной истории, а экран с материалами дня сохраняет тихое видео и свою галерею`,
  );
  expect(
    (html.match(/\bdata-theme-option="/g) || []).length === 6 &&
      !html.includes('class="header-theme"'),
    `${lang}: тема должна быть доступна в общем меню и подвале в трёх явных режимах без отдельного dropdown`,
  );
  expect(
    (html.match(/\bdata-status-day\b/g) || []).length === 31,
    `${lang}: шкала статуса должна отражать все 31 день проекта`,
  );
  expect(
    (html.match(/class="partner-format"/g) || []).length === 3 &&
      (html.match(/class="partners__process"/g) || []).length === 1 &&
      (html.match(/class="partner-proof__link"/g) || []).length === 1,
    `${lang}: партнёрский сценарий должен содержать три формата, краткое пояснение у контакта и одну ссылку на доказательства`,
  );
  expect(
    html.includes('id="interviews"') &&
      html.includes('class="interviews__archive"') &&
      html.includes('class="interview-grid interview-grid--archive"') &&
      (html.match(/class="interview-card(?:\s|")/g) || []).length === 8 &&
      (html.match(/interview-card--featured/g) || []).length === 1 &&
      (html.match(/interview-card--index/g) || []).length === 7,
    `${lang}: интервью должны содержать один главный выпуск и индекс остальных семи`,
  );
  expect(
    html.includes('class="partners__intro"') &&
      html.includes('class="partners__pitch"') &&
      html.includes('class="partners__offer"') &&
      html.includes('class="partners__closing"') &&
      html.includes('class="partners__cta"') &&
      html.includes("data-partner-countdown") &&
      html.indexOf('class="partner-formats"') <
        html.indexOf('class="partners__closing"'),
    `${lang}: партнёрский экран должен собираться из вводной, редакционной матрицы и общего финального блока`,
  );
  expect(
    !html.includes('class="partners__discussion"') &&
      (html.match(/class="partners__channels"[\s\S]*?<\/div>/u)?.[0].match(
        /<a\b/gu,
      ) || []).length === 2,
    `${lang}: финальный контакт должен выделять два канала связи без повтора партнёрских направлений`,
  );
  expect(
    html.includes('class="site-footer__after-credits"') &&
      html.includes("data-footer-countdown"),
    `${lang}: в подвале должна быть послетитровая реплика`,
  );
  expect(
    html.includes('id="diary"') &&
      html.includes('class="diary-live section-heading"') &&
      !html.includes("data-diary-countdown") &&
      !html.includes("data-diary-latest") &&
      html.includes('data-analytics-goal="diary_follow"') &&
      html.includes('<nav class="diary-archive" id="diary-archive" aria-labelledby="diary-archive-title">') &&
      html.includes('<h3 class="diary-archive__title" id="diary-archive-title">') &&
      html.includes('class="diary-stories" data-diary-stories') &&
      diary.entries.every(
        (entry) =>
          html.includes(entry.href) &&
          html.includes(`assets/${entry.image}`) &&
          entry.media.every(
            (media) =>
              html.includes(`assets/${media.src}`) &&
              (!media.poster || html.includes(`assets/${media.poster}`)),
          ),
      ) &&
      (html.match(/data-diary-video(?=\s|>)/g) || []).length ===
        diaryVideoCount &&
      (html.match(/data-diary-video-play(?=\s|>)/g) || []).length ===
        diaryVideoCount &&
      (diaryMarkup.match(/data-diary-image(?=\s|>)/g) || []).length ===
        diaryImageCount &&
      (diaryMarkup.match(/data-diary-gallery(?=\s|>)/g) || []).length ===
        diary.entries.length &&
      (diaryMarkup.match(/data-diary-media-panel(?=\s|>)/g) || []).length ===
        diaryMedia.length &&
      (diaryMarkup.match(/data-diary-media-tab(?=\s|>)/g) || []).length ===
        diaryMediaTabCount &&
      html.includes("data-diary-media-position-current") &&
      html.includes("data-diary-media-previous") &&
      html.includes("data-diary-media-next") &&
      !html.includes("data-diary-story-position-current") &&
      (html.match(/data-diary-story-link(?=\s|>)/g) || []).length ===
        diary.entries.length &&
      (html.match(/data-diary-story-panel/g) || []).length ===
        diary.entries.length &&
      (diaryMarkup.match(/class="diary__fact"/g) || []).length === diaryFactCount &&
      (html.match(/data-project-phase-item="/g) || []).length === 3,
    `${lang}: дневник должен соединять живой путь к старту, все структурированные записи и три состояния проекта`,
  );
  expect(
    normalizedVisibleText.includes("10:40") &&
      (lang === "ru"
        ? html.includes("1\u00a0августа\u00a0— ББК") &&
          !normalizedVisibleText.includes("3000 метров за 10:39.37") &&
          normalizedVisibleText.includes("10:39.37") &&
          normalizedVisibleText.includes("3:33/км")
        : normalizedVisibleText.includes("August 1 — Battle of Running Clubs") &&
          !normalizedVisibleText.includes("3000 metres in 10:39.37") &&
          normalizedVisibleText.includes("10:39.37") &&
          normalizedVisibleText.includes("3:33/km")),
    `${lang}: запись ББК должна сохранять результат и авторский рассказ о прогнозе 10:40`,
  );
  const diaryHeadingTags = [...html.matchAll(/<h3\b[^>]*\bid="diary-entry-title-[^"]+"[^>]*>/gu)];
  expect(
    diaryHeadingTags.length > 0 && diaryHeadingTags.every(([tag]) => !tag.includes("data-optical-start")),
    `${lang}: текстовые заголовки записей не должны наследовать оптическую компенсацию Micra`,
  );
  expect(
    html.includes('class="proof-sources"') &&
      html.includes("https://vkvideo.ru/video-224465212_456239107") &&
      [87, 90, 91, 94, 97].every((suffix) =>
        html.includes(`https://vkvideo.ru/video-224465212_4562390${suffix}`),
      ),
    `${lang}: доказательный слой должен ссылаться на пять серий и фильм`,
  );
  const calendarDisclosure = html.match(/<details\b[^>]*\bdata-calendar-details\b[^>]*>/u)?.[0] || "";
  expect(
    html.includes('class="bike-calendar"') &&
      calendarDisclosure.includes('class="bike-calendar__details calendar-program"') &&
      /\sopen(?=\s|>)/u.test(calendarDisclosure) &&
      html.includes('data-calendar-ready="false"') &&
      html.includes('data-calendar-near-days="30"') &&
      html.includes("data-calendar-current") &&
      (html.match(/data-calendar-phase-copy/g) || []).length === 2 &&
      (html.match(/class="calendar-program__row calendar-program__row--/g) || [])
        .length === projectPlan.segments.length &&
      (html.match(/id="calendar-segment-\d{2}"/g) || []).length ===
        projectPlan.segments.length &&
      (html.match(/<li class="calendar-poster__row/g) || []).length ===
      (stageHomepage ? 0 : projectPlan.specialSequenceKm.length) &&
      projectPlan.specialSequenceKm.every((distance) =>
        html.includes(`>${distance}</strong>`),
      ),
    `${lang}: полный календарь раскрыт в исходном HTML и содержит все сегменты плана`,
  );
  let plannedDistance = 0;
  const expectedCumulative = projectPlan.segments.map((segment) => plannedDistance += segment.totalDistanceKm);
  const actualCumulative = [...html.matchAll(/data-plan-cumulative="(\d+)"/gu)].map(([, value]) => Number(value));
  expect(
    JSON.stringify(actualCumulative) === JSON.stringify(expectedCumulative) &&
      actualCumulative.at(-1) === projectPlan.targetDistanceKm,
    `${lang}: накопительный план должен вычисляться из канонических сегментов и завершаться один раз`,
  );
  expect(
    /class="hero-peaks(?: has-confirmed-distance)?"/u.test(heroMarkup) &&
      (html.match(/data-date="2026-12-/g) || []).length === 5,
    `${lang}: первый экран должен показывать пять календарных вершин`,
  );
  const finalStage = projectPlan.segments.at(-1);
  const finalRowId = `calendar-segment-${String(projectPlan.segments.length).padStart(2, "0")}`;
  const finalRow = html.match(new RegExp(`<article\\b[^>]*id="${finalRowId}"[\\s\\S]*?<\\/article>`, "u"))?.[0] || "";
  const finalRange = lang === "ru" ? "29–31 декабря" : "December 29–31";
  const finalPoster = html.match(/<li class="calendar-poster__row calendar-poster__row--final"[\s\S]*?<\/li>/u)?.[0] || "";
  expect(
    finalRow.includes('data-calendar-kind="special"') &&
      finalRow.includes(`data-calendar-start="${finalStage.startDate}"`) &&
      finalRow.includes(`data-calendar-end="${projectPlan.period.finishDate}"`) &&
      finalRow.includes(finalRange) &&
      finalRow.includes(`>${finalStage.totalDistanceKm}</strong>`) &&
      finalRow.includes(`data-plan-cumulative="${projectPlan.targetDistanceKm}"`) &&
      (stageHomepage ? heroMarkup.includes(`href="#${finalRowId}"`) :
        finalPoster.includes(`href="#${finalRowId}"`) && finalPoster.includes(finalRange)),
    `${lang}: у финального заезда на афише и в календаре один интервал 29–31 декабря и один итог`,
  );
  expect(
    html.includes("54\u00a0×\u00a036"),
    `${lang}: передача 54 × 36 должна оставаться одним типографическим атомом`,
  );
  expect(
    staticAnalyticsGoals.every((goal) => analyticsGoalIdSet.has(goal)),
    `${lang}: HTML не должен отправлять цели вне единого реестра Метрики`,
  );
  expect(
    embeddedAnalyticsRegistry &&
      JSON.stringify(JSON.parse(embeddedAnalyticsRegistry)) ===
        JSON.stringify(analyticsRegistry),
    `${lang}: страница должна получать точный машиночитаемый реестр целей Метрики`,
  );
  expect(
    [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].every(([link]) =>
      /\brel="noopener noreferrer"/.test(link),
    ),
    `${lang}: внешние ссылки в новой вкладке должны быть безопасными`,
  );

  if (lang === "ru") {
    expect(
      ["13–14 декабря", "20–21 декабря", finalRange].every(
        (range) => html.includes(range),
      ) && !/>\d{1,2}–\d{1,2} декабрь</u.test(html),
      "ru: диапазоны календаря должны использовать родительный падеж месяца",
    );
    expect(
      !textFragments.some((fragment) =>
        /(?<![\p{L}\p{N}])(?:а|в|во|до|за|и|из|к|ко|на|не|о|об|от|по|с|со|у) (?=[\p{L}\p{N}«])/u.test(
          fragment,
        ),
      ),
      "ru: короткие предлоги и союзы не должны оставаться в конце строки",
    );
    expect(
      !/\b(?:а|в|во|до|за|и|из|к|ко|на|не|о|об|от|по|с|со|у) (?=[\p{L}\p{N}«])/u.test(
        visibleText,
      ),
      "ru: типограф должен связывать короткие предлоги со следующим словом",
    );
    expect(
      visibleText.includes("11 111 км"),
      "ru: масштаб проекта должен иметь типографские разделители",
    );
    expect(
      visibleText.includes("≈1,3 млн") &&
        visibleText.includes("92,8 тыс.") &&
        normalizedVisibleText.includes("Просмотры проверены 9 сентября 2026"),
      "ru: просмотры сериала и фильма должны быть актуальными и датированными",
    );
    expect(
      visibleText.includes("Экипировка") &&
        visibleText.includes("Технологии") &&
        visibleText.includes("Медиа"),
      "ru: названия партнёрских направлений должны оставаться короткими",
    );
    expect(
      headerNavigation.includes('href="#diary"') &&
        visibleText.includes("Дневник подготовки") &&
        !visibleText.includes(">Дневник подготовки Виктора<"),
      "ru: живой дневник и послетитровая ссылка должны вести к пути без повтора имени героя",
    );
    expect(
      visibleText.includes("О герое") &&
        visibleText.includes("Сообщество") &&
        visibleText.includes("Движение") &&
        visibleText.includes("Вместе") &&
        visibleText.includes("Фото — Женя Ханай") &&
        normalizedVisibleText.includes("19 июня 2026"),
      "ru: фотосерия о герое должна сохранять утверждённые главы, авторство и даты",
    );
  } else {
    expect(
      !textFragments.some((fragment) =>
        /\b(?:a|an|and|at|by|for|in|of|on|or|the|to) (?=[A-Za-z0-9“])/u.test(
          fragment,
        ),
      ),
      "en: короткие служебные слова должны держаться со следующим словом",
    );
    expect(
      visibleText.includes("December 1, 2026"),
      "en: полная дата должна быть неразрывной",
    );
    expect(
      visibleText.includes("Equipment") &&
        visibleText.includes("Technology") &&
        visibleText.includes("Media"),
      "en: названия партнёрских направлений должны оставаться короткими",
    );
    expect(
      headerNavigation.includes('href="#diary"') &&
        visibleText.includes("Training diary") &&
        !html.includes(">Victor’s training diary<"),
      "en: the live diary and after-credits route must express the journey without repeating Victor’s name",
    );
    expect(
      visibleText.includes("≈1.3M") &&
        visibleText.includes("92.8k") &&
        normalizedVisibleText.includes("View counts checked September 9, 2026"),
      "en: series and film views must be current and dated",
    );
    expect(
      visibleText.includes("About Victor") &&
        visibleText.includes("Community") &&
        visibleText.includes("Motion") &&
        visibleText.includes("Together") &&
        visibleText.includes("Photography — Zhenya Khanai") &&
        normalizedVisibleText.includes("June 19, 2026"),
      "en: the Victor photo story must preserve the approved chapters, credit and dates",
    );
  }

  expect(
    !html.includes("fonts.googleapis.com") &&
      !html.includes("fonts.gstatic.com") &&
      !html.includes("family=Manrope"),
    `${lang}: основной шрифт должен загружаться локально без внешнего font-сервиса`,
  );
  expect(
    !headerNavigation.includes("data-motion-option") &&
      !headerNavigation.includes("data-analytics-option") &&
      (headerNavigation.match(/data-theme-option=/g) || []).length === 3 &&
      (headerNavigation.match(/data-language-switch/g) || []).length === 1 &&
      (html.match(/data-theme-option=/g) || []).length === 6 &&
      (html.match(/data-language-switch/g) || []).length === 2,
    `${lang}: полноэкранное меню должно оставлять только близко сгруппированные язык и тему, дублируемые в подвале`,
  );
}

const generatedHtml = (
  await Promise.all([...pages.map(([, path]) => path), resolve(outputRoot, "birthday/index.html"), resolve(outputRoot, "en/birthday/index.html")].map(path => readFile(path, "utf8")))
).join("\n");
const css = await readFile(resolve(outputRoot, "assets/styles.css"), "utf8");
const app = (await Promise.all(["app.js", "hero-media.js"].map(name => readFile(resolve(outputRoot, "assets", name), "utf8")))).join("\n");
const referencedAssetNames = new Set([
  ...`${generatedHtml}\n${css}`.matchAll(
    /\bassets\/([a-z0-9][a-z0-9._/-]*)/giu,
  ),
  ...css.matchAll(/url\(["']?\.\/([a-z0-9][a-z0-9._/-]*)/giu),
].map((match) => match[1]));
// Follow local ESM imports as well as direct HTML/CSS references.
for (const assetName of referencedAssetNames) {
  if (!assetName.endsWith(".js")) continue;
  const source = await readFile(resolve(outputRoot, "assets", assetName), "utf8");
  for (const [, dependency] of source.matchAll(/(?:from |new URL\()["'](\.\/[^"'?]+\.js)(?:\?[^"']*)?["']/gu)) {
    referencedAssetNames.add(posix.join(posix.dirname(assetName), dependency));
  }
  if (/^vendor\/morphicons-[\d.]+\/dom\.js$/u.test(assetName)) {
    referencedAssetNames.add(posix.join(posix.dirname(assetName), "LICENSE"));
  }
}
const builtAssetNames = await listRelativeFiles(resolve(outputRoot, "assets"));
const missingAssetNames = [...referencedAssetNames].filter(
  (assetName) => !builtAssetNames.includes(assetName),
);
const unreferencedAssetNames = builtAssetNames.filter(
  (assetName) => !referencedAssetNames.has(assetName),
);
for (const [, goal] of app.matchAll(/\breachGoal\("([a-z0-9_-]+)"/g)) {
  triggeredAnalyticsGoals.add(goal);
}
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
const sourceStyleManifest = await readFile(resolve("src/assets/styles.css"), "utf8");
const sourceStyleBundle = (
  await Promise.all(
    styleModuleNames.map((file) =>
      readFile(resolve("src/assets/styles", file), "utf8"),
    ),
  )
).join("") + "\n" + await readFile(resolve("public-previews/december/assets/five-days/current-day.css"), "utf8");
const themeInitSource = await readFile(resolve("src/assets/theme-init.js"), "utf8");
const [logoSvg, faviconAdaptive, faviconLight, faviconDark] = await Promise.all(
  ["logo.svg", "favicon-adaptive.svg", "favicon-light.svg", "favicon-dark.svg"].map(
    (file) => readFile(resolve(outputRoot, `assets/${file}`), "utf8"),
  ),
);
const svgPaths = (svg) => [...svg.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map(([, path]) => path);
const normalizeCss = (value) => value.replace(/\s+/g, " ").trim();
const normalizedCss = normalizeCss(css);
const productionGlassMaterial = normalizeCss(`
  --glass-material:
    linear-gradient(135deg, rgba(18, 67, 49, 0.26), rgba(2, 24, 17, 0.18)),
    linear-gradient(rgba(241, 245, 237, 0.035), rgba(241, 245, 237, 0)),
    linear-gradient(rgba(2, 30, 21, 0.72), rgba(2, 24, 17, 0.72));
  --glass-border: rgba(217, 226, 217, 0.24);
  --glass-filter: blur(22px) saturate(1.16);
  --glass-shadow: 0 1.25rem 3.5rem rgba(0, 0, 0, 0.18);
`);
const diaryRule = css.match(/\.diary\s*\{([^}]*)\}/s)?.[1] || "";
const mobileNavLinkRules = [
  ...css.matchAll(/\.site-nav__link\s*\{([^}]*)\}/gs),
].map(([, rule]) => rule);
const typographyRoleTokens = [
  "--type-display-hero",
  "--type-number-total",
  "--type-chapter",
  "--type-chapter-compact",
  "--type-copy",
  "--type-copy-lead",
  "--type-service",
  "--type-service-strong",
];
const retiredTypographyTokens = [
  "--type-micro",
  "--type-label",
  "--type-action",
  "--type-caption",
  "--type-body",
  "--type-body-large",
  "--type-lead",
  "--type-display-section",
  "--type-metric-",
];
const viewportOnlyTypeClamps =
  sourceStyleBundle.match(
    /font-size:\s*clamp\([^;]*,\s*-?(?:\d+\.?\d*|\.\d+)vw\s*,/g,
  ) || [];
const mobileMicraHeadingRule = css.match(
  /\.manifesto h2,\s*\.section-heading h2,\s*\.section-heading--compact > h2,\s*\.diary-live__copy h2,\s*\.athlete__copy h2,\s*\.proof h2,\s*\.interviews__heading h2,\s*\.partners h2,\s*\.partners__cta,\s*\.site-footer h2\s*\{([^}]*)\}/s,
)?.[1] || "";

expect(
  sourceStyleManifest ===
    `${styleModuleNames.map((file) => `@import "./styles/${file}";`).join("\n")}\n` &&
    sourceStyleBundle === css,
  "css: исходные модули должны без дрейфа собираться в один production styles.css",
);
expect(
  !/barlow|number-font-trial/i.test(
    `${sourceStyleManifest}\n${sourceStyleBundle}\n${themeInitSource}`,
  ),
  "typography: production должен использовать Micra без скрытого Barlow-режима",
);
expect(
  projectPlanErrors.length === 0 &&
    validateProjectPlan({ ...projectPlan, unconfirmedFacts: [] }).length === 0 &&
    projectPlan.targetDistanceKm === 11111 &&
    projectPlan.specialSequenceKm.join("→") === "333→555→777→999→1111",
  `plan: календарь, сумма и последовательность специальных этапов должны проходить каноническую проверку${projectPlanErrors.length ? ` (${projectPlanErrors.join("; ")})` : ""}`,
);
expect(
  projectStatusErrors.length === 0 &&
    app.includes("[data-status-update-text]") &&
    app.includes("[data-status-source]") &&
    app.includes("dataset.liveSourceUrl"),
  `status: схема, локали, HTTPS-источник и вывод подтверждённого обновления должны быть валидны${projectStatusErrors.length ? ` (${projectStatusErrors.join("; ")})` : ""}`,
);
expect(
  css.includes("hanging-punctuation: first allow-end last") &&
    /@media \(max-width:\s*640px\)[\s\S]*?\.proof h2\s*\{[^}]*hanging-punctuation:\s*none/s.test(
      css,
    ),
  "css: висячая пунктуация должна оставаться progressive enhancement без выхода кавычек на мобильном proof-заголовке",
);
expect(
  typographyRoleTokens.every((token) =>
    new RegExp(`${token}:\\s*clamp\\([^;]*calc\\(`, "s").test(css),
  ) &&
    retiredTypographyTokens.every((token) => !sourceStyleBundle.includes(token)) &&
    viewportOnlyTypeClamps.length === 0 &&
    css.includes("--leading-chapter: 1.02") &&
    css.includes("--leading-copy: 1.55") &&
    css.includes("--measure-lead: 42ch") &&
    css.includes("--measure-copy: 62ch"),
  `typography: четыре роли должны иметь rem + viewport scale, общие интервалы и меры без старых токенов${viewportOnlyTypeClamps.length ? ` (${viewportOnlyTypeClamps.join("; ")})` : ""}`,
);
expect(
  css.includes('[data-optical-start][data-optical-leading="1"]') &&
    app.includes('document.querySelectorAll("[data-optical-start]")') &&
    css.includes("--micra-leading-one-shift") &&
    /\.event-status__value\s*\{[^}]*--optical-start-shift:\s*var\(--micra-leading-glyph-shift\)/s.test(
      css,
    ),
  "typography: крупные числа должны подключать единую оптическую компенсацию начальной единицы",
);
expect(
  css.includes("--leading-mobile-micra: 1.12") &&
    mobileMicraHeadingRule.includes(
      "line-height: var(--leading-mobile-micra)",
    ),
  "typography: крупные мобильные заголовки Micra должны использовать один проверенный интерлиньяж",
);
expect(
  /font-family:\s*"Commissioner"[\s\S]*?Commissioner-Cyrillic\.woff2[\s\S]*?font-weight:\s*400 800/s.test(
    css,
  ) &&
    /font-family:\s*"Commissioner"[\s\S]*?Commissioner-Latin\.woff2[\s\S]*?font-weight:\s*400 800/s.test(
      css,
    ),
  "css: Commissioner должен быть локальным variable-шрифтом для кириллицы и латиницы",
);
expect(
  css.includes("text-wrap: balance") && css.includes("text-wrap: pretty"),
  "css: отсутствуют правила балансировки заголовков и абзацев",
);
expect(
  app.includes('statusTimeline = "calendar"') &&
    app.includes("now.getMonth() + 1"),
  "js: предстартовая шкала должна показывать текущий календарный месяц",
);
expect(
  css.includes(
    '.event-status__rail[data-status-timeline="calendar"] span:nth-child(12)',
  ),
  "css: декабрь должен завершать календарную шкалу красной зоной",
);
expect(
  /\.calendar-poster\s*\{[^}]*container:\s*poster\s*\/\s*inline-size[^}]*display:\s*grid/s.test(css) &&
    css.includes(".calendar-poster__row--final::before") &&
    css.includes("background: var(--acid)") &&
    /@media \(max-width:\s*720px\)[\s\S]*?\.calendar-poster__row\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s.test(css) &&
    css.includes(":root.text-enlarged .calendar-program__row"),
  "css: афиша должна использовать общий акцент, вертикальный ритм на телефоне и reflow при увеличении текста",
);
expect(
  !css.includes("--icon-motion-") &&
    css.includes("--duration-feedback:") &&
    css.includes("@media (hover: hover) and (pointer: fine)"),
  "css: hover использует общую обратную связь без смещения стрелок и только для точного указателя",
);
expect(
  css.includes(".contacts a:hover") &&
    css.includes(".site-footer__utility a:hover"),
  "css: текстовые действия должны иметь единое hover-состояние",
);
expect(
  /\.site-footer__nav\s*\{[^}]*grid-template-columns:\s*repeat\(2,[^}]*grid-template-rows:\s*auto repeat\(4,[^}]*grid-auto-flow:\s*column/s.test(
    sourceStyleBundle,
  ) &&
    /:root\.text-enlarged \.site-footer__nav\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)[^}]*grid-template-rows:\s*none[^}]*grid-auto-flow:\s*row/s.test(
      sourceStyleBundle,
    ),
  "css: навигация футера должна читаться 01–04 и 05–08 по колонкам, а при 200% — линейно",
);
expect(
  css.includes(".site-footer__cta:hover") &&
    css.includes(".partners__channels a:hover") &&
    css.includes(":is(.adventure-card, .interview-card):hover"),
  "css: партнёрские и редакционные действия должны иметь ясное интерактивное состояние",
);
expect(
  css.includes(".diary__media") &&
    css.includes(".diary-media__panel--image > img") &&
    css.includes("object-fit: var(--diary-image-fit, contain)") &&
    css.includes("align-self: start") &&
    css.includes(".diary-media__rail") &&
    css.includes(".diary-archive__link") &&
    css.includes(".proof-sources__grid") &&
    css.includes(".interview-card--index .interview-card__media") &&
    css.includes(".partners__process") &&
    css.includes("overscroll-behavior-x: contain") &&
    css.includes("scroll-snap-stop: always") &&
    css.includes("touch-action: pan-x") &&
    generatedHtml.includes("data-diary-story-link") &&
    Object.values(diaryByLocale).every((diary) =>
      diary.entries.every((entry) =>
        generatedHtml.includes(`class="diary-story__date" datetime="${entry.date}"`))),
  "css: дневник, источники, мобильный индекс интервью и партнёрский процесс должны быть оформлены",
);
expect(
  /\.hero__content\s*\{[^}]*position:\s*relative[^}]*z-index:\s*1[^}]*isolation:\s*isolate/s.test(
    css,
  ) &&
    /\.hero__kicker,\s*\.hero__intro\s*\{[^}]*z-index:\s*1[^}]*transform:\s*translateZ\(0\)/s.test(
      css,
    ) &&
    /\[data-footer-countdown-value\]\s*\{[^}]*justify-items:\s*end/s.test(
      css,
    ),
  "mobile: текст hero должен иметь стабильный paint-layer, а число футера — примыкать к подписи справа",
);
expect(
  /@media \(max-width:\s*640px\)[\s\S]*?\.hero__intro\s*\{[^}]*font-weight:\s*400/s.test(
    css,
  ),
  "mobile: вводный текст hero должен быть обычного веса",
);
expect(
  normalizedCss.split(productionGlassMaterial).length === 3 &&
    (css.match(/background:\s*var\(--glass-material\)/g) || []).length >= 6 &&
    css.includes(".site-header:has(.nav-shell[open])::before") &&
    !css.includes("--panel-material:") &&
    !css.includes("--glass-surface-soft:") &&
    !css.includes("--glass-surface-strong:"),
  "css: материал должен буквально совпадать с production-рецептом во всех темах",
);
expect(
  [faviconAdaptive, faviconLight, faviconDark].every(
    (svg) =>
      svg.includes('viewBox="0 0 512 231"') &&
      JSON.stringify(svgPaths(svg)) === JSON.stringify(svgPaths(logoSvg)),
  ) &&
    faviconAdaptive.includes("prefers-color-scheme: dark") &&
    faviconLight.includes('fill="#000"') &&
    faviconDark.includes('fill="#fff"'),
  "favicon: полный знак из logo.svg должен сохранять точный кроп и контраст в system/light/dark",
);
expect(
  !app.includes("data-sound-player") &&
    !app.includes("data-presence-player") &&
    !css.includes(".audio-story") &&
    !css.includes(".ride-replay") &&
    !app.includes("data-distance-story") &&
    !app.includes("data-distance-total") &&
    !generatedHtml.includes("audio-scene-") &&
    generatedHtml.includes("data-film-video") &&
    /padding-top:\s*var\(--section-space\)/.test(
      diaryRule,
    ) &&
    mobileNavLinkRules.some((rule) => /border:\s*0/.test(rule)) &&
    !/\.site-nav__live\s*\{[^}]*border-bottom:\s*1px solid var\(--line-light\)/s.test(
      css,
    ) &&
    !/\.site-nav__utility\s*\{[^}]*border-top:\s*1px solid var\(--line-light\)/s.test(
      css,
    ) &&
    /\.partners__stage\s*\{[^}]*isolation:\s*isolate/s.test(css) &&
    /\.partners__stage-media\s*\{[^}]*position:\s*absolute/s.test(css) &&
    !/\.partners::(?:before|after)\s*\{[^}]*grid-row:/s.test(css),
  "css: удалённые триатлонные сценарии не должны оставаться в JS/HTML, а разделители — дублировать смысловые границы",
);
expect(
  (css.match(/:root\.theme-dark\s*\{/g) || []).length === 1 &&
    !css.includes(':root[data-theme="dark"]') &&
    !css.includes("@media (prefers-color-scheme: dark)") &&
    app.includes("syncResolvedTheme") &&
    app.includes('classList.toggle(\n    "theme-dark"'),
  "theme: ночные токены должны иметь один источник и единый resolved-theme класс",
);
expect(
  css.includes("@media (prefers-reduced-motion: reduce)") &&
    /matchMedia\(\s*"\(prefers-reduced-motion: reduce\)"\s*,?\s*\)/s.test(app) &&
    app.includes('classList.toggle(\n    "motion-reduced"') &&
    app.includes("heroVideo.pause()"),
  "motion: reduced-motion должен отключать автоматическое движение и останавливать первый экран",
);
expect(
  css.includes(":focus-visible") &&
    css.includes("outline: 3px solid var(--focus-ring, var(--acid))"),
  "css: клавиатурный фокус должен оставаться заметным",
);
expect(
  css.includes('--body: "Commissioner"') &&
    css.includes("--sans: var(--body)") &&
    !css.includes('--body: "Manrope"'),
  "css: основной и нейтральный текстовые слои должны использовать Commissioner",
);
expect(
  analyticsRegistry.counterId === 111159425 &&
    new Set(analyticsGoalIds).size === analyticsGoalIds.length &&
    JSON.stringify([...analyticsGoalIds].sort()) ===
      JSON.stringify([...requiredAnalyticsGoals].sort()) &&
    analyticsGoalIds.every((goal) => triggeredAnalyticsGoals.has(goal)) &&
    [...triggeredAnalyticsGoals].every((goal) => analyticsGoalIdSet.has(goal)) &&
    analyticsRegistry.goals.every(
      ({ id, params }) =>
        /^[a-z0-9_-]+$/.test(id) &&
        Array.isArray(params) &&
        params.every(
          (param) =>
            ["chapter", "language", "location", "phase", "theme"].includes(
              param,
            ),
        ),
    ) &&
    app.includes("analyticsSafeValue") &&
    app.includes("analyticsGoals.get(goal)") &&
    app.includes("https://mc.yandex.ru/metrika/tag.js?id=") &&
    app.includes('window.ym(analyticsRegistry.counterId, "init"') &&
    app.includes('window.ym(analyticsRegistry.counterId, "destruct"') &&
    app.includes('localStorage.getItem("analytics") !== "off"'),
  "analytics: полный privacy-safe реестр должен точно совпадать с реальными HTML/JS-триггерами",
);
expect(
  new Set(documentedAnalyticsGoalIds).size === documentedAnalyticsGoalIds.length &&
    JSON.stringify([...documentedAnalyticsGoalIds].sort()) ===
      JSON.stringify([...analyticsGoalIds].sort()),
  "analytics: человекочитаемая документация должна перечислять ровно цели машиночитаемого реестра",
);
expect(
  missingAssetNames.length === 0 && unreferencedAssetNames.length === 0,
  `build: production должен содержать ровно используемые HTML/CSS/JS-ассеты${missingAssetNames.length ? `; отсутствуют: ${missingAssetNames.join(", ")}` : ""}${unreferencedAssetNames.length ? `; не используются: ${unreferencedAssetNames.join(", ")}` : ""}`,
);
expect(
  app.includes('diaryStories.classList.add("has-diary-stories")') &&
    app.includes("showDiaryEntry") &&
    app.includes('window.addEventListener("hashchange", () => revealDiaryHash(true))') &&
    app.includes('history.pushState(null, "", link.hash)') &&
    app.includes('document.querySelectorAll("[data-diary-gallery]")') &&
    app.includes("activateMedia") &&
    app.includes("[data-diary-media-next]") &&
    app.includes('document.querySelectorAll("[data-diary-video]")') &&
    app.includes('diaryVideoFrame.classList.add("has-custom-control")') &&
    app.includes("diaryVideo.controls = true"),
  "js: дневник должен переключать доступные записи и прогрессивно возвращать нативное управление видео",
);
expect(
  app.includes("heroVideoSources") &&
    app.includes('source.addEventListener("error", handleHeroVideoSourceError)') &&
    app.includes("videoToggle.hidden = true"),
  "js: отказ всех подходящих hero-video источников должен оставлять постер без ложного управления",
);
expect(
  app.includes("document.body.dataset.projectPhase = projectPhase") &&
    app.includes("document.body.dataset.calendarPhase = calendarPhase") &&
    app.includes("phaseFixtureDates") &&
    app.includes('near: "2026-11-15T12:00:00+03:00"') &&
    app.includes('calendarFixture === "confirmed"') &&
    app.includes('calendarPhase !== "far"') &&
    app.includes('window.addEventListener("hashchange", revealLinkedDisclosure)') &&
    app.includes('segment.setAttribute("aria-current", "step")') &&
    app.includes('reachGoal("calendar_open", { phase: calendarPhase })') &&
    app.includes("localFixtureHost") &&
    app.includes("document.body.dataset.phaseFixture = phaseFixture") &&
    app.includes('requestedTextScale === "200"') &&
    css.includes('html[data-text-fixture="200"]') &&
    app.includes("[data-project-phase-item]") &&
    app.includes("[data-phase-copy]"),
  "js: календарь должен различать дальнюю и ближнюю подготовку, текущий этап и архив с локальными детерминированными fixtures",
);

if (failures.length > 0) {
  console.error(failures.map((failure) => `- ${failure}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log("Content, typography, and structure checks passed.");
}
