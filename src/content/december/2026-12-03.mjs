import stories from "../../../prototypes/five-days/stories.json" with { type: "json" };

const story = stories.find(({ day }) => day === 3);
if (!story) throw new Error("Missing day three in the five-day story script.");

// Morning series supplied for the December 3 update, from R00277xx.JPG.
const photos = [
  [7740, 1600, 2400, "Виктор в велосипедной форме перед выездом", "Victor in his cycling kit before leaving"],
  [7742, 1600, 2400, "Виктор в белой веломайке и шлеме перед выездом", "Victor in a white jersey and helmet before leaving"],
  [7743, 1600, 2400, "Виктор с велосипедом у выхода из освещённого коридора", "Victor with his bike at the end of a lit corridor"],
  [7754, 2400, 1600, "Виктор едет мимо дубайских высоток на рассвете", "Victor rides past Dubai’s high-rises at dawn"],
  [7760, 1600, 2400, "Виктор едет по дорожке между газонами", "Victor rides along a path between lawns"],
];

export default {
  story,
  photos: photos.map(([id, width, height, ru, en]) => ({
    kind: "image", file: `ride-${id}.webp`, preview: `ride-${id}-preview.webp`, width, height, ru, en,
  })),
};
