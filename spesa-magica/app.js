(() => {
'use strict';

const KEY = 'spesaMagica.v2';
const $ = s => document.querySelector(s);
const app = $('#app');
const KEYS = Object.keys(EMOJI).sort((a, b) => b.length - a.length);

// stato: testo originale + voci della lista
let S = load();
let view = S.items.length ? 'list' : 'edit';

function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.items) return d; } catch (e) {}
  return { text: '', items: [], won: false };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- dal testo alle carte ---------- */
function findEmoji(name) {
  const n = ' ' + norm(name) + ' ';
  // vince la parola che compare per prima (es. "biscotti al cioccolato" → biscotti)
  let best = null, bestPos = Infinity;
  for (const k of KEYS) {
    const pos = n.indexOf(' ' + k);
    if (pos !== -1 && pos < bestPos) { best = k; bestPos = pos; }
  }
  return best ? EMOJI[best] : '🛒';
}
function parse(text) {
  return text
    .split(/\n|,|;/)
    .map(l => l.replace(/^\s*(\[\s*[xX ]?\s*\]|[-*•·▪–]|\d+[.)](?=\s))\s*/, '').trim())
    .filter(Boolean)
    .map(line => {
      let qty = 1, name = line;
      const m = line.match(/^(\d+)\s*x?\s+(?!(kg|g|gr|hg|l|lt|ml|cl|etti?|litri?|grammi|chili|pacc\w*|confezion\w*|scatol\w*|bottigli\w*|vasett\w*)\b)(.+)$/i)
             || null;
      const m2 = line.match(/^(.+?)\s*(?:x\s*|×\s*)(\d+)$/i);
      if (m) { qty = +m[1]; name = m[3]; }
      else if (m2) { qty = +m2[2]; name = m2[1]; }
      name = name.charAt(0).toUpperCase() + name.slice(1);
      return { name, qty: Math.min(qty, 99), emoji: findEmoji(name), done: false };
    });
}

/* ---------- suoni ---------- */
let AC;
function tone(f, t0, dur, type = 'sine', vol = 0.2, f2) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) {}
}
const pop = () => { tone(420, 0, .15, 'sine', .3, 900); tone(1320, .09, .12, 'triangle', .12); };
const unpop = () => tone(700, 0, .2, 'sine', .2, 300);
const fanfare = () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .25, 'triangle', .22)); [523, 659, 784, 1047].forEach(f => tone(f, .55, .9, 'sine', .1)); };

/* ---------- voce ---------- */
function say(text) {
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    const v = speechSynthesis.getVoices().find(v => /^it/i.test(v.lang));
    if (v) u.voice = v;
    u.rate = 0.95; u.pitch = 1.1;
    speechSynthesis.speak(u);
  } catch (e) {}
}

