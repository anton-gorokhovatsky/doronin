const requestParameters = new URLSearchParams(window.location.search);
const requestedTheme = requestParameters.get("theme");
const requestedPhase = requestParameters.get("phase");
const requestedCalendar = requestParameters.get("calendar");
const requestedTextScale = requestParameters.get("text");
const phaseFixtureDates = {
  before: "2026-07-31T12:00:00+03:00",
  near: "2026-11-15T12:00:00+03:00",
  active: "2026-12-15T12:00:00+03:00",
  finished: "2027-01-02T12:00:00+03:00",
};
const localFixtureHost = /^(?:127(?:\.\d{1,3}){3}|localhost|\[::1\])$/i.test(
  window.location.hostname,
);
// Service visits never load the counter or send goals, including when a
// browser preference is switched on. Release/UTM links remain audience visits.
const serviceVisit = localFixtureHost || navigator.webdriver === true ||
  requestParameters.get("service") === "check" ||
  ["phase", "calendar", "text", "theme", "film", "browser-regression"]
    .some(key => requestParameters.has(key));
const phaseFixture =
  localFixtureHost && Object.hasOwn(phaseFixtureDates, requestedPhase)
    ? requestedPhase
    : null;
const calendarFixture =
  localFixtureHost && ["open", "confirmed"].includes(requestedCalendar)
    ? requestedCalendar
    : null;
if (localFixtureHost && requestedTextScale === "200") {
  document.documentElement.dataset.textFixture = "200";
  document.documentElement.classList.add("text-enlarged");
}

function syncTextEnlargement() {
  const rootFontSize = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  document.documentElement.classList.toggle(
    "text-enlarged",
    document.documentElement.dataset.textFixture === "200" ||
      (Number.isFinite(rootFontSize) && rootFontSize >= 24),
  );
}

syncTextEnlargement();
window.addEventListener("resize", syncTextEnlargement, { passive: true });

const supportedThemes = new Set(["auto", "light", "dark"]);
const storedTheme = document.documentElement.dataset.theme;
let activeTheme = supportedThemes.has(requestedTheme)
  ? requestedTheme
  : supportedThemes.has(storedTheme) ? storedTheme : "auto";

function syncResolvedTheme() {
  const root = document.documentElement;
  const resolvedTheme = activeTheme === "auto"
    ? root.dataset.solarTheme || "light" : activeTheme;
  root.classList.toggle(
    "theme-dark",
    resolvedTheme === "dark",
  );
  root.classList.toggle("theme-light", resolvedTheme === "light");
  const favicon = document.querySelector("[data-favicon]");
  if (favicon) favicon.href = resolvedTheme === "dark"
    ? favicon.dataset.darkHref : favicon.dataset.lightHref;
  for (const meta of document.querySelectorAll("[data-theme-color]")) {
    meta.media = meta.dataset.themeColor === resolvedTheme ? "all" : "not all";
  }
}

function applyTheme(theme, persist = true) {
  activeTheme = supportedThemes.has(theme) ? theme : "auto";
  document.documentElement.dataset.theme = activeTheme;
  syncResolvedTheme();
  for (const button of document.querySelectorAll("[data-theme-option]")) {
    button.setAttribute("aria-pressed", String(button.dataset.themeOption === activeTheme));
  }
  if (persist) {
    try {
      if (activeTheme === "auto") localStorage.removeItem("theme");
      else localStorage.setItem("theme", activeTheme);
    } catch { /* The controls still work without persistence. */ }
  }
}

applyTheme(activeTheme, false);
document.addEventListener("dubai-light-change", syncResolvedTheme);

const supportedMotionPreferences = new Set(["system", "reduced"]);
const systemReducedMotionQuery = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
);
let storedMotionPreference = "system";

try {
  storedMotionPreference = localStorage.getItem("motion") || "system";
} catch {}

let activeMotionPreference = supportedMotionPreferences.has(
  storedMotionPreference,
)
  ? storedMotionPreference
  : "system";
const motionChangeListeners = new Set();
const reducedMotion = {
  get matches() {
    return (
      activeMotionPreference === "reduced" ||
      (activeMotionPreference === "system" && systemReducedMotionQuery.matches)
    );
  },
  addEventListener(type, listener) {
    if (type === "change") motionChangeListeners.add(listener);
  },
  removeEventListener(type, listener) {
    if (type === "change") motionChangeListeners.delete(listener);
  },
};

function emitMotionPreferenceChange() {
  const event = { matches: reducedMotion.matches };

  for (const listener of motionChangeListeners) {
    listener(event);
  }
}

function syncMotionPreference() {
  document.documentElement.dataset.reduceMotion = String(reducedMotion.matches);
  document.documentElement.classList.toggle(
    "motion-reduced",
    reducedMotion.matches,
  );

  for (const button of document.querySelectorAll("[data-motion-option]")) {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.motionOption === activeMotionPreference),
    );
  }
}

function applyMotionPreference(preference, persist = true) {
  const wasReduced = reducedMotion.matches;
  activeMotionPreference = supportedMotionPreferences.has(preference)
    ? preference
    : "system";
  syncMotionPreference();

  if (persist) {
    try {
      if (activeMotionPreference === "system") {
        localStorage.removeItem("motion");
      } else {
        localStorage.setItem("motion", activeMotionPreference);
      }
    } catch {}
  }

  if (wasReduced !== reducedMotion.matches) {
    emitMotionPreferenceChange();
  }
}

applyMotionPreference(activeMotionPreference, false);

systemReducedMotionQuery.addEventListener?.("change", () => {
  if (activeMotionPreference === "system") {
    syncMotionPreference();
    emitMotionPreferenceChange();
  }
});

function syncOpticalStart(element) {
  if (!element) {
    return;
  }

  const leading = element.textContent.trim().charAt(0);

  if (leading) {
    element.dataset.opticalLeading = leading;
  } else {
    delete element.dataset.opticalLeading;
  }
}

const analyticsRegistryNode = document.querySelector(
  "#analytics-goal-registry",
);
let analyticsRegistry = { counterId: 111159425, goals: [] };

try {
  analyticsRegistry = JSON.parse(analyticsRegistryNode?.textContent || "{}");
} catch {}

const analyticsGoals = new Map(
  Array.isArray(analyticsRegistry.goals)
    ? analyticsRegistry.goals.map((goal) => [goal.id, goal])
    : [],
);
const analyticsSafeValue = /^[a-z0-9_-]{1,48}$/i;
let analyticsEnabled = true;
let analyticsInitialized = false;

try {
  analyticsEnabled = localStorage.getItem("analytics") !== "off";
} catch {}

function syncAnalyticsPreference() {
  for (const button of document.querySelectorAll("[data-analytics-option]")) {
    button.setAttribute(
      "aria-pressed",
      String(
        button.dataset.analyticsOption === (analyticsEnabled ? "on" : "off"),
      ),
    );
  }
}

function initializeAnalytics() {
  if (serviceVisit || !analyticsEnabled || analyticsInitialized) {
    return;
  }

  if (typeof window.ym !== "function") {
    window.ym = function (...args) {
      (window.ym.a ||= []).push(args);
    };
    window.ym.l = Date.now();
  }

  if (!document.querySelector("[data-analytics-loader]")) {
    const loader = document.createElement("script");
    loader.async = true;
    loader.dataset.analyticsLoader = "";
    loader.src = `https://mc.yandex.ru/metrika/tag.js?id=${analyticsRegistry.counterId}`;
    document.head.append(loader);
  }

  window.ym(analyticsRegistry.counterId, "init", {
    ssr: true,
    webvisor: true,
    clickmap: true,
    ecommerce: "dataLayer",
    referrer: document.referrer,
    url: window.location.href,
    accurateTrackBounce: true,
    trackLinks: true,
  });
  analyticsInitialized = true;
}

