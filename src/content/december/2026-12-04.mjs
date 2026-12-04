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
