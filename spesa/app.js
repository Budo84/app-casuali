(() => {
'use strict';

/* ======================= costanti e utilità ======================= */
const KEY = 'spesaSmart.v2';
const DAYS = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
const MEALS = [['colazione', '☕', 'Colazione'], ['pranzo', '🍝', 'Pranzo'], ['merenda', '🍎', 'Merenda'], ['cena', '🌙', 'Cena']];
const CATS = [['mediterranea', '🫒 Mediterranea'], ['vegetariana', '🥦 Vegetariana'], ['senza_glutine', '🌾 Senza glutine'], ['mondo', '🌍 Dal mondo']];
const SECTIONS = ['diet', 'menu', 'locked', 'fav', 'family', 'allergens'];
const TOMB_DAYS = 30;

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => (Number(n) || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const cleanName = s => { s = String(s || '').replace(/\([^)]*\)/g, '').replace(/\b(q\.?b\.?|quanto basta)\b/gi, '').replace(/\s+/g, ' ').trim().replace(/^[,;.\-\s]+|[,;.\-\s]+$/g, ''); return s ? s[0].toUpperCase() + s.slice(1) : ''; };
const keyOf = s => fold(cleanName(s)).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const rnd = a => a[Math.floor(Math.random() * a.length)];
const parseNum = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) || n < 0 ? 0 : Math.round(n * 100) / 100; };
function stable(o) { // JSON con chiavi ordinate: serve per capire se due versioni sono uguali
  if (Array.isArray(o)) return '[' + o.map(stable).join(',') + ']';
  if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + stable(o[k])).join(',') + '}';
  return JSON.stringify(o);
}
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }

/* ======================= stato (salvato sul telefono e su Drive) ======================= */
function blank() {
  return { v: 2, diet: 'mediterranea', dietT: 0, menu: [], menuT: 0, locked: {}, lockedT: 0, fav: [], favT: 0,
           family: [], familyT: 0, allergens: {}, allergensT: 0, recipes: {}, shop: {}, meta: {} };
}
function normalize(d) {
  const b = blank();
  if (!d || typeof d !== 'object') return b;
  const r = { ...b, ...d };
  ['recipes', 'shop', 'locked', 'allergens', 'meta'].forEach(k => { if (!r[k] || typeof r[k] !== 'object' || Array.isArray(r[k])) r[k] = {}; });
  ['menu', 'fav', 'family'].forEach(k => { if (!Array.isArray(r[k])) r[k] = []; });
  return r;
}
// Unisce due versioni: per ogni sezione vince la modifica più recente; lista e ricette voce per voce
function merge(a, b) {
  a = normalize(a); b = normalize(b);
  const r = blank();
  SECTIONS.forEach(s => {
    const ta = a[s + 'T'] || 0, tb = b[s + 'T'] || 0;
    r[s] = tb > ta ? b[s] : a[s];
    r[s + 'T'] = Math.max(ta, tb);
  });
  ['recipes', 'shop'].forEach(s => {
    new Set([...Object.keys(a[s]), ...Object.keys(b[s])]).forEach(k => {
      const x = a[s][k], y = b[s][k];
      r[s][k] = !x ? y : !y ? x : ((y.t || 0) > (x.t || 0) ? y : x);
    });
  });
  r.meta = { ...b.meta, ...a.meta };
  return r;
}
function purge(st) {
  const limit = Date.now() - TOMB_DAYS * 864e5;
  ['recipes', 'shop'].forEach(s => Object.keys(st[s]).forEach(k => { if (st[s][k].del && (st[s][k].t || 0) < limit) delete st[s][k]; }));
  return st;
}
function migrateOld() { // dati della versione precedente dell'app
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const s = blank(), now = Date.now();
  const menu = get('smart_menu'), fam = get('smart_family'), locked = get('smart_locked'), fav = get('smart_fav'), shop = get('smart_shop_data');
  const diet = localStorage.getItem('smart_diet');
  if (Array.isArray(menu) && menu.length) { s.menu = menu; s.menuT = now; }
  if (locked) { s.locked = locked; s.lockedT = now; }
  if (Array.isArray(fav)) { s.fav = fav; s.favT = now; }
  if (Array.isArray(fam)) { s.family = fam.map(f => ({ id: uid(), name: f.name, allergies: f.allergy ? [f.allergy] : (f.allergies || []) })); s.familyT = now; }
  if (diet) { s.diet = diet; s.dietT = now; }
  if (shop && typeof shop === 'object') Object.entries(shop).forEach(([n, it]) => {
    const name = cleanName(n); if (!name) return;
    s.shop[keyOf(name)] = { name, qty: it.isManual ? (it.qty || 1) : 1, price: it.price || 0, checked: !!it.checked, manual: !!it.isManual, menu: !it.isManual, t: now };
  });
  return s;
}
let S;
try { S = normalize(JSON.parse(localStorage.getItem(KEY))); if (!localStorage.getItem(KEY)) S = migrateOld(); } catch (e) { S = migrateOld(); }
// il token GitHub non serve più: lo togliamo dal telefono
try { ['gh_token', 'gh_repo'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Memoria del browser piena'); } }
function save() { purge(S); saveLocal(); if (linked()) schedulePush(); }
const touch = s => { S[s + 'T'] = Date.now(); };

/* ======================= dati dal sito (ricette, offerte, allergeni) ======================= */
let DB = {}, OFF = {}, FONTI = {}, BASE_RISK = {}, dataDate = '', EXPIRED = [];
const OFFER_DAYS = 14; // dopo 14 giorni le offerte di un volantino non si usano più (anche se il robot non è ancora passato)
const ageDays = d => { const t = Date.parse(d); return isNaN(t) ? Infinity : (Date.now() - t) / 864e5; };
const DEFAULT_RISK = {
  'Glutine': ['pane', 'pasta', 'farina', 'biscotti', 'cereali', 'orzo', 'farro', 'pizza', 'focaccia', 'pangrattato', 'piadina', 'cracker', 'couscous', 'gnocchi'],
  'Lattosio': ['latte', 'yogurt', 'formaggio', 'mozzarella', 'burro', 'panna', 'parmigiano', 'ricotta', 'mascarpone', 'besciamella'],
  'Uova': ['uova', 'uovo', 'frittata', 'maionese', 'carbonara'],
  'Pesce': ['pesce', 'tonno', 'merluzzo', 'salmone', 'gamberi', 'cozze', 'vongole', 'alici', 'acciughe'],
  'Frutta a guscio': ['noci', 'mandorle', 'nocciole', 'pistacchi', 'anacardi', 'arachidi', 'pinoli', 'pesto'],
  'Diabete': ['zucchero', 'miele', 'cioccolato', 'torta', 'biscotti', 'marmellata', 'succo', 'nutella']
};
async function getJson(url) {
  try {
    const r = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    try { localStorage.setItem('spesaSmart.cache.' + url, JSON.stringify(d)); } catch (e) {}
    return d;
  } catch (e) {
    try { return JSON.parse(localStorage.getItem('spesaSmart.cache.' + url)); } catch (er) { return null; }
  }
}
async function loadData() {
  const [all, dati, off] = await Promise.all([getJson('allergeni.json'), getJson('dati_settimanali.json'), getJson('offerte.json')]);
  BASE_RISK = all && typeof all === 'object' ? all : DEFAULT_RISK;
  DB = (dati && dati.database_ricette) || {};
  dataDate = (dati && dati.data_aggiornamento) || '';
  OFF = {}; FONTI = {}; EXPIRED = [];
  if (off && typeof off === 'object') {
    FONTI = off._fonti || {};
    Object.entries(off).forEach(([store, list]) => {
      if (store.startsWith('_') || store === 'Info' || !Array.isArray(list)) return;
      if (list.length && ageDays((FONTI[store] || {}).aggiornato) > OFFER_DAYS) { EXPIRED.push(store); return; }
      const items = list.map(o => ({ name: String(o.name || '').trim(), price: parseNum(o.price) })).filter(o => o.name && o.price > 0);
      if (items.length) OFF[store] = items;
    });
  }
  const dates = Object.values(FONTI).map(f => f.aggiornato).filter(Boolean).sort();
  const last = dates.length ? new Date(dates[dates.length - 1]).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : '';
  $('updated').textContent = last ? `Offerte del ${last}` : 'Menu, spesa e offerte';
}

/* ======================= allergie ======================= */
const riskMap = () => ({ ...BASE_RISK, ...S.allergens });
function allergenHits(ings) {
  if (!ings || !ings.length || !S.family.length) return [];
  const map = riskMap(), text = ings.map(i => ' ' + fold(i)).join(' |');
  const hits = [];
  S.family.forEach(m => (m.allergies || []).forEach(a => {
    const words = map[a] || [];
    if (words.some(w => w && text.includes(' ' + fold(w)))) hits.push(`${m.name} (${a})`);
  }));
  return hits;
}

/* ======================= menu ======================= */
function pool(type) {
  let p = [];
  const cats = S.diet === 'mix' ? Object.keys(DB) : [S.diet];
  cats.forEach(c => { if (DB[c] && Array.isArray(DB[c][type])) p = p.concat(DB[c][type]); });
  Object.values(S.recipes).forEach(r => {
    if (!r.del && (r.types || []).includes(type) && (S.diet === 'mix' || (r.cats || []).includes(S.diet)))
      p.push({ title: r.title, ingredients: r.ingredients, isCustom: true });
  });
  return p.filter(r => r && r.title);
}
function pickRecipe(type, avoid) {
  const all = pool(type);
  let safe = all.filter(r => !allergenHits(r.ingredients).length);
  if (!safe.length) safe = all;
  let choice = safe.filter(r => !avoid.has(r.title));
  if (!choice.length) choice = safe;
  if (!choice.length) return { title: 'Libero', ingredients: [] };
  const weighted = choice.flatMap(r => S.fav.includes(r.title) ? [r, r, r] : [r]); // i preferiti escono più spesso
  return rnd(weighted);
}
function generateMenu() {
  const used = new Set(Object.values(S.locked).map(r => r.title));
  S.menu = DAYS.map((day, d) => {
    const meals = {};
    MEALS.forEach(([t]) => {
      const lk = S.locked[`${d}_${t}`];
      if (lk) meals[t] = lk;
      else { const r = pickRecipe(t, used); used.add(r.title); meals[t] = r; }
    });
    return { day, meals };
  });
  touch('menu');
  updateShopFromMenu(true);
  save(); renderMenu(); renderShop();
}
function swapMeal(d, t) {
  if (S.locked[`${d}_${t}`]) return toast('Togli prima il lucchetto 🔒');
  const used = new Set(S.menu.flatMap(x => Object.values(x.meals).map(m => m.title)));
  S.menu[d].meals[t] = pickRecipe(t, used);
  touch('menu'); updateShopFromMenu(false); save(); renderMenu(); renderShop();
}
function renderMenu() {
  $('diet').value = S.diet;
  if (!S.menu.length) { $('menuList').innerHTML = '<div class="card pad muted">Nessun menu: tocca «🔄 Nuovo menu».</div>'; return; }
  $('menuList').innerHTML = S.menu.map((day, d) => `<div class="card"><div class="day">${esc(day.day)}</div>${MEALS.map(([t, ico, label]) => {
    const m = day.meals[t] || { title: 'Libero', ingredients: [] };
    const hits = allergenHits(m.ingredients), lk = !!S.locked[`${d}_${t}`], fv = S.fav.includes(m.title);
    return `<div class="meal${hits.length ? ' danger' : ''}">
      <span class="ico" title="${label}">${ico}</span>
      <div class="txt"><div class="t">${esc(m.title)} ${m.isCustom ? '<span class="mine">NOSTRA</span>' : ''}</div>
        ${m.ingredients && m.ingredients.length ? `<div class="i">${esc(m.ingredients.map(cleanName).join(', '))}</div>` : ''}
        ${hits.length ? `<span class="warn">⚠️ Attenzione: ${esc(hits.join(', '))}</span>` : ''}</div>
      <div class="acts">
        <button class="on" data-swap="${d}|${t}" aria-label="Cambia piatto">🔄</button>
        <button class="${fv ? 'on' : ''}" data-fav="${d}|${t}" aria-label="Preferito">❤️</button>
        <button class="${lk ? 'on' : ''}" data-lock="${d}|${t}" aria-label="Blocca">🔒</button>
      </div></div>`;
  }).join('')}</div>`).join('');
}

/* ======================= offerte ======================= */
const STOP = new Set(['di', 'del', 'della', 'dei', 'delle', 'con', 'al', 'alla', 'allo', 'ai', 'e', 'in', 'per', 'da', 'il', 'la', 'lo', 'le', 'gli', 'un', 'una', 'fresco', 'fresca', 'freschi', 'fresche']);
const stems = s => keyOf(s).split(' ').filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/[aeiou]$/, ''));
function bestOffer(name) {
  const want = stems(name);
  if (!want.length) return null;
  let best = null;
  Object.entries(OFF).forEach(([store, list]) => list.forEach(o => {
    const st = stems(o.name), have = new Set(st);
    // tutte le parole devono esserci e la prima deve stare all'inizio del nome dell'offerta
    // (così "aglio" non trova "fettuccine all'aglio" e "sale" non trova "insalata")
    if (want.every(w => have.has(w)) && st.slice(0, 2).includes(want[0]) && (!best || o.price < best.price))
      best = { store, name: o.name, price: o.price };
  }));
  return best;
}
let curStore = '';
function renderOffers() {
  const stores = Object.keys(OFF);
  if (curStore && curStore !== '*' && !OFF[curStore]) curStore = '';
  if (!curStore) curStore = stores[0] || '';
  const q = keyOf($('offerQ').value);
  $('stores').innerHTML = stores.length
    ? [['*', 'Tutti']].concat(stores.map(s => [s, s])).map(([v, l]) => `<button class="chip${curStore === v ? ' on' : ''}" data-store="${esc(v)}">${esc(l)}${v !== '*' ? ` <small>${OFF[v].length}</small>` : ''}</button>`).join('')
    : '<p class="muted small" style="margin:0 4px">Nessun volantino letto per ora.</p>';
  const f = FONTI[curStore];
  const exp = EXPIRED.length ? ` ⏰ Nascoste perché scadute: ${EXPIRED.map(s => s + (FONTI[s] && FONTI[s].aggiornato ? ` (${new Date(FONTI[s].aggiornato).toLocaleDateString('it-IT')})` : '')).join(', ')}.` : '';
  $('storeSrc').textContent = (f ? `📄 ${(f.file || []).join(', ')} · letto il ${new Date(f.aggiornato).toLocaleDateString('it-IT')} · valido fino al ${new Date(Date.parse(f.aggiornato) + OFFER_DAYS * 864e5).toLocaleDateString('it-IT')}.` : '') + exp;
  let list = [];
  (curStore === '*' || q ? stores : [curStore]).forEach(s => (OFF[s] || []).forEach(o => list.push({ ...o, store: s })));
  if (q) list = list.filter(o => keyOf(o.name).includes(q));
  list.sort((a, b) => a.name.localeCompare(b.name, 'it'));
  $('offerList').innerHTML = list.slice(0, 400).map(o => {
    const inList = S.shop[keyOf(o.name)] && !S.shop[keyOf(o.name)].del;
    return `<button class="offer${inList ? ' added' : ''}" data-offer="${esc(o.store)}|${esc(o.name)}">
      <span class="n">${esc(o.name)}</span><span class="p">${eur(o.price)}</span>
      <span class="a">${inList ? '✓ in lista' : '+ aggiungi'}${curStore === '*' || q ? ' · ' + esc(o.store) : ''}</span></button>`;
  }).join('') || (stores.length ? '<p class="muted">Nessun prodotto trovato.</p>' : '');
}