function applyAnalyticsPreference(preference, persist = true) {
  const shouldEnable = preference !== "off";

  if (!shouldEnable && analyticsInitialized && typeof window.ym === "function") {
    window.ym(analyticsRegistry.counterId, "destruct");
    analyticsInitialized = false;
  }

  analyticsEnabled = shouldEnable;

  if (persist) {
    try {
      if (analyticsEnabled) {
        localStorage.removeItem("analytics");
      } else {
        localStorage.setItem("analytics", "off");
      }
    } catch {}
  }

  syncAnalyticsPreference();

  if (analyticsEnabled) {
    initializeAnalytics();
  }
}

applyAnalyticsPreference(analyticsEnabled ? "on" : "off", false);

function reachGoal(goal, params = {}) {
  const definition = analyticsGoals.get(goal);

  if (serviceVisit || !analyticsEnabled || !definition || typeof window.ym !== "function") {
    return;
  }

  const safeParams = Object.fromEntries(
    (definition.params || [])
      .filter((key) => analyticsSafeValue.test(String(params[key] || "")))
      .map((key) => [key, String(params[key])]),
  );

  window.ym(
    analyticsRegistry.counterId,
    "reachGoal",
    goal,
    safeParams,
  );
}

for (const element of document.querySelectorAll("[data-optical-start]")) {
  syncOpticalStart(element);
}

for (const button of document.querySelectorAll("[data-theme-option]")) {
  button.addEventListener("click", () => {
    reachGoal("theme_change", { theme: button.dataset.themeOption });
    applyTheme(button.dataset.themeOption);
  });
}

for (const button of document.querySelectorAll("[data-motion-option]")) {
  button.addEventListener("click", () => {
    applyMotionPreference(button.dataset.motionOption);
  });
}

for (const button of document.querySelectorAll("[data-analytics-option]")) {
  button.addEventListener("click", () => {
    applyAnalyticsPreference(button.dataset.analyticsOption);
  });
}

const proofSources = document.querySelector(".proof-sources");

if (proofSources) {
  for (const link of document.querySelectorAll('a[href="#proof-sources"]')) {
    link.addEventListener("click", () => {
      proofSources.open = true;
    });
  }

  const revealProofSourcesTarget = () => {
    if (window.location.hash === "#proof-sources") proofSources.open = true;
  };
  window.addEventListener("hashchange", revealProofSourcesTarget);
  revealProofSourcesTarget();

  const proofSourcesSummary = proofSources.querySelector("summary");
  let proofSourcesRestoreFrame = 0;
  let proofSourcesPreviousOverflowAnchor = null;
  let proofSourcesPreviousScrollBehavior = null;

  function stopProofSourcesRestoration({ restoreOverflowAnchor = true } = {}) {
    if (proofSourcesRestoreFrame) {
      cancelAnimationFrame(proofSourcesRestoreFrame);
      proofSourcesRestoreFrame = 0;
    }

    if (proofSourcesPreviousScrollBehavior !== null) {
      document.documentElement.style.scrollBehavior =
        proofSourcesPreviousScrollBehavior;
      proofSourcesPreviousScrollBehavior = null;
    }

    if (
      restoreOverflowAnchor &&
      proofSourcesPreviousOverflowAnchor !== null
    ) {
      document.documentElement.style.overflowAnchor =
        proofSourcesPreviousOverflowAnchor;
      proofSourcesPreviousOverflowAnchor = null;
    }
  }

  proofSourcesSummary?.addEventListener("click", (event) => {
    event.preventDefault();
    if (!proofSources.open) {
      reachGoal("proof_open");
    }

    const anchorTop = proofSourcesSummary.getBoundingClientRect().top;
    const root = document.documentElement;
    const restoreUntil = performance.now() + 320;

    stopProofSourcesRestoration();
    proofSourcesPreviousScrollBehavior = root.style.scrollBehavior;
    proofSourcesPreviousOverflowAnchor = root.style.overflowAnchor;
    root.style.scrollBehavior = "auto";
    root.style.overflowAnchor = "none";
    proofSources.open = !proofSources.open;

    function restoreProofSourcesPosition() {
      proofSourcesRestoreFrame = 0;

      const offset = proofSourcesSummary.getBoundingClientRect().top - anchorTop;

      if (Math.abs(offset) > 0.5) {
        window.scrollBy(0, offset);
      }

      if (performance.now() < restoreUntil) {
        proofSourcesRestoreFrame = requestAnimationFrame(
          restoreProofSourcesPosition,
        );
      } else {
        stopProofSourcesRestoration({
          restoreOverflowAnchor: !proofSources.open,
        });
      }
    }

    restoreProofSourcesPosition();
  });
}

setupHeroMedia(reducedMotion, reachGoal);

const heroPeaks = document.querySelector(".hero-peaks");

if (heroPeaks && !reducedMotion.matches) {
  if ("IntersectionObserver" in window) {
    const heroPeaksObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }

          entry.target.classList.add("is-peaks-entering");
          heroPeaksObserver.unobserve(entry.target);
        }
      },
      { threshold: 0.25 },
    );

    heroPeaksObserver.observe(heroPeaks);
  } else {
    heroPeaks.classList.add("is-peaks-entering");
  }
}

const sectionLabels = [...document.querySelectorAll(".section-label")];

if (sectionLabels.length && !reducedMotion.matches) {
  if ("IntersectionObserver" in window) {
    const sectionLabelObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }

          entry.target.classList.add("is-rule-entering");
          sectionLabelObserver.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10%", threshold: 0.55 },
    );

    for (const sectionLabel of sectionLabels) {
      sectionLabelObserver.observe(sectionLabel);
    }
  }
}

const velocityCuts = [...document.querySelectorAll(".velocity-cut")];

// CSS backgrounds have no native lazy loading. Prepare them shortly before
// they enter the viewport, independently of the user's motion preference.
if ("IntersectionObserver" in window) {
  const velocityMediaObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-velocity-loaded");
      velocityMediaObserver.unobserve(entry.target);
    }
  }, { rootMargin: "600px 0px", threshold: 0 });
  velocityCuts.forEach((cut) => velocityMediaObserver.observe(cut));
} else {
  velocityCuts.forEach((cut) => cut.classList.add("is-velocity-loaded"));
}

if (velocityCuts.length && !reducedMotion.matches) {
  if ("IntersectionObserver" in window) {
    const velocityCutObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }

          entry.target.classList.add("is-velocity-entering");
          velocityCutObserver.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8%", threshold: 0.45 },
    );

    for (const velocityCut of velocityCuts) {
      velocityCut.classList.add("is-velocity-prepared");
      velocityCutObserver.observe(velocityCut);
    }
  }
}

