import stories from "../../../prototypes/five-days/stories.json" with { type: "json" };

const story = stories.find(({ day }) => day === 5);
if (!story) throw new Error("Missing day five in the five-day story script.");

function photo(id, width, height, ru, en) {
  return {
    kind: "image", file: `ride-${id}.webp`, preview: `ride-${id}-preview.webp`, width, height, ru, en,
  };
}

export default {
  date: "2026-12-05",
  mediaLabel: { ru: "Фото и видео 5 декабря", en: "December 5 photos and video" },
  startLabel: { ru: "Виктор на трассе", en: "Victor is on the course" },
  cover: { image: "hero.webp", mobileImage: "hero-mobile.webp", scrim: true },
  story,
  photos: [
    photo(7867, 1600, 2400, "Виктор едет по коридору на велосипеде", "Victor rides his bike down a corridor"),
    photo(7874, 1600, 2400, "Виктор в белой велоформе и шлеме на дорожке", "Victor in white cycling kit and a helmet on the path"),
    photo(7880, 1600, 2400, "Группа велосипедистов едет мимо высоток", "A group of cyclists rides past high-rises"),
    photo(7883, 2400, 1600, "Велосипед с дисковым задним колесом стоит у скамейки", "A bike with a disc rear wheel stands by a bench"),
    photo(7893, 2400, 1600, "Виктор набирает воду в ладони у питьевого фонтанчика", "Victor cups water in his hands at a drinking fountain"),
    photo(7895, 1600, 2400, "Виктор едет по дорожке под деревьями, вид со спины", "Victor rides along a tree-lined path, seen from behind"),
    {
      kind: "video", file: "ride-7268.mp4", poster: "ride-7268-poster.webp", width: 720, height: 1280,
      captions: { ru: "ride-7268-ru.vtt", en: "ride-7268-en.vtt" },
      ru: "Велосипедист приближается к человеку, который протягивает руку с обочины",
      en: "A cyclist approaches someone reaching out from the side of the road",
    },
    photo("finish", 720, 1280, "Виктор отдыхает на коврике в тени рядом с контейнером со льдом", "Victor rests on a mat in the shade beside a tub of ice"),
  ],
  ride: {
    snapshotAt: "2026-12-05T13:06:07Z",
    previousSnapshotAt: "2026-12-04T12:09:35Z",
    movingTime: "9:35:20",
    elapsedTime: "10:41:44",
    averageSpeedKmh: 35,
    maxSpeedKmh: 54.9,
    elevationGainM: 470,
    averageHeartRateBpm: 129,
    maxHeartRateBpm: 162,
    estimatedAveragePowerW: 211,
    workKj: 7294,
    calories: 4261,
    relativeEffort: 176,
    weather: {
      conditions: { ru: "Переменная облачность", en: "Partly cloudy" },
      temperatureC: 22,
      humidityPercent: 67,
      feelsLikeC: 21,
      windSpeedKmh: 15.1,
      windDirection: { ru: "Западный ветер", en: "West wind" },
    },
    bike: "Canyon",
    bikeComputer: "Garmin Edge 130",
  },
};