/* ======================= lista della spesa ======================= */
function newItem(name, extra) {
  const off = bestOffer(name);
  return { name, qty: 1, price: off ? off.price : 0, offer: off, checked: false, t: Date.now(), ...extra };
}
function updateShopFromMenu(resurrect) {
  const needs = {}, now = Date.now();
  S.menu.forEach(d => Object.values(d.meals).forEach(m => (m.ingredients || []).forEach(i => {
    const name = cleanName(i), k = keyOf(name);
    if (k) (needs[k] = needs[k] || { name, uses: 0 }).uses++;
  })));
  Object.entries(S.shop).forEach(([k, it]) => {
    if (it.menu && !it.manual && !it.del && !needs[k]) S.shop[k] = { ...it, del: true, t: now };
  });
  Object.entries(needs).forEach(([k, n]) => {
    const it = S.shop[k];
    if (!it) S.shop[k] = newItem(n.name, { menu: true, uses: n.uses });
    else if (it.del) { if (resurrect || !it.userDel) S.shop[k] = { ...newItem(it.name, { menu: true, uses: n.uses }) }; }
    else if (it.uses !== n.uses || !it.menu) S.shop[k] = { ...it, menu: true, uses: n.uses, t: now };
  });
}
function addItems(text) {
  const names = text.split(/[\n,;]+/).map(cleanName).filter(Boolean);
  names.forEach(name => {
    const k = keyOf(name), it = S.shop[k];
    if (it && !it.del) S.shop[k] = { ...it, qty: (it.qty || 1) + 1, manual: true, checked: false, t: Date.now() };
    else S.shop[k] = newItem(name, { manual: true });
  });
  if (names.length) { save(); renderShop(); toast(names.length === 1 ? `Aggiunto: ${names[0]}` : `Aggiunti ${names.length} prodotti`); }
}
function shopItems() { return Object.entries(S.shop).filter(([, it]) => !it.del); }
function renderShop() {
  const items = shopItems().sort(([, a], [, b]) => (a.checked - b.checked) || a.name.localeCompare(b.name, 'it'));
  let total = 0, left = 0;
  items.forEach(([, it]) => { if (!it.checked) { total += (it.price || 0) * (it.qty || 1); left++; } });
  $('shopBadge').textContent = left; $('shopBadge').classList.toggle('hidden', !left);
  $('total').textContent = eur(total);
  $('totalInfo').textContent = left ? `${left} da prendere` : '';
  $('shopList').innerHTML = items.length ? items.map(([k, it]) => {
    const auto = it.offer && it.price === it.offer.price;
    const sub = [
      it.uses ? `in ${it.uses} ${it.uses === 1 ? 'ricetta' : 'ricette'}` : (it.manual ? 'aggiunto a mano' : ''),
      auto ? `<span class="off">🏷️ ${esc(it.offer.store)}: ${esc(it.offer.name)}</span>` : ''
    ].filter(Boolean).join(' · ');
    return `<div class="item${it.checked ? ' done' : ''}">
      <button class="check" data-check="${esc(k)}" aria-label="Spunta">${it.checked ? '✓' : ''}</button>
      <div class="body"><div class="nm">${esc(it.name)}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
      <div class="qp"><input inputmode="numeric" value="${it.qty || 1}" data-qty="${esc(k)}" aria-label="Quantità">
        <input class="price${auto ? ' auto' : ''}" inputmode="decimal" value="${it.price ? String(it.price.toFixed(2)).replace('.', ',') : ''}" placeholder="€" data-price="${esc(k)}" aria-label="Prezzo"></div>
      <button class="del" data-del="${esc(k)}" aria-label="Togli">✕</button></div>`;
  }).join('') : '<div class="pad muted">La lista è vuota. Si riempie da sola con gli ingredienti del menu, oppure aggiungi qui sopra.</div>';
  const checked = items.filter(([, it]) => it.checked).length;
  $('listActions').innerHTML = items.length ? `
    <button class="btn small sec" data-act="shareList">💬 Invia la lista</button>
    <button class="btn small sec" data-act="reprice">🏷️ Aggiorna prezzi</button>
    ${checked ? '<button class="btn small sec" data-act="clearChecked">Togli i presi</button>' : ''}
    <button class="btn small red" data-act="clearAll">Svuota</button>` : '';
}