for (const storyVideoFrame of document.querySelectorAll(
  "[data-story-video-frame]",
)) {
  const storyVideo = storyVideoFrame.querySelector("[data-story-video]");
  const storyVideoToggle = storyVideoFrame.querySelector(
    "[data-story-video-toggle]",
  );

  if (!storyVideo || !storyVideoToggle) {
    continue;
  }

  const storyVideoToggleLabel = storyVideoToggle.querySelector(
    "[data-story-video-toggle-label]",
  );
  let storyVideoVisible = false;
  let userPausedStoryVideo = false;
  let userStartedStoryVideo = false;

  function syncStoryVideoToggle() {
    const isPlaying = !storyVideo.paused && !storyVideo.ended;
    const label = isPlaying
      ? storyVideoToggle.dataset.pauseLabel
      : storyVideoToggle.dataset.playLabel;

    storyVideoToggle.setAttribute("aria-pressed", String(isPlaying));
    storyVideoToggle.setAttribute("aria-label", label);

    if (storyVideoToggleLabel) {
      storyVideoToggleLabel.textContent = label;
    }
  }

  function syncStoryVideoPlayback() {
    const shouldPlay =
      storyVideoVisible &&
      !userPausedStoryVideo &&
      document.visibilityState === "visible" &&
      (!reducedMotion.matches || userStartedStoryVideo);

    if (shouldPlay) {
      storyVideo.play().catch(syncStoryVideoToggle);
    } else {
      storyVideo.pause();
    }
  }

  storyVideoToggle.addEventListener("click", () => {
    if (storyVideo.paused) {
      userPausedStoryVideo = false;
      userStartedStoryVideo = true;
      syncStoryVideoPlayback();
    } else {
      userPausedStoryVideo = true;
      storyVideo.pause();
    }
  });

  storyVideo.addEventListener("play", syncStoryVideoToggle);
  storyVideo.addEventListener("pause", syncStoryVideoToggle);
  storyVideo.addEventListener("ended", syncStoryVideoToggle);

  if ("IntersectionObserver" in window) {
    const storyVideoObserver = new IntersectionObserver(
      ([entry]) => {
        storyVideoVisible = entry.isIntersecting;
        syncStoryVideoPlayback();
      },
      { threshold: 0.28 },
    );

    storyVideoObserver.observe(storyVideo);
  } else {
    storyVideoVisible = true;
    syncStoryVideoPlayback();
  }

  reducedMotion.addEventListener?.("change", syncStoryVideoPlayback);
  document.addEventListener("visibilitychange", syncStoryVideoPlayback);
  syncStoryVideoToggle();
}

const eventStatus = document.querySelector("[data-event-status]");

