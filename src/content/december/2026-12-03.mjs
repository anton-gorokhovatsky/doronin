import stories from "../../../prototypes/five-days/stories.json" with { type: "json" };

const story = stories.find(({ day }) => day === 3);
if (!story) throw new Error("Missing day three in the five-day story script.");

// December 3 photos from the morning series (R00277xx) and the ride (IMG_51xx, IMG_71xx).
const photos = [
  [5149, 2048, 1706, "Виктор проезжает мимо высоток, под седлом горит красный фонарь", "Victor rides past high-rises with a red light under his saddle"],
  [7740, 1600, 2400, "Виктор в велосипедной форме перед выездом", "Victor in his cycling kit before leaving"],
  [7742, 1600, 2400, "Виктор в белой веломайке и шлеме перед выездом", "Victor in a white jersey and helmet before leaving"],
  [7743, 1600, 2400, "Виктор с велосипедом у выхода из освещённого коридора", "Victor with his bike at the end of a lit corridor"],
  [7760, 1600, 2400, "Виктор едет по дорожке между газонами", "Victor rides along a path between lawns"],
  [7199, 1152, 2048, "Группа велосипедистов едет вдоль бетонной стены", "A group of cyclists rides alongside a concrete wall"],
  [5150, 942, 1612, "Виктор на шоссейном велосипеде вдоль бетонной стены", "Victor rides his road bike alongside a concrete wall"],
  [7184, 1152, 2048, "Виктор отдыхает на коврике рядом с велосипедом", "Victor rests on a mat beside a bike"],
];

export default {
  date: "2026-12-03",
  mediaLabel: { ru: "Фотографии третьего дня", en: "Photos from day three" },
  startLabel: { ru: "Виктор на трассе", en: "Victor is on the course" },
  cover: { image: "hero.webp", mobileImage: "hero-mobile.webp", scrim: true },
  story,
  photos: photos.map(([id, width, height, ru, en]) => ({
    kind: "image", file: `ride-${id}.webp`, preview: `ride-${id}-preview.webp`, width, height, ru, en,
  })),
  voice: {
    file: "voice-after-ride.m4a",
    duration: 35.46,
    label: { ru: "Запись Виктора после заезда", en: "Victor’s recording after the ride" },
    portrait: "december-day-02/victor-7166.webp",
    paragraphs: [
      [
        [0.30, 2.43, "Сегодня был очень сложный день.", "Today was a really tough day."],
        [2.48, 7.12, "Погода… То есть я переживал, конечно,", "The weather… I mean, I was worried, of course,"],
        [7.12, 9.68, "что будет песчаная буря и так далее,", "that there would be a sandstorm and all that,"],
        [9.78, 13.34, "но не думал, что она будет на третий день,", "but I didn’t expect it on day three,"],
        [13.34, 16.53, "когда такое адаптационное время.", "while I’m still adapting."],
        [16.57, 18.88, "Организм в шоке, в стрессе.", "My body’s in shock, under stress."],
        [18.94, 21.56, "Не думал, что на третий день.", "I didn’t think it would be on day three."],
      ],
      [
        [21.68, 25.48, "Но, как говорят у нас в «Гастродинамике»,", "But as we say at Gastrodynamics,"],
        [25.50, 27.56, "выживу, слава богу.", "I’ll survive, thank God."],
        [27.71, 35.46, "Просто ты двигаешься медленнее и дольше.", "You just move more slowly and for longer."],
      ],
    ],
  },
  ride: {
    snapshotAt: "2026-12-03T13:03:27Z",
    previousSnapshotAt: "2026-12-02T10:56:13Z",
    movingTime: "9:50:30",
    elapsedTime: "10:41:50",
    averageSpeedKmh: 34.2,
    maxSpeedKmh: 49.2,
    elevationGainM: 498,
    estimatedAveragePowerW: 197,
    workKj: 6967,
    relativeEffort: 163,
    weather: {
      conditions: { ru: "Переменная облачность", en: "Partly cloudy" },
      temperatureC: 23,
      humidityPercent: 74,
      feelsLikeC: 22,
      windSpeedKmh: 10.8,
      windDirection: { ru: "Ветер (ВЮВ)", en: "Wind (ESE)" },
    },
    bike: "Canyon",
    bikeComputer: "Garmin Edge 130",
  },
};