/* ======================= ricette di famiglia ======================= */
const rSel = { cats: new Set(), types: new Set() };
function renderRecipeForm() {
  $('rCats').innerHTML = CATS.map(([v, l]) => `<button class="chip${rSel.cats.has(v) ? ' on' : ''}" data-rcat="${v}">${l}</button>`).join('');
  $('rTypes').innerHTML = MEALS.map(([v, ico, l]) => `<button class="chip${rSel.types.has(v) ? ' on' : ''}" data-rtype="${v}">${ico} ${l}</button>`).join('');
  const mine = Object.values(S.recipes).filter(r => !r.del).sort((a, b) => a.title.localeCompare(b.title, 'it'));
  $('myRecipes').innerHTML = mine.length ? mine.map(r => `<div class="member"><div class="nm">${esc(r.title)}<div class="small muted" style="font-weight:400">${esc(r.ingredients.join(', '))}</div></div>
      <button class="del" data-delrecipe="${esc(r.id)}" aria-label="Elimina">✕</button></div>`).join('')
    : '<div class="pad muted small">Ancora nessuna. Le ricette che aggiungi entrano nel menu (e con Drive le vede tutta la famiglia).</div>';
}

/* ======================= famiglia e allergie ======================= */
const mSel = new Set();
function renderFamily() {
  const cats = Object.keys(riskMap());
  $('mAll').innerHTML = cats.map(a => `<button class="chip${mSel.has(a) ? ' on' : ''}" data-mall="${esc(a)}">${esc(a)}</button>`).join('');
  $('familyList').innerHTML = S.family.length ? S.family.map((m, i) => `<div class="member"><span class="nm">${esc(m.name)}${(m.allergies || []).map(a => `<span class="tag">${esc(a)}</span>`).join('')}</span>
      <button class="del" data-delmember="${i}" aria-label="Togli">✕</button></div>`).join('')
    : '<div class="pad muted small">Aggiungi chi mangia a casa: il menu evita i piatti con i loro allergeni e segnala in rosso quelli a rischio.</div>';
  const sel = $('allCat'), prev = sel.value;
  sel.innerHTML = cats.map(a => `<option>${esc(a)}</option>`).join('');
  sel.value = cats.includes(prev) ? prev : cats[0];
  $('allWords').value = (riskMap()[sel.value] || []).join(', ');
}

