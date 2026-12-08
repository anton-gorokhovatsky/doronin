function clip(id, ru, en) {
  return {
    kind: "video", file: `ride-${id}.mp4`, poster: `ride-${id}-poster.jpg`, width: 720, height: 1280,
    captions: { ru: `ride-${id}-ru.vtt`, en: `ride-${id}-en.vtt` },
    ru, en,
  };
}

export default {
  date: "2026-12-08",
  cover: { image: "hero.jpg", mobileImage: "hero-mobile.jpg", scrim: true },
  mediaLabel: { ru: "Фото и видео 8 декабря", en: "December 8 photos and videos" },
  photos: [
    {
      kind: "image", file: "ride-7300.jpg", preview: "ride-7300-preview.jpg", width: 1350, height: 2400,
      ru: "Виктор в белой велоформе и шлеме стоит с велосипедом в тени дерева",
      en: "Victor stands with his bike in the shade of a tree, wearing white cycling kit and a helmet",
    },
    clip(7304, "Виктор едет за другим велосипедистом мимо жилых высоток", "Victor follows another cyclist past residential high-rises"),
    clip(7302, "Виктор проезжает мимо камеры на разделочном велосипеде", "Victor rides past the camera on his time-trial bike"),
    clip(7305, "Двое велосипедистов едут вдоль жёлтой линии у края дороги", "Two cyclists ride along the yellow line at the edge of the road"),
  ],
  voice: {
    file: "voice-after-ride.m4a",
    duration: 93.08,
    label: { ru: "Запись Виктора после заезда", en: "Victor’s recording after the ride" },
    paragraphs: [
      [
        [0, 5.34, "Сегодня был такой переломный момент, что", "Today felt like a bit of a turning point."],
        [5.34, 10.1, "вчера мы закончили, грубо говоря, поздно,", "We finished pretty late yesterday,"],
        [10.1, 14.7, "и сна осталось четыре с половиной часа.", "and that left me four and a half hours to sleep."],
        [14.7, 18.55, "Причём ещё посередине сна я встал поесть дополнительно.", "I even got up halfway through to eat some more."],
        [18.55, 24.7, "И вот не как обычно, в 4:30, там, в 4:15, в четыре,", "So instead of 4:30, 4:15 or four, like usual,"],
        [24.7, 30.42, "начали сегодня в 5:35, по-моему, в 5:36.", "we started at 5:35 today, or 5:36, I think."],
        [30.42, 37.2, "Заснуть смог только в начале… около двенадцати, наверное,", "I only managed to fall asleep around midnight, I think,"],
        [37.2, 42, "и уже вставал, пока ходил…", "and I’d already been up and walking around…"],
      ],
      [
        [42, 44.06, "Так, не туда мысли идут.", "Right, I’m getting sidetracked."],
        [44.06, 49.4, "Короче, проблема — спал мало, ехать надо было.", "Anyway, I hadn’t slept much and I had to ride."],
        [49.4, 53.71, "Казалось бы, довольно-таки хорошая первая сотка, бодрая.", "The first hundred kilometres felt pretty good, actually."],
        [53.71, 57.9, "И потом такой провис эмоциональный и физический.", "Then I hit a lull, mentally and physically."],
        [57.9, 64.44, "Вялость, пустые ноги, назовём это так.", "Sluggish. Empty legs, let’s call it that."],
        [64.44, 70.06, "Пустые ноги где-то километров 150.", "My legs felt empty for about 150 kilometres."],
        [70.06, 74.06, "И в конце уже на разделке было пободрее.", "I felt a bit better at the end on the time-trial bike."],
        [74.06, 79.99, "То есть 168, по-моему, проехал на шоссейнике, остальное на разделке.", "I think I did 168 on the road bike and the rest on the time-trial bike."],
        [79.99, 83.18, "Но это неважная информация.", "But that’s beside the point."],
        [83.18, 88.05, "Просто важно было выйти вовремя после 555", "What mattered after the 555 was getting out on time"],
        [88.05, 93.08, "и сделать сегодняшний план. Мы сделали.", "and getting today’s ride done. We did it."],
      ],
    ],
  },
  ride: {
    snapshotAt: "2026-12-08T14:07:19Z",
    previousSnapshotAt: "2026-12-07T19:01:41Z",
    movingTime: "9:37:29",
    elapsedTime: "10:47:16",
    averageSpeedKmh: 34.8,
    maxSpeedKmh: 66.7,
    elevationGainM: 465,
    averageHeartRateBpm: 118,
    maxHeartRateBpm: 158,
    estimatedAveragePowerW: 201,
    workKj: 6953,
    calories: 3538,
    relativeEffort: 121,
    weather: {
      conditions: { ru: "Ясно", en: "Clear" },
      temperatureC: 20,
      humidityPercent: 86,
      feelsLikeC: 20,
      windSpeedKmh: 6.5,
      windDirection: { ru: "Ветер (ЮЮВ)", en: "Wind (SSE)" },
    },
    bike: "Canyon",
    bikeComputer: "Garmin Edge 130",
  },
};