if (eventStatus) {
  const start = new Date(eventStatus.dataset.start);
  const end = new Date(eventStatus.dataset.end);
  const startNoticeAt = new Date(eventStatus.dataset.startNoticeAt);
  const hasRaceCoverage = eventStatus.dataset.raceHomepageMode === "coverage";
  const showCoverage = phaseFixture || hasRaceCoverage;
  const value = eventStatus.querySelector("[data-status-value]");
  const label = eventStatus.querySelector("[data-status-label]");
  const update = eventStatus.querySelector("[data-status-update]");
  const updateText = eventStatus.querySelector("[data-status-update-text]");
  const updateSource = eventStatus.querySelector("[data-status-source]");
  const railElement = eventStatus.querySelector(".event-status__rail");
  const rail = [
    ...eventStatus.querySelectorAll("[data-status-day]"),
  ];
  const day = 86_400_000;
  const calendarDetails = document.querySelector("[data-calendar-details]");
  const footerCountdown = document.querySelector("[data-footer-countdown]");
  const footerPrefix = document.querySelector("[data-footer-prefix]");
  const scheduledLabel = label.textContent;
  const scheduledFooterDate = footerCountdown?.querySelector("time");
  const scheduledFooterPrefix = footerPrefix?.textContent;
  let calendarPhase = "far";

  function syncEventStatus() {
    const now = phaseFixture ? new Date(phaseFixtureDates[phaseFixture]) : new Date();
    const previousCalendarPhase = document.body.dataset.calendarPhase;
    const holdRaceStatus = now >= start && !showCoverage;
    let visibleSegments = 31;
    let progressSegments = 0;
    let statusTimeline = "project";
    let showLiveUpdate = false;
    let footerStatusText = "";
    let footerCountValue = "";
    let footerCountLabel = "";
    let footerPrefixMode = "before";
    let projectPhase = "before";
    calendarPhase = "far";
    value.hidden = holdRaceStatus;

    if (now < start) {
      const days = Math.max(1, Math.ceil((start - now) / day));
      const nearStartDays = Number.parseInt(
        calendarDetails?.dataset.calendarNearDays || "30",
        10,
      );
      calendarPhase = days <= nearStartDays ? "near" : "far";
      visibleSegments = 12;
      statusTimeline = "calendar";
      progressSegments = Math.max(
        0,
        Math.min(
          visibleSegments,
          now.getFullYear() < start.getFullYear() ? 0 : now.getMonth() + 1,
        ),
      );
      let form = eventStatus.dataset.beforeMany;

      if (eventStatus.dataset.lang === "ru") {
        const mod10 = days % 10;
        const mod100 = days % 100;

        if (mod10 === 1 && mod100 !== 11) {
          form = eventStatus.dataset.beforeOne;
        } else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
          form = eventStatus.dataset.beforeFew;
        }
      } else if (days === 1) {
        form = eventStatus.dataset.beforeOne;
      }

      value.textContent = String(days);
      label.textContent = form;
      footerCountValue = String(days);
      footerCountLabel = form.replace(
        eventStatus.dataset.lang === "ru"
          ? /\s+до\s+старта$/u
          : /\s+to\s+start$/u,
        "",
      );
      footerStatusText = `${footerCountValue} ${footerCountLabel}`;
    } else if (holdRaceStatus) {
      calendarPhase = "near";
      visibleSegments = 12;
      progressSegments = visibleSegments;
      statusTimeline = "calendar";
      value.textContent = "";
      label.textContent = now >= startNoticeAt ? eventStatus.dataset.startedLabel : scheduledLabel;
    } else if (now < end) {
      const projectDay = Math.min(31, Math.floor((now - start) / day) + 1);
      progressSegments = projectDay;
      showLiveUpdate = true;
      footerPrefixMode = "active";
      projectPhase = "active";
      calendarPhase = "active";
      value.textContent = String(projectDay).padStart(2, "0");
      label.textContent = eventStatus.dataset.active;
      footerCountValue = value.textContent;
      footerCountLabel = label.textContent;
      footerStatusText = `${footerCountValue} ${footerCountLabel}`;
    } else {
      progressSegments = 31;
      showLiveUpdate = true;
      footerPrefixMode = "finished";
      projectPhase = "finished";
      calendarPhase = "finished";
      value.textContent = "31/31";
      label.textContent = eventStatus.dataset.finished;
      footerStatusText = label.textContent;
    }

    railElement?.style.setProperty(
      "--status-segment-count",
      String(visibleSegments),
    );
    if (railElement) {
      railElement.dataset.statusTimeline = statusTimeline;
    }

    rail.forEach((segment, index) => {
      segment.hidden = index >= visibleSegments;
      segment.classList.toggle("is-elapsed", index < progressSegments);
      segment.classList.toggle(
        "is-current",
        progressSegments > 0 && index === progressSegments - 1,
      );
    });

    if (update && showLiveUpdate) {
      if (eventStatus.dataset.liveVerified === "true") {
        const locale = eventStatus.dataset.lang === "ru" ? "ru-RU" : "en-US";
        const distance = new Intl.NumberFormat(locale, {
          maximumFractionDigits: 2,
        }).format(Number(eventStatus.dataset.liveDistance));
        const updatedAt = new Intl.DateTimeFormat(locale, {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(eventStatus.dataset.liveUpdated));
        const parts = [
          `${distance}\u00a0${eventStatus.dataset.liveUnit}`,
          eventStatus.dataset.liveDiscipline,
          updatedAt,
          eventStatus.dataset.liveNote,
        ].filter(Boolean);

        updateText.textContent = `${eventStatus.dataset.latestUpdate}: ${parts.join(" · ")}`;
        if (
          updateSource &&
          eventStatus.dataset.liveSourceLabel &&
          eventStatus.dataset.liveSourceUrl
        ) {
          updateSource.textContent = `${eventStatus.dataset.sourceLabel}: ${eventStatus.dataset.liveSourceLabel}`;
          updateSource.href = eventStatus.dataset.liveSourceUrl;
          updateSource.hidden = false;
        }
      } else {
        updateText.textContent = eventStatus.dataset.statusPending;
        if (updateSource) updateSource.hidden = true;
      }

      update.hidden = false;
    }

    const statusText = [value.textContent, label.textContent].filter(Boolean).join("\u00a0");
    const partnerCountdown = document.querySelector("[data-partner-countdown]");

    if (partnerCountdown) {
      partnerCountdown.textContent = statusText;
    }

    for (const menuStatus of document.querySelectorAll("[data-menu-status]")) {
      const menuValue = menuStatus.querySelector("[data-menu-status-value]");
      const menuLabel = menuStatus.querySelector("[data-menu-status-label]");

      const compactJourney = menuStatus.closest(".site-nav__journey");
      const compactCountdown = projectPhase === "before" && !holdRaceStatus && compactJourney;
      if (menuValue) {
        menuValue.hidden = holdRaceStatus;
        menuValue.textContent = compactCountdown
          ? `${footerCountValue}\u00a0${footerCountLabel}`
          : value.textContent;
        syncOpticalStart(menuValue);
      }

      if (menuLabel) {
        menuLabel.textContent = compactCountdown
          ? eventStatus.dataset.lang === "ru" ? "до старта" : "to start"
          : label.textContent;
      }

      menuStatus.setAttribute("aria-label", statusText);
    }

    const headerProgress = Math.max(
      0,
      Math.min(12, Math.round((progressSegments / visibleSegments) * 12)),
    );

    for (const headerRail of document.querySelectorAll(".header-status__rail")) {
      [...headerRail.children].forEach((segment, index) => {
        segment.classList.toggle("is-elapsed", index < headerProgress);
        segment.classList.toggle(
          "is-current",
          headerProgress > 0 && index === headerProgress - 1,
        );
      });
    }

    if (footerCountdown && holdRaceStatus) {
      if (scheduledFooterDate) footerCountdown.replaceChildren(scheduledFooterDate);
      syncOpticalStart(footerCountdown);
    } else if (footerCountdown) {
      footerCountdown.textContent = footerStatusText;
      syncOpticalStart(footerCountdown);

      const numericTarget = Number.parseInt(footerCountValue, 10);

      if (Number.isFinite(numericTarget) && footerCountLabel) {
        const countValue = document.createElement("span");
        const countSizer = document.createElement("span");
        const countLive = document.createElement("span");
        const countLabel = document.createElement("span");
        const countAccessible = document.createElement("span");
        countValue.dataset.footerCountdownValue = "";
        countSizer.dataset.footerCountdownSizer = "";
        countLive.dataset.footerCountdownLive = "";
        countLabel.dataset.footerCountdownLabel = "";
        countValue.setAttribute("aria-hidden", "true");
        countLabel.setAttribute("aria-hidden", "true");
        countSizer.textContent = footerCountValue;
        countLive.textContent = footerCountValue;
        countLabel.textContent = footerCountLabel;
        countAccessible.className = "sr-only";
        countAccessible.textContent = footerStatusText;
        countValue.append(countSizer, countLive);
        footerCountdown.replaceChildren(countValue, countLabel, countAccessible);
      }
    }

    if (footerPrefix) {
      footerPrefix.textContent = holdRaceStatus ? scheduledFooterPrefix : footerPrefix.dataset[footerPrefixMode];
    }

    document.body.dataset.projectPhase = projectPhase;
    document.body.dataset.calendarPhase = calendarPhase;
    if (phaseFixture) {
      document.body.dataset.phaseFixture = phaseFixture;
    }
    if (calendarFixture) {
      document.body.dataset.calendarFixture = calendarFixture;
    }

    for (const phaseCopy of document.querySelectorAll("[data-phase-copy]")) {
      const copy = phaseCopy.dataset[projectPhase];

      if (copy) {
        phaseCopy.textContent = copy;
      }
    }

    for (const phaseItem of document.querySelectorAll(
      "[data-project-phase-item]",
    )) {
      if (phaseItem.dataset.projectPhaseItem === projectPhase) {
        phaseItem.setAttribute("aria-current", "step");
      } else {
        phaseItem.removeAttribute("aria-current");
      }
    }

    if (calendarDetails) {
      const calendarReady =
        calendarDetails.dataset.calendarReady === "true" ||
        calendarFixture === "confirmed";
      const calendarSegments = [
        ...calendarDetails.querySelectorAll("[data-calendar-start]"),
      ];
      const projectDate = new Intl.DateTimeFormat("en-CA", {
        year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Dubai",
      }).format(now);
      const currentSegment =
        calendarPhase === "active"
          ? calendarSegments.find(
              (segment) =>
                segment.dataset.calendarStart <= projectDate &&
                segment.dataset.calendarEnd >= projectDate,
            )
          : null;
      const linkedCalendarRow = document.getElementById(window.location.hash.slice(1));
      const shouldOpenCalendar = calendarDetails.contains(linkedCalendarRow) ||
        calendarFixture === "open" || calendarPhase !== "far";

      document.body.dataset.calendarReady = String(calendarReady);
      if (calendarPhase !== previousCalendarPhase) calendarDetails.open = shouldOpenCalendar;

      for (const phaseCopy of document.querySelectorAll(
        "[data-calendar-phase-copy]",
      )) {
        const copy = phaseCopy.dataset[calendarPhase];

        if (copy) {
          phaseCopy.textContent = copy;
        }
      }

      for (const segment of calendarSegments) {
        const today = segment.querySelector("[data-calendar-today]");
        if (today) today.hidden = segment !== currentSegment;
        if (segment === currentSegment) {
          segment.setAttribute("aria-current", "step");
        } else {
          segment.removeAttribute("aria-current");
        }
      }
    }

    syncOpticalStart(value);

    if (!showCoverage && now < startNoticeAt) {
      const nextChange = now < start ? start : startNoticeAt;
      const delay = Math.min(2_147_483_647, Math.max(0, nextChange - Date.now()));
      window.setTimeout(syncEventStatus, delay);
    }
  }

  syncEventStatus();

  if (calendarDetails) {
    let calendarOpenTracked = false;

    const calendarSummary = calendarDetails.querySelector("summary");
    calendarSummary?.addEventListener("click", () => {
      if (calendarDetails.open) return;
      if (!calendarOpenTracked) {
        reachGoal("calendar_open", { phase: calendarPhase });
        calendarOpenTracked = true;
      }
      if (hasRaceCoverage) return;
      // Wait for the native disclosure to open. Automatic phase changes do not scroll.
      requestAnimationFrame(() => {
        if (!calendarDetails.open) return;
        const headerClearance = Number.parseFloat(
          getComputedStyle(document.documentElement).scrollPaddingTop,
        ) || 0;
        window.scrollTo({
          top: calendarSummary.getBoundingClientRect().top + window.scrollY - headerClearance,
          behavior: reducedMotion.matches ? "instant" : "smooth",
        });
      });
    });
  }
}