/* ---------- coriandoli ---------- */
const cv = $('#confetti'), cx = cv.getContext('2d');
const COLORS = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF', '#FF9F1C'];
let parts = [], running = false;
function resize() { const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', resize); resize();
function add(x, y, vx, vy, g, life) { parts.push({ x, y, vx, vy, g, life, s: 7 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: COLORS[Math.random() * 6 | 0], round: Math.random() < .5 }); }
function burst(x, y) { for (let i = 0; i < 26; i++) add(x, y, (Math.random() - .5) * 10, -Math.random() * 10 - 3, .38, 55 + Math.random() * 30); loop(); }
function rain() { for (let i = 0; i < 170; i++) add(Math.random() * innerWidth, -20 - Math.random() * innerHeight * .8, (Math.random() - .5) * 2, 2 + Math.random() * 3, .04, 260 + Math.random() * 80); loop(); }
function loop() { if (!running) { running = true; requestAnimationFrame(step); } }
function step() {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
  for (const p of parts) {
    p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
    cx.save(); cx.globalAlpha = Math.min(1, p.life / 25); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
    if (p.round) { cx.beginPath(); cx.arc(0, 0, p.s / 2.4, 0, 7); cx.fill(); } else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    cx.restore();
  }
  if (parts.length) requestAnimationFrame(step); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
}

/* ---------- schermate ---------- */
function editView() {
  return `<div class="page">
    <h1 class="title">🛒 Spesa Magica</h1>
    <p class="help">Scrivi o incolla la lista, una cosa per riga.</p>
    <textarea id="txt" placeholder="latte&#10;3 mele&#10;pane&#10;biscotti&#10;banane">${esc(S.text)}</textarea>
    <div id="preview" class="preview"></div>
    <button class="go" id="create">✨ Crea la lista</button>
    ${S.items.length ? `<button class="link" id="back">Torna alla lista senza modifiche</button>` : ''}
  </div>`;
}
function renderPreview() {
  const p = $('#preview'); if (!p) return;
  const items = parse($('#txt').value);
  p.innerHTML = items.map(i => `<span>${i.emoji}</span>`).join('');
}

function listView() {
  return `<div class="page">
    <header class="top">
      <button class="edit" id="toEdit" aria-label="Modifica la lista">✏️</button>
      <div class="track"><div class="fill" id="fill"></div><span class="flag">🏁</span><span class="cart" id="cart">🛒</span></div>
      <div class="count" id="count"></div>
    </header>
    <main class="cards">${S.items.map((it, i) => `
      <div class="card${it.done ? ' done' : ''}" role="button" tabindex="0" data-i="${i}">
        ${it.qty > 1 ? `<span class="badge">${it.qty}</span>` : ''}
        <button class="say" data-say="${i}" aria-label="Ascolta">🔊</button>
        <span class="emo">${it.emoji}</span>
        <span class="nm">${esc(it.name.toLocaleUpperCase('it-IT'))}</span>
        <span class="stamp">✅</span>
      </div>`).join('')}
    </main>
  </div>`;
}
function progress() {
  const tot = S.items.length, done = S.items.filter(i => i.done).length, pct = tot ? done / tot : 0;
  $('#fill').style.width = `calc(46px + (100% - 46px) * ${pct})`;
  $('#cart').style.left = `calc((100% - 46px) * ${pct})`;
  $('#count').textContent = `${done} / ${tot}`;
}
function render() {
  app.innerHTML = view === 'edit' ? editView() : listView();
  if (view === 'list') progress(); else renderPreview();
  scrollTo(0, 0);
}

function toggle(i, el) {
  const it = S.items[i]; if (!it) return;
  it.done = !it.done;
  el.classList.toggle('done', it.done);
  if (it.done) {
    pop();
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
    const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
    const left = S.items.filter(x => !x.done).length;
    if (left === 1) say('Ne manca solo uno!');
    else if (left > 1) say(CHEERS[Math.random() * CHEERS.length | 0]);
  } else unpop();
  save(); progress();
  if (S.items.every(x => x.done) && !S.won) { S.won = true; save(); setTimeout(win, 600); }
  if (!it.done) { S.won = false; save(); }
}

function win() {
  fanfare(); rain(); say('Evviva! Hai finito la spesa!');
  const ov = document.createElement('div');
  ov.className = 'overlay'; ov.id = 'ov';
  ov.innerHTML = `<div class="win">
    <div class="trophy">🏆</div>
    <h2>BRAVISSIMO!</h2>
    <p>HAI FINITO LA SPESA!</p>
    <button class="go" id="closeOv">👍 Chiudi</button>
    <button class="link" id="newList">Nuova spesa</button>
  </div>`;
  document.body.appendChild(ov);
}

/* ---------- eventi ---------- */
document.addEventListener('input', e => { if (e.target.id === 'txt') renderPreview(); });

document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#create')) {
    const text = $('#txt').value;
    const items = parse(text);
    if (!items.length) { $('#txt').focus(); return; }
    // mantiene le spunte delle cose già presenti
    const old = new Map(S.items.map(i => [norm(i.name), i.done]));
    items.forEach(i => { i.done = old.get(norm(i.name)) || false; });
    S = { text, items, won: items.every(i => i.done) };
    save(); view = 'list'; render();
    return;
  }
  if (t.closest('#back')) { view = 'list'; render(); return; }
  if (t.closest('#toEdit')) { view = 'edit'; render(); return; }
  if (t.closest('#closeOv')) { $('#ov').remove(); return; }
  if (t.closest('#newList')) {
    $('#ov').remove();
    S.items.forEach(i => i.done = false); S.won = false; save(); view = 'edit'; render();
    return;
  }
  const sayBtn = t.closest('[data-say]');
  if (sayBtn) {
    const it = S.items[+sayBtn.dataset.say];
    say(it.qty > 1 ? `${it.qty} ${it.name}` : it.name);
    return;
  }
  const card = t.closest('.card');
  if (card) toggle(+card.dataset.i, card);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('card')) { e.preventDefault(); toggle(+e.target.dataset.i, e.target); }
});

if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
if ('speechSynthesis' in window) speechSynthesis.getVoices();

render();
})();
