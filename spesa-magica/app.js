(() => {
'use strict';

const KEY = 'spesaMagica.v1';
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const ORDER = [...CATS.map(c => c.id), CUSTOM_CAT.id];

const DEFAULTS = {
  list: [], custom: [], stars: 0, stickers: [], tripAwarded: false,
  settings: { kidName: '', upper: true, sound: true, voice: true }
};

let S = load();
let view = S.list.length ? 'kid' : 'parent';
let parentTab = CATS[0].id;
let pickedEmoji = PICK_EMOJI[0];
let deferredPrompt = null;
let suppressClick = false;

/* ---------- utilità ---------- */
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d) return { ...JSON.parse(JSON.stringify(DEFAULTS)), ...d, settings: { ...DEFAULTS.settings, ...(d.settings || {}) } };
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULTS));
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const disp = n => S.settings.upper ? String(n).toLocaleUpperCase('it-IT') : n;
const catOf = id => CATS.find(c => c.id === id) || CUSTOM_CAT;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const rnd = a => a[Math.floor(Math.random() * a.length)];
const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

function sortedList() {
  return S.list.map((it, i) => [it, i])
    .sort((a, b) => (ORDER.indexOf(a[0].cat) - ORDER.indexOf(b[0].cat)) || a[1] - b[1])
    .map(x => x[0]);
}
const nextItem = () => sortedList().find(i => !i.done);
const findItem = (name, cat) => S.list.find(i => i.name === name && i.cat === cat);

function addItem(name, emoji, cat) {
  const it = findItem(name, cat);
  if (it) it.qty = Math.min(it.qty + 1, 20);
  else S.list.push({ id: uid(), name, emoji, cat, qty: 1, done: false });
  S.tripAwarded = false;
  save();
}
function decItem(id) {
  const it = S.list.find(i => i.id === id);
  if (!it) return;
  it.qty--;
  if (it.qty <= 0) S.list = S.list.filter(i => i.id !== id);
  save();
}
function resetTrip() {
  S.list.forEach(i => { i.done = false; i.starred = false; });
  S.tripAwarded = false;
  save();
}

/* ---------- suoni (sintetizzati, nessun file) ---------- */
let AC;
function ac() {
  if (!S.settings.sound) return null;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { return null; }
  return AC;
}
function tone(f, t0, dur, type = 'sine', vol = 0.2, f2) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
const sfx = {
  pop()   { tone(420, 0, .15, 'sine', .3, 900); tone(1320, .09, .12, 'triangle', .12); tone(1760, .16, .14, 'triangle', .08); },
  unpop() { tone(700, 0, .2, 'sine', .2, 300); },
  tap()   { tone(880, 0, .06, 'triangle', .12); },
  win()   { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .25, 'triangle', .22));
            [523, 659, 784, 1047].forEach(f => tone(f, .55, .9, 'sine', .1)); }
};

/* ---------- voce ---------- */
let voices = [];
function loadVoices() { try { voices = speechSynthesis.getVoices(); } catch (e) {} }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function say(text) {
  if (!S.settings.voice || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    const v = voices.find(v => /^it/i.test(v.lang));
    if (v) u.voice = v;
    u.rate = 0.95; u.pitch = 1.15;
    speechSynthesis.speak(u);
  } catch (e) {}
}