const raceArchive = document.getElementById("december-archive");
const archiveIndex = raceArchive?.querySelector(".calendar-past-days__index");
const archiveDates = archiveIndex ? [...archiveIndex.querySelectorAll("a[href]")] : [];

function syncArchiveSelection(target, disclosure) {
  if (!archiveIndex) return;
  const entryId = disclosure?.dataset.archiveDay;
  if (!entryId && target !== raceArchive && window.location.hash) return;

  const previousDate = archiveIndex.querySelector("[aria-current]");
  for (const openEntry of raceArchive.querySelectorAll("details[data-archive-day][open]")) {
    if (openEntry !== disclosure) openEntry.open = false;
  }

  for (const date of archiveDates) {
    if (date.hash === `#${entryId}`) date.setAttribute("aria-current", "location");
    else date.removeAttribute("aria-current");
  }
  if (target === raceArchive && previousDate) {
    previousDate.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (document.activeElement !== previousDate || window.location.hash !== "#december-archive") return;
      const { top, bottom } = previousDate.getBoundingClientRect();
      const headerInset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      if (top < headerInset || bottom > window.innerHeight) {
        previousDate.scrollIntoView({ block: "center", behavior: "instant" });
      }
    });
  }
}

function revealLinkedDisclosure() {
  const target = document.getElementById(window.location.hash.slice(1));
  const disclosure = target?.closest("details[data-linked-disclosure]");
  syncArchiveSelection(target, disclosure);
  if (!disclosure) return null;
  const archiveEntry = Boolean(disclosure.dataset.archiveDay);
  if (!disclosure.open || archiveEntry) {
    disclosure.open = true;
    requestAnimationFrame(() => {
      if (!disclosure.open || target.id !== window.location.hash.slice(1)) return;
      if (archiveEntry) {
        if (target.tabIndex < 0 && !target.hasAttribute("tabindex")) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
      target.scrollIntoView({
        block: "start",
        behavior: reducedMotion.matches ? "instant" : "smooth",
      });
    });
  }
  return target;
}
window.addEventListener("hashchange", revealLinkedDisclosure);
if (archiveIndex) {
  raceArchive.dataset.dateIndexReady = "";
  archiveIndex.hidden = false;
}
const initialLinkedTarget = revealLinkedDisclosure() ??
  (window.location.hash === "#december-archive" ? raceArchive : null);
if (initialLinkedTarget) {
  const initialNavigation = new AbortController();
  // Keep the entry visible as the hero and gallery above it acquire their layout.
  const layoutObserver = new ResizeObserver(() => {
    const targetTop = initialLinkedTarget.getBoundingClientRect().top;
    if (targetTop < 0 || targetTop >= window.innerHeight * 0.75) {
      initialLinkedTarget.scrollIntoView({ block: "start", behavior: "instant" });
    }
  });
  const releaseInitialEntry = () => {
    layoutObserver.disconnect();
    initialNavigation.abort();
  };
  for (const event of ["pointerdown", "wheel", "keydown", "hashchange"]) {
    window.addEventListener(event, releaseInitialEntry, {
      once: true, passive: true, signal: initialNavigation.signal,
    });
  }
  layoutObserver.observe(document.querySelector("main"));
}

for (const analyticsTarget of document.querySelectorAll(
  "[data-analytics-goal]",
)) {
  analyticsTarget.addEventListener("click", () => {
    reachGoal(analyticsTarget.dataset.analyticsGoal);
  });
}

const diaryStories = document.querySelector("[data-diary-stories]");

if (diaryStories) {
  const diaryLinks = [...diaryStories.querySelectorAll("[data-diary-story-link]")];
  const indexLinks = [...diaryStories.querySelectorAll("[data-diary-index-link]")];
  const diaryPanels = [...diaryStories.querySelectorAll("[data-diary-story-panel]")];
  const archiveRail = diaryStories.querySelector("[data-diary-archive-rail]");
  const archiveControls = diaryStories.querySelector("[data-diary-archive-controls]");
  const archiveNewer = diaryStories.querySelector("[data-diary-archive-newer]");
  const archiveEarlier = diaryStories.querySelector("[data-diary-archive-earlier]");

  const syncArchiveControls = () => {
    if (!archiveRail || !archiveControls) return;
    const lastPosition = archiveRail.scrollWidth - archiveRail.clientWidth;
    archiveControls.hidden = lastPosition <= 2;
    archiveNewer.disabled = archiveRail.scrollLeft <= 2;
    archiveEarlier.disabled = archiveRail.scrollLeft >= lastPosition - 2;
  };

  const browseArchive = (direction) => {
    const card = diaryLinks.find((link) => !link.hidden);
    if (!archiveRail || !card) return;
    const step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(archiveRail).columnGap);
    const visibleCards = Math.max(1, Math.floor((archiveRail.clientWidth + 1) / step));
    archiveRail.scrollBy({
      left: direction * step * visibleCards,
      behavior: reducedMotion.matches ? "instant" : "smooth",
    });
  };

  archiveNewer?.addEventListener("click", () => browseArchive(-1));
  archiveEarlier?.addEventListener("click", () => browseArchive(1));
  archiveRail?.addEventListener("focusin", (event) => {
    const card = event.target.closest("[data-diary-story-link]");
    if (!card?.matches(":focus-visible")) return;
    const cardBounds = card.getBoundingClientRect();
    const railBounds = archiveRail.getBoundingClientRect();
    if (cardBounds.left < railBounds.left - 1 || cardBounds.right > railBounds.right + 1) {
      archiveRail.scrollTo({
        left: archiveRail.scrollLeft + cardBounds.left - railBounds.left,
        behavior: "instant",
      });
    }
  });
  archiveRail?.addEventListener("scroll", syncArchiveControls, { passive: true });
  if (archiveRail && "ResizeObserver" in window) {
    new ResizeObserver(syncArchiveControls).observe(archiveRail);
  }
  window.addEventListener("resize", syncArchiveControls);

  const showDiaryEntry = (id, { navigate = false } = {}) => {
    const selected = diaryPanels.find((panel) => panel.id === id);
    if (!selected) return;

    for (const panel of diaryPanels) {
      panel.hidden = panel !== selected;
      if (panel.hidden) {
        for (const video of panel.querySelectorAll("video")) video.pause();
      }
    }
    for (const link of diaryLinks) link.hidden = link.hash === `#${id}`;
    for (const link of indexLinks) {
      const current = link.hash === `#${id}`;
      if (current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
      link.querySelector("[data-diary-index-current]").hidden = !current;
    }
    archiveRail?.scrollTo({ left: 0, behavior: "instant" });
    syncArchiveControls();

    if (navigate) {
      selected.focus({ preventScroll: true });
      selected.scrollIntoView({
        block: "start",
        behavior: reducedMotion.matches ? "instant" : "smooth",
      });
    }
  };

  for (const link of [...diaryLinks, ...indexLinks]) {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState(null, "", link.hash);
      showDiaryEntry(link.hash.slice(1), { navigate: true });
    });
  }

  for (const link of document.querySelectorAll('a[href="#diary"]')) {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      showDiaryEntry(diaryPanels[0]?.id);
    });
  }

  const revealDiaryHash = (navigate) => {
    const id = window.location.hash.slice(1);
    const target = diaryPanels.find((panel) => panel.id === id);
    if (target) showDiaryEntry(target.id, { navigate });
    else if (!id || ["diary", "diary-archive", "diary-index", "top"].includes(id)) showDiaryEntry(diaryPanels[0]?.id);
  };

  showDiaryEntry(diaryPanels[0]?.id);
  revealDiaryHash(false);
  diaryStories.classList.add("has-diary-stories");
  window.addEventListener("hashchange", () => revealDiaryHash(true));
}

