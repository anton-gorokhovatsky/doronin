import { DUBAI, dubaiClock, solarPosition, solarTheme } from './solar-clock.js';
export { dubaiClock, solarPosition } from './solar-clock.js';

const WEATHER_CACHE_KEY = `11111-weather-complete-${DUBAI.latitude}-${DUBAI.longitude}`;
const RAD = Math.PI / 180;
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const mix = (a, b, amount) => a + (b - a) * amount;

// Palette is art direction. Astronomy positions it; a forecast is never invented.
const PALETTES = {
  night: { paper: [215, 228, 235], dark: [4, 17, 32], beam: [112, 163, 209], strength: 0.17 },
  dawn: { paper: [242, 230, 211], dark: [13, 28, 30], beam: [255, 213, 164], strength: 0.48 },
  day: { paper: [247, 243, 233], dark: [12, 28, 27], beam: [255, 244, 216], strength: 0.46 },
  sunset: { paper: [239, 221, 191], dark: [12, 26, 29], beam: [255, 190, 103], strength: 0.65 },
};

export function lightPalette(date, minutes, weather = null, dust = null) {
  const sun = solarPosition(date, minutes);
  const anchors = [
    [0, 'night'], [sun.sunrise - 45, 'night'], [sun.sunrise + 25, 'dawn'],
    [sun.sunrise + 145, 'day'], [sun.sunset - 120, 'day'],
    [sun.sunset - 15, 'sunset'], [sun.sunset + 55, 'night'], [1440, 'night'],
  ];
  const index = Math.max(1, anchors.findIndex(([minute]) => minute >= minutes));
  const [fromTime, fromKey] = anchors[index - 1];
  const [toTime, toKey] = anchors[index];
  const fraction = clamp((minutes - fromTime) / Math.max(1, toTime - fromTime));
  const amount = fraction * fraction * (3 - 2 * fraction);
  const from = PALETTES[fromKey];
  const to = PALETTES[toKey];
  const colors = Object.fromEntries(['paper', 'dark', 'beam'].map(key => [key, from[key].map((value, i) => Math.round(mix(value, to[key][i], amount)))]));
  const clouds = weather ? weather.cloudCover / 100 : 0;
  const uv = clamp((weather?.uvClearSky ?? 0) / 11) * (1 - clouds * 0.8);
  const heat = weather?.temperature == null ? 0 : clamp((weather.temperature - 35) / 10);
  // A restrained art-direction adjustment, not a visibility or fog estimate.
  const humidAir = weather?.humidity == null ? 0 : clamp((weather.humidity - 55) / 35);
  const rain = weather?.precipitation?.isRain ? clamp((weather.precipitation.amountMm ?? 0) / 4) : 0;
  const moisture = humidAir + rain;
  const haze = dust ? clamp((dust.opticalDepth - 0.05) / 0.75) : 0;
  colors.beam = colors.beam.map(value => Math.round(mix(value, 255, uv * 0.25 + heat * 0.12)));
  const strength = mix(from.strength, to.strength, amount) * (1 - clouds * 0.62) * (1 + uv * 0.14) * (1 - moisture * 0.06);
  const daylight = clamp((sun.altitude + 6) / 18);
  const shadowLength = daylight * clamp(24 / Math.tan(Math.max(8, sun.altitude) * RAD), 14, 160);
  return {
    ...sun, ...colors, strength,
    x: mix(8, 94, clamp((sun.azimuth - 90) / 180)),
    y: mix(78, 10, clamp(sun.altitude / 60)),
    shadowX: -Math.sin(sun.azimuth * RAD) * shadowLength,
    shadowY: daylight * Math.max(5, Math.abs(Math.cos(sun.azimuth * RAD) * shadowLength)),
    diffusion: 3 + clouds * 24 + moisture * 6,
    windAngle: weather?.windDirection ?? 120,
    airOpacity: weather ? Math.min(0.06, weather.windSpeed / 160) * daylight : 0,
    airDuration: mix(36, 10, clamp((weather?.windSpeed ?? 0) / 12)),
    airX: weather ? -Math.sin(weather.windDirection * RAD) * 32 : 0,
    airY: weather ? Math.cos(weather.windDirection * RAD) * 32 : 0,
    mediaSaturation: 1 - heat * 0.15 - uv * 0.08 - haze * 0.12,
    mediaContrast: 1 + uv * 0.06 - haze * 0.08 - moisture * 0.03,
    dustOpacity: haze * 0.2 * daylight,
  };
}

