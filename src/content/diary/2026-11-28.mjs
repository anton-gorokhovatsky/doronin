const title = {
  ru: "3 дня до старта 11 111 км",
  en: "3 days until the start of the 11,111 km challenge",
};

const cover = {
  kind: "image",
  src: "diary-2026-11-28-01.jpg",
  width: 599,
  height: 800,
  aspect: "599 / 800",
  alt: {
    ru: "Велосипедисты позируют с велосипедами перед гигантским джипом",
    en: "Cyclists pose with their bikes in front of an oversized Jeep",
  },
};

export default {
  index: "21",
  date: "2026-11-28",
  href: "https://t.me/doroninvdele/1317",
  image: cover.src,
  mediaWidth: cover.width,
  mediaHeight: cover.height,
  mediaAspect: cover.aspect,
  featuredMedia: 0,
  media: [
    cover,
    {
      kind: "image",
      src: "diary-2026-11-28-02.jpg",
      width: 600,
      height: 800,
      aspect: "3 / 4",
      alt: {
        ru: "Группа велосипедистов проезжает поворот шоссе у скалистого склона",
        en: "A group of cyclists rounds a bend beside a rocky hillside",
      },
    },
    {
      kind: "image",
      src: "diary-2026-11-28-03.jpg",
      width: 599,
      height: 800,
      aspect: "599 / 800",
      alt: {
        ru: "Шоссейные велосипеды стоят вдоль дорожки у озера среди гор",
        en: "Road bikes lined up along a path beside a lake in the mountains",
      },
    },
    {
      kind: "image",
      src: "diary-2026-11-28-04.jpg",
      width: 600,
      height: 800,
      aspect: "3 / 4",
      alt: {
        ru: "Группа велосипедистов едет по дороге на фоне горных хребтов",
        en: "Cyclists riding together on a road with mountain ridges in the distance",
      },
    },
    {
      kind: "image",
      src: "diary-2026-11-28-05.jpg",
      width: 600,
      height: 800,
      aspect: "3 / 4",
      alt: {
        ru: "Карта маршрута с итогами заезда — 132,52 км, средняя скорость 31,6 км/ч и набор высоты 465 м",
        en: "Route map and ride summary with 132.52 km, a 31.6 km/h average speed and 465 m of climbing",
      },
    },
  ],
  facts: [],
  content: {
    ru: {
      tabLabel: title.ru,
      title: title.ru,
      imageAlt: cover.alt.ru,
      note: `Закрыли самый объёмный и продолжительный заезд в формате Coffee Ride.

132,5 км в спокойном темпе, в основном в первой-второй пульсовых зонах. Без гонки, задача была провести время на велосипеде и набрать нужный объём перед стартом.

Маршрут подготовил Михаил Маслов. Получилось очень здорово: красные пески, горы, озеро и большая часть пути по пустым дорогам среди верблюдов.

И отдельное спасибо Михаилу Гаврилову – он стал инициатором заезда, собрал всех и взял на себя организацию.

И, конечно, спасибо команде сопровождения на машине. Вода, лёд, кола, бананы – всё было вовремя и очень кстати.

Хороший заезд получился. Именно то, что было нужно за три дня до старта.`,
      externalLabel: "Откроется запись дневника Виктора от 28 ноября в Telegram",
    },
    en: {
      tabLabel: title.en,
      title: title.en,
      imageAlt: cover.alt.en,
      note: `We wrapped up our longest Coffee Ride yet, both in distance and in time.

132.5 km at an easy pace, mostly in heart rate zones 1 and 2. No racing. The idea was to spend time on the bike and get in the volume I needed before the start.

Mikhail Maslov put the route together. It turned out great. We rode past red sands, mountains and a lake, and spent most of the ride on empty roads with camels around.

And a special thank you to Mikhail Gavrilov, who came up with the idea for the ride, got everyone together and took care of the organization.

And of course, thanks to the crew in the support car. Water, ice, cola and bananas all came just when we needed them.

It was a good ride. Exactly what I needed three days before the start.`,
      externalLabel: "Opens Victor’s November 28 diary entry on Telegram",
    },
  },
};