const diaryMediaGalleries = [
  ...document.querySelectorAll("[data-diary-gallery]"),
];

for (const gallery of diaryMediaGalleries) {
  const mediaTabs = [...gallery.querySelectorAll("[data-diary-media-tab]")];
  const mediaPanels = [...gallery.querySelectorAll("[data-diary-media-panel]")];

  if (!mediaTabs.length || mediaTabs.length !== mediaPanels.length) {
    continue;
  }

  const mediaRail = gallery.querySelector("[data-diary-media-tabs]");
  const mediaPrevious = gallery.querySelector("[data-diary-media-previous]");
  const mediaNext = gallery.querySelector("[data-diary-media-next]");
  const mediaPositionCurrent = gallery.querySelector(
    "[data-diary-media-position-current]",
  );
  const mediaPosition = gallery.querySelector("[data-diary-media-position]");
  const mediaKind = gallery.querySelector("[data-diary-media-kind]");
  const mediaPositionTemplate =
    mediaPosition?.dataset.diaryMediaPositionTemplate || "";
  let activeMediaIndex = Math.max(
    0,
    mediaTabs.findIndex(
      (tab) => tab.getAttribute("aria-selected") === "true",
    ),
  );

  const revealMediaTab = (tab) => {
    if (!mediaRail || !tab) return;

    const tabStart = tab.offsetLeft;
    const tabEnd = tabStart + tab.offsetWidth;
    const visibleStart = mediaRail.scrollLeft;
    const visibleEnd = visibleStart + mediaRail.clientWidth;

    if (tabStart < visibleStart) {
      mediaRail.scrollTo({ left: tabStart });
    } else if (tabEnd > visibleEnd) {
      mediaRail.scrollTo({
        left: Math.max(0, tabEnd - mediaRail.clientWidth),
      });
    }
  };

  const syncMediaNavigation = (index) => {
    const current = index + 1;
    const total = mediaTabs.length;
    const label = mediaTabs[index]?.dataset.diaryMediaLabel || "";

    if (mediaPositionCurrent) {
      mediaPositionCurrent.textContent = String(current).padStart(2, "0");
    }
    if (mediaKind) mediaKind.textContent = label;
    if (mediaPosition) {
      mediaPosition.textContent = mediaPositionTemplate
        .replace("{current}", String(current))
        .replace("{total}", String(total))
        .replace("{label}", label);
    }
    if (mediaPrevious) mediaPrevious.disabled = index <= 0;
    if (mediaNext) mediaNext.disabled = index >= total - 1;
  };

  const activateMedia = (
    tab,
    { focus = false, reveal = false } = {},
  ) => {
    const panelId = tab?.getAttribute("aria-controls");
    if (!panelId) return;

    for (const mediaTab of mediaTabs) {
      const isActive = mediaTab === tab;
      mediaTab.setAttribute("aria-selected", String(isActive));
      mediaTab.tabIndex = isActive ? 0 : -1;
    }

    for (const panel of mediaPanels) {
      const isActive = panel.id === panelId;
      panel.hidden = !isActive;
      if (!isActive) {
        for (const video of panel.querySelectorAll("video")) {
          video.pause();
        }
      }
    }

    activeMediaIndex = mediaTabs.indexOf(tab);
    syncMediaNavigation(activeMediaIndex);
    if (reveal) revealMediaTab(tab);
    if (focus) tab.focus();
  };

  for (const [index, tab] of mediaTabs.entries()) {
    tab.addEventListener("click", () => {
      activateMedia(tab, { reveal: true });
    });

    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;

      if (event.key === "ArrowRight") nextIndex = index + 1;
      if (event.key === "ArrowLeft") nextIndex = index - 1;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = mediaTabs.length - 1;
      if (nextIndex === null) return;

      event.preventDefault();
      const nextTab = mediaTabs.at(
        (nextIndex + mediaTabs.length) % mediaTabs.length,
      );
      activateMedia(nextTab, { focus: true, reveal: true });
    });
  }

  mediaPrevious?.addEventListener("click", () => {
    const previousTab = mediaTabs[activeMediaIndex - 1];
    if (previousTab) activateMedia(previousTab, { reveal: true });
  });

  mediaNext?.addEventListener("click", () => {
    const nextTab = mediaTabs[activeMediaIndex + 1];
    if (nextTab) activateMedia(nextTab, { reveal: true });
  });

  activateMedia(mediaTabs[activeMediaIndex]);
  gallery.classList.add("has-media-gallery");
}

// Only hold media when at least half a screen of reading continues beyond it.
// Short entries scroll as one composition; gallery controls stay in the measured group.
if ("ResizeObserver" in window) {
  const galleries = [...document.querySelectorAll(".diary-story > .diary__gallery")];
  const syncDiaryGallery = (gallery) => {
    const height = gallery.getBoundingClientRect().height;
    const storyHeight = gallery.parentElement.getBoundingClientRect().height;
    gallery.toggleAttribute("data-diary-sticky-ready", height > 0 && storyHeight - height > window.innerHeight / 2);
    if (height > 0) gallery.style.setProperty("--diary-gallery-height", `${height}px`);
  };
  const diaryGallerySize = new ResizeObserver((entries) => {
    const changed = new Set(entries.map(({ target }) => target.matches(".diary__gallery") ? target : target.querySelector(".diary__gallery")));
    changed.forEach(syncDiaryGallery);
  });
  galleries.forEach((gallery) => {
    diaryGallerySize.observe(gallery);
    diaryGallerySize.observe(gallery.parentElement);
  });
  window.addEventListener("resize", () => galleries.forEach(syncDiaryGallery), { passive: true });
}

const diaryVideos = [...document.querySelectorAll("[data-diary-video]")];

for (const diaryVideo of diaryVideos) {
  const diaryVideoFrame =
    diaryVideo.closest("[data-diary-media-panel]") ||
    diaryVideo.closest(".diary__media");
  const diaryVideoPlay = diaryVideoFrame?.querySelector(
    "[data-diary-video-play]",
  );
  let diaryStarted = false;
  let diaryCompleted = false;

  if (diaryVideoPlay && diaryVideoFrame) {
    diaryVideo.controls = false;
    diaryVideoFrame.classList.add("has-custom-control");

    diaryVideoPlay.addEventListener("click", async () => {
      diaryVideo.controls = true;

      try {
        await diaryVideo.play();
      } catch {
        diaryVideo.controls = true;
        diaryVideoFrame.classList.remove("has-custom-control");
      }
    });

    diaryVideo.addEventListener("error", () => {
      diaryVideo.controls = true;
      diaryVideoFrame.classList.remove("has-custom-control");
    });
  }

  diaryVideo.addEventListener("play", () => {
    for (const otherVideo of diaryVideos) {
      if (otherVideo !== diaryVideo) otherVideo.pause();
    }

    diaryVideoFrame?.classList.add("has-started");

    if (!diaryStarted) {
      reachGoal("diary_video_start");
      diaryStarted = true;
    }
  });

  diaryVideo.addEventListener("ended", () => {
    diaryVideoFrame?.classList.remove("has-started");

    if (!diaryCompleted) {
      reachGoal("diary_video_complete");
      diaryCompleted = true;
    }
  });
}