/* ---------- coriandoli ---------- */
const cv = $('#confetti'), cx = cv.getContext('2d');
const COLORS = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF', '#FF9F1C'];
let parts = [], running = false;
function resize() {
  const dpr = window.devicePixelRatio || 1;
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();
function particle(x, y, vx, vy, g, life) {
  const r = Math.random();
  return { x, y, vx, vy, g, life, max: life, s: 7 + Math.random() * 7, rot: Math.random() * 6,
           vr: (Math.random() - .5) * .4, c: rnd(COLORS), shape: r < .45 ? 'r' : r < .85 ? 'c' : 'e' };
}
function burst(x, y, n = 28) {
  for (let i = 0; i < n; i++) parts.push(particle(x, y, (Math.random() - .5) * 10, -Math.random() * 10 - 3, .38, 55 + Math.random() * 30));
  loop();
}
function rain(n = 180) {
  for (let i = 0; i < n; i++) parts.push(particle(Math.random() * innerWidth, -20 - Math.random() * innerHeight * .8,
    (Math.random() - .5) * 2, 2 + Math.random() * 3, .04, 260 + Math.random() * 80));
  loop();
}
function loop() { if (!running) { running = true; requestAnimationFrame(step); } }
function step() {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
  for (const p of parts) {
    p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
    cx.save();
    cx.globalAlpha = Math.min(1, p.life / 25);
    cx.translate(p.x, p.y); cx.rotate(p.rot);
    cx.fillStyle = p.c;
    if (p.shape === 'r') cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    else if (p.shape === 'c') { cx.beginPath(); cx.arc(0, 0, p.s / 2.4, 0, 7); cx.fill(); }
    else { cx.font = (p.s * 2) + 'px sans-serif'; cx.fillText('⭐', -p.s, p.s / 2); }
    cx.restore();
  }
  if (parts.length) requestAnimationFrame(step);
  else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
}

/* ---------- vista bambino ---------- */
function kidView() {
  const name = S.settings.kidName.trim();
  const top = `
    <div class="sticky">
      <header class="kid-top">
        <button class="lock" id="lock" data-act="lockTap" aria-label="Area dei grandi: tieni premuto"><span>🔒</span></button>
        <div class="hello">${name ? esc(disp('Ciao ' + name)) + '!' : disp('Ciao!')} 👋</div>
        <button class="starbtn" data-act="album" aria-label="Album">⭐ <b id="starCount">${S.stars}</b></button>
      </header>
      ${S.list.length ? `
      <div class="road">
        <div class="track"><div class="fill" id="fill"></div><span class="flag">🏁</span><span class="cart" id="cart">🛒</span></div>
        <div class="count" id="count"></div>
      </div>` : ''}
    </div>`;

  if (!S.list.length) {
    return `<div class="kid">${top}
      <div class="empty">
        <div class="big">🐻</div>
        <p class="t">${disp('La lista è vuota!')}</p>
        <p>Chiedi a un grande di prepararla.<br><small>(tenere premuto il lucchetto 🔒)</small></p>
      </div></div>`;
  }

  const items = sortedList();
  let sections = '';
  for (const cid of ORDER) {
    const group = items.filter(i => i.cat === cid);
    if (!group.length) continue;
    const c = catOf(cid);
    sections += `<section>
      <h2 class="cat" style="--c:${c.color}"><span>${c.emoji}</span>${esc(disp(c.name))}</h2>
      <div class="cards">${group.map(card).join('')}</div>
    </section>`;
  }
  return `<div class="kid">${top}
    <div class="mascot" data-act="sayNext"><span class="bear" id="bear">🐻</span><div class="bubble" id="bubble"></div></div>
    <main class="sections">${sections}</main>
  </div>`;
}

function card(it) {
  const c = catOf(it.cat);
  const minis = it.qty > 1 && it.qty <= 6 ? `<span class="minis">${Array(it.qty).fill(esc(it.emoji)).join('')}</span>` : '';
  return `<div class="card${it.done ? ' done' : ''}" role="button" tabindex="0" data-id="${it.id}" style="--c:${c.color}">
    ${it.qty > 1 ? `<span class="badge">${it.qty}</span>` : ''}
    <button class="say" data-say="${it.id}" aria-label="Ascolta">🔊</button>
    <span class="emo">${esc(it.emoji)}</span>
    <span class="nm">${esc(disp(it.name))}</span>
    ${minis}
    <span class="stamp">✅</span>
  </div>`;
}

let cheerT;
function updateBubble() {
  const b = $('#bubble'); if (!b) return;
  const n = nextItem();
  b.innerHTML = n
    ? `${disp('Cerca')}: <b>${esc(n.emoji)} ${esc(disp(n.name))}</b>${n.qty > 1 ? ` <span class="x">× ${n.qty}</span>` : ''}`
    : `${disp('Hai preso tutto!')} 🎉`;
}
function updateKid() {
  const tot = S.list.length, done = S.list.filter(i => i.done).length, pct = tot ? done / tot : 0;
  const fill = $('#fill'), cart = $('#cart');
  if (fill) fill.style.width = `calc(46px + (100% - 46px) * ${pct})`;
  if (cart) cart.style.left = `calc((100% - 46px) * ${pct})`;
  const count = $('#count'); if (count) count.textContent = `${done} / ${tot}`;
  const sc = $('#starCount'); if (sc) sc.textContent = S.stars;
  updateBubble();
}
function bearJump() {
  const b = $('#bear'); if (!b) return;
  b.classList.remove('jump'); void b.offsetWidth; b.classList.add('jump');
}
function cheer() {
  const left = S.list.filter(i => !i.done).length;
  if (left === 0) return;
  const name = S.settings.kidName.trim();
  let text = left === 1 ? 'Ne manca solo uno!' : rnd(CHEERS);
  let spoken = text;
  if (left > 1 && name && Math.random() < .35) spoken = text.replace('!', ' ' + name + '!');
  const b = $('#bubble');
  if (b) b.innerHTML = `<b>${esc(disp(text))}</b> ${left === 1 ? '💪' : rnd(CHEER_EMOJI)}`;
  bearJump();
  say(spoken);
  clearTimeout(cheerT);
  cheerT = setTimeout(updateBubble, 1900);
}

function flyToCart(cardEl) {
  const emo = cardEl.querySelector('.emo'), cart = $('#cart');
  if (!emo || !cart) return;
  const a = emo.getBoundingClientRect(), b = cart.getBoundingClientRect();
  const f = document.createElement('span');
  f.className = 'fly';
  f.textContent = emo.textContent;
  f.style.left = a.left + 'px'; f.style.top = a.top + 'px';
  f.style.fontSize = getComputedStyle(emo).fontSize;
  document.body.appendChild(f);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    f.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(.35) rotate(360deg)`;
    f.style.opacity = '.3';
  }));
  setTimeout(() => {
    f.remove();
    cart.classList.remove('bump'); void cart.offsetWidth; cart.classList.add('bump');
  }, 750);
}

function toggle(id, el) {
  const it = S.list.find(i => i.id === id);
  if (!it) return;
  it.done = !it.done;
  el.classList.toggle('done', it.done);
  if (it.done) {
    if (!it.starred) { S.stars++; it.starred = true; }
    sfx.pop(); vibrate(30);
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2);
    flyToCart(el);
  } else {
    sfx.unpop();
  }
  save();
  updateKid();
  if (it.done) cheer();
  if (S.list.every(i => i.done) && !S.tripAwarded) setTimeout(celebrate, 800);
}

function celebrate() {
  S.tripAwarded = true;
  const missing = STICKERS.filter(s => !S.stickers.includes(s[0]));
  const st = missing.length ? rnd(missing) : rnd(STICKERS);
  S.stickers.push(st[0]);
  save();
  sfx.win(); vibrate([60, 40, 60]); rain();
  say(`Evviva! Hai finito la spesa! Hai vinto un nuovo adesivo: ${st[1]}!`);
  closeOv();
  const ov = document.createElement('div');
  ov.className = 'overlay'; ov.id = 'ov';
  ov.innerHTML = `<div class="win">
    <div class="trophy">🏆</div>
    <h2>${disp('Hai finito la spesa!')}</h2>
    <p>${disp('Hai vinto un adesivo nuovo:')}</p>
    <div class="sticker-new">${st[0]}</div>
    <div class="st-name">${esc(disp(st[1]))}</div>
    <div class="row">
      <button class="btn yellow" data-act="album">📒 ${disp('Album')}</button>
      <button class="btn green" data-act="closeOv">👍 ${disp('Chiudi')}</button>
    </div>
  </div>`;
  document.body.appendChild(ov);
  updateKid();
}
function closeOv() { const o = $('#ov'); if (o) o.remove(); }

/* ---------- vista genitore ---------- */
function parentView() {
  return `<div class="page parent">
    <header class="p-top">
      <button class="back" data-act="kid">🧒 Bimbo</button>
      <h1>Lista della spesa</h1>
      <button class="iconbtn" data-act="settings" aria-label="Impostazioni">⚙️</button>
    </header>
    <div id="summary" class="box"></div>
    <nav class="tabs" id="tabs">${[...CATS, CUSTOM_CAT].map(c =>
      `<button class="tab${c.id === parentTab ? ' on' : ''}" data-tab="${c.id}" style="--c:${c.color}">${c.emoji} ${c.name}</button>`).join('')}</nav>
    <div id="grid"></div>
    <div class="go-wrap"><button class="go" id="go" data-act="start"></button></div>
  </div>`;
}
function renderSummary() {
  const el = $('#summary'); if (!el) return;
  if (!S.list.length) { el.innerHTML = `<p class="sum-empty">Tocca i prodotti qui sotto per metterli nella lista 👇<br><small>Tocca più volte per aumentare la quantità.</small></p>`; return; }
  const done = S.list.filter(i => i.done).length;
  el.innerHTML = `<div class="sum-head"><b>${S.list.length} ${S.list.length === 1 ? 'prodotto' : 'prodotti'}</b>${done ? `<span class="muted"> · ${done} presi</span>` : ''}
      <span class="sum-actions">${done ? '<button class="mini" data-act="reset">↺ Togli spunte</button>' : ''}<button class="mini danger" data-act="clear">🗑️ Svuota</button></span></div>
    <div class="chips">${sortedList().map(i =>
      `<span class="chip${i.done ? ' done' : ''}">${esc(i.emoji)} ${esc(i.name)}${i.qty > 1 ? ' <b>×' + i.qty + '</b>' : ''}<button data-dec="${i.id}" aria-label="Togli uno">−</button></span>`).join('')}</div>`;
}
function tile(n, e, cat) {
  const it = findItem(n, cat);
  return `<button class="tile${it ? ' sel' : ''}" data-add="${esc(n)}" data-emoji="${esc(e)}" data-cat="${cat}">
    ${it ? `<span class="badge">${it.qty}</span>` : ''}<span class="emo">${esc(e)}</span><span class="nm">${esc(n)}</span></button>`;
}
function renderGrid() {
  const g = $('#grid'); if (!g) return;
  if (parentTab === CUSTOM_CAT.id) {
    const mine = S.custom.map((x, i) => `<div class="tilewrap">${tile(x.name, x.emoji, x.cat)}<button class="del" data-delcustom="${i}" aria-label="Elimina">✕</button></div>`).join('');
    g.innerHTML = `
      <form class="box custom" id="customForm" autocomplete="off">
        <h3>➕ Prodotto nuovo</h3>
        <input id="cName" maxlength="24" placeholder="Es. Pan di stelle" required>
        <p class="lbl">Scegli un'immagine:</p>
        <div class="emoji-pick">${PICK_EMOJI.map(e => `<button type="button" class="pe${e === pickedEmoji ? ' on' : ''}" data-pe="${e}">${e}</button>`).join('')}</div>
        <p class="lbl">Reparto:</p>
        <select id="cCat">${[...CATS, CUSTOM_CAT].map(c => `<option value="${c.id}"${c.id === CUSTOM_CAT.id ? ' selected' : ''}>${c.emoji} ${c.name}</option>`).join('')}</select>
        <button class="go small" type="submit">Aggiungi alla lista</button>
      </form>
      ${S.custom.length ? `<h3 class="h3">I tuoi prodotti</h3><div class="tiles">${mine}</div>` : ''}`;
    return;
  }
  const c = CATS.find(c => c.id === parentTab);
  const all = [...c.items, ...S.custom.filter(x => x.cat === c.id).map(x => [x.name, x.emoji])];
  g.innerHTML = `<div class="tiles">${all.map(([n, e]) => tile(n, e, c.id)).join('')}</div>`;
}
function renderGo() {
  const b = $('#go'); if (!b) return;
  b.disabled = !S.list.length;
  b.textContent = S.list.length ? `🛒 Si parte! (${S.list.length})` : 'Aggiungi qualche prodotto';
}
function renderParentParts() { renderSummary(); renderGrid(); renderGo(); }

/* ---------- album ---------- */
function albumView() {
  const counts = {};
  S.stickers.forEach(s => counts[s] = (counts[s] || 0) + 1);
  const owned = Object.keys(counts).length;
  return `<div class="page album">
    <header class="p-top">
      <button class="back" data-act="kid">⬅️</button>
      <h1>${disp('Il mio album')}</h1>
      <span class="spacer"></span>
    </header>
    <div class="album-stats box">
      <div><span class="big">⭐</span><b>${S.stars}</b><small>${disp('stelle')}</small></div>
      <div><span class="big">🏅</span><b>${owned}/${STICKERS.length}</b><small>${disp('adesivi')}</small></div>
    </div>
    <div class="stickers">${STICKERS.map(([e, n]) => counts[e]
      ? `<button class="st got" data-act="sticker" data-name="${esc(n)}">${e}${counts[e] > 1 ? `<small>×${counts[e]}</small>` : ''}</button>`
      : `<div class="st">❔</div>`).join('')}</div>
    <p class="hint">${disp('Finisci una spesa per vincere un adesivo!')}</p>
  </div>`;
}

/* ---------- impostazioni ---------- */
function installHtml() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return '<p>✅ L\'app è installata sul telefono.</p>';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) return '<p><b>iPhone / iPad:</b> apri questa pagina con <b>Safari</b>, tocca <b>Condividi</b> (il quadrato con la freccia ⬆️) e scegli <b>Aggiungi alla schermata Home</b>.</p>';
  return (deferredPrompt ? '<button class="go small" data-act="install">📲 Installa l\'app</button>' : '') +
    '<p><b>Android:</b> in Chrome apri il menu <b>⋮</b> e scegli <b>Installa app</b> (o "Aggiungi a schermata Home").</p>';
}
function toggleRow(key, label, sub) {
  return `<label class="tg"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" data-set="${key}"${S.settings[key] ? ' checked' : ''}><i></i></label>`;
}
function settingsView() {
  return `<div class="page settings">
    <header class="p-top">
      <button class="back" data-act="parent">⬅️</button>
      <h1>Impostazioni</h1>
      <span class="spacer"></span>
    </header>
    <label class="field">Nome del bambino
      <input id="kidName" value="${esc(S.settings.kidName)}" maxlength="20" placeholder="Es. Leo" autocomplete="off">
    </label>
    ${toggleRow('upper', 'Scritte in STAMPATELLO', 'Più facile per chi inizia a leggere')}
    ${toggleRow('sound', 'Suoni 🎵')}
    ${toggleRow('voice', 'Voce che legge 🗣️', 'Legge i prodotti e fa i complimenti')}
    <button class="btn light wide" data-act="testVoice">🔊 Prova la voce</button>
    <div class="box install"><h3>📲 Installa sul telefono</h3>${installHtml()}</div>
    <button class="btn danger wide" data-act="resetAlbum">Azzera stelle e adesivi</button>
    <p class="ver">Spesa Magica · v1.0 · funziona anche offline</p>
  </div>`;
}

/* ---------- navigazione ---------- */
function render() {
  if (view === 'kid') { app.innerHTML = kidView(); if (S.list.length) updateKid(); }
  else if (view === 'parent') { app.innerHTML = parentView(); renderParentParts(); const on = $('.tab.on'); on && on.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  else if (view === 'album') app.innerHTML = albumView();
  else if (view === 'settings') app.innerHTML = settingsView();
}
function go(v) { view = v; render(); window.scrollTo(0, 0); }

function toast(m) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2300);
}

