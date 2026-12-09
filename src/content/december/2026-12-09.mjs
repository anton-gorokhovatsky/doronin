export default {
  date: "2026-12-09",
  cover: { image: "hero.jpg", mobileImage: "hero-mobile.jpg", scrim: true },
  mediaLabel: { ru: "Фотографии 9 декабря", en: "December 9 photos" },
  photos: [
    {
      kind: "image", file: "ride-8054.jpg", preview: "ride-8054-preview.jpg", width: 1600, height: 2400,
      ru: "Велосипедисты в белой форме едут мимо деревьев и жилых высоток",
      en: "Cyclists in white kit ride past trees and residential towers",
    },
    {
      kind: "image", file: "ride-8058.jpg", preview: "ride-8058-preview.jpg", width: 2400, height: 1600,
      ru: "Группа велосипедистов едет вдоль жёлтой линии у края дороги на фоне жилых высоток",
      en: "A group of cyclists rides along the yellow line at the edge of the road, with residential towers in the background",
    },
  ],
  voice: {
    file: "voice-after-ride.m4a",
    duration: 36.98,
    label: { ru: "Запись Виктора после заезда", en: "Victor’s recording after the ride" },
    paragraphs: [
      [
        [0, 1.6, "Сегодня потрясающий день.", "Today was a fantastic day."],
        [1.6, 4.6, "В первую очередь поддержка «Гастродинамики».", "First of all, the support from Gastrodinamika."],
        [4.6, 9.26, "Утром в 4:15 мы проехали с Никитосом.", "At 4:15 this morning, we rode with Nikitos."],
        [9.26, 13.14, "Поболтали совсем мало, в основном крутили.", "We barely chatted. Mostly we just pedalled."],
      ],
      [
        [13.14, 15.3, "А потом приехал Пашка.", "Then Pashka showed up."],
        [15.3, 18.28, "Но Пашке не повезло.", "But Pashka was unlucky."],
        [18.28, 23.64, "На его долю досталось последние 125 километров", "He got the last 125 kilometres,"],
        [23.64, 28.72, "с сильно усиливающимся постепенным ветром.", "with the wind getting steadily stronger."],
      ],
      [
        [28.72, 32.16, "Пришёл ветер, и завтра он продолжится.", "The wind’s here and it’ll keep blowing tomorrow."],
        [32.16, 33.7, "Может быть, и послезавтра.", "Maybe the day after, too."],
        [33.7, 35.62, "Но таков путь.", "But that’s the way it goes."],
        [35.62, 36.98, "Работаем.", "We keep going."],
      ],
    ],
  },
  ride: {
    snapshotAt: "2026-12-09T13:53:51Z",
    previousSnapshotAt: "2026-12-08T14:07:19Z",
    movingTime: "9:27:44",
    elapsedTime: "10:44:18",
    averageSpeedKmh: 35,
    maxSpeedKmh: 48.2,
    elevationGainM: 685,
    estimatedAveragePowerW: 212,
    workKj: 7211,
    relativeEffort: 117,
    weather: {
      conditions: { ru: "Ясно", en: "Clear" },
      temperatureC: 22,
      humidityPercent: 59,
      feelsLikeC: 20,
      windSpeedKmh: 12.2,
      windDirection: { ru: "Ветер (Ю)", en: "Wind (S)" },
    },
    bike: "Canyon",
    bikeComputer: "Garmin Edge 130",
  },
};