/* ======================= Google Drive: sincronizzazione ======================= */
const linked = () => Drive.configured() && !!Drive.ls('dataId');
let syncing = false, again = false, pushT = null;
function setSync(state, msg) {
  const el = $('sync');
  el.className = 'sync ' + ({ ok: 'ok', busy: 'busy', auth: 'auth', err: 'err' }[state] || '');
  $('syncTxt').textContent = { local: 'Solo su questo telefono', ok: 'Sincronizzato', busy: 'Sincronizzo…', auth: 'Tocca per ricollegare Drive', err: 'Errore: tocca per riprovare' }[state];
  el.title = msg || '';
}
function schedulePush() { clearTimeout(pushT); pushT = setTimeout(() => syncNow(), 1200); }
async function syncNow() {
  if (!linked()) return setSync('local');
  if (!Drive.valid()) return setSync('auth');
  if (syncing) { again = true; return; }
  syncing = true; setSync('busy');
  try {
    const id = Drive.ls('dataId');
    const remote = normalize(await Drive.readJson(id));
    const merged = purge(merge(S, remote));
    if (stable(merged) !== stable(S)) { S = merged; saveLocal(); renderAll(); }
    if (stable(merged) !== stable(remote)) await Drive.updateJson(id, merged);
    setSync('ok');
  } catch (e) {
    console.error(e);
    if (e.needAuth) setSync('auth');
    else if (e.status === 404) { setSync('err', 'File non trovato su Drive'); toast('Il file su Drive non si trova più: ricollegalo da Opzioni'); }
    else setSync('err', e.message);
  } finally {
    syncing = false;
    if (again) { again = false; schedulePush(); }
  }
}
async function ensureAuth() { if (!Drive.valid()) await Drive.connect(); }

async function createSpace() {
  await ensureAuth();
  toast('Creo la cartella su Drive…');
  const folderId = await Drive.createFolder('Spesa Smart');
  const volId = await Drive.createFolder('Volantini', folderId);
  S.meta = { ...S.meta, folderId, volantiniId: volId };
  const f = await Drive.createJson('spesa-smart-dati.json', folderId, S);
  Drive.ls('dataId', f.id); Drive.ls('folderId', folderId); Drive.ls('volantiniId', volId); Drive.ls('volOk', '1');
  saveLocal(); renderDrive(); renderUpload(); setSync('ok');
  toast('Fatto! Ora condividi la cartella con la famiglia');
}
async function joinSpace() {
  await ensureAuth();
  const docs = await Drive.pick('Scegli il file "spesa-smart-dati.json" e la cartella "Volantini"');
  if (!docs.length) return;
  const file = docs.find(d => d.mimeType !== Drive.FOLDER && /spesa-smart/i.test(d.name)) || docs.find(d => d.mimeType !== Drive.FOLDER);
  const folder = docs.find(d => d.mimeType === Drive.FOLDER);
  if (!file) return alert('Non hai scelto il file "spesa-smart-dati.json". Riprova e selezionalo (puoi sceglierlo insieme alla cartella Volantini).');
  const remote = await Drive.readJson(file.id);
  if (!remote || remote.v == null) return alert('Questo file non sembra quello di Spesa Smart.');
  Drive.ls('dataId', file.id);
  if (remote.meta && remote.meta.folderId) Drive.ls('folderId', remote.meta.folderId);
  if (folder) { Drive.ls('volantiniId', folder.id); Drive.ls('volOk', '1'); }
  else if (remote.meta && remote.meta.volantiniId) Drive.ls('volantiniId', remote.meta.volantiniId);
  // chi si unisce prende i dati della famiglia; dal proprio telefono porta solo ricette e prodotti aggiunti a mano
  const mine = S, fam = normalize(remote);
  Object.entries(mine.recipes).forEach(([k, r]) => { if (!fam.recipes[k]) fam.recipes[k] = r; });
  Object.entries(mine.shop).forEach(([k, it]) => { if (it.manual && !it.del && !fam.shop[k]) fam.shop[k] = it; });
  S = fam; save();
  await syncNow(); renderAll();
  toast('Collegato allo spazio di famiglia');
}
async function pickVolantini() {
  await ensureAuth();
  const docs = await Drive.pick('Scegli la cartella "Volantini"');
  const folder = docs.find(d => d.mimeType === Drive.FOLDER);
  if (!folder) return docs.length && alert('Devi scegliere la cartella "Volantini".');
  Drive.ls('volantiniId', folder.id); Drive.ls('volOk', '1');
  renderUpload(); renderDrive(); toast('Cartella volantini collegata');
}
function renderDrive() {
  const box = $('driveBox');
  if (!Drive.configured()) {
    box.innerHTML = `<p style="margin-top:0"><b>Drive non ancora configurato.</b></p>
      <p class="small muted">Per condividere menu e lista con la famiglia e leggere i volantini da Drive servono 10 minuti di configurazione una tantum: segui il file <b>GUIDA-DRIVE.md</b> nella cartella <code>spesa</code> della repo, poi incolla i valori in <code>config.js</code>.</p>
      <p class="small muted" style="margin-bottom:0">Intanto l'app funziona e salva tutto su questo telefono.</p>`;
    return;
  }
  if (!linked()) {
    box.innerHTML = `<p style="margin-top:0">Collega Drive per avere menu, lista della spesa, allergie e ricette uguali su tutti i telefoni di casa, sempre al sicuro.</p>
      <button class="btn wide" data-act="createSpace">🆕 Crea lo spazio di famiglia (la prima volta)</button>
      <button class="btn sec wide" data-act="joinSpace">🤝 Mi unisco a uno spazio già condiviso con me</button>
      <p class="small muted" style="margin-bottom:0">L'app vede solo i file che crea lei o che scegli tu, non il resto del tuo Drive.</p>`;
    return;
  }
  const folderId = Drive.ls('folderId'), volId = Drive.ls('volantiniId');
  box.innerHTML = `<p style="margin-top:0">✅ <b>Collegato.</b> I dati sono nel file <i>spesa-smart-dati.json</i> sul Drive e si aggiornano da soli.</p>
    <div class="row" style="flex-wrap:wrap">
      <button class="btn small" data-act="syncNow">🔄 Sincronizza ora</button>
      ${folderId ? `<a class="btn small sec" href="https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}" target="_blank" rel="noopener">📂 Apri la cartella</a>` : ''}
      ${!Drive.ls('volOk') ? '<button class="btn small sec" data-act="pickVolantini">📁 Collega cartella Volantini</button>' : ''}
      <button class="btn small red" data-act="unlink">Scollega</button>
    </div>
    ${Drive.ls('volOk') && folderId ? `<div class="step"><b>Per condividere:</b> apri la cartella «Spesa Smart» su Drive → Condividi → aggiungi i familiari come <i>Editor</i>. Loro poi toccano «Mi unisco…» e scelgono il file e la cartella Volantini.
      <br><br><b>Per il robot dei volantini</b> la cartella Volantini va condivisa anche con l'indirizzo del service account (vedi guida) e il suo codice va nel secret <code>DRIVE_FOLDER_ID</code>:
      <div class="copy"><code id="volCode">${esc(volId || '')}</code><button class="btn small sec" data-act="copyVol">Copia</button></div></div>` : ''}`;
}
function unlink() {
  if (!confirm('Scollegare Drive da questo telefono? I dati restano sia qui sia su Drive.')) return;
  Drive.forget(); setSync('local'); renderDrive(); renderUpload();
}

