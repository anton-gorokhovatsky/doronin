// Selected current-day composition for the separate December rehearsal.
// Completed distance is the explicit Dec 5 scenario assumption, never live status.
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const icon = direction => `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${direction === 'left' ? 'M13 8H3m3.5-3.5L3 8l3.5 3.5' : direction === 'down' ? 'M8 3v10m-3.5-3.5L8 13l3.5-3.5' : 'M3 8h10m-3.5-3.5L13 8l-3.5 3.5'}"/></svg>`;
export function renderCurrentDay({lang, media, story, plan, mediaRoot}) {
  const scenarioDate = new Date('2026-12-05T00:00:00Z');
  const dayMs = 86400000;
  const elapsedDays = Math.round((scenarioDate - new Date(`${plan.period.startDate}T00:00:00Z`)) / dayMs);
  const previousPlanKm = plan.segments.reduce((total, segment) => {
    const start = new Date(`${segment.startDate}T00:00:00Z`);
    const end = new Date(`${segment.endDate}T00:00:00Z`);
    if (end < scenarioDate) return total + segment.totalDistanceKm;
    if (segment.dailyDistanceKm && start < scenarioDate) return total + Math.round((scenarioDate - start) / dayMs) * segment.dailyDistanceKm;
    return total;
  }, 0);
    const en = lang === 'en';
    const targetLabel = en ? plan.targetDistanceKm.toLocaleString('en-US') : plan.targetDistanceKm.toLocaleString('ru-RU').replaceAll('\u00a0', '\u202f');
    const progressLabel = en ? `${previousPlanKm} kilometres covered out of ${targetLabel}` : `Пройдено ${previousPlanKm} из ${targetLabel} километров`;
    const currentSegment = plan.segments.find(segment => segment.startDate <= '2026-12-05' && segment.endDate >= '2026-12-05');
    const nextSpecial = plan.segments.find(segment => segment.startDate > '2026-12-05' && segment.kind === 'special');
    if (!currentSegment || !nextSpecial) throw new Error('Current and next stage are required');
    const todayDistance = currentSegment.dailyDistanceKm || currentSegment.totalDistanceKm;
    const nextDate = new Intl.DateTimeFormat(en?'en-US':'ru-RU', {day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(`${nextSpecial.startDate}T00:00:00Z`)).replace(' ','\u00a0');
    const currentCopy = `<div class="lab-current" aria-label="${en?'The ride today':'Текущий заезд'}">
      <h3 class="lab-current__target">${en?`Today’s target — ${todayDistance}\u00a0km`:`Сегодняшняя цель — ${todayDistance}\u00a0км`}</h3>
      <p class="lab-current__covered">${en?`Victor has covered ${previousPlanKm}\u00a0km of ${targetLabel}\u00a0km.`:`Виктор проехал ${previousPlanKm}\u00a0км из ${targetLabel}\u00a0км.`}</p>
      <progress class="lab-distance-progress" value="${previousPlanKm}" max="${plan.targetDistanceKm}" aria-label="${progressLabel}">${Math.round(previousPlanKm / plan.targetDistanceKm * 100)}%</progress>
      <p class="lab-current__next">${en?`Next special stage: ${nextDate}, ${nextSpecial.totalDistanceKm}\u00a0km.`:`Следующий специальный этап — ${nextDate}, ${nextSpecial.totalDistanceKm}\u00a0км.`}</p>
    </div>`;
    const pastSummary = `<summary class="lab-past-summary">
      <span class="lab-past-period"><strong>${en?`First ${elapsedDays} days`:`Первые ${elapsedDays}\u00a0дня`}</strong><span>${en?'December 1–4':'1–4\u00a0декабря'}</span></span>
      <span class="lab-past-distance"><strong>${previousPlanKm}\u00a0${en?'km':'км'}</strong><span>${en?`covered out of ${targetLabel}\u00a0km`:`пройдено из ${targetLabel}\u00a0км`}</span><progress class="lab-distance-progress" value="${previousPlanKm}" max="${plan.targetDistanceKm}" aria-label="${progressLabel}">${Math.round(previousPlanKm / plan.targetDistanceKm * 100)}%</progress></span>
      <span class="lab-past-action calendar-past__command"><span class="calendar-past__action--closed">${en?'Stories from these days':'Истории этих дней'}</span><span class="calendar-past__action--open">${en?'Hide stories':'Скрыть истории'}</span><span class="calendar-past__tail"><svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m5 3 5 5-5 5"/></svg></span></span>
    </summary>`;
    const section = renderCurrentDaySection({
      lang, day: '05', date: '2026-12-05', dateLabel: en ? 'December 5' : '5 декабря',
      mediaLabel: en ? 'Photos and video from the stage' : 'Фото и видео текущего этапа',
      items: media.items, mediaRoot, summary: currentCopy,
      storyKicker: en ? 'From Victor’s life' : 'Из жизни Виктора',
      storyTitle: esc(story[lang].title),
      storyBody: story[lang].paragraphs.map(p => `<p>${esc(p)}</p>`).join(''),
      previousStory: {href: '#life-story-04', title: en ? 'The Stage on the Back of a KamAZ' : 'Сцена в кузове КамАЗа'},
      source: media.diarySource, storySource: story.source,
    });
  return {section, pastSummary, elapsedDays, completedDistanceKm:previousPlanKm};
}

// Shared by the rehearsal and the published stage, with each one's own content.
export function renderCurrentDaySection({
  lang, day, date, dateLabel, status, mediaLabel, items, mediaRoot, summary = '',
  storyTitle, storyLabel, storyBody, storyKicker, previousStory, source, storySource, published = false, archived = false,
  voiceBody, rideResults = '', photoRow = false, videoThumbnailIcon = '',
}) {
  const en = lang === 'en';
  const text = en ? {
    prev: 'Previous material', next: 'Next material',
    select: 'Show material', selectVideo: 'Open video', open: 'Open photograph', older: 'Previous story', captions: 'English captions',
    failed: 'This material could not be loaded', retry: 'Try again', loading: 'Loading…',
  } : {
    prev: 'Предыдущий материал', next: 'Следующий материал',
    select: 'Показать материал', selectVideo: 'Открыть видео', open: 'Открыть фотографию', older: 'Предыдущая история', captions: 'Русские субтитры',
    failed: 'Материал не загрузился', retry: 'Повторить загрузку', loading: 'Загружаем…',
  };
  const viewer = en ? {
    name: 'Photo gallery', close: 'Close gallery', prev: 'Previous photo', next: 'Next photo',
    failed: 'The full-size photo could not load',
  } : {
    name: 'Фотогалерея', close: 'Закрыть галерею', prev: 'Предыдущая фотография', next: 'Следующая фотография',
    failed: 'Оригинал фотографии не загрузился',
  };
  const photoCount = items.filter(item => item.kind !== 'video').length;
  const suffix = published && day !== "01" ? `-${day}` : "";
  const dayTitleId = `lab-day-title${suffix}`;
  const dayHeading = archived ? 'h4' : 'h2';
  const storyTitleId = published ? `life-story-title${suffix}` : 'lab-story-title';
  const storyHeading = archived ? 'h5' : 'h3';
  const heading = storyTitle ? `<${storyHeading} class="lab-story__title" id="${storyTitleId}"${published ? ' data-author-copy' : ''}>${storyTitle}</${storyHeading}>` : '';
  const storyName = heading ? `aria-labelledby="${storyTitleId}"` : `aria-label="${esc(storyLabel)}"`;
  const voice = voiceBody && storyBody
    ? `<div class="lab-voice" role="group" aria-label="${esc(storyLabel)}"><div class="lab-story__body">${voiceBody}</div></div>`
    : '';
  const storyContent = storyBody || voiceBody;
  const story = storyContent && (heading || storyLabel)
    ? `<aside class="lab-story" id="life-story-${day}" ${storyName}>${storyKicker ? `<p class="lab-story__kicker">${esc(storyKicker)}</p>` : ''}${heading}<div class="lab-story__body">${storyContent}${previousStory ? `<nav class="lab-footer" aria-label="${text.older}"><a href="${previousStory.href}" class="lab-previous"><span>${text.older}</span><strong>${icon('left')}${esc(previousStory.title)}</strong></a></nav>` : ''}</div></aside>` : '';
  const frames = items.map((item, index) => {
    const firstPreview = item.preview && !archived && index === 0;
    const loading = !firstPreview && (archived || item.preview) ? ' loading="lazy"' : '';
    const priority = firstPreview ? ' fetchpriority="high"' : '';
    const captions = item.captions?.[lang];
    const track = captions ? `<track kind="captions" src="${mediaRoot + captions}" srclang="${lang}" label="${text.captions}" default>` : '';
    const videoThumbnail = item.kind === 'video' && videoThumbnailIcon;
    const selectLabel = videoThumbnail ? `${text.selectVideo} ${index+1}: ${esc(item[lang])}` : `${text.select} ${index+1}`;
    return `<figure class="lab-frame" data-lab-index="${index}" data-ratio="${item.width/item.height}" data-kind="${item.kind}">
    ${item.kind === 'video'
      ? `<video controls playsinline preload="metadata" poster="${mediaRoot+item.poster}" width="${item.width}" height="${item.height}" aria-label="${esc(item[lang])}"><source src="${mediaRoot+item.file}" type="video/mp4">${track}</video>`
      : `<a class="lab-photo" href="${mediaRoot+item.file}" aria-label="${text.open} ${index+1}: ${esc(item[lang])}"><img src="${mediaRoot+(item.preview ?? item.file)}" width="${item.width}" height="${item.height}" alt="${esc(item[lang])}" decoding="async"${loading}${priority}></a>`}
    <button class="lab-select" type="button" data-select="${index}" aria-label="${selectLabel}"><span${videoThumbnail ? ' class="lab-select__video-icon"' : ''}>${videoThumbnail || String(index+1).padStart(2,'0')}</span></button>
    <div class="lab-error" hidden><p>${text.failed}</p><button type="button" data-retry>${text.retry}</button></div>
    </figure>`;
  }).join('');
  return `<section data-current-day class="${archived ? '' : 'section section--light '}lab-episode" id="race-day-${day}" data-episode="${day}"${published ? ' data-published-stage' : ''}${photoRow ? ' data-story-layout="photo-row"' : ''} tabindex="-1" aria-labelledby="${dayTitleId}">
    <header class="lab-day"><${dayHeading} class="lab-day__date" id="${dayTitleId}"><time datetime="${date}">${dateLabel}</time>${status ? ` <span>· ${status}</span>` : ''}</${dayHeading}></header>
    <div class="lab-scene"><div class="lab-media">${summary}<div class="lab-canvas" role="group" aria-label="${mediaLabel}">${frames}</div>
    <nav class="lab-controls" aria-label="${mediaLabel}"><span class="lab-count diary-media__position" aria-live="polite" aria-atomic="true"><strong>01</strong><span> / </span><span>${String(items.length).padStart(2,'0')}</span></span><div class="lab-arrows diary-media__controls"><button type="button" data-lab-prev aria-label="${text.prev}">${icon('left')}</button><button type="button" data-lab-next aria-label="${text.next}">${icon('right')}</button></div></nav>${photoRow ? '' : rideResults}</div>
    ${voice}${story}${photoRow ? rideResults : ''}</div>
    <dialog class="lab-viewer" aria-label="${viewer.name}">
      <button class="lab-viewer__close" type="button" data-lab-close aria-label="${viewer.close}" autofocus><svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 4 12 12M12 4 4 12"/></svg></button>
      <div class="lab-viewer__stage"><img alt=""></div>
      <div class="lab-viewer__footer">
        <div class="lab-viewer__feedback" hidden>
          <p role="status" data-lab-viewer-status data-error="${viewer.failed}"></p>
          <button type="button" data-lab-viewer-retry hidden>${text.retry}</button>
        </div>
        <div class="lab-viewer__controls"${photoCount < 2 ? ' hidden' : ''}>
          <button type="button" data-lab-viewer-prev aria-label="${viewer.prev}">${icon('left')}</button>
          <span class="lab-viewer__count diary-media__position" role="status" aria-atomic="true"><strong data-lab-viewer-index>01</strong><span> / </span><span>${String(photoCount).padStart(2,'0')}</span></span>
          <button type="button" data-lab-viewer-next aria-label="${viewer.next}">${icon('right')}</button>
        </div>
      </div>
    </dialog>
    <script type="application/json" id="lab-config${suffix}" data-lab-config>${JSON.stringify({lang,text,source,storySource})}</script>
  </section>`;
}
