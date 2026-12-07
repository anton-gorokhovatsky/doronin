function photo(id, width, height, ru, en) {
  return {
    kind: "image", file: `ride-${id}.webp`, preview: `ride-${id}-preview.webp`, width, height, ru, en,
  };
}

function video(id, ru, en) {
  return {
    kind: "video", file: `ride-${id}.mp4`, poster: `ride-${id}-poster.webp`, width: 720, height: 1280,
    captions: { ru: `ride-${id}-ru.vtt`, en: `ride-${id}-en.vtt` },
    ru, en,
  };
}

export default {
  date: "2026-12-07",
  title: { ru: "Второй этап", en: "Second stage" },
  cover: { mobilePoster: "hero-mobile-poster.jpg", scrim: true },
  mediaLabel: { ru: "Фото и видео 7 декабря", en: "December 7 photos and videos" },
  photos: [
    photo(7938, 2400, 1600, "Виктор и ещё один велосипедист едут мимо высоток", "Victor and another cyclist ride past high-rises"),
    photo(7951, 2400, 1600, "Надпись Outshine the Night на спине белой велоформы", "The words Outshine the Night on the back of a white cycling jersey"),
    photo(7963, 1600, 2400, "Виктор в белом шлеме и очках, вид сбоку", "Victor in a white helmet and cycling glasses, seen in profile"),
    photo(7973, 1600, 2400, "Виктор и Леван Горозия (L’One) стоят в обнимку с ещё одним мужчиной рядом с велосипедом", "Victor, Levan Gorozia (L’One) and another man pose arm in arm beside a bike"),
    video(1646, "Виктор и мужчина в разноцветной футболке разговаривают у трассы", "Victor and a man in a brightly coloured shirt talk by the course"),
    photo(7975, 2400, 1600, "Группа велосипедистов едет по дороге в Дубае", "A group of cyclists rides along a road in Dubai"),
    photo("hands", 960, 1280, "Рука рядом с рукой Виктора в белом рукаве велоформы", "A hand reaches towards Victor’s hand at the end of his white jersey sleeve"),
    photo("supplies", 960, 1280, "Бутылка и упаковки с припасами в прозрачном контейнере", "A bottle and packets of supplies in a clear container"),
    photo(7980, 1600, 2400, "Зелёный кузнечик на скамейке рядом с велосипедным рулём", "A green grasshopper on a bench beside the bike’s handlebars"),
    video(1654, "Виктор в шлеме разговаривает рядом с велосипедом", "Victor talks beside his bike while wearing a helmet"),
    photo(7981, 1600, 2400, "Виктор проезжает мимо камеры, за ним ещё один велосипедист", "Victor rides past the camera with another cyclist behind him"),
    photo(7994, 2400, 1600, "Велосипед с задним дисковым колесом у скамейки в темноте", "A bike with a disc rear wheel beside a bench in the dark"),
    photo(7999, 2400, 1600, "Велосипедисты едут по тёмной дороге, вид сзади", "Cyclists on a dark road, seen from behind"),
    photo(8010, 1600, 2400, "Виктор уезжает по дорожке с включённым красным фонарём", "Victor rides away along the path with his red rear light on"),
  ],
  voice: {
    file: "voice-after-ride.m4a",
    duration: 150.3,
    label: { ru: "Запись Виктора после заезда", en: "Victor’s recording after the ride" },
    paragraphs: [
      [
        [0, 4.1, "Итак, три пятёрки.", "So, three fives."],
        [4.1, 8.3, "Очень много отсылок, но мы поняли уже,", "There are lots of references, but we’ve realised"],
        [8.3, 13.44, "что люди не знают и не читают отсылки.", "people don’t know them and don’t read up on them."],
        [13.44, 17.23, "Короче, мы в двадцать четвёртом году ездили «Тур де Ладога».", "Anyway, we rode the Tour de Ladoga in 2024."],
        [17.23, 24.52, "И мы там проехали 555 километров, и эта дата не случайна.", "We did 555 kilometres there, and the date is no coincidence."],
      ],
      [
        [24.52, 27.1, "Далее, 555. Утро началось", "Next up, 555. The morning started"],
        [27.1, 33.66, "с приятного сюрприза, то, что прилетел", "with a nice surprise. Nikita flew in"],
        [33.66, 40.08, "из «Гастродинамики», из Волгограда, Никита.", "from Volgograd, from Gastrodinamika."],
        [40.08, 46.15, "И утро мы начали вдвоём в суперкомфортном темпе, прогулочном,", "The two of us started the morning at a really comfortable, leisurely pace."],
        [46.15, 49.04, "не как обычно, я один.", "Usually I’m on my own."],
      ],
      [
        [49.04, 53.6, "Далее, в 7:50, пришли проведать", "Then at 7:50, two lovely people"],
        [53.6, 59.46, "два приятных человека — Саша,", "came to see me. Sasha,"],
        [59.46, 65.52, "Александр, Александр Плампи и Леван.", "Alexander, Alexander Plumpy, and Levan."],
        [65.52, 70.7, "Постояли, поболтали. Долго, кстати, проболтали.", "We stood around and chatted. For quite a long time, actually."],
        [70.7, 74.4, "Наверное, самая долгая остановка за сегодняшний день.", "Probably the longest stop of the day."],
        [74.4, 76.9, "Сейчас ещё посмотрю, конечно.", "I’ll check in a bit, of course."],
        [76.9, 79.9, "Пообсуждали за жили-были.", "We talked about what’s been going on."],
        [79.9, 85.92, "Приятно было обняться, поговорить, обсудить и отправиться в путь.", "It was nice to hug, catch up and get back on the road."],
      ],
      [
        [85.92, 91.98, "Потом наш знаменитый испанский тренер присоединился и сказал, что:", "Then our famous Spanish coach joined us and said,"],
        [91.98, 97.16, "«Виктор, сегодня мой Last Day», а я ему говорю: «Last Dance».", "‘Victor, today is my last day.’ I said, ‘Last dance.’"],
        [97.16, 101.9, "И он сказал: «Проеду с тобой 250».", "He said, ‘I’ll ride 250 with you.’"],
        [101.9, 107.28, "Мы с ним делили круг. Часть круга я ехал, половину он — по сменам.", "We shared the work. I led part of the lap, he led the other half. We took turns."],
        [107.28, 111.9, "Так мы вошли в раж, его атлеты выступали здесь.", "We got into it. His athletes had competed here."],
        [111.9, 115.26, "Так, это какая-то левая тема.", "Right, that’s a bit of a tangent."],
        [115.26, 118.12, "Короче, в итоге он проехал 300.", "Anyway, he ended up riding 300."],
        [118.12, 122.24, "Вот классный у нас герой. Анют, возьми", "He’s a great character. Anya, use"],
        [122.24, 126.51, "его, который обнимался. Вот там недавно выкладывал фото.", "the one who was hugging. I posted a photo recently."],
        [126.51, 130.35, "Испанский тренер прикольный. Далее", "The Spanish coach is a good guy. Then"],
      ],
      [
        [130.35, 136, "вернулся Никита,", "Nikita came back,"],
        [136, 141.9, "и мы добили оставшиеся 125 километров.", "and we finished the remaining 125 kilometres."],
        [144.04, 150.3, "Сегодня такой вот день, прекрасный.", "That was today. A wonderful day."],
      ],
    ],
  },
  ride: {
    snapshotAt: "2026-12-07T19:01:41Z",
    previousSnapshotAt: "2026-12-06T13:00:06Z",
    movingTime: "15:36:04",
    elapsedTime: "17:16:15",
    averageSpeedKmh: 35.8,
    maxSpeedKmh: 56.7,
    elevationGainM: 738,
    averageHeartRateBpm: 120,
    maxHeartRateBpm: 157,
    estimatedAveragePowerW: 218,
    workKj: 12226,
    calories: 5700,
    relativeEffort: 196,
    weather: {
      conditions: { ru: "Пасмурно", en: "Cloudy" },
      temperatureC: 20,
      humidityPercent: 81,
      feelsLikeC: 20,
      windSpeedKmh: 5.8,
      windDirection: { ru: "Ветер (ЮЮВ)", en: "Wind (SSE)" },
    },
    bike: "Canyon",
    bikeComputer: "Garmin Edge 130",
  },
};