const actions = {
  album() { closeOv(); go('album'); },
  kid() { go('kid'); },
  parent() { go('parent'); },
  settings() { go('settings'); },
  closeOv() { closeOv(); },
  start() {
    if (!S.list.length) return;
    if (S.list.every(i => i.done)) resetTrip();
    go('kid');
    const n = S.list.length;
    setTimeout(() => say(`Si parte! Dobbiamo prendere ${n} ${n === 1 ? 'cosa' : 'cose'}.`), 300);
  },
  reset() { resetTrip(); renderParentParts(); toast('Spunte tolte: pronti per una nuova spesa!'); },
  clear() {
    if (confirm('Vuoi svuotare tutta la lista?')) { S.list = []; S.tripAwarded = false; save(); renderParentParts(); }
  },
  sayNext() {
    const n = nextItem();
    bearJump();
    if (n) say('Cerchiamo: ' + n.name + (n.qty > 1 ? ', ' + n.qty : ''));
  },
  testVoice() { say('Ciao! Andiamo a fare la spesa insieme!'); },
  install() {
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; render(); }); }
  },
  resetAlbum() {
    if (confirm('Azzerare tutte le stelle e gli adesivi?')) { S.stars = 0; S.stickers = []; save(); toast('Fatto!'); }
  },
  sticker(el) {
    el.classList.remove('wig'); void el.offsetWidth; el.classList.add('wig');
    sfx.tap(); say(el.dataset.name);
  },
  lockTap() { toast('Per i grandi: tieni premuto il lucchetto 🔒'); }
};