/* ======================= caricamento volantini su Drive ======================= */
function storeName(file) { // stessa regola del robot (gestione_offerte.py → nome_negozio)
  let stem = file.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ').trim();
  stem = (' ' + stem).split(/\s\d/)[0].trim().replace(/\s+(dal|al|del|settimana|volantino|offerte?)$/i, '').trim();
  return stem.split(/\s+/).map(w => w === w.toUpperCase() ? w : w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}
function renderUpload() {
  const box = $('uploadBox');
  if (!Drive.configured() || !linked()) {
    box.innerHTML = `<p style="margin-top:0">Collega Google Drive (in <b>Opzioni</b>) per caricare i volantini da qui.</p>
      <p class="small muted" style="margin-bottom:0">Il robot su GitHub legge i volantini (PDF o foto) dalla cartella <b>Volantini</b> di Drive ogni 3 ore e mette qui le offerte.</p>`;
    return;
  }
  if (!Drive.ls('volOk')) {
    box.innerHTML = `<p style="margin-top:0">Per caricare volantini da questo telefono scegli una volta la cartella <b>Volantini</b> condivisa.</p>
      <button class="btn wide" data-act="pickVolantini">📁 Scegli la cartella Volantini</button>`;
    return;
  }
  box.innerHTML = `<input class="inp" id="flyerStore" placeholder="Supermercato, es. Conad" autocomplete="off" list="storeNames">
    <datalist id="storeNames">${Object.keys(OFF).map(s => `<option value="${esc(s)}">`).join('')}</datalist>
    <button class="btn wide" data-act="chooseFlyer">📄 Scegli PDF o foto del volantino</button>
    <p class="small muted" style="margin-bottom:0">Va nella cartella Volantini di Drive al posto del volantino vecchio dello stesso supermercato. Il robot lo legge entro 3 ore (per farlo subito: GitHub → Actions → «Aggiorna Spesa Smart» → Run workflow). Puoi anche caricarli direttamente dall'app Google Drive: chiama il file col nome del supermercato, es. <i>Lidl.pdf</i>, e cancella quello vecchio.</p>`;
}
async function uploadFlyers(files) {
  const store = storeName(($('flyerStore').value || '').trim() || 'Volantino');
  if (!$('flyerStore').value.trim()) return toast('Scrivi prima il nome del supermercato');
  try {
    await ensureAuth();
    const vol = Drive.ls('volantiniId');
    const old = (await Drive.list(vol)).filter(f => storeName(f.name).toLowerCase() === store.toLowerCase());
    if (old.length && confirm(`Tolgo da Drive il volantino vecchio di ${store} (${old.map(f => f.name).join(', ')})?`)) {
      for (const f of old) await Drive.trash(f.id);
    }
    let n = 0;
    for (const [i, f] of [...files].entries()) {
      const ext = (f.name.match(/\.[a-z0-9]+$/i) || [f.type === 'application/pdf' ? '.pdf' : '.jpg'])[0].toLowerCase();
      const name = files.length > 1 ? `${store} ${i + 1}${ext}` : `${store}${ext}`;
      toast(`Carico ${name}…`);
      await Drive.upload(f, { name, parents: [vol] });
      n++;
    }
    toast(`✅ ${n} file caricati: le offerte arrivano entro 3 ore`);
  } catch (e) { console.error(e); if (e.needAuth) setSync('auth'); alert('Caricamento non riuscito: ' + e.message); }
}

/* ======================= backup su file ======================= */
async function exportBackup() {
  const name = `spesa-smart-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify(S, null, 1)], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Backup Spesa Smart' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function importBackup(file) {
  try {
    const d = normalize(JSON.parse(await file.text()));
    if (!confirm('Unisco il backup con i dati attuali?')) return;
    S = merge(S, d); save(); renderAll(); toast('Backup caricato');
  } catch (e) { alert('Questo file non è un backup di Spesa Smart.'); }
}

/* ======================= render ed eventi ======================= */
function renderAll() { renderMenu(); renderShop(); renderOffers(); renderRecipeForm(); renderFamily(); renderDrive(); renderUpload(); }

const actions = {
  createSpace: () => createSpace().catch(e => { console.error(e); alert(e.message); }),
  joinSpace: () => joinSpace().catch(e => { console.error(e); alert(e.message); }),
  pickVolantini: () => pickVolantini().catch(e => { console.error(e); alert(e.message); }),
  syncNow: () => syncNow(),
  unlink,
  copyVol: () => { navigator.clipboard && navigator.clipboard.writeText($('volCode').textContent).then(() => toast('Codice copiato')); },
  chooseFlyer: () => {
    if (!$('flyerStore').value.trim()) return toast('Scrivi prima il nome del supermercato');
    if (!Drive.valid()) { Drive.connect().then(() => toast('Drive collegato: ora tocca di nuovo «Scegli PDF o foto»')).catch(er => toast(er.message)); return; }
    $('flyerFile').click();
  },
  shareList: () => {
    const items = shopItems().filter(([, it]) => !it.checked).map(([, it]) => '▫️ ' + it.name + ((it.qty || 1) > 1 ? ' ×' + it.qty : ''));
    const txt = '🛒 *Lista della spesa*\n\n' + items.join('\n');
    if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(txt), '_blank');
  },
  reprice: () => {
    let n = 0;
    shopItems().forEach(([k, it]) => { if (!it.price || it.offer) { const o = bestOffer(it.name); if (o && (!it.offer || o.price !== it.price)) { S.shop[k] = { ...it, price: o.price, offer: o, t: Date.now() }; n++; } } });
    save(); renderShop(); toast(n ? `Prezzi aggiornati: ${n}` : 'Nessun prezzo nuovo trovato nelle offerte');
  },
  clearChecked: () => { const now = Date.now(); shopItems().forEach(([k, it]) => { if (it.checked) S.shop[k] = { ...it, del: true, userDel: true, t: now }; }); save(); renderShop(); },
  clearAll: () => { if (!confirm('Svuotare tutta la lista?')) return; const now = Date.now(); shopItems().forEach(([k, it]) => { S.shop[k] = { ...it, del: true, userDel: true, t: now }; }); save(); renderShop(); }
};

document.addEventListener('click', e => {
  const t = e.target.closest('button, a[data-act]');
  if (!t) return;
  const d = t.dataset;
  if (d.tab) {
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === d.tab));
    document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', b === t));
    window.scrollTo(0, 0);
    return;
  }
  if (t.id === 'sync') {
    if (!Drive.configured() || !linked()) { document.querySelector('[data-tab="p-opzioni"]').click(); return; }
    if (!Drive.valid()) { Drive.connect().then(() => syncNow()).catch(er => toast(er.message)); return; }
    return syncNow();
  }
  if (t.id === 'newMenu') { if (!S.menu.length || confirm('Rifare il menu della settimana? I piatti col 🔒 restano.')) generateMenu(); return; }
  if (t.id === 'print') return window.print();
  if (t.id === 'addItem') { addItems($('newItem').value); $('newItem').value = ''; return; }
  if (d.swap) { const [dd, tt] = d.swap.split('|'); return swapMeal(+dd, tt); }
  if (d.fav) {
    const [dd, tt] = d.fav.split('|'), title = S.menu[+dd].meals[tt].title;
    S.fav = S.fav.includes(title) ? S.fav.filter(x => x !== title) : [...S.fav, title];
    touch('fav'); save(); return renderMenu();
  }
  if (d.lock) {
    const [dd, tt] = d.lock.split('|'), k = `${dd}_${tt}`;
    if (S.locked[k]) delete S.locked[k]; else S.locked[k] = S.menu[+dd].meals[tt];
    touch('locked'); save(); return renderMenu();
  }
  if (d.check) { const it = S.shop[d.check]; S.shop[d.check] = { ...it, checked: !it.checked, t: Date.now() }; save(); return renderShop(); }
  if (d.del) { const it = S.shop[d.del]; S.shop[d.del] = { ...it, del: true, userDel: true, t: Date.now() }; save(); return renderShop(); }
  if (d.store) { curStore = d.store; return renderOffers(); }
  if (d.offer) {
    const [store, ...rest] = d.offer.split('|'); const name = rest.join('|');
    const o = (OFF[store] || []).find(x => x.name === name); if (!o) return;
    const k = keyOf(name), it = S.shop[k];
    S.shop[k] = it && !it.del ? { ...it, price: o.price, offer: { store, name, price: o.price }, t: Date.now() }
      : newItem(cleanName(name), { manual: true, price: o.price, offer: { store, name, price: o.price } });
    save(); renderShop(); renderOffers(); toast('Aggiunto alla lista'); return;
  }
  if (d.rcat) { rSel.cats.has(d.rcat) ? rSel.cats.delete(d.rcat) : rSel.cats.add(d.rcat); return renderRecipeForm(); }
  if (d.rtype) { rSel.types.has(d.rtype) ? rSel.types.delete(d.rtype) : rSel.types.add(d.rtype); return renderRecipeForm(); }
  if (t.id === 'saveRecipe') {
    const title = $('rTitle').value.trim(), ings = $('rIngs').value.split(',').map(cleanName).filter(Boolean);
    if (!title || !ings.length) return toast('Scrivi nome e ingredienti');
    if (!rSel.cats.size || !rSel.types.size) return toast('Scegli almeno una dieta e un pasto');
    const id = uid();
    S.recipes[id] = { id, title, ingredients: ings, cats: [...rSel.cats], types: [...rSel.types], t: Date.now() };
    rSel.cats.clear(); rSel.types.clear(); $('rTitle').value = ''; $('rIngs').value = '';
    save(); renderRecipeForm(); toast('Ricetta salvata: entrerà nei prossimi menu'); return;
  }
  if (d.delrecipe) { if (!confirm('Eliminare la ricetta?')) return; S.recipes[d.delrecipe] = { ...S.recipes[d.delrecipe], del: true, t: Date.now() }; save(); return renderRecipeForm(); }
  if (d.mall) { mSel.has(d.mall) ? mSel.delete(d.mall) : mSel.add(d.mall); return renderFamily(); }
  if (t.id === 'addMember') {
    const name = $('mName').value.trim(); if (!name) return toast('Scrivi il nome');
    S.family.push({ id: uid(), name, allergies: [...mSel] }); mSel.clear(); $('mName').value = '';
    touch('family'); save(); renderFamily(); renderMenu(); return;
  }
  if (d.delmember) { S.family.splice(+d.delmember, 1); touch('family'); save(); renderFamily(); return renderMenu(); }
  if (t.id === 'saveAll') {
    S.allergens = { ...S.allergens, [$('allCat').value]: $('allWords').value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean) };
    touch('allergens'); save(); renderMenu(); toast('Parole salvate'); return;
  }
  if (t.id === 'exportBk') return exportBackup();
  if (t.id === 'importBk') return $('bkFile').click();
  if (t.id === 'reset') {
    if (!confirm('Cancellare tutti i dati da questo telefono? (Quelli su Drive restano)')) return;
    Object.keys(localStorage).filter(k => /^(spesaSmart|smart_|drive_)/.test(k)).forEach(k => localStorage.removeItem(k));
    location.reload(); return;
  }
  if (d.act && actions[d.act]) { e.preventDefault(); actions[d.act](); }
});

document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'diet') { S.diet = t.value; touch('diet'); generateMenu(); return; }
  if (d.qty) { const it = S.shop[d.qty]; S.shop[d.qty] = { ...it, qty: Math.max(1, parseInt(t.value, 10) || 1), t: Date.now() }; save(); return renderShop(); }
  if (d.price) {
    const it = S.shop[d.price], p = parseNum(t.value);
    S.shop[d.price] = { ...it, price: p, offer: it.offer && it.offer.price === p ? it.offer : null, t: Date.now() };
    save(); return renderShop();
  }
  if (t.id === 'allCat') { $('allWords').value = (riskMap()[t.value] || []).join(', '); return; }
  if (t.id === 'bkFile' && t.files[0]) { const f = t.files[0]; t.value = ''; importBackup(f); return; }
  if (t.id === 'flyerFile' && t.files.length) { uploadFlyers([...t.files]); t.value = ''; }
});
$('newItem').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addItems(e.target.value); e.target.value = ''; } });
$('newItem').addEventListener('paste', e => {
  const txt = (e.clipboardData || window.clipboardData).getData('text');
  if (/[\n,;]/.test(txt)) { e.preventDefault(); addItems(txt); }
});
$('offerQ').addEventListener('input', renderOffers);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && linked()) syncNow(); });
setInterval(() => { if (document.visibilityState === 'visible' && linked() && Drive.valid()) syncNow(); }, 30000);

/* ======================= avvio ======================= */
(async () => {
  Drive.preload();
  setSync(linked() ? (Drive.valid() ? 'busy' : 'auth') : 'local');
  renderAll();
  await loadData();
  if (!S.menu.length && Object.keys(DB).length) generateMenu();
  { // prezzi della lista: presi dalle offerte valide; quelli di offerte scadute vengono tolti
    shopItems().forEach(([k, it]) => {
      const auto = it.offer && it.price === it.offer.price;      // prezzo preso da un'offerta
      if (!it.price || auto) {
        const o = bestOffer(it.name);
        const same = o && it.offer && o.store === it.offer.store && o.name === it.offer.name && o.price === it.price;
        if (o && !same) S.shop[k] = { ...it, price: o.price, offer: o, t: Date.now() };
        else if (!o && auto) S.shop[k] = { ...it, price: 0, offer: null, t: Date.now() }; // offerta scaduta: prezzo tolto
      }
    });
    saveLocal();
  }
  renderAll();
  $('ver').textContent = dataDate ? `Archivio ricette aggiornato il ${dataDate}` : '';
  if (linked() && Drive.valid()) syncNow();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
})();
