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

function repartoOf(emoji) {
  return REPARTI.find(r => r.emoji.includes(emoji)) || REPARTI[REPARTI.length - 1];
}
function cardHtml(it, i) {
  const r = repartoOf(it.emoji);
  return `<div class="card${it.done ? ' done' : ''}" role="button" tabindex="0" data-i="${i}" style="--c:${r.color}">
    ${it.qty > 1 ? `<span class="badge">${it.qty}</span>` : ''}
    <span class="emo">${it.emoji}</span>
    <span class="nm">${esc(it.name)}</span>
    <span class="stamp">✅</span>
    ${it.price != null
      ? `<button class="price" data-price="${i}">${fmt(it.price * it.qty)}</button>`
      : it.done ? `<button class="price empty" data-price="${i}">€ ?</button>` : ''}
  </div>`;
}

/* ---------- prezzi ---------- */
const fmt = n => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
const toNum = s => { const n = parseFloat(String(s).replace(/\s|€/g, '').replace(',', '.')); return isNaN(n) || n < 0 ? null : Math.round(n * 100) / 100; };
let sheetFor = null, pendingWin = false, showTot = false;

function openPrice(i) {
  const it = S.items[i]; if (!it) return;
  sheetFor = i;
  const el = document.createElement('div');
  el.className = 'sheet-bg'; el.id = 'sheet';
  el.innerHTML = `<div class="sheet">
    <div class="s-emo">${it.emoji}</div>
    <h3>${it.qty > 1 ? 'Quanto costa 1?' : 'Quanto costa?'}</h3>
    <p class="s-name">${esc(it.name)}${it.qty > 1 ? ` · ne prendi ${it.qty}` : ''}</p>
    <label class="s-input"><input id="priceIn" inputmode="decimal" autocomplete="off" placeholder="0,00"
      value="${it.price != null ? String(it.price.toFixed(2)).replace('.', ',') : ''}"><span>€</span></label>
    <p class="s-calc" id="calc"></p>
    <div class="row">
      <button class="btn light" id="skipPrice">Dopo</button>
      <button class="go" id="savePrice">Fatto</button>
    </div>
  </div>`;
  document.body.appendChild(el);
  updateCalc();
  const inp = $('#priceIn'); inp.focus(); inp.select();
}
function updateCalc() {
  const c = $('#calc'); if (!c || sheetFor == null) return;
  const it = S.items[sheetFor], v = toNum($('#priceIn').value);
  c.textContent = it.qty > 1 && v != null ? `${it.qty} × ${fmt(v)} = ${fmt(v * it.qty)}` : '';
}
function closePrice(saveIt) {
  if (saveIt && sheetFor != null) {
    const v = $('#priceIn').value.trim();
    S.items[sheetFor].price = v === '' ? null : toNum(v);
    save();
  }
  const s = $('#sheet'); if (s) s.remove();
  sheetFor = null;
  const m = $('#cards'); if (m) m.innerHTML = cardsHtml();
  renderTotal();
  if (pendingWin) { pendingWin = false; setTimeout(win, 300); }
}
function total() {
  const priced = S.items.filter(i => i.price != null);
  return { sum: priced.reduce((s, i) => s + i.price * i.qty, 0), count: priced.length };
}
function renderTotal() {
  const b = $('#totbar'); if (!b) return;
  const { sum, count } = total();
  document.body.classList.toggle('has-tot', count > 0);
  if (!count) { b.hidden = true; return; }
  b.hidden = false;
  const missing = S.items.filter(i => i.done && i.price == null).length;
  b.innerHTML = showTot
    ? `<span>🧮 Totale</span><b>${fmt(sum)}</b>${missing ? `<small>${missing} senza prezzo</small>` : ''}`
    : `<span>🧮 Hai fatto il conto?</span><b class="reveal">Scopri il totale</b>`;
}
function cardsHtml() {
  const all = S.items.map((it, i) => [it, i]);
  let html = '';
  // da prendere, raggruppate per reparto
  for (const r of REPARTI) {
    const group = all.filter(([it]) => !it.done && repartoOf(it.emoji) === r);
    if (!group.length) continue;
    html += `<section><h2 class="rep" style="--c:${r.color}">${r.icon} ${r.name}</h2>
      <div class="cards">${group.map(([it, i]) => cardHtml(it, i)).join('')}</div></section>`;
  }
  // già nel carrello, in fondo
  const done = all.filter(([it]) => it.done);
  if (done.length) {
    html += `<section class="taken"><h2 class="rep" style="--c:#2DC653">✅ Nel carrello</h2>
      <div class="cards">${done.map(([it, i]) => cardHtml(it, i)).join('')}</div></section>`;
  }
  return html;
}
function listView() {
  return `<div class="page">
    <header class="top">
      <button class="edit" id="toEdit" aria-label="Modifica la lista">✏️</button>
      <div class="track"><div class="fill" id="fill"></div><span class="flag">🏁</span><span class="cart" id="cart">🛒</span></div>
      <div class="count" id="count"></div>
    </header>
    <main id="cards">${cardsHtml()}</main>
    <button class="totbar" id="totbar" hidden></button>
  </div>`;
}
// dopo una spunta, aspetta un attimo e poi sposta le carte al loro posto
let moveT;
function scheduleMove() {
  clearTimeout(moveT);
  moveT = setTimeout(() => { const m = $('#cards'); if (m) m.innerHTML = cardsHtml(); }, 900);
}
function progress() {
  const tot = S.items.length, done = S.items.filter(i => i.done).length, pct = tot ? done / tot : 0;
  $('#fill').style.width = `calc(46px + (100% - 46px) * ${pct})`;
  $('#cart').style.left = `calc((100% - 46px) * ${pct})`;
  $('#count').textContent = `${done} / ${tot}`;
}
function render() {
  app.innerHTML = view === 'edit' ? editView() : listView();
  if (view === 'list') { progress(); renderTotal(); }
  else { renderPreview(); document.body.classList.remove('has-tot'); }
  scrollTo(0, 0);
}