/* ---------- eventi ---------- */
document.addEventListener('click', e => {
  if (suppressClick) { suppressClick = false; e.preventDefault(); return; }
  const t = e.target;

  const sayBtn = t.closest('[data-say]');
  if (sayBtn) {
    const it = S.list.find(i => i.id === sayBtn.dataset.say);
    if (it) say(it.name + (it.qty > 1 ? ', ' + it.qty : ''));
    sayBtn.classList.remove('wig'); void sayBtn.offsetWidth; sayBtn.classList.add('wig');
    return;
  }
  const cardEl = t.closest('.card[data-id]');
  if (cardEl) { toggle(cardEl.dataset.id, cardEl); return; }

  const add = t.closest('[data-add]');
  if (add) { addItem(add.dataset.add, add.dataset.emoji, add.dataset.cat); sfx.tap(); vibrate(10); renderParentParts(); return; }

  const dec = t.closest('[data-dec]');
  if (dec) { decItem(dec.dataset.dec); renderParentParts(); return; }

  const tab = t.closest('[data-tab]');
  if (tab) {
    parentTab = tab.dataset.tab;
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b === tab));
    tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    renderGrid();
    return;
  }
  const pe = t.closest('[data-pe]');
  if (pe) { pickedEmoji = pe.dataset.pe; document.querySelectorAll('.pe').forEach(b => b.classList.toggle('on', b === pe)); return; }

  const del = t.closest('[data-delcustom]');
  if (del) {
    const x = S.custom[+del.dataset.delcustom];
    if (x && confirm(`Eliminare "${x.name}" dai tuoi prodotti?`)) { S.custom.splice(+del.dataset.delcustom, 1); save(); renderGrid(); }
    return;
  }
  const act = t.closest('[data-act]');
  if (act && actions[act.dataset.act]) actions[act.dataset.act](act, e);
});

