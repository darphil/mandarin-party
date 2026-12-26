// Тестовые игроки: сидят в комнате как настоящие телефоны и отвечают сами.
// Включаются и убираются в настройках на телевизоре.
window.Bots = (() => {
  'use strict';
  const NAMES = ['Бип', 'Буп', 'Болтик', 'Винтик', 'Вольт', 'Байт', 'Пиксель'];
  const TEXTS = ['Спросите у моего кота', 'Оливье. Всегда оливье', 'Я всё отрицаю', 'Это был не я, а мандарин', 'Без комментариев, тут дети', 'Ничего, я же просто бот', 'Караоке в три часа ночи', 'Сорок пар одинаковых носков', 'Отвечу только при адвокате', 'Танец с пылесосом', 'Бип-буп, ошибка 2027', 'Салат из одного ингредиента'];
  const FACTS = {
    truth: ['Я сделан из нулей и единиц', 'Я ни разу в жизни не ел', 'Меня придумали в этом декабре', 'Я не сплю по ночам', 'Я живу в телевизоре', 'У меня шесть братьев и сестёр', 'Я играю в эту игру каждый день'],
    lie: ['Я прыгал с парашютом', 'Я умею печь блины', 'Я выиграл в лотерею', 'Я боюсь голубей', 'Я пел в школьном хоре', 'Я дважды терял паспорт', 'Я говорю по-португальски']
  };
  const isBot = id => /^TEST/.test(id);
  const any = list => list[Math.floor(Math.random() * list.length)];
  const between = (a, b) => (a + Math.random() * (b - a)) * 1000;
  let timers = [], planned = '', texts = [];

  // «Фото» бота: его фрукт на пёстром фоне
  async function photo(index) {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 900; c.height = 700;
    for (let i = 0; i < 12; i++) { x.fillStyle = `hsl(${index * 47 + (i % 2) * 40} 70% ${i % 2 ? 62 : 48}%)`; x.fillRect(i * 75, 0, 76, 700); }
    const img = new Image();
    img.src = 'data:image/svg+xml,' + encodeURIComponent(Party.face(index).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="560" height="627" '));
    await img.decode();
    x.drawImage(img, 170, 40, 560, 627);
    return c.toDataURL('image/jpeg', .8);
  }

  async function join(room, players, total) {
    const names = NAMES.filter(n => !players.some(p => p.name === n));
    const faces = Array.from({ length: Party.FACES }, (_, i) => i).filter(i => !players.some(p => p.face === i));
    for (let left = total - players.length; left > 0 && names.length; left--) {
      const id = 'TEST' + Party.newId().slice(4), i = faces.length ? faces.shift() : 0;
      await room.child('seats/' + id).set({ n: names.shift(), i, on: true, t: Date.now() });
      room.child(`seats/${id}/on`).onDisconnect().set(false);
      await room.child('photos/' + id).set(await photo(i));
    }
  }

  // После обрыва связи или перезагрузки страницы боты возвращаются сами
  function wake(room, ids) {
    ids.filter(isBot).forEach(id => { const on = room.child(`seats/${id}/on`); on.onDisconnect().set(false); on.set(true).catch(() => {}); });
  }

  function reset() { timers.forEach(clearTimeout); timers = []; planned = ''; }

  // screen: { room, screen, key, phase, game, round, players: [id на связи] }
  function play({ room, screen, key, phase, game, round, players }) {
    const step = `${screen}:${round?.at ?? ''}`;
    if (step === planned) return;
    reset(); planned = step;
    const bots = players.filter(isBot);
    if (!bots.length || !round) return;
    const later = (ms, path, value) => timers.push(setTimeout(() => room.child(path).set(value).catch(() => {}), ms));

    if (game === 'mime') {
      if (!isBot(round.hero)) return;
      if (phase === 'ready') later(3000, 'cmd', { k: screen, d: 'go', by: round.hero });
      if (phase === 'q') later(between(2, 4), 'cmd', { k: step, d: Math.random() < .2 ? 'skip' : 'hit:' + any(players.filter(id => id !== round.hero)), by: round.hero });
      return;
    }
    if (phase !== 'q') return;
    const favourite = any(players); // чтобы в «Кто из нас?» набиралось большинство
    for (const id of bots) {
      let v, wait = between(2, 7);
      if (round.part) {
        const pool = FACTS[round.part];
        v = pool[bots.indexOf(id) % pool.length]; wait = between(3, 9);
      } else if (game === 'truth') { if (id === round.hero) continue; v = String(Math.floor(Math.random() * 2)); }
      else if (round.write) {
        if (!texts.length) texts = [...TEXTS].sort(() => Math.random() - .5);
        v = texts.pop(); wait = between(3, 10);
      } else if (game === 'know') v = String(Math.floor(Math.random() * 4));
      else if (game === 'who') v = Math.random() < .5 ? favourite : any(players);
      else { v = Math.random() < .5 ? round.hero : any(players); if (game === 'photo') wait = between(4, 18); }
      later(wait, 'answers/' + id, { k: key, v });
    }
  }

  return { isBot, join, wake, play, reset };
})();