const desktopNavigation = window.matchMedia("(min-width: 961px)");
const menuFocusableSelector = [
  "summary",
  "a[href]",
  "button:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");
const menuIsolationState = new Map();

function getMenuFocusables(navigation) {
  return [...navigation.querySelectorAll(menuFocusableSelector)].filter(
    (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return (
        !element.inert &&
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        rect.width > 0 &&
        rect.height > 0
      );
    },
  );
}

function syncMenuIsolation(navigation) {
  const header = navigation.closest(".site-header");

  if (navigation.open) {
    const targets = [
      ...[...document.body.children].filter(
        (element) => element !== header && !["SCRIPT", "STYLE"].includes(element.tagName),
      ),
      ...[...(header?.children || [])].filter(
        (element) => element !== navigation,
      ),
    ];

    for (const target of targets) {
      if (!menuIsolationState.has(target)) {
        menuIsolationState.set(target, target.inert);
      }
      target.inert = true;
    }
    return;
  }

  for (const [target, wasInert] of menuIsolationState) {
    target.inert = wasInert;
  }
  menuIsolationState.clear();
}

function syncNavigationMode() {
  for (const navigation of document.querySelectorAll(".nav-shell")) {
    navigation.removeAttribute("open");
    const toggle = navigation.querySelector(".menu-toggle");
    if (toggle?.dataset.menuOpenLabel) {
      toggle.setAttribute("aria-label", toggle.dataset.menuOpenLabel);
    }
    syncMenuIsolation(navigation);
  }
}

syncNavigationMode();
desktopNavigation.addEventListener?.("change", syncNavigationMode);

// Shared icon-motion token: critically damped (c = 2 * sqrt(k)), no bounce.
const iconMorphSpring = Object.freeze({ stiffness: 900, damping: 60 });

for (const navigation of document.querySelectorAll(".nav-shell")) {
  const icon = navigation.querySelector("[data-menu-morph-src]");
  if (icon) {
    import(new URL(icon.dataset.menuMorphSrc, document.baseURI).href)
      .then(({ createMorph }) => {
        const path = icon.querySelector("path");
        const closedPath = path.getAttribute("d");
        const openPath = path.dataset.openPath;
        const currentPath = () => navigation.open ? openPath : closedPath;
        const morph = createMorph(path, currentPath(), { reducedMotion: "user" });
        const syncIcon = () => {
          if (reducedMotion.matches) morph.set(currentPath());
          else morph.morphTo(currentPath(), iconMorphSpring);
        };

        navigation.addEventListener("toggle", syncIcon);
        reducedMotion.addEventListener("change", syncIcon);
        icon.setAttribute("data-morph-ready", "");
      })
      .catch(() => {
        // Optional enhancement: native details and the CSS icon still work.
      });
  }

  navigation.addEventListener("toggle", () => {
    const toggle = navigation.querySelector(".menu-toggle");
    const toggleLabel = navigation.open
      ? toggle?.dataset.menuCloseLabel
      : toggle?.dataset.menuOpenLabel;
    if (toggle && toggleLabel) toggle.setAttribute("aria-label", toggleLabel);
    syncMenuIsolation(navigation);

    pointerMenuLink = null;
    if (navigation.open) {
      updateMenuPreview();
      if (menuPreviewPointer.matches) menuPreviewLinks.forEach(getMenuFrame);
      reachGoal("menu_open", { location: "header" });
    }
  });

  navigation.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    navigation.removeAttribute("open");
    syncMenuIsolation(navigation);
    if (link.getAttribute("href")?.startsWith("#")) {
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      // Let the native link update the URL and scroll; place keyboard focus at its destination.
      requestAnimationFrame(() => {
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      });
    }
  });

}

document.addEventListener("keydown", (event) => {
  const openNavigation = document.querySelector(".nav-shell[open]");

  if (event.key === "Tab" && openNavigation && !event.ctrlKey && !event.metaKey) {
    const focusables = getMenuFocusables(openNavigation);
    const index = focusables.indexOf(document.activeElement);
    const next = event.shiftKey
      ? focusables[index - 1] || focusables.at(-1)
      : focusables[index + 1] || focusables[0];
    // WebKit can keep native Tab on the summary of an open details element.
    event.preventDefault();
    next?.focus();
  }

  if (event.key === "Escape") {
    for (const navigation of document.querySelectorAll(".nav-shell[open]")) {
      navigation.removeAttribute("open");
      syncMenuIsolation(navigation);
      navigation.querySelector("summary")?.focus();
    }
  }

});

for (const languageSwitch of document.querySelectorAll("[data-language-switch]")) {
  languageSwitch.addEventListener("click", () => {
    reachGoal("language_switch", {
      language: languageSwitch.hreflang,
      location: languageSwitch.closest(".site-nav")
        ? "menu"
        : languageSwitch.closest("footer")
          ? "footer"
          : "header",
    });

    if (!window.location.hash) {
      return;
    }

    const target = new URL(languageSwitch.href);
    target.hash = window.location.hash;
    languageSwitch.href = target.href;
  });
}

const siteHeader = document.querySelector(".site-header");
const heroSection = document.querySelector(".hero");

if (heroSection) {
  const heroContent = heroSection.querySelector(".hero__content");
  const heroProfile = heroSection.querySelector(".hero__foot");
  let heroFitFrame = 0;
  const syncHeroProfileFit = () => {
    heroFitFrame = 0;
    const profileStyle = getComputedStyle(heroProfile);
    // In the mobile flow the complete profile follows the first viewport.
    if (profileStyle.display === "none" || profileStyle.position !== "absolute") {
      heroSection.classList.remove("is-profile-hidden");
      return;
    }
    // The absolute profile keeps its measurable size while hidden.
    const reservedHeight = Number.parseFloat(profileStyle.minHeight) || 0;
    const fullHeight = heroContent.getBoundingClientRect().height +
      (heroSection.classList.contains("is-profile-hidden") ? reservedHeight : 0);
    heroSection.classList.toggle("is-profile-hidden", fullHeight > window.innerHeight + 1);
  };
  const requestHeroProfileFit = () => {
    if (!heroFitFrame) heroFitFrame = requestAnimationFrame(syncHeroProfileFit);
  };
  if ("ResizeObserver" in window) new ResizeObserver(requestHeroProfileFit).observe(heroContent);
  window.addEventListener("resize", requestHeroProfileFit, { passive: true });
  document.fonts?.ready.then(requestHeroProfileFit);
  syncHeroProfileFit();
}

