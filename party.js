// Общее для телевизора и телефонов: связь через Firebase и рисованные фрукты.
// party/КОД/pub         — что сейчас на телевизоре (строка JSON)
// party/КОД/seats/ID    — игрок: { n: имя, i: номер фрукта, on: на связи, t: когда вошёл }
// party/КОД/answers/ID  — последний ответ: { k: раунд, v: выбор }
// party/КОД/photos/ID   — фото по дороге к телевизору: он забирает его и сразу удаляет из базы
// party/КОД/cmd         — нажатие на пульте: { k: экран, d: команда, by: игрок }
window.Party = (() => {
  'use strict';
  const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // без похожих символов I, L, O, 0, 1
  let db = null;

  function open() {
    if (!db) {
      firebase.initializeApp({ databaseURL: window.PARTY_DB });
      db = firebase.database();
    }
    return db;
  }

  function randomText(length) {
    return Array.from(crypto.getRandomValues(new Uint8Array(length)), b => CODE_CHARS[b % CODE_CHARS.length]).join('');
  }

  const escapeHtml = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function plural(n, one, few, many) {
    const a = Math.abs(n) % 100, b = a % 10;
    return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many;
  }

  /* ---------- Фрукты: 12 характеров ---------- */
  const INK = '#1c2321';
  const eyes = '<g fill="#1c2321"><circle cx="38" cy="56" r="4.6"/><circle cx="62" cy="56" r="4.6"/></g><g fill="#fff"><circle cx="39.6" cy="54.4" r="1.5"/><circle cx="63.6" cy="54.4" r="1.5"/></g>';
  const wink = '<circle cx="38" cy="56" r="4.6" fill="#1c2321"/><path d="M57 57q5-5 10 0" fill="none" stroke="#1c2321" stroke-width="3" stroke-linecap="round"/>';
  const sleepy = '<path d="M33 56q5 5 10 0M57 56q5 5 10 0" fill="none" stroke="#1c2321" stroke-width="3" stroke-linecap="round"/>';
  const smile = '<path d="M40 68q10 10 20 0" fill="none" stroke="#1c2321" stroke-width="3.2" stroke-linecap="round"/>';
  const laugh = '<path d="M38 66h24q-2 13-12 13T38 66z" fill="#1c2321"/><path d="M43 75q7-5 14 0-3 4-7 4t-7-4z" fill="#ff5d73"/>';
  const ooh = '<ellipse cx="50" cy="71" rx="5" ry="6" fill="#1c2321"/>';
  const smirk = '<path d="M42 71q10 4 17-4" fill="none" stroke="#1c2321" stroke-width="3.2" stroke-linecap="round"/>';
  const leaf = '<path d="M50 24q2-14 18-13-2 13-18 13z" fill="#2f9e44"/><path d="M50 26v-8" stroke="#6b3f1d" stroke-width="4" stroke-linecap="round"/>';
  const FACES = [
    { c: '#ff9f2e', d: '#f27a0a', f: eyes + laugh, x: '<path d="M19 40Q30 2 66 13q17 5 20 25-10-9-20-5z" fill="#e02438"/><rect x="15" y="34" width="66" height="12" rx="6" fill="#fff"/><circle cx="87" cy="41" r="8" fill="#fff"/>' },
    { c: '#ffd83d', d: '#eab308', f: eyes + smile, x: leaf + '<g fill="none" stroke="#1c2321" stroke-width="3.4"><circle cx="37" cy="56" r="11" fill="#ffffff66"/><circle cx="63" cy="56" r="11" fill="#ffffff66"/><path d="M48 55q2-2 4 0"/></g>' },
    { c: '#ff7f87', d: '#e4505b', f: wink + smile, x: '<g fill="#7c3aed"><path d="M50 25 26 11v27z"/><path d="M50 25 74 11v27z"/><circle cx="50" cy="25" r="6.5" fill="#5b21b6"/></g>' },
    { c: '#ff9f2e', d: '#f27a0a', f: eyes + ooh, x: '<g fill="none" stroke="#7a4a1e" stroke-width="5" stroke-linecap="round"><path d="M34 27Q26 16 26 4M28 16l-11-3M66 27Q74 16 74 4M72 16l11-3"/></g><circle cx="50" cy="64" r="6.5" fill="#e02438"/>' },
    { c: '#8fd14f', d: '#5fa82b', f: eyes, x: leaf + '<path d="M50 67q-6-8-15-2-6 4-11 0 3 11 14 9 8-1 12-6 4 5 12 6 11 2 14-9-5 4-11 0-9-6-15 2z" fill="#1c2321"/>' },
    { c: '#ffb52e', d: '#ea8c00', f: eyes + laugh, x: '<path d="M37 28 31 10M63 28 69 10" stroke="#1c2321" stroke-width="3" stroke-linecap="round"/><g fill="#d81b60"><path id="s" d="m31 0 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path d="m69 0 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></g>' },
    { c: '#ffe066', d: '#eab308', f: eyes + smirk, x: leaf + '<path d="M18 79q32 15 64 0l-3 11q-29 12-58 0z" fill="#d81b60"/><path d="m64 88 14-3 4 15-11 2z" fill="#ad1457"/><path d="M30 84l-2 9M44 88l-1 9M57 88l1 9" stroke="#fff" stroke-width="3"/>' },
    { c: '#ff8a5b', d: '#e0572a', f: wink + laugh, x: '<path d="M50-4 68 31q-18 8-36 0z" fill="#1fb6c9"/><path d="m43 11 16 4M38 21l26 5" stroke="#fff" stroke-width="4"/><circle cx="50" cy="-3" r="6" fill="#ffd23f"/>' },
    { c: '#b6df6a', d: '#7fb52f', f: eyes + smirk, x: '<path d="M32 30V4h36v26z" fill="#1c2321"/><rect x="22" y="26" width="56" height="7" rx="3.5" fill="#1c2321"/><rect x="32" y="19" width="36" height="7" fill="#d81b60"/><circle cx="62" cy="56" r="10" fill="#ffffff55" stroke="#ffd23f" stroke-width="3"/><path d="M71 61q5 9 3 20" fill="none" stroke="#ffd23f" stroke-width="2"/>' },
    { c: '#ff9fb0', d: '#e66a80', f: eyes + smile, x: leaf + '<g transform="translate(28 30)"><g fill="#fff"><circle r="6" cy="-8"/><circle r="6" cx="7.6" cy="-2.5"/><circle r="6" cx="4.7" cy="6.5"/><circle r="6" cx="-4.7" cy="6.5"/><circle r="6" cx="-7.6" cy="-2.5"/></g><circle r="5" fill="#ffd23f"/></g>' },
    { c: '#ffc34d', d: '#e59a12', f: sleepy + smile, x: '<path d="M20 38Q34 6 66 12q24 6 26 40-10-16-22-19z" fill="#3451c7"/><rect x="16" y="33" width="60" height="10" rx="5" fill="#dbe4ff"/><circle cx="91" cy="55" r="7" fill="#dbe4ff"/><g fill="#ffd23f"><circle cx="46" cy="22" r="3"/><circle cx="64" cy="24" r="2.4"/></g>' },
    { c: '#ff6b4a', d: '#d6402a', f: '<circle cx="62" cy="56" r="4.6" fill="#1c2321"/><circle cx="63.6" cy="54.4" r="1.5" fill="#fff"/>' + laugh, x: leaf + '<path d="M17 44 83 40" stroke="#1c2321" stroke-width="3.4"/><path d="M28 47h20q1 16-10 16T28 47z" fill="#1c2321"/>' }
  ];

  // Рисунок фрукта; blank — просто мандарин без лица, для очков
  function face(index) {
    const f = FACES[((index | 0) % FACES.length + FACES.length) % FACES.length];
    return `<svg class="face" viewBox="0 -8 100 112" aria-hidden="true"><ellipse cx="50" cy="60" rx="37" ry="34" fill="${f.c}"/><path d="M85 48q9 34-24 45-24 5-39-11 17 9 36 3 23-9 27-37z" fill="${f.d}" opacity=".55"/><g fill="#ff5d73" opacity=".45"><ellipse cx="28" cy="67" rx="5.5" ry="3.6"/><ellipse cx="72" cy="67" rx="5.5" ry="3.6"/></g>${f.f}${f.x.replace(' id="s"', '')}</svg>`;
  }
  const FRUIT = '<svg class="fruit" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="23" r="15" fill="#ff9f2e"/><path d="M34 19q2 15-12 19-7 1-12-3 8 2 15-1 9-5 9-15z" fill="#e8730c" opacity=".7"/><path d="M20 11Q21 3 32 3q-1 9-12 8z" fill="#2f9e44"/><path d="M20 12V7" stroke="#6b3f1d" stroke-width="2.6" stroke-linecap="round"/></svg>';

  return {
    FACES: FACES.length, FRUIT, INK, face, escapeHtml, plural,
    ready: () => Boolean(window.PARTY_DB),
    newCode: () => randomText(5),
    newId: () => randomText(10),
    isCode: text => /^[A-Z2-9]{5}$/.test(text),
    room: code => open().ref('party/' + code),
    onConnection: callback => open().ref('.info/connected').on('value', snap => callback(snap.val() === true)),
    store: {
      get(key) { try { return localStorage.getItem('mandarin_' + key); } catch { return null; } },
      set(key, value) { try { localStorage.setItem('mandarin_' + key, value); return true; } catch { return false; } },
      remove(key) { try { localStorage.removeItem('mandarin_' + key); } catch { /* хранилища нет */ } }
    }
  };
})();
