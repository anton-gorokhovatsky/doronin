// Victor’s voice note, cut after “Думаю, буду спать” at 60.55 seconds.
const voice = {
  file: "voice-after-ride.m4a",
  duration: 60.55,
  paragraphs: [
    [
      [0, 2.70, "Ну что, друзья, второй день завершился.", "Well, friends, day two is done."],
      [3.94, 5.22, "Просто пиздец.", "Fucking brutal."],
      [6.30, 8.90, "Очень тяжело было сегодня.", "Today was really tough."],
    ],
    [
      [10.68, 13.64, "Первые часов пять просто хотелось спать.", "All I wanted for the first five hours or so was to sleep."],
      [16.14, 18.70, "Мало с кем сегодня смог покататься.", "I barely got to ride with anyone today."],
      [20.10, 24.04, "Наверное, 50% времени в одну каску.", "I was on my own for probably half the ride."],
      [25.15, 29.65, "И потом последние, наверное…", "And then the last, I guess…"],
      [29.65, 35.08, "Шестьдесят… пятьдесят километров.", "Sixty… fifty kilometres."],
      [35.14, 38.56, "Пятьдесят километров один, и тоже ехал в жаре.", "Fifty kilometres on my own, and I was riding in the heat too."],
    ],
    [
      [38.90, 40.86, "Короче, прикурил конкретно.", "Anyway, I really suffered out there."],
      [41.90, 45.16, "Промежность растёр, блядь, и очко в труху, короче.", "I chafed my crotch, fuck, and my arse is shredded."],
      [45.26, 47.18, "Сегодня не знаю, с чем это связано.", "I don’t know what caused it today."],
    ],
    [
      [49.12, 53.84, "Буду, короче… Сейчас выпил три банки пива, блин.", "I’m going to… Anyway, I just had three cans of beer, damn."],
      [54.28, 55.24, "Безалкогольного.", "Alcohol-free."],
      [56.08, 58.96, "И думаю, посплю, потом поем, потом ещё раз посплю.", "I think I’ll sleep, then eat, then sleep again."],
      [59.30, 60.32, "Думаю, буду спать.", "I think I’ll sleep."],
    ],
  ],
};

export default {
  date: "2026-12-02",
  mediaLabel: { ru: "Фотографии второго дня", en: "Photos from day two" },
  startLabel: { ru: "Второй день начался", en: "Day two is underway" },
  cover: { scrim: true, mobilePoster: "hero-mobile-poster.jpg" },
  voice: {
    ...voice,
    label: { ru: "Запись Виктора после заезда", en: "Victor’s recording after the ride" },
    portrait: "december-day-02/victor-7166.webp",
  },
  photos: [
    {
      kind: "image", file: "ride-7119.jpg", preview: "ride-7119-preview.webp", width: 2592, height: 1728,
      ru: "Виктор в белом шлеме едет по тёмной трассе",
      en: "Victor rides in a white helmet on a dark stretch of the course",
    },
    {
      kind: "image", file: "ride-7111.jpg", preview: "ride-7111-preview.webp", width: 1260, height: 2240,
      ru: "Трое велосипедистов едут мимо цветов и высоток в Дубае",
      en: "Three cyclists ride past flowers and high-rises in Dubai",
    },
    {
      kind: "image", file: "ride-7164.webp", preview: "ride-7164-preview.webp", width: 2400, height: 1600,
      ru: "Виктор на велосипеде в профиль на фоне цветущих кустов",
      en: "Victor on his bike in profile beside flowering shrubs",
    },
    {
      kind: "image", file: "ride-7152.webp", preview: "ride-7152-preview.webp", width: 1600, height: 2400,
      ru: "Виктор в аэропосадке едет мимо дубайских высоток",
      en: "Victor rides past Dubai’s high-rises in an aero position",
    },
    {
      kind: "image", file: "ride-telegram-1334.webp", preview: "ride-telegram-1334-preview.webp", width: 600, height: 800,
      ru: "Виктор едет следом за другим велосипедистом на фоне высоток",
      en: "Victor follows another cyclist past the high-rises",
    },
    {
      kind: "image", file: "ride-telegram-1333.webp", preview: "ride-telegram-1333-preview.webp", width: 600, height: 800,
      ru: "Виктор на ходу, крупный план белой майки и руки на руле",
      en: "Close-up of Victor’s white jersey and hand on the bars as he rides",
    },
  ],
  ride: {
    snapshotAt: "2026-12-02T10:56:13Z",
    previousSnapshotAt: "2026-12-01T11:33:00Z",
    movingTime: "9:17:40",
    elapsedTime: "9:42:09",
    averageSpeedKmh: 36.3,
    maxSpeedKmh: 55.3,
    elevationGainM: 471,
    averageHeartRateBpm: 132,
    maxHeartRateBpm: 167,
    estimatedAveragePowerW: 228,
    workKj: 7642,
    calories: 3988,
    relativeEffort: 204,
    weather: {
      conditions: { ru: "Ясно", en: "Clear" },
      temperatureC: 22,
      humidityPercent: 71,
      feelsLikeC: 20,
      windSpeedKmh: 10.8,
      windDirection: { ru: "Восточный ветер", en: "East wind" },
    },
    bike: "Canyon",
    bikeComputer: "Garmin Edge 130",
  },
};