if (siteHeader && heroSection) {
  const heroHeaderTrigger = heroSection.querySelector(".hero__kicker");
  let heroHeaderFrame = 0;

  function syncHeroHeaderState() {
    heroHeaderFrame = 0;

    if (!heroHeaderTrigger) {
      siteHeader.classList.toggle(
        "is-over-hero",
        heroSection.getBoundingClientRect().bottom >
          siteHeader.getBoundingClientRect().bottom,
      );
      return;
    }

    const headerBottom = siteHeader.getBoundingClientRect().bottom;
    const visibleTrigger = document.documentElement.classList.contains("has-birthday-greeting")
      ? heroSection.querySelector(".birthday-name") : heroHeaderTrigger;
    const firstTextTop = visibleTrigger.getBoundingClientRect().top;

    siteHeader.classList.toggle(
      "is-over-hero",
      firstTextTop > headerBottom + 12,
    );
  }

  function requestHeroHeaderSync() {
    if (!heroHeaderFrame) {
      heroHeaderFrame = requestAnimationFrame(syncHeroHeaderState);
    }
  }

  syncHeroHeaderState();
  new MutationObserver(requestHeroHeaderSync).observe(document.documentElement, {
    attributes: true, attributeFilter: ["class"],
  });
  window.addEventListener("scroll", requestHeroHeaderSync, { passive: true });
  window.addEventListener("resize", requestHeroHeaderSync);
}

const headerNavigationLinks = [
  ...document.querySelectorAll(".site-nav [data-nav-track]"),
];
const menuPreviewIndex = document.querySelector("[data-menu-preview-index]");
const menuPreviewTitle = document.querySelector("[data-menu-preview-title]");
const firstMenuFrame = document.querySelector("[data-menu-preview-image]");
const menuPreviewMedia = firstMenuFrame?.parentElement;
const menuPrimary = document.querySelector(".site-nav__primary");
const menuPreviewLinks = headerNavigationLinks.filter(
  (link) => link.dataset.navIndex,
);
const menuPreviewPointer = window.matchMedia(
  "(hover: hover) and (pointer: fine)",
);
const menuFrames = new Map();
if (firstMenuFrame) menuFrames.set(firstMenuFrame.getAttribute("src"), firstMenuFrame);
let pointerMenuLink = null;

// Give each photograph its own image. Reassigning src on the visible image
// lets the browser paint the previous pixels under the next chapter's title.
function getMenuFrame(link) {
  const source = link.dataset.navImage;
  if (!firstMenuFrame || !source) return null;
  const cached = menuFrames.get(source);
  if (cached && !(cached.complete && !cached.naturalWidth)) return cached;
  const frame = new Image(
    Number(firstMenuFrame.getAttribute("width")),
    Number(firstMenuFrame.getAttribute("height")),
  );
  frame.alt = "";
  frame.dataset.menuPreviewImage = "";
  frame.addEventListener("error", () => {
    frame.style.visibility = "hidden";
  }, { once: true });
  frame.src = source;
  menuFrames.set(source, frame);
  return frame;
}

function updateMenuPreview() {
  if (!menuPrimary?.closest(".nav-shell")?.open || !menuPreviewIndex || !menuPreviewTitle) return;
  const link = pointerMenuLink || menuPrimary.querySelector("[data-nav-index]:focus-visible") ||
    menuPrimary.querySelector('[aria-current="location"]') || menuPreviewLinks[0];
  if (!link) return;
  const frame = getMenuFrame(link);
  if (menuPreviewIndex.dataset.currentIndex === link.dataset.navIndex &&
      menuPreviewMedia?.firstElementChild === frame) return;
  menuPreviewIndex.dataset.currentIndex = link.dataset.navIndex;
  menuPreviewIndex.textContent = link.dataset.navIndex;
  menuPreviewTitle.textContent = link.dataset.navTitle || link.textContent.trim();
  if (!frame) return;
  const position = link.dataset.navPosition || "50% 50%";
  frame.style.setProperty("--menu-preview-position", position);
  frame.style.setProperty("--menu-preview-mobile-position", link.dataset.navMobilePosition || position);
  if (menuPreviewMedia.firstElementChild !== frame) menuPreviewMedia.replaceChildren(frame);
}

function previewUnderPointer(event) {
  if (event.pointerType === "touch" || !menuPreviewPointer.matches) return;
  const link = event.target.closest("[data-nav-index]");
  if (pointerMenuLink !== link) {
    pointerMenuLink = link;
    updateMenuPreview();
  }
}

function releaseMenuPointer() {
  pointerMenuLink = null;
  updateMenuPreview();
}

if (menuPrimary) {
  menuPrimary.addEventListener("pointerover", previewUnderPointer);
  menuPrimary.addEventListener("pointermove", previewUnderPointer);
  menuPrimary.addEventListener("pointerleave", releaseMenuPointer);
  menuPrimary.addEventListener("pointercancel", releaseMenuPointer);
  menuPrimary.addEventListener("focusin", (event) => {
    if (event.target.matches(":focus-visible")) releaseMenuPointer();
  });
  menuPrimary.addEventListener("keydown", (event) => {
    if (event.key === "Tab") releaseMenuPointer();
  });
  menuPrimary.addEventListener("focusout", () => queueMicrotask(updateMenuPreview));
}

for (const link of headerNavigationLinks) {
  link.addEventListener("click", () => {
    reachGoal("chapter_navigation", {
      chapter: link.hash.slice(1) || "top",
    });
  });
}
const headerNavigationTargets = headerNavigationLinks
  .map((link) => {
    const target = document.querySelector(link.hash);
    return target ? { link, target } : null;
  })
  .filter(Boolean);

if (siteHeader && headerNavigationTargets.length) {
  let headerNavigationFrame = 0;
  let headerWasCondensed = false;

  function syncHeaderNavigation() {
    headerNavigationFrame = 0;

    const scrollRange =
      document.documentElement.scrollHeight - window.innerHeight;
    const progress =
      scrollRange > 0 ? Math.max(0.025, window.scrollY / scrollRange) : 0.025;
    const readingLine = window.scrollY + window.innerHeight * 0.38;
    let activeItem =
      headerNavigationTargets.find(({ link }) => link.hash === "#top") ||
      headerNavigationTargets[0];

    const orderedTargets = [...headerNavigationTargets].sort(
      (first, second) => first.target.getBoundingClientRect().top - second.target.getBoundingClientRect().top,
    );

    for (const item of orderedTargets) {
      if (item.target.getBoundingClientRect().top + window.scrollY <= readingLine) {
        activeItem = item;
      }
    }

    const navigationIsOpen = Boolean(siteHeader.querySelector(".nav-shell[open]"));
    const headerIsCondensed = navigationIsOpen
      ? headerWasCondensed
      : desktopNavigation.matches &&
        window.scrollY > Math.min(220, window.innerHeight * 0.2);

    siteHeader.style.setProperty("--header-progress", String(progress));
    siteHeader.classList.toggle("is-condensed", headerIsCondensed);

    headerWasCondensed = headerIsCondensed;

    for (const item of headerNavigationTargets) {
      if (item === activeItem) {
        item.link.setAttribute("aria-current", "location");
      } else {
        item.link.removeAttribute("aria-current");
      }
    }

    const currentChapter = siteHeader.querySelector("[data-current-chapter]");

    if (currentChapter) {
      currentChapter.textContent =
        activeItem.link.dataset.navTitle || activeItem.link.textContent.trim();
    }

    updateMenuPreview();
  }

  function requestHeaderNavigationSync() {
    if (!headerNavigationFrame) {
      headerNavigationFrame = requestAnimationFrame(syncHeaderNavigation);
    }
  }

  syncHeaderNavigation();
  window.addEventListener("scroll", requestHeaderNavigationSync, {
    passive: true,
  });
  window.addEventListener("resize", requestHeaderNavigationSync);
}
