import stories from "../../../prototypes/five-days/stories.json" with { type: "json" };

const story = stories.find(({ day }) => day === 4);
if (!story) throw new Error("Missing day four in the five-day story script.");

function photo(id, width, height, ru, en) {
  return {
    kind: "image", file: `ride-${id}.webp`, preview: `ride-${id}-preview.webp`, width, height, ru, en,
  };
}

export default {
  date: "2026-12-04",
  mediaLabel: { ru: "Фото и видео 4 декабря", en: "December 4 photos and videos" },
  startLabel: { ru: "Виктор на трассе", en: "Victor is on the course" },
  cover: { image: "hero.webp", mobileImage: "hero-mobile.webp", scrim: true },
  story,
  photos: [
    photo(7830, 2400, 1600, "Группа велосипедистов едет мимо высоток, Виктор слева", "Cyclists ride past high-rises, with Victor on the left"),
    photo(7815, 1600, 2400, "Виктор в шлеме и белой велоформе держится за руль", "Victor in a helmet and white cycling kit holds the handlebars"),
    {
      kind: "video", file: "ride-0328.mp4", poster: "ride-0328-poster.webp", width: 360, height: 640,
      captions: { ru: "ride-0328-ru.vtt", en: "ride-0328-en.vtt" },
      ru: "Два велосипедиста едут рядом. Слышно, как Виктора подбадривают",
      en: "Two cyclists ride side by side as someone cheers Victor on",
    },
    photo(7801, 2400, 1600, "Виктор с велосипедом у скамейки на трассе", "Victor with his bike beside a bench on the course"),
    photo(7822, 1600, 2400, "Капли воды на велосипедном руле", "Water droplets on the bike’s handlebars"),
    {
      kind: "video", file: "ride-7214.mp4", poster: "ride-7214-poster.webp", width: 720, height: 1280,
      ru: "Виктор машет рукой, проезжая мимо камеры, и уезжает с группой",
      en: "Victor waves as he rides past the camera and continues with the group",
    },
    photo(7832, 2400, 1600, "Велосипедисты удаляются по дороге между деревьями и высотками", "The cyclists ride away along a road lined with trees and high-rises"),
  ],
  voice: {
    file: "voice-after-ride.m4a",
    duration: 59.5,
    label: { ru: "Запись Виктора после заезда", en: "Victor’s recording after the ride" },
    portrait: "december-day-02/victor-7166.webp",
    paragraphs: [
      [
        [0, 5, "Ну что, мои маленькие любители жёсткого спорта?", "Well then, my little fans of hardcore sport?"],
        [5, 10.27, "Когда вчера была песчаная буря и ветер, и было плохо,", "Yesterday we had a sandstorm and wind, and it was rough."],
        [10.27, 16.16, "а сегодня был просто ветер с дождём,", "Today it was just wind and rain,"],
        [16.16, 19.46, "а потом ветер икс два по сравнению со вчера,", "then the wind was twice as strong as yesterday."],
        [19.46, 22.51, "ты думаешь: да вчера-то так-то было, в принципе,", "And you think, ‘Yesterday was actually pretty"],
        [22.51, 24.80, "приемлемо по сравнению с сегодня.", "manageable compared with today.’"],
      ],
      [
        [25.56, 29.24, "Это было, конечно, шикарно.", "It was brilliant, of course."],
        [29.24, 33.44, "Хотелось и домой поехать поспать,", "I felt like riding home for a nap."],
        [33.44, 36.35, "что только не хотелось.", "I felt like doing all sorts of things."],
      ],
      [
        [36.35, 40.62, "Причём когда я собрался в дожде ехать домой,", "When I was about to ride home in the rain,"],
        [40.62, 45.68, "Лёха говорит: «Подожди, подожди, лучше покататься,", "Lyokha said, ‘Hang on, hang on. Better keep riding,"],
        [45.68, 49.46, "потому что в обед придёт до 30 метров,", "because at midday we’ll get winds up to thirty metres a second,"],
        [49.46, 53.38, "свыше 30 метров порывистый ветер».", "with gusts over thirty.’"],
        [53.38, 54.82, "И он пришёл.", "And it did."],
        [54.82, 59.50, "Да, выживали как могли.", "Yeah. We got through it as best we could."],
      ],
    ],
  },
  ride: {
    snapshotAt: "2026-12-04T12:09:35Z",
    previousSnapshotAt: "2026-12-03T13:03:27Z",
    movingTime: "10:00:36",
    elapsedTime: "11:24:58",
    averageSpeedKmh: 33.3,
    maxSpeedKmh: 57,
    elevationGainM: 657,
    averageHeartRateBpm: 126,
    maxHeartRateBpm: 166,
    estimatedAveragePowerW: 185,
    workKj: 6669,
    calories: 4215,
    relativeEffort: 157,
    weather: {
      conditions: { ru: "Переменная облачность", en: "Partly cloudy" },
      temperatureC: 25,
      humidityPercent: 57,
      feelsLikeC: 24,
      windSpeedKmh: 13.3,
      windDirection: { ru: "Ветер (ЮЗ)", en: "Wind (SW)" },
    },
    bike: "Canyon",
    bikeComputer: "Garmin Edge 130",
  },
};