export function readDust(payload, now = Date.now()) {
  const issuedAt = Date.parse(payload?.issuedAt);
  if (payload?.version !== 1 || payload.source !== 'NASA GEOS-FP' || payload.intervalMinutes !== 180
    || payload.grid?.latitude !== 25.25 || payload.grid?.longitude !== 55.3125
    || !Number.isFinite(issuedAt) || issuedAt > now || now - issuedAt > 72 * 3600000
    || !Array.isArray(payload.points) || payload.points.length > 64) return null;
  const points = payload.points;
  let lastTime = -Infinity;
  for (const point of points) {
    const time = Date.parse(point?.time);
    if (!Number.isFinite(time) || time <= lastTime || !Number.isFinite(point.dustUgM3) || point.dustUgM3 < 0 || point.dustUgM3 > 100000
      || !Number.isFinite(point.opticalDepth) || point.opticalDepth < 0 || point.opticalDepth > 20) return null;
    lastTime = time;
  }
  const point = [...points].reverse().find(point => Date.parse(point.time) <= now);
  return point && now - Date.parse(point.time) < 180 * 60000 ? { ...point, issuedAt } : null;
}

const HOUR = 3600000;
const WEATHER_AGE = 90 * 60000;
const FORECAST_AGE = 18 * HOUR;
const RAIN_SYMBOL = /^(?:light|heavy)?rain(?:showers)?(?:andthunder)?(?:_(?:day|night|polartwilight))?$/u;
function forecastSeries(payload, now) {
  const issuedAt = Date.parse(payload?.properties?.meta?.updated_at);
  const series = payload?.properties?.timeseries;
  if (!Number.isFinite(issuedAt) || now - issuedAt > FORECAST_AGE || issuedAt - now > 20 * 60000 || !Array.isArray(series)) return null;
  return { issuedAt, series };
}

function weatherPoint(point, issuedAt, now) {
  const timestamp = Date.parse(point?.time);
  const current = point?.data?.instant?.details;
  if (!Number.isFinite(timestamp) || !current) return null;
  const value = (key, minimum, maximum) => Number.isFinite(current[key]) && current[key] >= minimum && current[key] <= maximum ? current[key] : null;
  // The precipitation total belongs to the hour beginning at this timestamp.
  const nextHour = now < timestamp + HOUR ? point.data.next_1_hours : null;
  const amount = nextHour?.details?.precipitation_amount;
  const amountMm = Number.isFinite(amount) && amount >= 0 ? amount : null;
  const symbol = nextHour?.summary?.symbol_code;
  return {
    timestamp, issuedAt,
    cloudCover: value('cloud_area_fraction', 0, 100),
    windSpeed: value('wind_speed', 0, 100),
    windDirection: value('wind_from_direction', 0, 360),
    temperature: value('air_temperature', -90, 70),
    feelsLike: value('apparent_air_temperature', -100, 90),
    humidity: value('relative_humidity', 0, 100),
    uvClearSky: value('ultraviolet_index_clear_sky', 0, 30),
    precipitation: nextHour ? { amountMm, isRain: amountMm !== 0 && typeof symbol === 'string' && RAIN_SYMBOL.test(symbol) } : null,
  };
}

export function readWeather(payload, now = Date.now()) {
  const forecast = forecastSeries(payload, now);
  if (!forecast) return null;
  const { issuedAt, series } = forecast;
  const point = series.reduce((latest, item) => {
    const timestamp = Date.parse(item?.time);
    return Number.isFinite(timestamp) && timestamp <= now && (!latest || timestamp > Date.parse(latest.time)) ? item : latest;
  }, null);
  if (!point) return null;
  const timestamp = Date.parse(point.time);
  const weather = weatherPoint(point, issuedAt, now);
  return now - timestamp <= WEATHER_AGE && weather && ['cloudCover', 'windSpeed', 'windDirection'].every(key => weather[key] !== null) ? weather : null;
}

