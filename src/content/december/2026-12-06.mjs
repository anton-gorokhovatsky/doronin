const story = {
  source: {
    reference: "https://www.youtube.com/watch?v=FuHM9yD1fa4&t=1353s",
    locator: "22:33–26:55",
  },
  ru: {
    attribution: "По интервью Виктора",
    title: "Обратный билет из Москвы",
    paragraphs: [
      "В первый приезд в Москву я жил у дяди. Поступить не удалось. Я ходил на тренировки по стрельбе, а между ними сидел в кафе.",
      "Денег почти не было. Иногда, раз в пять-шесть дней, я мог заказать персиковый сок и растягивал его на весь вечер. Просто наблюдал за людьми: как они себя ведут. С кем-то общался, с кем-то подружился.",
      "Эти люди казались мне героями сериалов — только были прямо передо мной. До этого у меня всё было чёрным или белым, «да» или «нет». Наверное, тогда мой мир начал обретать цвета.",
      "В свободное время я слушал электронную музыку. Радио на 106,8 мне вполне хватало: я знал передачи, ведущих, имена диджеев.",
      "Через восемь месяцев дядя дал мне билет домой. Я вернулся в Волгоград. Там меня подкалывали: мол, в Москве что-то не получилось. Я только улыбался.",
      "Я ведь не ехал покорять столицу. Ни секунды не сомневался, что буду жить в Москве: для меня это был лучший город на земле. Просто я не ставил себе срока, когда начну там жить.",
    ],
  },
  en: {
    attribution: "Adapted from Victor’s interview",
    title: "A Ticket Home from Moscow",
    paragraphs: [
      "On my first stay in Moscow, I lived with my uncle. I didn’t get a place to study. I went to shooting practice and spent time in a café between sessions.",
      "I had almost no money. Occasionally, once every five or six days, I could afford a peach juice and make it last the whole evening. I just watched people and how they behaved. I talked to some of them and became friends with others.",
      "These people seemed like characters from a TV series, except they were right there in front of me. Until then, everything had been black or white, yes or no. I think that was when my world began to take on colour.",
      "In my spare time, I listened to electronic music. The radio station on 106.8 gave me all I needed: I knew the programmes, the presenters and the DJs’ names.",
      "After eight months, my uncle gave me a ticket home. I went back to Volgograd. People teased me about things not working out in Moscow. I just smiled.",
      "I hadn’t gone there to conquer the capital. I never doubted that I would live in Moscow: to me, it was the best city in the world. I simply hadn’t set a deadline for making it my home.",
    ],
  },
};

function photo(id, width, height, ru, en) {
  return {
    kind: "image", file: `ride-${id}.webp`, preview: `ride-${id}-preview.webp`, width, height, ru, en,
  };
}

export default {
  date: "2026-12-06",
  mediaLabel: { ru: "Фотографии 6 декабря", en: "December 6 photos" },
  cover: { image: "hero.webp", mobileImage: "hero-mobile.webp", scrim: true },
  story,
  photos: [
    photo(7901, 1600, 2400, "Виктор уезжает по освещённому коридору", "Victor rides away down a lit corridor"),
    photo(7903, 1600, 2400, "Виктор в белой велоформе и шлеме стоит рядом с велосипедом", "Victor stands beside his bike in a helmet and white cycling kit"),
    photo(7907, 1600, 2400, "Виктор пьёт из бутылки на фоне высоток", "Victor drinks from a bottle with high-rises behind him"),
    photo(7915, 2400, 1600, "Виктор едет за группой велосипедистов мимо высоток", "Victor follows a group of cyclists past high-rises"),
    photo(7918, 1600, 2400, "Виктор и ещё один велосипедист стоят рядом с велосипедом", "Victor and another cyclist stand beside a bike"),
    photo(7922, 2400, 1600, "Экран велокомпьютера Garmin крупным планом", "Close-up of the Garmin bike computer display"),
    photo(7924, 2400, 1600, "Виктор лежит на синем коврике с полотенцем на голове", "Victor lies on a blue mat with a towel over his head"),
    photo(7927, 2400, 1600, "Виктор на велосипеде, его тень ложится поперёк дороги", "Victor rides with his shadow stretching across the road"),
  ],
  voice: {
    file: "voice-after-ride.m4a",
    duration: 36.28,
    label: { ru: "Запись Виктора после заезда", en: "Victor’s recording after the ride" },
    paragraphs: [
      [
        [0, 4.5, "Так, сегодня был сложный день. Два факапа.", "Right, today was a tough day. Two screw-ups."],
        [4.5, 6.35, "Два круга не записалось.", "Two laps didn’t record."],
        [6.35, 12.2, "А потом на двухсотом километре, на двести третьем километре отлетел GPS.", "Then at kilometre 200, at kilometre 203, the GPS cut out."],
        [12.2, 15.54, "Пришлось круг доезжать семь километров без записи,", "I had to ride seven kilometres to finish the lap with no recording,"],
        [15.54, 20, "чтобы заново начать, обновиться, починиться и поехать.", "so I could start over, reset, fix it and ride on."],
      ],
      [
        [20, 23.1, "А если в Страве не записано, значит, нет.", "If it’s not on Strava, it doesn’t count."],
        [23.1, 29, "Поэтому пришлось экстра докручивать, чтобы всё записалось.", "So I had to ride extra to get it all on the record."],
        [29, 36.28, "Поэтому никаких оправданий, есть только запись.", "So no excuses. There’s only the recording."],
      ],
    ],
  },
  ride: {
    snapshotAt: "2026-12-06T13:00:06Z",
    previousSnapshotAt: "2026-12-05T13:06:07Z",
  },
};