function toggle(i, el) {
  const it = S.items[i]; if (!it) return;
  it.done = !it.done;
  el.classList.toggle('done', it.done);
  if (it.done) {
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
    const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
  }
  save(); progress(); scheduleMove();
  const askPrice = it.done && it.price == null;
  if (askPrice) openPrice(i);
  if (S.items.every(x => x.done) && !S.won) {
    S.won = true; save();
    if (askPrice) pendingWin = true; else setTimeout(win, 600);
  }
  if (!it.done) { S.won = false; save(); }
}

function win() {
  rain();
  const { sum, count } = total();
  const ov = document.createElement('div');
  ov.className = 'overlay'; ov.id = 'ov';
  ov.innerHTML = `<div class="win">
    <div class="trophy">🏆</div>
    <h2>BRAVISSIMO!</h2>
    <p>HAI FINITO LA SPESA!</p>
    ${count ? `<div class="spent">Hai speso<b>${fmt(sum)}</b><small>Ora controlla lo scontrino 🧾</small></div>` : ''}
    <button class="go" id="closeOv">👍 Chiudi</button>
    <button class="link" id="newList">Nuova spesa</button>
  </div>`;
  document.body.appendChild(ov);
}

/* ---------- eventi ---------- */
document.addEventListener('input', e => {
  if (e.target.id === 'txt') renderPreview();
  if (e.target.id === 'priceIn') updateCalc();
});
document.addEventListener('keydown', e => { if (e.target.id === 'priceIn' && e.key === 'Enter') closePrice(true); });

document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#savePrice')) { closePrice(true); return; }
  if (t.closest('#skipPrice')) { closePrice(false); return; }
  if (t.id === 'sheet') { closePrice(false); return; }
  const pb = t.closest('[data-price]');
  if (pb) { openPrice(+pb.dataset.price); return; }
  if (t.closest('#totbar')) { showTot = !showTot; renderTotal(); return; }
  if (t.closest('#create')) {
    const text = $('#txt').value;
    const items = parse(text);
    if (!items.length) { $('#txt').focus(); return; }
    // mantiene le spunte delle cose già presenti
    const old = new Map(S.items.map(i => [norm(i.name), i]));
    items.forEach(i => { const o = old.get(norm(i.name)); i.done = o ? o.done : false; i.price = o && o.price != null ? o.price : null; });
    S = { text, items, won: items.every(i => i.done) };
    save(); view = 'list'; render();
    return;
  }
  if (t.closest('#back')) { view = 'list'; render(); return; }
  if (t.closest('#toEdit')) { view = 'edit'; render(); return; }
  if (t.closest('#closeOv')) { $('#ov').remove(); return; }
  if (t.closest('#newList')) {
    $('#ov').remove();
    S.items.forEach(i => { i.done = false; i.price = null; }); S.won = false; showTot = false; save(); view = 'edit'; render();
    return;
  }
  const card = t.closest('.card');
  if (card) toggle(+card.dataset.i, card);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('card')) { e.preventDefault(); toggle(+e.target.dataset.i, e.target); }
});

if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

render();
})();