document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.card[data-id]')) {
    e.preventDefault(); toggle(e.target.dataset.id, e.target);
  }
});

document.addEventListener('submit', e => {
  if (e.target.id !== 'customForm') return;
  e.preventDefault();
  const name = $('#cName').value.trim();
  if (!name) return;
  const cat = $('#cCat').value;
  if (!S.custom.some(x => x.name.toLowerCase() === name.toLowerCase() && x.cat === cat)) S.custom.push({ name, emoji: pickedEmoji, cat });
  addItem(name, pickedEmoji, cat);
  sfx.tap();
  toast(`${pickedEmoji} ${name} aggiunto!`);
  renderParentParts();
});

document.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.set;
  if (k) { S.settings[k] = e.target.checked; save(); if (k === 'sound' && e.target.checked) sfx.tap(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'kidName') { S.settings.kidName = e.target.value; save(); }
});

// Lucchetto: pressione lunga per entrare nell'area genitori
let lockTimer = null;
function cancelLock() {
  clearTimeout(lockTimer); lockTimer = null;
  const l = $('#lock'); if (l) l.classList.remove('holding');
}
document.addEventListener('pointerdown', e => {
  const l = e.target.closest && e.target.closest('#lock');
  if (!l) return;
  l.classList.add('holding');
  lockTimer = setTimeout(() => {
    lockTimer = null;
    vibrate(50); sfx.tap();
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 600);
    go('parent');
  }, 1200);
});
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { if (lockTimer) cancelLock(); }));
document.addEventListener('pointerout', e => { if (lockTimer && e.target.closest && e.target.closest('#lock')) cancelLock(); });
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#lock, .card, .tile')) e.preventDefault(); });

// Installazione Android
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if (view === 'settings') render(); });

// Service worker per l'uso offline
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

render();
})();
