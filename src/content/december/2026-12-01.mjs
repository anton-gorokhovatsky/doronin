const photos = [
  [5108, 1080, 1440, "Виктор едет на велосипеде на фоне дубайских высоток", "Victor rides his bike with Dubai’s high-rises behind him"],
  [7064, 960, 1440, "Виктор в белом шлеме стоит рядом с велосипедом", "Victor in a white helmet stands beside his bike"],
  [7060, 960, 1440, "Виктор в белой майке 11 111 на фоне высоток", "Victor in a white 11 111 jersey with high-rises behind him"],
  [7057, 960, 1440, "Виктор держит спортивное питание", "Victor holding ride nutrition"],
  [7047, 1440, 960, "Группа велосипедистов едет вдоль дубайских высоток", "A group of cyclists rides past high-rises in Dubai"],
];

export default {
  date: "2026-12-01",
  title: { ru: "Первый спецэтап", en: "First special stage" },
  mediaLabel: { ru: "Кадры первого спецэтапа", en: "Photos from the first special stage" },
  savedFirstStage: true,
  photoRow: false,
  photos: photos.map(([id, width, height, ru, en]) => ({
    kind: "image", file: `ride-${id}.jpg`, preview: `ride-${id}-preview.webp`, width, height, ru, en,
  })),
  ride: {
    snapshotAt: "2026-12-01T11:33:00Z",
    movingTime: "9:00:42",
    elapsedTime: "9:39:49",
    averageSpeedKmh: 37.3,
    maxSpeedKmh: 55.7,
    elevationGainM: 500,
    averageHeartRateBpm: 148,
    maxHeartRateBpm: 184,
    estimatedAveragePowerW: 247,
    workKj: 8007,
    calories: 4956,
    relativeEffort: 526,
    weather: {
      conditions: { ru: "Переменная облачность", en: "Partly cloudy" },
      temperatureC: 22,
      humidityPercent: 72,
      feelsLikeC: 22,
      windSpeedKmh: 9.4,
      windDirection: { ru: "Восточный ветер", en: "East wind" },
    },
    bike: "Canyon",
    bikeComputer: "Garmin Edge 130",
  },
};