export function readOutlook(payload, now = Date.now()) {
  const forecast = forecastSeries(payload, now);
  const hour = Math.floor(now / HOUR) * HOUR;
  // Fixed civil hours: no interpolation across gaps in the provider's forecast.
  return [2, 4, 6].map(offset => {
    const timestamp = hour + offset * HOUR;
    const matches = forecast?.series.filter(point => Date.parse(point?.time) === timestamp) || [];
    const reading = matches.length === 1 ? weatherPoint(matches[0], forecast.issuedAt, now) : null;
    return { timestamp, reading: reading && reading.temperature !== null ? reading : null };
  });
}

function initDubaiLight() {
  const widget = document.querySelector('[data-dubai-controls]');
  if (!widget) return;
  const root = document.documentElement;
  const navigation = document.querySelector('.nav-shell');
  const menuWeather = navigation?.querySelector('[data-menu-weather]');
  const heroVideo = document.querySelector('[data-hero-video]');
  const syncAirMotion = () => root.style.setProperty('--dubai-air-play', !document.hidden && heroVideo && !heroVideo.paused ? 'running' : 'paused');
  heroVideo?.addEventListener('play', syncAirMotion);
  heroVideo?.addEventListener('pause', syncAirMotion);
  syncAirMotion();
  const lang = root.lang === 'en' ? 'en' : 'ru';
  const words = lang === 'ru' ? {
    dawn: 'Утро', day: 'День', sunset: 'Закат', night: 'Ночь', city: 'Дубай',
    hint: 'Сдвиньте время — свет на странице пройдёт путь от рассвета к ночи.',
    liveHint: 'Свет меняется по местному времени.',
    previewData: 'Положение солнца рассчитано для дня старта.',
    loading: 'Солнечный свет · уточняем погоду', fallback: 'Солнечный свет · погода недоступна',
    weather: 'Прогноз на', sunrise: 'Восход', sunsetLabel: 'Закат',
    forecastLoading: 'Уточняем прогноз', forecastUnavailable: 'Прогноз недоступен', windUnit: 'м/с',
    heat: 'Жара', rain: 'Дождь', precipitationUnit: 'мм',
    today: 'Сегодня', tomorrow: 'Завтра', updated: 'Обновлён',
    outlookMissing: 'Нет прогноза', outlookLoading: 'Уточняем прогноз на ближайшие часы',
    outlookUnavailable: 'Прогноз на ближайшие часы недоступен',
    directions: ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'],
  } : {
    dawn: 'Morning', day: 'Day', sunset: 'Sunset', night: 'Night', city: 'Dubai',
    hint: 'Move through the day to see the light on this page change from dawn to night.',
    liveHint: 'The light follows local time.',
    previewData: 'Sunlight is calculated for the start date.',
    loading: 'Sunlight · checking the weather', fallback: 'Sunlight · weather unavailable',
    weather: 'Forecast for', sunrise: 'Sunrise', sunsetLabel: 'Sunset',
    forecastLoading: 'Checking the forecast', forecastUnavailable: 'Forecast unavailable', windUnit: 'm/s',
    heat: 'Heat', rain: 'Rain', precipitationUnit: 'mm',
    today: 'Today', tomorrow: 'Tomorrow', updated: 'Updated',
    outlookMissing: 'Unavailable', outlookLoading: 'Checking the next few hours',
    outlookUnavailable: 'The forecast for the next few hours is unavailable',
    directions: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  };
  // These messages are written after the build-time typesetting pass.
  const shortWord = lang === 'ru'
    ? /(?<![\p{L}\p{N}])(а|без|в|во|для|до|за|и|из|к|ко|на|над|не|о|об|от|по|под|при|с|со|у)\s+(?=[\p{L}\p{N}«@])/giu
    : /\b(a|an|and|at|by|for|in|of|on|or|the|to)\s+(?=[A-Za-z0-9“@])/giu;
  for (const key of Object.keys(words)) {
    if (typeof words[key] === 'string') words[key] = words[key].replace(shortWord, '$1\u00a0');
  }
  const precipitationAmount = new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: 2 });
  const precipitationFormat = precipitation => {
    if (!(precipitation?.amountMm > 0)) return precipitation?.isRain ? words.rain : '';
    const amount = `${precipitationAmount.format(precipitation.amountMm)} ${words.precipitationUnit}`;
    return precipitation.isRain ? `${words.rain} · ${amount}` : amount;
  };
  const forecastLabel = (time, rainLabel = '') => [`${words.weather} ${time}`, rainLabel].filter(Boolean).join(' · ');
  const startDate = widget.dataset.startDate;
  const dateFormat = new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dubai' });
  const dateLabel = date => dateFormat.format(new Date(`${date}T12:00:00Z`)).replace(/ г\.$/, '').replace(/^(\d+) /, '$1\u00a0');
  const slider = widget.querySelector('input[type="range"]');
  const clockOutput = widget.querySelector('[data-dubai-clock]');
  const phaseOutput = widget.querySelector('[data-dubai-phase]');
  const modeOutput = widget.querySelector('[data-dubai-mode-label]');
  const hintOutput = widget.querySelector('[data-dubai-hint]');
  const sourceOutput = widget.querySelector('[data-dubai-source]');
  const sourceLink = widget.querySelector('[data-dubai-source-link]');
  // Invisible alternatives share one grid cell with the visible text. Their
  // natural height keeps controls in place across modes and translated wraps.
  const reserveText = (output, alternatives) => {
    const slot = document.createElement('span');
    slot.className = 'dubai-light__text-slot';
    output.before(slot);
    slot.append(output);
    return alternatives.map(text => {
      const reserve = document.createElement('span');
      reserve.className = 'dubai-light__text-reserve';
      reserve.setAttribute('aria-hidden', 'true');
      if (typeof text === 'string') reserve.textContent = text;
      else reserve.append(text);
      slot.append(reserve);
      return reserve;
    });
  };
  reserveText(hintOutput, [words.hint, words.liveHint]);
  const sampleRain = precipitationFormat({ amountMm: 99.99, isRain: true });
  const sourceRows = [words.previewData, words.loading, words.fallback, forecastLabel('00:00', sampleRain)].map(text => {
    const row = document.createElement('span');
    row.className = 'dubai-light__source-line';
    const label = document.createElement('span');
    label.textContent = text;
    row.append(label);
    return row;
  });
  reserveText(sourceOutput.parentElement, sourceRows);
  reserveText(widget.querySelector('[data-dubai-phase]'), [words.dawn, words.day, words.sunset, words.night]);
  const dateReserves = reserveText(modeOutput, [dateLabel(startDate), dateLabel(dubaiClock().date)]);
  const buttons = [...widget.querySelectorAll('[data-dubai-mode]')];
  const clockFormat = value => `${String(Math.floor(clamp(Math.round(value), 0, 1439) / 60)).padStart(2, '0')}:${String(clamp(Math.round(value), 0, 1439) % 60).padStart(2, '0')}`;
  const temperatureFormat = value => {
    if (value === null || value === undefined) return '—';
    const temperature = Math.round(value);
    return `${temperature > 0 ? '+' : temperature < 0 ? '−' : ''}${Math.abs(temperature)}°`;
  };
  const windFormat = reading => reading?.windSpeed == null || reading?.windDirection == null ? '—'
    : `${new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: 1 }).format(reading.windSpeed)} ${words.windUnit}, ${words.directions[Math.round(reading.windDirection / 45) % 8]}`;
  const issuedFormat = new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Dubai' });
  let mode = 'current';
  let previewMinutes = dubaiClock().minutes;
  let weather = null;
  let dustForecast = null;
  let nextDustRequest = 0;
  let dustRequestInFlight = false;
  let nextRequest = 0;
  let forecast = null;
  let requestInFlight = false;
  let timer;
  let disposed = false;
  try {
    const saved = JSON.parse(sessionStorage.getItem('11111-dubai-light'));
    if (!root.hasAttribute('data-dubai-live') && ['preview', 'current'].includes(saved?.mode) && Number.isFinite(saved?.minutes)) {
      mode = saved.mode; previewMinutes = clamp(saved.minutes, 0, 1439);
    }
  } catch { /* The experience works without storage. */ }
  try {
    const saved = JSON.parse(sessionStorage.getItem(WEATHER_CACHE_KEY));
    if (Number.isFinite(saved?.nextRequest) && saved.nextRequest > Date.now() && saved.nextRequest < Date.now() + 6 * 3600000) {
      forecast = saved.forecast;
      weather = readWeather(forecast);
      if (weather) nextRequest = saved.nextRequest;
    }
  } catch { /* Browser HTTP caching remains available. */ }
  const save = () => {
    try { sessionStorage.setItem('11111-dubai-light', JSON.stringify({ mode, minutes: previewMinutes })); } catch { /* Optional. */ }
  };

  function paintOutlook(current) {
    const periods = readOutlook(forecast);
    const available = periods.some(period => period.reading);
    widget.querySelector('[data-outlook-date]').textContent = dateLabel(current.date);
    const list = widget.querySelector('[data-outlook-list]');
    // Opacity preserves layout without WebKit's stale inherited visibility in nested grids.
    list.style.opacity = available ? '1' : '0';
    list.setAttribute('aria-hidden', String(!available));
    list.setAttribute('aria-busy', String(requestInFlight));
    const state = widget.querySelector('[data-outlook-state]');
    state.hidden = available;
    state.textContent = requestInFlight ? words.outlookLoading : words.outlookUnavailable;
    periods.forEach(({ timestamp, reading }, index) => {
      const period = list.children[index];
      const local = dubaiClock(new Date(timestamp));
      const time = period.querySelector('[data-outlook-time]');
      time.dateTime = new Date(timestamp).toISOString();
      time.textContent = clockFormat(local.minutes);
      period.querySelector('[data-outlook-day]').textContent = local.date === current.date ? words.today : words.tomorrow;
      period.querySelector('[data-outlook-air]').textContent = temperatureFormat(reading?.temperature);
      period.querySelector('[data-outlook-air]').setAttribute('aria-label', reading ? temperatureFormat(reading.temperature) : words.outlookMissing);
      period.querySelector('[data-outlook-feels]').textContent = temperatureFormat(reading?.feelsLike);
      period.querySelector('[data-outlook-wind]').textContent = windFormat(reading);
      period.querySelector('[data-outlook-humidity]').textContent = reading?.humidity == null ? '—' : `${Math.round(reading.humidity)}%`;
      const precipitation = period.querySelector('[data-outlook-precipitation]');
      precipitation.textContent = precipitationFormat(reading?.precipitation);
      precipitation.closest('dl > div').hidden = !precipitation.textContent;
    });
    const issuedAt = forecastSeries(forecast, Date.now())?.issuedAt;
    widget.querySelector('[data-outlook-issued]').textContent = issuedAt && (available || weather) ? `${words.updated} ${issuedFormat.format(new Date(issuedAt))}` : '';
    sourceLink.hidden = !available && !weather;
  }

  function paint() {
    dateReserves[1].textContent = dateLabel(dubaiClock().date);
    if (disposed) return;
    const current = dubaiClock();
    const minutes = mode === 'preview' ? previewMinutes : current.minutes;
    const date = mode === 'preview' ? startDate : current.date;
    weather = readWeather(forecast);
    const dust = readDust(dustForecast);
    const light = lightPalette(date, minutes, mode === 'current' ? weather : null, mode === 'current' ? dust : null);
    const nowLight = mode === 'current' ? light : lightPalette(current.date, current.minutes, weather);
    root.style.setProperty('--dubai-now-dark', nowLight.dark.join(' '));
    root.style.setProperty('--dubai-now-beam', nowLight.beam.join(' '));
    root.style.setProperty('--dubai-now-strength', String(nowLight.strength * 0.25));
    root.style.setProperty('--dubai-now-x', `${nowLight.x}%`);
    for (const key of ['paper', 'dark', 'beam']) root.style.setProperty(`--dubai-${key}`, light[key].join(' '));
    for (const [key, value] of Object.entries({ strength: light.strength, x: `${light.x}%`, y: `${light.y}%`, 'shadow-x': `${light.shadowX}px`, 'shadow-y': `${light.shadowY}px`, diffusion: `${light.diffusion}px`, 'wind-angle': `${light.windAngle}deg`, 'air-opacity': light.airOpacity, 'air-duration': `${light.airDuration}s`, 'air-x': `${light.airX}px`, 'air-y': `${light.airY}px`, 'media-saturation': light.mediaSaturation, 'media-contrast': light.mediaContrast })) {
      root.style.setProperty(`--dubai-${key}`, String(value));
    }
    root.dataset.dubaiLight = light.phase;
    root.dataset.dubaiMode = mode;
    root.dataset.solarTheme = solarTheme(date, minutes);
    document.dispatchEvent(new Event('dubai-light-change'));
    root.style.setProperty('--dubai-dust-opacity', String(light.dustOpacity));
    const dustRow = widget.querySelector('[data-dubai-dust]');
    if (dustRow) {
      dustRow.style.visibility = mode === 'current' ? 'visible' : 'hidden';
      dustRow.setAttribute('aria-hidden', String(mode !== 'current'));
      const label = dustRow.querySelector('[data-dubai-dust-value]');
      label.textContent = dust
        ? lang === 'ru'
          ? `Пыль по модели · ${Math.round(dust.dustUgM3)} мкг/м³ · ${clockFormat(dubaiClock(new Date(dust.time)).minutes)}`
          : `Modelled dust · ${Math.round(dust.dustUgM3)} µg/m³ · ${clockFormat(dubaiClock(new Date(dust.time)).minutes)}`
        : lang === 'ru' ? 'Прогноз пыли недоступен' : 'Dust forecast unavailable';
      dustRow.querySelector('a').hidden = !dust;
    }
    widget.dataset.weather = mode === 'preview' ? 'preview' : weather ? 'fresh' : requestInFlight ? 'loading' : 'unavailable';
    slider.value = String(minutes);
    slider.disabled = mode === 'current';
    slider.setAttribute('aria-valuetext', `${clockFormat(minutes)} · ${words[light.phase]} · ${words.city}`);
    clockOutput.textContent = clockFormat(minutes);
    clockOutput.dateTime = `${date}T${clockFormat(minutes)}:00+04:00`;
    phaseOutput.textContent = words[light.phase];
    modeOutput.textContent = dateLabel(date);
    hintOutput.textContent = mode === 'preview' ? words.hint : words.liveHint;
    widget.querySelector('[data-dubai-sunrise]').textContent = `${words.sunrise} ${clockFormat(light.sunrise)}`;
    widget.querySelector('[data-dubai-sunset]').textContent = `${words.sunsetLabel} ${clockFormat(light.sunset)}`;
    slider.style.setProperty('--day-start', `${light.sunrise / 1440 * 100}%`);
    slider.style.setProperty('--day-end', `${light.sunset / 1440 * 100}%`);
    const rainLabel = weather?.precipitation?.isRain ? precipitationFormat(weather.precipitation) : '';
    const forecastTime = weather ? clockFormat(dubaiClock(new Date(weather.timestamp)).minutes) : '';
    sourceOutput.textContent = mode === 'preview' ? words.previewData
      : weather ? forecastLabel(forecastTime, rainLabel)
      : requestInFlight ? words.loading : words.fallback;
    paintOutlook(current);
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.dubaiMode === mode)));
    widget.hidden = false;
    if (menuWeather && navigation.open) {
      const hasForecast = weather && weather.temperature !== null;
      menuWeather.querySelector('[data-menu-weather-time]').textContent = hasForecast
        ? `${words.city} · ${forecastLabel(forecastTime).toLowerCase()}`
        : words.city;
      menuWeather.querySelector('[data-menu-weather-readings]').hidden = !hasForecast;
      const state = menuWeather.querySelector('[data-menu-weather-state]');
      state.hidden = Boolean(hasForecast);
      state.textContent = requestInFlight ? words.forecastLoading : words.forecastUnavailable;
      if (hasForecast) {
        menuWeather.querySelector('[data-menu-weather-air]').textContent = temperatureFormat(weather.temperature);
        const heatLabel = menuWeather.querySelector('[data-menu-weather-heat]');
        heatLabel.hidden = weather.temperature < 40;
        heatLabel.textContent = words.heat;
        const feels = menuWeather.querySelector('[data-menu-weather-feels]');
        feels.hidden = weather.feelsLike == null || Math.abs(Math.round(weather.feelsLike) - Math.round(weather.temperature)) < 2;
        menuWeather.querySelector('[data-menu-weather-feels-value]').textContent = temperatureFormat(weather.feelsLike);
        menuWeather.querySelector('[data-menu-weather-wind]').textContent = windFormat(weather);
        menuWeather.querySelector('[data-menu-weather-cloud]').textContent = `${Math.round(weather.cloudCover)}%`;
        const precipitation = menuWeather.querySelector('[data-menu-weather-precipitation]');
        precipitation.hidden = !rainLabel;
        precipitation.querySelector('dd').textContent = rainLabel;
      }
      menuWeather.dataset.weather = hasForecast ? 'fresh' : requestInFlight ? 'loading' : 'unavailable';
      menuWeather.hidden = false;
    }
  }

  async function updateWeather() {
    // Today's outlook stays factual when the scene previews December's sunlight.
    if (document.hidden || disposed || requestInFlight || Date.now() < nextRequest) return;
    // Simple CORS requests identify this site via Origin; native HTTP caching is preserved.
    const endpoint = `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${DUBAI.latitude}&lon=${DUBAI.longitude}`;
    requestInFlight = true;
    nextRequest = Date.now() + 30 * 60000;
    paint();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    try {
      const response = await fetch(endpoint, { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      const expires = Date.parse(response.headers.get('Expires'));
      if (Number.isFinite(expires)) nextRequest = Math.max(nextRequest, expires);
      if (!response.ok) throw new Error('Weather unavailable');
      const next = await response.json();
      if (!readWeather(next) && !readOutlook(next).some(point => point.reading)) throw new Error('No fresh forecast');
      forecast = next;
    } catch {
      // The full product and the published compact backup carry their own model times.
      // An old backup must never become a current reading just because this request succeeded.
      try {
        const backupUrl = new URL('dubai-weather.json', new URL(widget.dataset.dustUrl, document.baseURI));
        const backup = await fetch(backupUrl, { credentials: 'omit', signal: AbortSignal.timeout(6500) });
        const saved = backup.ok ? await backup.json() : null;
        if (saved?.version === 1 && readWeather(saved.forecast)) forecast = saved.forecast;
      } catch { /* paint() independently expires earlier data, if present. */ }
    } finally {
      clearTimeout(timeout);
      weather = readWeather(forecast);
      try { sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ forecast, nextRequest })); } catch { /* Optional cache. */ }
      requestInFlight = false;
      paint();
    }
  }

  async function updateDust() {
    if (mode !== 'current' || document.hidden || disposed || dustRequestInFlight || Date.now() < nextDustRequest) return;
    dustRequestInFlight = true;
    nextDustRequest = Date.now() + 30 * 60000;
    try {
      const response = await fetch(widget.dataset.dustUrl, { credentials: 'omit', signal: AbortSignal.timeout(6500) });
      if (!response.ok) throw new Error('Dust unavailable');
      const payload = await response.json();
      if (readDust(payload)) dustForecast = payload;
    } catch { /* paint() keeps the last valid point only for its original interval. */ }
    finally { dustRequestInFlight = false; paint(); }
  }
  function tick() { paint(); void updateWeather(); void updateDust(); }
  navigation?.addEventListener('toggle', () => { if (navigation.open) tick(); });
  buttons.forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.dubaiMode;
    save(); tick();
  }));
  slider.addEventListener('input', () => {
    previewMinutes = Number(slider.value); save(); paint();
  });
  document.addEventListener('visibilitychange', () => {
    syncAirMotion();
    clearInterval(timer);
    if (!document.hidden) { tick(); timer = setInterval(tick, 60000); }
  });
  window.addEventListener('pagehide', () => { disposed = true; clearInterval(timer); });
  window.addEventListener('pageshow', () => {
    if (disposed) { disposed = false; tick(); clearInterval(timer); timer = setInterval(tick, 60000); }
  });
  tick();
  if (!document.hidden) timer = setInterval(tick, 60000);
}

if (typeof document !== 'undefined') {
  initDubaiLight();
}
