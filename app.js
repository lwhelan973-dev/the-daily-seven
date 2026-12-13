/* The Daily Seven — engine */
(function () {
'use strict';
const D = window.D7;
/* fills {} slots in a message: T('No. {}', 5) */
const T = (s, ...a) => { let i = 0; return s.replace(/\{\}/g, () => a[i++]); };
const fold = s => String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const store = { get(k, d) { try { const v = localStorage.getItem('d7:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('d7:' + k, JSON.stringify(v)); } catch (e) {} } };
const norm = s => String(s).toLowerCase().replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9 ]/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();

const now = new Date();
const EPOCH = new Date(2026, 0, 1);
const TODAY = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - EPOCH) / 864e5);
const NUM = TODAY + 1;

/* deterministic picking: walks a fixed shuffle so a pool is used up before anything repeats */
function permOf(n, salt) { return shuffle([...Array(n).keys()], rng(salt * 7919 + 13)); }
function pickFrom(pool, salt, day) { const n = pool.length, cyc = Math.floor(day / n), p = shuffle(permOf(n, salt), rng(salt * 31 + cyc * 977 + 5)); return pool[p[((day % n) + n) % n]]; }
/* From ROTATE_FROM on, a daily game takes the next unused item(s) each time it is dealt, so every pool is used up before anything repeats.
   Walk position = how many times that game has been dealt since ROTATE_FROM. */
const ROTATE_FROM = 347;
const cyclePerm = (n, salt, cyc) => shuffle(permOf(n, salt), rng(salt * 31 + cyc * 977 + 5));
function nthItems(pool, k, salt, start) { const n = pool.length, out = [], seen = new Set(); let j = start;
 while (out.length < Math.min(k, n)) { const i = cyclePerm(n, salt, Math.floor(j / n))[j % n]; if (!seen.has(i)) { seen.add(i); out.push(pool[i]); } j++; } return out; }
function sampleK(pool, k, salt, day) { const p = permOf(pool.length, salt), n = pool.length, s = ((day * k) % n + n) % n; return [...Array(Math.min(k, n))].map((_, i) => pool[p[(s + i) % n]]); }

/* ---------------- categories & modes ---------------- */
const CATS = [
 {id:'geo', name:'Geography', modes:['pin','shape','flag','capitals'], add:['street','higher','rare'], add2:['compass'], add3:['dash']},
 {id:'maths', name:'Maths', modes:['angle','target','sprint','fraction'], add:['chain'], add2:['scales','dots'], add3:['pop']},
 {id:'eng', name:'English', modes:['wordle','anagram','hangman','spelling','cross'], add:['connect'], add2:[], add3:['vowels','search']},
 {id:'ent', name:'Entertainment', modes:['reel','year','songs','chars','mystery'], add:['common'], add2:['emoji'], add3:['badly']},
 {id:'sport', name:'Sport', modes:['reaction','jargon','numbers','venue','mystery'], add:['common'], add2:['penalty'], add3:[]},
 {id:'hist', name:'History', modes:['timeline','year','whoami','first'], add:['rare'], add2:['match'], add3:['before']},
 {id:'sci', name:'Science', modes:['element','sort','tf','numbers','mystery'], add:['rare','body'], add2:['memory'], add3:[]}];
/* retired games: still named on old days' player cards, never dealt again */
const RETIRED = new Set(['rare', 'common', 'sprint']);
/* new games join the daily line-up from No. 334 (30 Nov 2026); earlier days keep their original line-ups */
const NEW_FROM = 333;
/* from No. 348 (14 Dec 2026): crowd games and the maths sprint retire, seven new games join */
const NEW2_FROM = 347;
/* from No. 349 (15 Dec 2026): six more games join */
const NEW3_FROM = 348;
CATS.forEach(c => { c.mid = c.modes.concat(c.add); c.v2 = c.mid.filter(m => !RETIRED.has(m)).concat(c.add2); c.all = c.v2.concat(c.add3); });
const modesOn = (c, day) => day >= NEW3_FROM ? c.all : day >= NEW2_FROM ? c.v2 : day >= NEW_FROM ? c.mid : c.modes;
const M = {}; // mode registry: key 'cat.mode' → {name, how, run(el, ctx)}

const MODE_MEMO = {};
function modeFor(ci, day) {
 const k = ci + ':' + day; if (MODE_MEMO[k]) return MODE_MEMO[k];
 const c = CATS[ci], ms = modesOn(c, day); let m = pickFrom(ms, 500 + ci, day);
 const y = day > -30 ? modeFor(ci, day - 1) : null;
 if (m === y) m = ms[(ms.indexOf(m) + 1 + (day & 1)) % ms.length];
 // from the new-games date on, two rounds of the same kind (two crowd games, two year dials…) never share a day
 if (day >= NEW_FROM) { const fam = x => x === 'rare' ? 'common' : x, taken = new Set([...Array(ci).keys()].map(j => fam(modeFor(j, day))));
  for (let k = 0; taken.has(fam(m)) && k < ms.length; k++) { m = ms[(ms.indexOf(m) + 1) % ms.length]; if (m === y) m = ms[(ms.indexOf(m) + 1) % ms.length]; } }
 return (MODE_MEMO[k] = m);
}
const lineup = day => CATS.map((c, i) => c.id + '.' + modeFor(i, day));

/* ---------------- icons ---------------- */
const IC = {
 geo:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
 maths:'<path d="M4 19h16M4 19 17 6"/><path d="M10 19a6 6 0 0 0-1.8-4.3"/>',
 eng:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 16l3-8 3 8M10 13h4"/>',
 ent:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 6l2 4M12 6l2 4M17 6l2 4"/>',
 sport:'<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10z"/>',
 hist:'<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9"/>',
 sci:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/>'};
const icon = id => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[id]}</svg>`;
const col = id => `var(--${id})`;

/* ---------------- shared bits ---------------- */
function timer(el, seconds, onEnd) {
 const bar = el.querySelector('.tbar i'), lab = el.querySelector('.tbar b'); const t0 = performance.now(); let stopped = false;
 const iv = setInterval(() => {
  if (!el.isConnected || stopped) return clearInterval(iv);
  const left = Math.max(0, seconds - (performance.now() - t0) / 1000);
  if (bar) { bar.style.width = (left / seconds * 100) + '%'; bar.classList.toggle('low', left < 8); }
  if (lab) lab.textContent = Math.ceil(left) + 's';
  if (left <= 0) { clearInterval(iv); stopped = true; onEnd(); }
 }, 100);
 return () => { stopped = true; clearInterval(iv); };
}
const tbar = s => `<div class="tbar"><i></i><b>${s}s</b></div>`;
const disableAll = el => el.querySelectorAll('button,input').forEach(x => { if (!x.classList.contains('keep')) x.disabled = true; });

/* multiple-choice sprint */
function mcq(el, ctx, {items, seconds, cols}) {
 let i = 0, right = 0, over = false; const missed = [];
 el.innerHTML = `${tbar(seconds)}<div class="qcount" id="qc"></div><div id="qv"></div><div class="qtext" id="qt"></div><div class="opts ${cols === 2 ? 'two' : ''}" id="qo"></div>`;
 const finish = () => { if (over) return; over = true; stop(); disableAll(el);
  for (let k = i; k < items.length; k++) missed.push(items[k]);
  const sc = right / items.length * 100;
  ctx.done(sc, `${right} of ${items.length} correct.` + (missed.length ? `<span class="miss">${missed.map(m => `${m.recap || esc(m.q)} → <b>${esc(m.ans)}</b>`).join('<br>')}</span>` : ''));
 };
 const show = () => {
  if (i >= items.length) return finish();
  const it = items[i];
  $('#qc').innerHTML = items.map((_, k) => `<span class="${k < i ? (items[k].ok ? 'y' : 'n') : k === i ? 'c' : ''}"></span>`).join('');
  $('#qv').innerHTML = it.vis || ''; $('#qt').innerHTML = it.qh || esc(it.q);
  $('#qo').innerHTML = it.opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('');
  $('#qo').querySelectorAll('.opt').forEach(b => b.onclick = () => {
   if (over || b.disabled) return; const o = it.opts[+b.dataset.k];
   $('#qo').querySelectorAll('.opt').forEach(x => { x.disabled = true; if (it.opts[+x.dataset.k] === it.ans) x.classList.add('ok'); });
   if (o === it.ans) { right++; it.ok = true; } else { b.classList.add('no'); missed.push(it); }
   setTimeout(() => { if (!over) { i++; show(); } }, o === it.ans ? 450 : 1100);
  });
 };
 const stop = timer(el, seconds, finish); show();
}
function opts4(ans, pool, r, n = 4) { const o = shuffle(pool.filter(x => x !== ans), r).filter((x, k, a) => a.indexOf(x) === k).slice(0, n - 1); return shuffle([ans, ...o], r); }

/* typed sprint */
function typed(el, ctx, {items, seconds, per, max, skip, label}) {
 let i = 0, right = 0, over = false; const log = [];
 el.innerHTML = `${tbar(seconds)}<div class="prompt" id="tp"></div><form class="row" id="tf" autocomplete="off"><input class="inp" id="ti" ${items.numeric ? 'inputmode="numeric"' : ''} autocapitalize="off" spellcheck="false" aria-label="${esc(label || 'Answer')}" placeholder="${esc(label || 'Answer')}" style="flex:1 1 180px"><button class="btn">Enter</button>${skip ? '<button type="button" class="btn ghost" id="tsk">Skip</button>' : ''}</form><div class="tally" id="tl"></div>`;
 const finish = () => { if (over) return; over = true; stop(); disableAll(el);
  const sc = Math.min(max || 100, right * per);
  ctx.done(sc, `${right} correct.` + (log.length ? `<span class="miss">${log.slice(0, 6).join('<br>')}</span>` : ''));
 };
 const show = () => { if (i >= items.length) return finish(); $('#tp').innerHTML = items[i].p; $('#ti').value = ''; $('#ti').focus({preventScroll: true}); $('#tl').textContent = `${right} correct`; };
 $('#tf').onsubmit = e => { e.preventDefault(); if (over) return; const v = $('#ti').value.trim(); if (!v) return;
  if (items[i].check(v)) { right++; i++; flash('ok'); show(); }
  else { flash('no'); if (items.strict) { log.push(`${items[i].recap} → <b>${esc(items[i].a)}</b>`); i++; show(); } else { $('#ti').select(); } } };
 const flash = c => { const p = $('#tp'); p.classList.remove('fok', 'fno'); void p.offsetWidth; p.classList.add(c === 'ok' ? 'fok' : 'fno'); };
 if (skip) $('#tsk').onclick = () => { if (over) return; log.push(`${items[i].recap} → <b>${esc(items[i].a)}</b>`); i++; show(); };
 const stop = timer(el, seconds, finish); show();
}

/* slider estimate */
function slider(el, ctx, {q, min, max, step, ans, tol, unit}) {
 const dec = (String(step).split('.')[1] || '').length;
 const isYear = min >= 1000 && max <= 2100 && step === 1; const fmt = v => Number(v).toLocaleString('en-GB', {minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: !isYear}) + (unit ? (/^[%°]/.test(unit) ? '' : ' ') + unit : '');
 const mid = Math.round(((min + max) / 2) / step) * step;
 el.innerHTML = `<div class="qtext big">${esc(q)}</div><div class="readout" id="sr">${fmt(mid)}</div><div class="rangebox"><input type="range" id="sv" min="${min}" max="${max}" step="${step}" value="${mid}" aria-label="Your estimate"><div class="mark" id="smk" hidden></div></div><div class="ends"><span>${fmt(min)}</span><span>${fmt(max)}</span></div><div class="row end"><button class="btn ghost" id="sm" type="button">−</button><button class="btn ghost" id="sp" type="button">+</button><button class="btn" id="lock">Lock it in</button></div>`;
 const sv = $('#sv'), upd = () => { $('#sr').textContent = fmt(sv.value); sv.style.setProperty('--p', ((sv.value - min) / (max - min) * 100) + '%'); };
 sv.oninput = upd; upd();
 $('#sm').onclick = () => { sv.value = Math.max(min, +sv.value - step); upd(); }; $('#sp').onclick = () => { sv.value = Math.min(max, +sv.value + step); upd(); };
 $('#lock').onclick = () => { disableAll(el); const v = +sv.value, err = Math.abs(v - ans);
  const mk = $('#smk'); mk.hidden = false; mk.style.left = ((ans - min) / (max - min) * 100) + '%'; mk.textContent = fmt(ans);
  ctx.done(100 * Math.max(0, 1 - err / tol), err < step / 2 ? `Exactly right: <b>${fmt(ans)}</b>.` : `You said ${fmt(v)}. The answer is <b>${fmt(ans)}</b>.`); };
}

/* put in order */
function order(el, ctx, {items, top, bottom}) {
 const sorted = items.slice().sort((a, b) => a[1] - b[1]);
 let list = shuffle(items, ctx.r); if (list.every((e, i) => e === sorted[i])) list.reverse();
 let locked = false;
 el.innerHTML = `<div class="small">${esc(top)}</div><ol class="tl"></ol><div class="small">${esc(bottom)}</div><div class="row end"><button class="btn" id="lock">Lock it in</button></div>`;
 const draw = () => { el.querySelector('.tl').innerHTML = list.map((e, i) => { const st = locked ? (e === sorted[i] ? 'ok' : 'no') : '';
   return `<li class="${st}"><span class="n">${i + 1}</span><span class="t">${esc(e[0])}</span>${locked ? `<span class="yr">${esc(e[2])}</span>` : `<button class="mv" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Move up">▲</button><button class="mv" data-i="${i}" data-d="1" ${i < list.length - 1 ? '' : 'disabled'} aria-label="Move down">▼</button>`}</li>`; }).join('');
  el.querySelectorAll('.mv').forEach(b => b.onclick = () => { const i = +b.dataset.i, j = i + +b.dataset.d; [list[i], list[j]] = [list[j], list[i]]; draw(); const nb = el.querySelector(`.mv[data-i="${j}"][data-d="${b.dataset.d}"]:not([disabled])`) || el.querySelector(`.mv[data-i="${j}"]:not([disabled])`); if (nb) nb.focus(); }); };
 draw();
 $('#lock').onclick = () => { locked = true; $('#lock').disabled = true; draw(); let ok = 0, tot = 0;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { tot++; if (list[i][1] < list[j][1]) ok++; }
  ctx.done(ok / tot * 100, ok === tot ? 'Perfect order.' : `${ok} of ${tot} pairs in the right order.`); };
}

/* themed autocomplete (replaces the browser's own datalist dropdown) */
function autocomplete(inp, ul, list) {
 let items = [], act = -1; ul.setAttribute('translate', 'no');
 const fold = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
 const disp = t => t, DM = new Map(list.map(t => [fold(disp(t)), t]));
 inp._canon = v => DM.get(fold(String(v).trim())) || null;
 const close = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); act = -1; };
 const paint = () => { ul.innerHTML = items.map((t, i) => `<li role="option" id="${ul.id}-${i}" class="${i === act ? 'on' : ''}" aria-selected="${i === act}"><span>${hl(disp(t))}</span></li>`).join(''); inp.setAttribute('aria-activedescendant', act >= 0 ? `${ul.id}-${act}` : '');
  ul.querySelectorAll('li').forEach((li, i) => li.onmousedown = e => { e.preventDefault(); pick(i); }); };
 let q = '';
 const hl = t => { const n = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), k = n.indexOf(q); return k < 0 || !q ? esc(t) : esc(t.slice(0, k)) + '<b>' + esc(t.slice(k, k + q.length)) + '</b>' + esc(t.slice(k + q.length)); };
 const update = () => { q = inp.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (q.length < 1) return close();
  const sc1 = n => { if (n.startsWith(q)) return 0; if (n.split(/[^a-z0-9]+/).some(w => w.startsWith(q))) return 1; return n.includes(q) ? 2 : 9; };
  const sc = t => Math.min(sc1(fold(disp(t))), sc1(fold(t)));
  items = list.map(t => [sc(t), t]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || disp(a[1]).localeCompare(disp(b[1]))).slice(0, 6).map(x => x[1]);
  if (!items.length) return close(); act = -1; ul.hidden = false; inp.setAttribute('aria-expanded', 'true'); paint(); };
 const pick = i => { inp.value = disp(items[i]); close(); inp.focus(); };
 inp.addEventListener('input', update);
 inp.addEventListener('blur', () => setTimeout(close, 120));
 inp.addEventListener('keydown', e => { if (ul.hidden) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); act = (act + 1) % items.length; paint(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); act = (act - 1 + items.length) % items.length; paint(); }
  else if (e.key === 'Enter' && act >= 0) { e.preventDefault(); pick(act); }
  else if (e.key === 'Escape') { close(); } });
 inp.form && inp.form.addEventListener('submit', close);
}

/* clue reveal + typed answer */
function clues(el, ctx, {vis, clues, accept, answer, list, scores, word, placeholder, onReveal}) {
 let shown = 1, over = false; const wrong = [];
 const lid = 'dl' + Math.floor(Math.random() * 1e6);
 el.innerHTML = `${vis || ''}<div class="reel" id="reel"></div><form id="ff" class="row" autocomplete="off"><div class="acwrap"><input class="inp" id="fi" role="combobox" aria-expanded="false" aria-controls="${lid}" aria-autocomplete="list" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" autocomplete="off" spellcheck="false"><ul class="ac" id="${lid}" role="listbox" hidden></ul></div><button class="btn">Guess</button><button type="button" class="btn ghost" id="skip">Next ${word}</button></form><div class="chips" id="wr"></div>`;
 const reel = () => { if (onReveal) onReveal(shown); $('#reel').innerHTML = clues.map((c, i) => `<div class="frame ${i < shown ? 'on' : ''} ${i === shown - 1 ? 'fresh' : ''}"><em>${esc(word)} ${i + 1}<small>${scores[i]} pts</small></em><span>${i < shown ? esc(c) : '— locked —'}</span></div>`).join(''); };
 reel();
 const end = (sc, msg) => { over = true; shown = clues.length; reel(); disableAll($('#ff')); ctx.done(sc, msg); };
 const advance = () => { if (shown < clues.length) { shown++; reel(); } else end(0, `It was <b>${esc(answer)}</b>.`); };
 $('#skip').onclick = () => { if (!over) advance(); };
 autocomplete($('#fi'), $('#' + lid), list);
 $('#ff').onsubmit = e => { e.preventDefault(); if (over) return; const g = $('#fi').value.trim(); if (!g) return; const gc = $('#fi')._canon && $('#fi')._canon(g);
  if (accept(norm(g)) || (gc && accept(norm(gc)))) return end(scores[shown - 1], `Yes — <b>${esc(answer)}</b>, on ${word.toLowerCase()} ${shown}.`);
  wrong.push(g); $('#wr').innerHTML = wrong.map(w => `<span class="chip">${esc(w)}</span>`).join(''); $('#fi').value = ''; advance(); };
}
const acceptor = (name, aliases = []) => { const set = new Set([name, ...aliases].map(norm)); const last = norm(name).split(' ').pop(); return g => set.has(g) || (name.split(' ').length > 1 && last.length >= 4 && g === last); };

/* ---------------- world map ---------------- */
let WORLD = null;
async function world() {
 if (!WORLD) { let tj; try { tj = await (await fetch('countries-50m.json')).json(); } catch (e) { tj = await (await fetch('countries.json')).json(); }
  WORLD = topojson.feature(tj, tj.objects.countries).features.filter(f => f.properties.name !== 'Antarctica'); }
 return WORLD;
}
const COUNTRY_NAMES = () => [...new Set(WORLD.map(f => f.properties.name))].sort();

/* zoomable, pannable world map: wheel, pinch, drag, +/- buttons; a tap (no drag) drops the pin */
async function mapPin(el, ctx, {feature, point, score, msg}) {
 el.innerHTML = `<div class="board map" id="mapb"><svg id="map"></svg><div class="zoomctl"><button type="button" id="zin" aria-label="Zoom in">+</button><button type="button" id="zout" aria-label="Zoom out">−</button><button type="button" id="zfit" aria-label="Show whole map">⤢</button><span id="zl">1×</span></div></div>
  <div class="row end"><span class="small" id="mh" style="margin-right:auto">Tap to drop a pin · drag to move · scroll or pinch to zoom</span><button class="btn" id="lock" disabled>Lock it in</button></div>`;
 try { await world(); } catch (e) { el.innerHTML = '<p>The map could not load.</p>'; return ctx.done(0, 'The map failed to load, so this round scores 0.'); }
 const svg = $('#map'), W = 960, H = 500, MAXZ = 12;
 const proj = d3.geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], {type: 'Sphere'}), path = d3.geoPath(proj);
 if (path.digits) path.digits(2);
 const tgt = feature ? WORLD.find(f => f.properties.name === feature) : null;
 let home = point ? WORLD.find(f => d3.geoContains(f, point)) : null; // the country a point target sits in
 if (point && !home) { let best = 0.008; const walkF = f => { const w = c => { if (typeof c[0] === 'number') { const d = d3.geoDistance(point, c); if (d < best) { best = d; home = f; } } else c.forEach(w); }; w(f.geometry.coordinates); }; WORLD.forEach(walkF); } // coastal or tiny: nearest country within ~50 km
 svg.innerHTML = `<defs><radialGradient id="sea" cx="50%" cy="45%"><stop offset="0" stop-color="#0d2a52"/><stop offset="1" stop-color="#06122a"/></radialGradient></defs><path d="${path({type: 'Sphere'})}" fill="url(#sea)" stroke="var(--cyan)" stroke-opacity=".5" class="ns"/><path d="${path(d3.geoGraticule10())}" fill="none" stroke="var(--cyan)" stroke-opacity=".12" class="ns"/>` +
  WORLD.map(f => `<path d="${path(f)}" class="land ns" ${f === tgt ? 'id="tgt"' : f === home ? 'id="home"' : ''}/>`).join('') + '<g id="ov"></g>';
 let vb = {x: 0, y: 0, w: W, h: H}, pinXY = null, ll = null, locked = false, result = null;
 const k = () => W / vb.w;
 const clampVB = () => { vb.w = clamp(vb.w, W / MAXZ, W); vb.h = vb.w * H / W; vb.x = clamp(vb.x, 0, W - vb.w); vb.y = clamp(vb.y, 0, H - vb.h); };
 const overlays = () => { const s = 1 / k(); let o = '';
  if (result && result.line) o += `<path d="${path({type: 'LineString', coordinates: result.line})}" fill="none" stroke="var(--pink)" stroke-width="3" stroke-dasharray="6 5" class="ns"/>`;
  if (result && result.dot) { const [x, y] = proj(result.dot); o += `<g transform="translate(${x},${y}) scale(${s})"><circle r="9" fill="var(--good)" stroke="#fff" stroke-width="2.5"/><circle r="20" class="pulse g"/></g>`; }
  if (pinXY) o += `<g transform="translate(${pinXY[0]},${pinXY[1]}) scale(${s})"><circle r="16" class="pulse"/><path d="M0 0c-6-10-12-14-12-21a12 12 0 0 1 24 0c0 7-6 11-12 21z" fill="var(--pink)" stroke="#fff" stroke-width="2"/><circle cy="-21" r="4.5" fill="#fff"/></g>`;
  $('#ov').innerHTML = o; };
 const apply = () => { clampVB(); svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); $('#zl').textContent = (Math.round(k() * 10) / 10) + '×'; overlays(); };
 const toSvg = (cx, cy) => { const b = svg.getBoundingClientRect(); return [vb.x + (cx - b.left) / b.width * vb.w, vb.y + (cy - b.top) / b.height * vb.h]; };
 const zoomAt = (px, py, f) => { const nw = clamp(vb.w / f, W / MAXZ, W); vb.x = px - (px - vb.x) * nw / vb.w; vb.y = py - (py - vb.y) * nw / vb.w; vb.w = nw; apply(); };
 const fitTo = pts => { const xy = pts.map(p => proj(p)); let x0 = Math.min(...xy.map(p => p[0])), x1 = Math.max(...xy.map(p => p[0])), y0 = Math.min(...xy.map(p => p[1])), y1 = Math.max(...xy.map(p => p[1]));
  const pad = 40, w = Math.max(x1 - x0 + pad * 2, (y1 - y0 + pad * 2) * W / H, W / 8); vb.w = Math.min(W, w); vb.h = vb.w * H / W; vb.x = (x0 + x1) / 2 - vb.w / 2; vb.y = (y0 + y1) / 2 - vb.h / 2; apply(); };
 apply();
 // pointer handling: one finger drags, two pinch, a still tap drops the pin
 const pts = new Map(); let moved = false, start = null, pinch = null;
 svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { moved = false; start = [e.clientX, e.clientY]; } if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = true; } });
 svg.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); const b = svg.getBoundingClientRect();
  if (pts.size === 1) { if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) moved = true; if (moved) { vb.x -= (e.clientX - prev[0]) * vb.w / b.width; vb.y -= (e.clientY - prev[1]) * vb.h / b.height; apply(); } }
  else if (pts.size === 2 && pinch) { const [a, c] = [...pts.values()]; const d = Math.hypot(a[0] - c[0], a[1] - c[1]); const m = toSvg((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); zoomAt(m[0], m[1], d / pinch); pinch = d; } });
 const up = e => { const was = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
  if (was && pts.size === 0 && !moved && !locked && e.type === 'pointerup') { const p = toSvg(e.clientX, e.clientY), g = proj.invert(p);
   if (g && d3.geoContains({type: 'Sphere'}, g)) { ll = g; pinXY = proj(g); overlays(); $('#lock').disabled = false; $('#mh').textContent = 'Pin dropped · tap elsewhere to move it'; } } };
 svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
 svg.addEventListener('wheel', e => { e.preventDefault(); const p = toSvg(e.clientX, e.clientY); zoomAt(p[0], p[1], e.deltaY < 0 ? 1.3 : 1 / 1.3); }, {passive: false});
 $('#zin').onclick = () => zoomAt(pinXY ? pinXY[0] : vb.x + vb.w / 2, pinXY ? pinXY[1] : vb.y + vb.h / 2, 1.8);
 $('#zout').onclick = () => zoomAt(vb.x + vb.w / 2, vb.y + vb.h / 2, 1 / 1.8);
 $('#zfit').onclick = () => { vb = {x: 0, y: 0, w: W, h: H}; apply(); };
 $('#lock').onclick = () => { locked = true; $('#lock').disabled = true; $('#mh').textContent = '';
  let km, near, inside = false;
  if (tgt) { inside = d3.geoContains(tgt, ll); near = ll; km = 0;
   if (!inside) { let best = 9; const walk = c => { if (typeof c[0] === 'number') { const d = d3.geoDistance(ll, c); if (d < best) { best = d; near = c; } } else c.forEach(walk); }; walk(tgt.geometry.coordinates); km = Math.round(best * 6371); }
   const t = $('#tgt'); t.classList.add('hit'); t.parentNode.insertBefore(t, $('#ov'));
   result = {line: km > 0 ? [ll, near] : null};
  } else { near = point; km = Math.round(d3.geoDistance(ll, point) * 6371); result = {dot: point, line: km > 0 ? [ll, point] : null};
   if (home && d3.geoContains(home, ll)) { inside = true; const h = $('#home'); h.classList.add('hit'); h.parentNode.insertBefore(h, $('#ov')); } }
  fitTo(km > 0 ? [ll, near] : [ll]);
  ctx.done(score(km, inside), msg(km, inside, home && home.properties.name)); };
}

/* flags */
function flagSVG(f) {
 const [, kind, c, w] = f, W = 60, H = 40; let s = '';
 if (kind === 'h' || kind === 'v') { const ws = w || c.map(() => 1), tot = ws.reduce((a, b) => a + b, 0); let p = 0;
  c.forEach((cl, i) => { const L = (kind === 'h' ? H : W) * ws[i] / tot; s += kind === 'h' ? `<rect x="0" y="${p}" width="${W}" height="${L + .3}" fill="${cl}"/>` : `<rect x="${p}" y="0" width="${L + .3}" height="${H}" fill="${cl}"/>`; p += L; }); }
 else if (kind === 'nordic') { const [bg, cr, inner] = c; s = `<rect width="${W}" height="${H}" fill="${bg}"/><rect x="16" y="0" width="8" height="${H}" fill="${cr}"/><rect x="0" y="16" width="${W}" height="8" fill="${cr}"/>`;
  if (inner) s += `<rect x="18" y="0" width="4" height="${H}" fill="${inner}"/><rect x="0" y="18" width="${W}" height="4" fill="${inner}"/>`; }
 else if (kind === 'disc') { const [bg, dc, x] = c; s = `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="${W * x}" cy="${H / 2}" r="${H * .3}" fill="${dc}"/>`; }
 return `<svg class="flag" viewBox="0 0 60 40" role="img" aria-label="A flag">${s}<rect width="60" height="40" fill="none" stroke="rgba(255,255,255,.3)" stroke-width=".6"/></svg>`;
}

/* ================= GEOGRAPHY ================= */
M['geo.pin'] = {name:'Pin the country', how:'Drop a pin on the world map.', run(el, ctx) {
 const name = ctx.pick(D.COUNTRIES);
 ctx.title(`Where is ${name}?`, 'Drop a pin and lock it in. Inside the border scores 100; every 25 km away costs a point.');
 mapPin(el, ctx, {feature: name, score: (km, inside) => inside ? 100 : 100 - km / 25,
  msg: (km, inside) => inside ? `Bang on — your pin landed inside ${esc(name)}.` : `${esc(name)} is highlighted. You were ${km.toLocaleString()} km from its border.`});
}};
M['geo.shape'] = {name:'Silhouette', how:'Name a country from its outline.', async run(el, ctx) {
 const [name, cont, al] = ctx.pick(D.SHAPES);
 ctx.title('Name this country', 'Just the outline to start. Each extra clue lowers the prize.');
 try { await world(); } catch (e) { return ctx.done(0, 'The map failed to load.'); }
 const f = WORLD.find(x => x.properties.name === name); let g = f.geometry;
 if (g.type === 'MultiPolygon') { const polys = g.coordinates.map(c => ({type: 'Polygon', coordinates: c})); const main = polys.reduce((a, b) => d3.geoArea(b) > d3.geoArea(a) ? b : a); const mc = d3.geoCentroid(main);
  g = {type: 'MultiPolygon', coordinates: polys.filter(p => d3.geoDistance(d3.geoCentroid(p), mc) < 0.5).map(p => p.coordinates)}; }
 const feat = {type: 'Feature', geometry: g}, c = d3.geoCentroid(feat);
 const proj = d3.geoAzimuthalEqualArea().rotate([-c[0], -c[1]]).fitExtent([[24, 24], [376, 276]], feat);
 const vis = `<div class="board shape"><svg viewBox="0 0 400 300"><defs><filter id="glow"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><path d="${d3.geoPath(proj)(feat)}" fill="rgba(56,234,255,.14)" stroke="var(--cyan)" stroke-width="2" filter="url(#glow)"/></svg></div>`;
 const display = name === 'United States of America' ? 'the United States' : name;
 clues(el, ctx, {vis, word: 'Clue', placeholder: 'Type a country…', list: COUNTRY_NAMES(), scores: [100, 70, 45, 20], answer: display,
  clues: ['Outline only — no other help.', `It's in ${cont}.`, `Its name starts with ‘${name[0]}’.`, `Its name has ${name.replace(/[^A-Za-z]/g, '').length} letters.`],
  accept: g2 => new Set([name, ...(al || [])].map(norm)).has(g2)});
}};
M['geo.flag'] = {name:'Flag flash', how:'Five flags, 45 seconds.', run(el, ctx) {
 const pick = ctx.sample(D.FLAGS, 5);
 ctx.title('Whose flag is this?', 'Five flags against the clock. 20 points each.');
 mcq(el, ctx, {seconds: 45, items: pick.map(f => { const same = D.FLAGS.filter(x => x[1] === f[1]).map(x => x[0]); const rest = D.FLAGS.map(x => x[0]);
  const o = opts4(f[0], same, ctx.r); while (o.length < 4) { const x = rest[Math.floor(ctx.r() * rest.length)]; if (!o.includes(x)) o.push(x); }
  return {q: 'Whose flag?', vis: flagSVG(f), opts: shuffle(o, ctx.r), ans: f[0], recap: 'Flag'}; })});
}};
M['geo.capitals'] = {name:'Capital sprint', how:'Five capitals, 45 seconds.', run(el, ctx) {
 const pick = ctx.sample(D.CAPITALS, 5), caps = D.CAPITALS.map(c => c[1]);
 ctx.title('Capital sprint', 'Pick the capital city. Five questions, 45 seconds, 20 points each.');
 mcq(el, ctx, {seconds: 45, items: pick.map(([c, cap]) => ({q: `Capital of ${c}?`, opts: opts4(cap, caps, ctx.r), ans: cap}))});
}};

/* ================= MATHS ================= */
M['maths.angle'] = {name:'Draw the angle', how:'Drag the arm to an exact angle.', run(el, ctx) {
 let tgt; do { tgt = 8 + Math.floor(ctx.r() * 345); } while (tgt % 90 < 6 || tgt % 90 > 84);
 ctx.title(`Draw an angle of ${tgt}°`, 'Drag the arm anticlockwise from the fixed line. No numbers while you drag. Each degree off costs 3 points.');
 el.innerHTML = `<div class="board dial"><svg id="ang" viewBox="-130 -130 260 260"></svg></div><div class="readout" id="ar" style="visibility:hidden">0°</div><div class="row end"><button class="btn" id="lock" disabled>Lock it in</button></div>`;
 const svg = $('#ang'); let a = 0, locked = false, drag = false;
 const pt = (d, r) => [r * Math.cos(d * Math.PI / 180), -r * Math.sin(d * Math.PI / 180)];
 const arc = (d, r, c, w) => { if (d <= 0) return ''; const [x, y] = pt(d, r); return `<path d="M${r} 0A${r} ${r} 0 ${d > 180 ? 1 : 0} 0 ${x.toFixed(2)} ${y.toFixed(2)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`; };
 const ticks = Array.from({length: 72}, (_, i) => { const [x1, y1] = pt(i * 5, 112), [x2, y2] = pt(i * 5, i % 18 ? (i % 2 ? 115 : 118) : 124); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--cyan)" stroke-opacity="${i % 18 ? .25 : .7}"/>`; }).join('');
 const draw = show => { const [x, y] = pt(a, 104); let s = `<circle r="122" fill="rgba(56,234,255,.04)" stroke="var(--cyan)" stroke-opacity=".35"/><circle r="70" fill="none" stroke="var(--cyan)" stroke-opacity=".12" stroke-dasharray="2 4"/>${ticks}`;
  if (show) { const [tx, ty] = pt(tgt, 104); s += arc(tgt, 46, 'var(--good)', 4) + `<line x2="${tx}" y2="${ty}" stroke="var(--good)" stroke-width="5" stroke-linecap="round"/>`; }
  s += arc(a, 30, 'var(--maths)', 6) + `<line x2="104" y2="0" stroke="#dfe9ff" stroke-width="5" stroke-linecap="round"/><line x2="${x}" y2="${y}" stroke="var(--pink)" stroke-width="6" stroke-linecap="round" class="glowline"/><circle cx="${x}" cy="${y}" r="11" fill="var(--pink)" stroke="#fff" stroke-width="2.5"/><circle r="6" fill="#dfe9ff"/>`; svg.innerHTML = s; };
 draw(false);
 const upd = e => { const b = svg.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width * 260 - 130, y = (e.clientY - b.top) / b.height * 260 - 130; if (Math.hypot(x, y) < 8) return; let d = Math.atan2(-y, x) * 180 / Math.PI; if (d < 0) d += 360; a = Math.round(d); $('#lock').disabled = false; draw(false); };
 svg.addEventListener('pointerdown', e => { if (locked) return; drag = true; svg.setPointerCapture(e.pointerId); upd(e); });
 svg.addEventListener('pointermove', e => { if (drag && !locked) upd(e); }); svg.addEventListener('pointerup', () => drag = false);
 $('#lock').onclick = () => { locked = true; $('#lock').disabled = true; draw(true); const err = Math.abs(a - tgt); const ar = $('#ar'); ar.style.visibility = 'visible'; ar.textContent = a + '°';
  ctx.done(100 - err * 3, err === 0 ? `Perfect — exactly ${tgt}°!` : `You drew <b>${a}°</b>, ${err}° off. The target is shown in green.`); };
}};
M['maths.target'] = {name:'Target number', how:'Combine six numbers to hit a tricky target.', run(el, ctx) {
 const r = ctx.r;
 // values reachable from a number set using at most `depth` operations (each op merges two numbers)
 const reach = (ns, depth) => { const out = new Set(ns); const go = (arr, d) => { if (!d) return; for (let i = 0; i < arr.length; i++) for (let j = 0; j < arr.length; j++) { if (i === j) continue; const a = arr[i], b = arr[j];
   for (const v of [a + b, a - b, a * b, b && a % b === 0 ? a / b : -1]) { if (v > 0 && Number.isInteger(v)) { out.add(v); go(arr.filter((_, k) => k !== i && k !== j).concat(v), d - 1); } } } }; go(ns, depth); return out; };
 let nums, target;
 for (let k = 0; k < 600 && !target; k++) {
  const bigs = shuffle([25, 50, 75, 100], r).slice(0, r() < .5 ? 1 : 2);
  nums = [...Array(6 - bigs.length)].map(() => 1 + Math.floor(r() * 10)).concat(bigs);
  let pool = shuffle(nums, r), v = pool[0], ops = 0, mul = false; const steps = 3 + Math.floor(r() * 3);
  for (let s = 1; s <= steps && s < pool.length; s++) { const n = pool[s], op = Math.floor(r() * 4); const c = [v + n, v - n, v * n, v % n === 0 ? v / n : -1][op]; if (c > 0 && c < 5000) { v = c; ops++; if (op >= 2) mul = true; } }
  if (ops >= 3 && mul && v >= 201 && v <= 999 && v % 25 !== 0 && !reach(nums, 2).has(v)) target = v;
 }
 if (!target) { nums = [4, 7, 9, 3, 75, 2]; target = 593; }
 ctx.title(`Make ${target}`, 'Use the six numbers with + − × ÷ to hit the target. You have 2 minutes. Each number can be used once, results become new numbers, and each one away from the target costs 5 points.');
 let tiles = nums.map((v, i) => ({v, id: i})), hist = [], sel = null, op = null, nid = 10, over = false;
 el.innerHTML = `${tbar(120)}<div class="target-num">${target}</div><div class="tiles" id="tt"></div><div class="ops" id="to">${['+', '−', '×', '÷'].map(o => `<button class="opb" data-o="${o}">${o}</button>`).join('')}</div><div class="toast" id="tm"></div><div class="steps" id="ts"></div><div class="row end"><button class="btn ghost" id="tu" type="button">Undo</button><button class="btn" id="lock">Lock in closest</button></div>`;
 const best = () => tiles.reduce((a, b) => Math.abs(b.v - target) < Math.abs(a.v - target) ? b : a);
 const draw = () => { const bt = best();
  $('#tt').innerHTML = tiles.map(t => `<button class="tile ${sel === t.id ? 'sel' : ''} ${t.id === bt.id ? 'best' : ''} ${t.id >= 10 ? 'made' : ''}" data-id="${t.id}">${t.v}</button>`).join('');
  $('#to').querySelectorAll('.opb').forEach(b => b.classList.toggle('sel', b.dataset.o === op));
  $('#ts').innerHTML = hist.map(h => `<span>${esc(h.txt)}</span>`).join('');
  $('#tt').querySelectorAll('.tile').forEach(b => b.onclick = () => tap(+b.dataset.id)); };
 const msg = t => { $('#tm').textContent = t; setTimeout(() => { if ($('#tm') && $('#tm').textContent === t) $('#tm').textContent = ''; }, 1600); };
 const tap = id => { if (over) return; if (sel === null || op === null) { sel = sel === id ? null : id; op = null; return draw(); } if (id === sel) { sel = null; op = null; return draw(); }
  const a = tiles.find(t => t.id === sel), b = tiles.find(t => t.id === id); let v;
  if (op === '+') v = a.v + b.v; if (op === '−') v = a.v - b.v; if (op === '×') v = a.v * b.v; if (op === '÷') v = b.v && a.v % b.v === 0 ? a.v / b.v : NaN;
  if (!(v > 0) || !Number.isInteger(v)) { msg(op === '÷' ? 'Must divide exactly' : 'Results must be positive'); return; }
  hist.push({tiles: tiles.slice(), txt: `${a.v} ${op} ${b.v} = ${v}`}); tiles = tiles.filter(t => t.id !== a.id && t.id !== b.id).concat({v, id: nid++}); sel = null; op = null; draw();
  if (v === target) finish(); };
 const finish = () => { if (over) return; over = true; stop(); disableAll(el); const bt = best(), d = Math.abs(bt.v - target);
  ctx.done(100 - d * 5, d === 0 ? `Nailed it: exactly ${target}.` : `Your closest was <b>${bt.v}</b>, ${d} away from ${target}.`); };
 $('#to').querySelectorAll('.opb').forEach(b => b.onclick = () => { if (over) return; if (sel === null) return msg('Pick a number first'); op = b.dataset.o; draw(); });
 $('#tu').onclick = () => { if (over) return; const h = hist.pop(); if (h) { tiles = h.tiles; sel = null; op = null; draw(); } };
 $('#lock').onclick = finish;
 const stop = timer(el, 120, finish);
 draw();
}};
M['maths.sprint'] = {name:'Mental maths sprint', how:'Retired', retired: true, run() {}};
M['maths.fraction'] = {name:'Split the bar', how:'Slice a bar at an exact fraction.', run(el, ctx) {
 const r = ctx.r; const d = 3 + Math.floor(r() * 10); let n = 1 + Math.floor(r() * (d - 1)); const g = (x, y) => y ? g(y, x % y) : x; const gg = g(n, d);
 const usePct = r() < .4; const val = usePct ? 3 + Math.floor(r() * 94) : n / d * 100; const label = usePct ? `${Math.round(val)}%` : `${n / gg}/${d / gg}`;
 ctx.title(`Fill exactly ${label} of the bar`, 'Drag the cutter along the bar. No numbers to help you. Each percentage point off costs 5 points.');
 el.innerHTML = `<div class="board fbar" id="fb"><div class="fill" id="ff"></div><div class="cut" id="fc"></div><div class="ans" id="fa" hidden></div></div><div class="readout" id="fr" style="visibility:hidden"></div><div class="row end"><button class="btn" id="lock" disabled>Lock it in</button></div>`;
 let p = 50, drag = false, locked = false; const fb = $('#fb');
 const draw = () => { $('#ff').style.width = p + '%'; $('#fc').style.left = p + '%'; };
 const upd = e => { const b = fb.getBoundingClientRect(); p = clamp((e.clientX - b.left) / b.width * 100, 0, 100); $('#lock').disabled = false; draw(); };
 fb.addEventListener('pointerdown', e => { if (locked) return; drag = true; fb.setPointerCapture(e.pointerId); upd(e); });
 fb.addEventListener('pointermove', e => { if (drag && !locked) upd(e); }); fb.addEventListener('pointerup', () => drag = false); draw();
 $('#lock').onclick = () => { locked = true; $('#lock').disabled = true; const err = Math.abs(p - val); const a = $('#fa'); a.hidden = false; a.style.left = val + '%';
  $('#fr').style.visibility = 'visible'; $('#fr').textContent = `${p.toFixed(1)}%`;
  ctx.done(100 - err * 5, `You cut at <b>${p.toFixed(1)}%</b>. ${esc(label)} is ${val.toFixed(1)}% — ${err.toFixed(1)} points off.`); };
}};

/* ================= ENGLISH ================= */
let DICT = null;
const KB = (extra) => `<div class="kb">${['qwertyuiop', 'asdfghjkl', (extra ? '+' : '') + 'zxcvbnm' + (extra ? '-' : '')].map(rw => `<div class="krow">${[...rw].map(k => k === '+' ? '<button class="key wide" data-k="Enter">Enter</button>' : k === '-' ? '<button class="key wide" data-k="Backspace" aria-label="Delete">Del</button>' : `<button class="key" data-k="${k}">${k.toUpperCase()}</button>`).join('')}</div>`).join('')}</div>`;
function keys(el, fn) { el.querySelectorAll('.key').forEach(b => b.onclick = () => fn(b.dataset.k));
 const kd = e => { if (!el.isConnected) return document.removeEventListener('keydown', kd); if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === 'Enter' || k === 'Backspace' || /^[a-z]$/.test(k)) { e.preventDefault(); fn(k); } };
 document.addEventListener('keydown', kd); }

M['eng.wordle'] = {name:'Six-guess word', how:'Crack a five-letter word.', async run(el, ctx) {
 const ans = ctx.pick(D.WORDLE);
 ctx.title('Crack the five-letter word', 'Six guesses. Green: right letter, right place. Amber: in the word elsewhere. Solve in one for 100, then 90, 75, 60, 45, 30.');
 if (!DICT) { try { DICT = new Set((await (await fetch('words.json')).json()).match(/.{5}/g)); D.WORDLE.forEach(w => DICT.add(w)); } catch (e) { DICT = null; } }
 const rows = Array(6).fill(''), marks = [], ks = {}; let cur = 0, over = false;
 el.innerHTML = `<div class="wgrid" id="wg">${rows.map((_, r) => `<div class="wrow">${[...Array(5)].map((_, c) => `<div class="wcell" id="c${r}${c}"></div>`).join('')}</div>`).join('')}</div><p class="toast" id="wt" aria-live="polite"></p>${KB(true)}`;
 const paint = () => { for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { const e = $(`#c${r}${c}`); e.textContent = rows[r][c] || ''; e.className = 'wcell' + (marks[r] ? ' ' + marks[r][c] : rows[r][c] ? ' f' : ''); if (marks[r]) e.style.animationDelay = c * 90 + 'ms'; }
  el.querySelectorAll('.key[data-k]').forEach(b => { const s = ks[b.dataset.k]; b.className = 'key' + (b.dataset.k.length > 1 ? ' wide' : '') + (s ? ' ' + s : ''); }); };
 const msg = t => { $('#wt').textContent = t; setTimeout(() => { if ($('#wt') && $('#wt').textContent === t) $('#wt').textContent = ''; }, 1600); };
 keys(el, k => { if (over) return; const w = rows[cur];
  if (k === 'Enter') { if (w.length < 5) return msg('Not enough letters');
   if (DICT && !DICT.has(w)) { const rw = $('#wg').children[cur]; rw.classList.remove('shake'); void rw.offsetWidth; rw.classList.add('shake'); return msg('Not in the word list'); }
   const m = Array(5).fill('x'), pool = [...ans]; for (let i = 0; i < 5; i++) if (w[i] === ans[i]) { m[i] = 'g'; pool[i] = null; }
   for (let i = 0; i < 5; i++) if (m[i] !== 'g') { const j = pool.indexOf(w[i]); if (j > -1) { m[i] = 'y'; pool[j] = null; } }
   marks[cur] = m; const rank = {g: 3, y: 2, x: 1}; [...w].forEach((ch, i) => { if (!ks[ch] || rank[m[i]] > rank[ks[ch]]) ks[ch] = m[i]; }); paint();
   if (w === ans) { over = true; return ctx.done([100, 90, 75, 60, 45, 30][cur], `Solved <b>${ans.toUpperCase()}</b> in ${cur + 1} ${cur ? 'guesses' : 'guess'}.`); }
   if (++cur === 6) { over = true; return ctx.done(0, `The word was <b>${ans.toUpperCase()}</b>.`); } return; }
  if (k === 'Backspace') { rows[cur] = w.slice(0, -1); return paint(); }
  if (/^[a-z]$/.test(k) && w.length < 5) { rows[cur] = w + k; paint(); $(`#c${cur}${w.length}`).classList.add('pop'); } });
 paint();
}};
M['eng.anagram'] = {name:'Anagram sprint', how:'Unscramble five words in 75 seconds.', run(el, ctx) {
 const ws = ctx.sample(D.ANAGRAMS, 5);
 const items = ws.map(w => { const ok = new Set((D.ANA_OK && D.ANA_OK[w]) || [w]); let s; let k = 0; do { s = shuffle([...w], ctx.r).join(''); } while ((ok.has(s) || s === w) && ++k < 30);
  return {p: `<div class="scram">${[...s].map(c => `<span>${c.toUpperCase()}</span>`).join('')}</div>`, a: w.toUpperCase(), recap: s.toUpperCase(), check: v => ok.has(fold(v).replace(/[^a-z]/g, ''))}; });
 ctx.title('Anagram sprint', 'Unscramble each word. Five words, 75 seconds, 20 points each. Skip if you are stuck.');
 typed(el, ctx, {items, seconds: 75, per: 20, max: 100, skip: true, label: 'Unscrambled word'});
}};
M['eng.hangman'] = {name:'Letter drop', how:'Guess the hidden word before your shields run out.', run(el, ctx) {
 const [cat, word] = ctx.pick(D.HANGMAN); const W = fold(word); const got = new Set(), miss = new Set(); let over = false;
 ctx.title(`Category: ${cat}`, 'Guess letters to reveal the word. Six shields — each wrong letter knocks one out. Fewer misses, more points.');
 el.innerHTML = `<div class="shields" id="hs"></div><div class="hword" id="hw"></div>${KB(false)}`;
 const done = () => [...W].every(c => !/[a-z]/.test(c) || got.has(c));
 const paint = () => { $('#hs').innerHTML = [...Array(6)].map((_, i) => `<i class="${i < 6 - miss.size ? 'on' : ''}"></i>`).join('');
  $('#hw').innerHTML = word.split(' ').map(part => `<span class="hw">${[...part].map(c => { const f = fold(c), sh = got.has(f) || over || !/[a-z]/.test(f); return `<b class="${sh ? 'shown' : ''} ${over && /[a-z]/.test(f) && !got.has(f) ? 'late' : ''}">${sh ? c : ''}</b>`; }).join('')}</span>`).join('');
  el.querySelectorAll('.key').forEach(b => { const k = b.dataset.k; b.className = 'key' + (got.has(k) ? ' g' : miss.has(k) ? ' x' : ''); b.disabled = over || got.has(k) || miss.has(k); }); };
 keys(el, k => { if (over || !/^[a-z]$/.test(k) || got.has(k) || miss.has(k)) return; (W.includes(k) ? got : miss).add(k);
  if (done()) { over = true; paint(); return ctx.done([100, 88, 76, 64, 52, 40][miss.size], `Solved <b>${esc(word)}</b> with ${miss.size} miss${miss.size === 1 ? '' : 'es'}.`); }
  if (miss.size >= 6) { over = true; paint(); return ctx.done(0, `Out of shields. It was <b>${esc(word)}</b>.`); } paint(); });
 paint();
}};
M['eng.spelling'] = {name:'Spell check', how:'Spot the correct spelling, fast.', run(el, ctx) {
 const ws = ctx.sample(D.SPELL, 5);
 ctx.title('Which is spelled correctly?', 'Five tricky words, 45 seconds, 20 points each.');
 mcq(el, ctx, {seconds: 45, cols: 2, items: ws.map(w => { const wr = shuffle(((D.SPELL_WRONG || {})[w] || []).slice(0, 5), ctx.r).slice(0, 3); return {q: 'Pick the correct spelling', opts: shuffle([w, ...wr], ctx.r), ans: w, recap: 'Correct spelling'}; })});
}};
M['eng.cross'] = {name:'Mini crossword', how:'A word square: every row is also a column.', run(el, ctx) {
 const P = ctx.pick(D.CROSS), n = P.g.length;
 ctx.title('Mini crossword', `A ${n}×${n} word square — each word reads the same across and down. Fill it in, then lock it in. Score = letters correct.`);
 el.innerHTML = `<div class="xw" style="--n:${n}" id="xw">${P.g.map((w, r) => [...w].map((_, c) => `<div class="xc">${c === 0 || r === 0 ? `<small>${r === 0 ? c + 1 : r + 1}</small>` : ''}<input maxlength="1" data-r="${r}" data-c="${c}" aria-label="Row ${r + 1}, column ${c + 1}" autocomplete="off" autocapitalize="characters"></div>`).join('')).join('')}</div>
 <ol class="xclues" id="xcl">${P.c.map((c, i) => `<li data-i="${i}"><b>${i + 1}</b> ${esc(c)}</li>`).join('')}</ol><div class="row end"><button class="btn ghost" id="xr" type="button">Reveal a letter (−10)</button><button class="btn" id="lock">Lock it in</button></div>`;
 const cells = [...el.querySelectorAll('.xw input')], at = (r, c) => cells[r * n + c]; let dir = 0, reveals = 0, lastFocus = cells[0];
 const hl = (r, c) => { cells.forEach(x => x.parentNode.classList.remove('hl')); for (let k = 0; k < n; k++) (dir ? at(k, c) : at(r, k)).parentNode.classList.add('hl');
  el.querySelectorAll('#xcl li').forEach(li => li.classList.toggle('on', +li.dataset.i === (dir ? c : r))); };
 cells.forEach(inp => { const r = +inp.dataset.r, c = +inp.dataset.c;
  inp.addEventListener('focus', () => { lastFocus = inp; hl(r, c); inp.select(); });
  inp.addEventListener('click', () => { if (document.activeElement === inp && lastFocus === inp) { dir ^= 1; hl(r, c); } });
  inp.addEventListener('input', () => { inp.value = inp.value.replace(/[^a-z]/gi, '').slice(-1).toUpperCase(); if (inp.value) { const nx = dir ? at(r + 1, c) : at(r, c + 1); if (nx) nx.focus(); } });
  inp.addEventListener('keydown', e => { const mv = {ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0]}[e.key];
   if (mv) { e.preventDefault(); const t = at(r + mv[0], c + mv[1]); if (t && r + mv[0] < n && c + mv[1] < n && c + mv[1] >= 0) t.focus(); }
   if (e.key === 'Backspace' && !inp.value) { const pv = dir ? at(r - 1, c) : at(r, c - 1); if (pv && c - (dir ? 0 : 1) >= 0) { e.preventDefault(); pv.value = ''; pv.focus(); } } }); });
 el.querySelectorAll('#xcl li').forEach(li => li.onclick = () => { dir = 0; at(+li.dataset.i, 0).focus(); });
 $('#xr').onclick = () => { const empty = cells.filter(x => x.value.toUpperCase() !== P.g[+x.dataset.r][+x.dataset.c]); if (!empty.length) return; const x = lastFocus && empty.includes(lastFocus) ? lastFocus : empty[0];
  x.value = P.g[+x.dataset.r][+x.dataset.c]; x.parentNode.classList.add('rev'); reveals++; };
 $('#lock').onclick = () => { let ok = 0; cells.forEach(x => { const good = x.value.toUpperCase() === P.g[+x.dataset.r][+x.dataset.c]; if (good) ok++; x.parentNode.classList.add(good ? 'ok' : 'no'); if (!good) x.value = P.g[+x.dataset.r][+x.dataset.c]; x.readOnly = true; });
  disableAll(el); ctx.done(ok / cells.length * 100 - reveals * 10, `${ok} of ${cells.length} letters right${reveals ? `, ${reveals} revealed` : ''}. Words: <b>${P.g.join(', ')}</b>.`); };
 cells[0].focus({preventScroll: true});
}};

/* ================= ENTERTAINMENT ================= */
M['ent.reel'] = {name:'Name the film', how:'A scene revealed one frame at a time.', run(el, ctx) {
 const [title, al, cl] = ctx.pick(D.FILMS);
 ctx.title('Name the film from the scene', 'The reel unlocks one frame at a time. The sooner you name it, the more you score.');
 clues(el, ctx, {clues: cl, word: 'Frame', scores: [100, 75, 50, 25], answer: title, placeholder: 'Type a film title…', list: D.FILMS.map(f => f[0]).concat(D.FILM_EXTRA).sort(), accept: g => new Set([title, ...al].map(norm)).has(g)});
}};
M['ent.year'] = {name:'Year dial', how:'Guess the year a release came out.', run(el, ctx) {
 const [label, y] = ctx.pick(D.ENT_YEARS);
 ctx.title('What year?', 'Slide to the year. Exact scores 100; each year off costs about 7 points.');
 slider(el, ctx, {q: label, min: 1930, max: 2026, step: 1, ans: y, tol: 15, unit: ''});
}};
M['ent.songs'] = {name:'Who sang it?', how:'Match five hits to the artist.', run(el, ctx) {
 const pick = ctx.sample(D.SONGS, 5), arts = [...new Set(D.SONGS.map(s => s[1]))];
 ctx.title('Who sang it?', 'Five hits, 45 seconds, 20 points each.');
 mcq(el, ctx, {seconds: 45, items: pick.map(([s, a]) => ({q: `“${s}”`, qh: `<span class="small">Who had the hit</span><br>“${esc(s)}”?`, opts: opts4(a, arts, ctx.r), ans: a}))});
}};
M['ent.chars'] = {name:'Character check', how:'Which film, show or game are they from?', run(el, ctx) {
 const pick = ctx.sample(D.CHARS, 5), works = [...new Set(D.CHARS.map(s => s[1]))];
 ctx.title('Where are they from?', 'Five characters — pick the film, TV show or game. 45 seconds, 20 points each.');
 mcq(el, ctx, {seconds: 45, items: pick.map(([c, w]) => ({q: c, qh: `${esc(c)}<br><span class="small">appears in…</span>`, opts: opts4(w, works, ctx.r), ans: w}))});
}};

/* ================= SPORT ================= */
M['sport.replay'] = {name:'Archive replay', how:'Name the famous match from a replay.', run(el, ctx) {
 const m = ctx.pick(D.REPLAYS), opts = shuffle([m, ...shuffle(D.REPLAYS.filter(x => x !== m), ctx.r).slice(0, 3)], ctx.r);
 ctx.title('Which match is this?', 'A grainy archive replay of a famous moment. Team names are hidden. First guess 100, then 60 with a clue, then 30.');
 el.innerHTML = `<div class="tv"><svg id="pitch" viewBox="-4 -4 113 76"></svg><div class="grain"></div><div class="scan"></div><div class="vig"></div><div class="cut" id="cut"></div><div class="bug" id="bug"></div><div class="rec">● REPLAY</div></div>
 <div class="row"><button class="btn ghost keep" id="rp">Replay</button><span class="small">Dark and light shirts. The attack goes left to right.</span></div><div class="opts" id="op">${opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(o.n)}</button>`).join('')}</div><div id="cl"></div>`;
 const svg = $('#pitch');
 const lines = `<rect x="-4" y="-4" width="113" height="76" fill="#3d4a3d"/>${[...Array(10)].map((_, i) => `<rect x="${i * 10.5}" y="0" width="5.25" height="68" fill="#465446"/>`).join('')}<g fill="none" stroke="#e8e8e8" stroke-width=".4"><rect width="105" height="68"/><line x1="52.5" x2="52.5" y2="68"/><circle cx="52.5" cy="34" r="9.15"/><rect y="13.85" width="16.5" height="40.3"/><rect x="88.5" y="13.85" width="16.5" height="40.3"/><rect y="24.85" width="5.5" height="18.3"/><rect x="99.5" y="24.85" width="5.5" height="18.3"/><rect x="105" y="30.34" width="2.5" height="7.32" stroke-width=".5"/><rect x="-2.5" y="30.34" width="2.5" height="7.32" stroke-width=".5"/></g>`;
 const at = (p, t) => { if (p.length === 1 || t <= p[0][0]) return [p[0][1], p[0][2]]; for (let i = 1; i < p.length; i++) if (t <= p[i][0]) { const [t0, x0, y0] = p[i - 1], [t1, x1, y1] = p[i]; const k = (t - t0) / (t1 - t0 || 1); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]; } const l = p[p.length - 1]; return [l[1], l[2]]; };
 const ca = m.aDark ? '#1c1c1c' : '#f4f4f4', cb = m.aDark ? '#f4f4f4' : '#1c1c1c'; let t0 = null; const Dm = m.dur * 1000;
 const frame = ts => { if (!svg.isConnected) return; if (t0 == null) t0 = ts; let t = (ts - t0) / Dm; if (t > 1.18) { t0 = ts; t = 0; } const tt = Math.min(t, 1);
  const pl = (arr, f, s) => arr.map(p => { const [x, y] = at(p, tt); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.6" fill="${f}" stroke="${s}" stroke-width=".45"/>`; }).join('');
  const [bx, by] = at(m.ball, tt);
  svg.innerHTML = lines + pl(m.b, cb, ca) + pl(m.a, ca, cb) + `<ellipse cx="${bx + .4}" cy="${by + .5}" rx=".9" ry=".5" fill="#000" opacity=".4"/><circle cx="${bx}" cy="${by}" r=".85" fill="#fff" stroke="#000" stroke-width=".3"/>`;
  let clk = m.clock, sc = m.start; m.ev.forEach(e => { if (tt >= e[0]) { clk = e[1]; sc = e[2]; } }); $('#bug').textContent = `${clk}   ???  ${sc}  ???`;
  $('#cut').style.opacity = m.cut && Math.abs(tt - m.cut) < .012 ? 1 : 0; requestAnimationFrame(frame); };
 requestAnimationFrame(frame); $('#rp').onclick = () => { t0 = null; };
 let tries = 0, over = false;
 $('#op').querySelectorAll('.opt').forEach(b => b.onclick = () => { if (over || b.disabled) return; const o = opts[+b.dataset.i];
  if (o === m) { over = true; b.classList.add('ok'); $('#op').querySelectorAll('.opt').forEach(x => x.disabled = true); return ctx.done([100, 60, 30][tries], `Correct — <b>${esc(m.n)}</b>. ${esc(m.clues[1])}`); }
  b.classList.add('no'); b.disabled = true; tries++;
  if (tries >= 3) { over = true; $('#op').querySelectorAll('.opt').forEach(x => { x.disabled = true; if (opts[+x.dataset.i] === m) x.classList.add('ok'); }); return ctx.done(0, `It was <b>${esc(m.n)}</b>.`); }
  $('#cl').innerHTML = m.clues.slice(0, tries).map(c => `<div class="clue"><b>Clue</b> ${esc(c)}</div>`).join(''); });
}};
/* reaction test: red → green, three tries, harsh scoring */
M['sport.reaction'] = {name:'Reaction test', how:'Hit the button the instant it turns green.', run(el, ctx) {
 ctx.title('Reaction test', 'Tap the button to start. Wait while it\'s red, then hit it the instant it turns green. Three tries. 200 ms or faster scores 100, sliding to 0 at 500 ms. Jumping the gun scores 0 for that try.');
 const tries = []; let state = 'idle', t0 = 0, tm = null, over = false;
 el.innerHTML = `<div class="rx"><button class="rxb idle" id="rxb" type="button"><span id="rxt">Tap to start</span><small id="rxs">Try 1 of 3</small></button></div><div class="rxlog" id="rxl"></div>`;
 const sc = ms => ms < 100 ? 0 : clamp((500 - ms) / 300 * 100, 0, 100);
 const btn = $('#rxb');
 const set = (st, txt, sub) => { state = st; btn.className = 'rxb ' + st; $('#rxt').textContent = txt; $('#rxs').textContent = sub || ''; };
 const log = () => { $('#rxl').innerHTML = [0, 1, 2].map(i => { const t = tries[i]; return `<div class="${t && t.ms == null ? 'bad' : ''}"><span>Try ${i + 1}</span><b>${!t ? '—' : t.ms == null ? 'Too soon' : Math.round(t.ms) + ' ms'}</b><em>${t ? Math.round(t.pts) + ' pts' : ''}</em></div>`; }).join(''); };
 const arm = () => { set('wait', 'Wait for green…', `Try ${tries.length + 1} of 3`); tm = setTimeout(() => { if (!el.isConnected) return; set('go', 'TAP!'); t0 = performance.now(); }, 1500 + Math.random() * 3000); };
 const next = () => { log();
  if (tries.length >= 3) { over = true; const avg = tries.reduce((a, t) => a + t.pts, 0) / 3, good = tries.filter(t => t.ms != null && t.ms >= 100), best = good.length ? Math.round(Math.min(...good.map(t => t.ms))) : null;
   set('done', best ? `Best ${best} ms` : 'No valid tries'); btn.disabled = true;
   return ctx.done(avg, `Your times: ${tries.map(t => t.ms == null ? 'false start' : Math.round(t.ms) + ' ms' + (t.ms < 100 ? ' (too fast to be a reaction)' : '')).join(', ')}. Score = average of your three tries.`); }
  set('idle', 'Tap for next try', `Try ${tries.length + 1} of 3`); };
 const press = e => { if (e && e.cancelable) e.preventDefault(); if (over) return;
  if (state === 'idle') arm();
  else if (state === 'wait') { clearTimeout(tm); tries.push({ms: null, pts: 0}); set('early', 'Too soon!'); state = 'pause'; setTimeout(next, 1000); }
  else if (state === 'go') { const ms = performance.now() - t0; tries.push({ms, pts: sc(ms)}); set('hit', Math.round(ms) + ' ms', Math.round(sc(ms)) + ' pts'); state = 'pause'; setTimeout(next, 1000); } };
 btn.addEventListener('pointerdown', press);
 const kd = e => { if (!el.isConnected) return document.removeEventListener('keydown', kd); if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } };
 document.addEventListener('keydown', kd);
 btn.addEventListener('click', e => e.preventDefault());
 log(); btn.focus({preventScroll: true});
}};

/* mystery person: clues sharpen from a blur, hardest first */
const mystery = (pool, kind, more) => function (el, ctx) {
 const [name, al, cl] = ctx.pick(pool);
 ctx.title(`Mystery ${kind}`, 'Each clue sharpens into view, hardest first. Name them early for more points.');
 const vis = `<div class="mys" id="mys"><div class="scan"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="44" r="24"/><path d="M14 116c4-30 22-44 46-44s42 14 46 44z"/></svg><i></i></div><div><b>Identity scan</b><span id="mysp">25%</span></div></div>`;
 clues(el, ctx, {vis, clues: cl, word: 'Clue', scores: [100, 75, 50, 25], answer: name, placeholder: 'Type a name…', list: [...new Set(pool.map(p => p[0]).concat((D.NAMES || {})[more] || []))].sort((a, b) => a.localeCompare(b)), accept: acceptor(name, al),
  onReveal: n => { const m = $('#mys'); if (m) { m.style.setProperty('--blur', Math.max(0, (4 - n) * 3) + 'px'); $('#mysp').textContent = (n * 25) + '%'; } }});
};
M['sport.mystery'] = {name:'Mystery athlete', how:'Identify a sports star from sharpening clues.', run: mystery(D.SPORT_PEOPLE, 'athlete', 'sport')};
M['ent.mystery'] = {name:'Mystery star', how:'Identify a famous entertainer from sharpening clues.', run: mystery(D.ENT_PEOPLE, 'star', 'ent')};
M['sci.mystery'] = {name:'Mystery scientist', how:'Identify a great scientist from sharpening clues.', run: mystery(D.SCI_PEOPLE, 'scientist', 'sci')};

M['sport.jargon'] = {name:'Speak the sport', how:'Name the sport from its jargon.', run(el, ctx) {
 const pick = ctx.sample(D.JARGON, 5), sports = [...new Set(D.JARGON.map(j => j[1]))];
 ctx.title('Which sport is this?', 'Three bits of jargon — name the sport. Five rounds, 45 seconds, 20 points each.');
 mcq(el, ctx, {seconds: 45, items: pick.map(([t, s]) => ({q: t, qh: `<span class="jargon">${t.split(', ').map(x => `<i>${esc(x)}</i>`).join('')}</span>`, opts: opts4(s, sports, ctx.r), ans: s}))});
}};
M['sport.numbers'] = {name:'Stat attack', how:'Estimate a sporting number.', run(el, ctx) {
 const [q, a, mn, mx, st, tol, u] = ctx.pick(D.SPORT_NUM);
 ctx.title('Stat attack', 'Slide to your best estimate. The closer you are, the more you score.');
 slider(el, ctx, {q, min: mn, max: mx, step: st, ans: a, tol, unit: u});
}};
M['sport.venue'] = {name:'Venue drop', how:'Pin a famous sporting venue on the map.', run(el, ctx) {
 const [name, sport, lat, lon] = ctx.pick(D.VENUES);
 ctx.title(`Where is ${name}?`, `${esc(sport)} venue. Drop a pin: within 100 km scores 100, then you lose a point every 25 km. Anywhere in the right country is worth at least 70.`);
 mapPin(el, ctx, {point: [lon, lat], score: (km, same) => Math.max(km <= 100 ? 100 : 100 - (km - 100) / 25, same ? 70 : 0),
  msg: (km, same, country) => km <= 100 ? `Spot on — within ${km} km.` : `You were <b>${km.toLocaleString()} km</b> away. The venue is the green dot.` + (same ? ` Right country${country ? ` (${esc(country)})` : ''}, so at least 70.` : '')});
}};

/* ================= HISTORY ================= */
const yr = y => y < 0 ? `${-y} BC` : y < 1000 ? `AD ${y}` : String(y);
M['hist.timeline'] = {name:'Timeline', how:'Put four events in order.', run(el, ctx) {
 let set; for (let k = 0; k < 300; k++) { const s = shuffle(D.EVENTS, ctx.r).slice(0, 4); const ys = s.map(e => e[1]).sort((a, b) => a - b); if (ys.every((y, i) => !i || y - ys[i - 1] >= 10)) { set = s; break; } }
 ctx.title('Put these in order', 'Oldest at the top. Use the arrows, then lock it in. Points for every pair in the right order.');
 order(el, ctx, {items: set.map(e => [e[0], e[1], yr(e[1])]), top: 'Oldest', bottom: 'Most recent'});
}};
M['hist.year'] = {name:'Year dial', how:'Pin an event to its year.', run(el, ctx) {
 const pool = D.EVENTS.filter(e => e[1] >= 1000), [label, y] = ctx.pick(pool);
 const u = .15 + ctx.r() * .7, w = 400; let mn = Math.round((y - u * w) / 10) * 10, mx = mn + w; if (mx > 2030) { mx = 2030; mn = mx - w; }
 ctx.title('What year?', 'Slide to the year it happened. Exact scores 100; you lose 2.5 points per year off.');
 slider(el, ctx, {q: label, min: mn, max: mx, step: 1, ans: y, tol: 40, unit: ''});
}};
M['hist.whoami'] = {name:'Who am I?', how:'Identify a historical figure from clues.', run(el, ctx) {
 const [name, al, cl] = ctx.pick(D.FIGURES);
 const extra = ['Henry VIII', 'Charles Dickens', 'Pablo Picasso', 'Ludwig van Beethoven', 'Socrates', 'John F. Kennedy', 'Elvis Presley', 'Stephen Hawking', 'Charles Babbage', 'Thomas Edison', 'Vincent van Gogh', 'Mother Teresa', 'Simón Bolívar', 'Catherine the Great', 'Confucius', 'Martin Luther', 'Anne Frank', 'Karl Marx', 'Sigmund Freud', 'Emmeline Pankhurst', 'Wright brothers', 'Marco Polo', 'Hatshepsut', 'Akbar the Great'];
 ctx.title('Who am I?', 'Clues unlock one at a time, hardest first. Name me early for more points.');
 clues(el, ctx, {clues: cl, word: 'Clue', scores: [100, 75, 50, 25], answer: name, placeholder: 'Type a name…', list: [...new Set(D.FIGURES.map(f => f[0]).concat(extra, (D.NAMES || {}).hist || []))].sort((a, b) => a.localeCompare(b)), accept: acceptor(name, al)});
}};
M['hist.first'] = {name:'Which came first?', how:'Five head-to-heads in 50 seconds.', run(el, ctx) {
 const s = shuffle(D.EVENTS, ctx.r), pairs = [];
 for (let i = 0; i < s.length - 1 && pairs.length < 5; i += 2) if (Math.abs(s[i][1] - s[i + 1][1]) >= 8) pairs.push([s[i], s[i + 1]]);
 ctx.title('Which came first?', 'Pick the earlier event. Five pairs, 50 seconds, 20 points each.');
 mcq(el, ctx, {seconds: 50, cols: 2, items: pairs.map(([a, b]) => { const first = a[1] < b[1] ? a : b; return {q: 'Which came first?', opts: [a[0], b[0]], ans: first[0], recap: `${esc(a[0])} (${yr(a[1])}) vs ${esc(b[0])} (${yr(b[1])})`}; })});
}};

/* ================= SCIENCE ================= */
const ELS = D.ELS.split(',').map((s, i) => { const [sym, name] = s.split(' '); return {z: i + 1, sym, name}; });
function elPos(z) { if (z === 1) return [1, 1]; if (z === 2) return [18, 1]; if (z <= 18) { const p = z <= 10 ? 2 : 3, i = z - (p === 2 ? 3 : 11); return [i < 2 ? i + 1 : i + 11, p]; }
 if (z <= 36) return [z - 18, 4]; if (z <= 54) return [z - 36, 5]; if (z <= 56) return [z - 54, 6]; if (z <= 71) return [z - 54, 9]; if (z <= 86) return [z - 68, 6]; if (z <= 88) return [z - 86, 7]; if (z <= 103) return [z - 86, 10]; return [z - 100, 7]; }
M['sci.element'] = {name:'Element hunt', how:'Find an element on the periodic table.', run(el, ctx) {
 const [name, fact] = ctx.pick(D.ELEMENT_FACTS); const tz = ELS.find(e => e.name === name); const [tc, tr] = elPos(tz.z);
 ctx.title(`Find ${name}`, `${esc(fact)} Tap it on the table: exact 100, a neighbouring square 50, two away 20.`);
 const cells = ELS.map(e => { const [c, r] = elPos(e.z); return `<button class="el" data-z="${e.z}" style="grid-column:${c};grid-row:${r}" aria-label="${esc(e.name)}"><small>${e.z}</small>${esc(e.sym)}</button>`; });
 cells.push(`<div class="el gap" style="grid-column:3;grid-row:6">57–71</div><div class="el gap" style="grid-column:3;grid-row:7">89–103</div><div style="grid-column:1/-1;grid-row:8;height:8px"></div>`);
 el.innerHTML = `<div class="pt-wrap"><div class="pt">${cells.join('')}</div></div>`;
 el.querySelectorAll('.el[data-z]').forEach(b => b.onclick = () => { const z = +b.dataset.z, [c, r] = elPos(z), d = Math.max(Math.abs(c - tc), Math.abs(r - tr));
  el.querySelectorAll('.el[data-z]').forEach(x => x.disabled = true); el.querySelector(`.el[data-z="${tz.z}"]`).classList.add('hit'); if (z !== tz.z) b.classList.add(d <= 2 ? 'near' : 'miss');
  const p = ELS[z - 1]; ctx.done(z === tz.z ? 100 : d === 1 ? 50 : d === 2 ? 20 : 0, z === tz.z ? `Spot on — ${esc(name)} is <b>${esc(tz.sym)}</b>, number ${tz.z}.` : `You tapped ${esc(p.name)} (${esc(p.sym)}). ${esc(name)} is <b>${esc(tz.sym)}</b>, number ${tz.z}.`); });
}};
M['sci.sort'] = {name:'Sort it out', how:'Rank four things by a property.', run(el, ctx) {
 const [t, top, bot, items] = ctx.pick(D.SORTS); const pick = shuffle(items, ctx.r).slice(0, 4);
 ctx.title(t, `Order them from ${top.toLowerCase()} at the top to ${bot.toLowerCase()} at the bottom.`);
 order(el, ctx, {items: pick, top, bottom: bot});
}};
M['sci.tf'] = {name:'True or false', how:'Five science claims, 40 seconds.', run(el, ctx) {
 const pick = ctx.sample(D.TF, 5);
 ctx.title('True or false?', 'Five science claims, 40 seconds, 20 points each.');
 mcq(el, ctx, {seconds: 40, cols: 2, items: pick.map(([s, v, why]) => ({q: s, opts: ['True', 'False'], ans: v ? 'True' : 'False', recap: `${esc(s)} <span class="small">${esc(why)}</span>`}))});
}};
M['sci.numbers'] = {name:'Science estimate', how:'Estimate a number from science.', run(el, ctx) {
 const [q, a, mn, mx, st, tol, u] = ctx.pick(D.SCI_NUM);
 ctx.title('Science estimate', 'Slide to your best estimate. The closer you are, the more you score.');
 slider(el, ctx, {q, min: mn, max: mx, step: st, ans: a, tol, unit: u});
}};

/* ================= retired games (names kept for old days' player cards) ================= */
for (const k of ['geo.rare', 'hist.rare', 'sci.rare']) M[k] = {name:'Rarest answer', how:'Retired', retired: true, run() {}};
for (const k of ['sport.common', 'ent.common']) M[k] = {name:'Crowd pleaser', how:'Retired', retired: true, run() {}};

/* ================= STREET VIEW (GeoGuessr-style, drawn scene) ================= */
function streetSVG(p, r, show) {
 const [, drv, cl, edge, plate, land, sign, price] = p, H0 = 150, YB = 320;
 const GROUND = {tropical: '#3f8f3a', broadleaf: '#5c9945', conifer: '#4a7a3c', olive: '#a9a46c', desert: '#dcbc80', cactus: '#d2ad70', savanna: '#c4a55a', snow: '#e8eef6', flat: '#6aaa4e', fern: '#3d7d4a'};
 const SKY = {desert: ['#7fb6e6', '#f2dcb0'], cactus: ['#6fb0ea', '#f0d9a8'], snow: ['#9fb3cc', '#e3e9f1'], savanna: ['#6aa9e0', '#f1d8a0'], tropical: ['#4aa3f0', '#cfeaff']}[land] || ['#5c9ee6', '#d6ecff'];
 const xAt = (y, side) => 320 + side * (15 + (y - H0) / (YB - H0) * 265);
 let s = `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[0]}"/><stop offset="1" stop-color="${SKY[1]}"/></linearGradient></defs><rect width="640" height="${H0 + 1}" fill="url(#sk)"/>`;
 // distant hills or mountains
 const mtn = ['snow', 'conifer', 'fern'].includes(land);
 let hp = `M0 ${H0}`; for (let x = 0; x <= 640; x += 40) hp += ` L${x} ${H0 - (mtn ? 25 + r() * 45 : 6 + r() * 14)}`; hp += ` L640 ${H0}Z`;
 s += `<path d="${hp}" fill="${mtn ? '#7c8ea8' : '#8fb27a'}" opacity=".75"/>`;
 s += `<rect y="${H0}" width="640" height="${YB - H0}" fill="${GROUND[land]}"/>`;
 // road
 s += `<path d="M${xAt(H0, -1)} ${H0}L${xAt(H0, 1)} ${H0}L${xAt(YB, 1) + 30} ${YB}L${xAt(YB, -1) - 30} ${YB}Z" fill="#3c3f45"/>`;
 const EC = edge === 'y' ? '#f2c21b' : '#f4f4f4', CC = cl === 'y' ? '#f2c21b' : '#f4f4f4';
 [-1, 1].forEach(sd => s += `<path d="M${xAt(H0, sd) - sd * 2} ${H0}L${xAt(YB, sd) - sd * 14} ${YB}" stroke="${EC}" stroke-width="5" fill="none"/>`);
 if (cl === 'y') [-1, 1].forEach(o => s += `<path d="M${320 + o * .6} ${H0}L${320 + o * 5} ${YB}" stroke="${CC}" stroke-width="3.2" fill="none"/>`);
 else for (let t = 0; t < 1; t += .16) { const y0 = H0 + (YB - H0) * t * t, y1 = H0 + (YB - H0) * Math.min(1, (t + .08) * (t + .08)); s += `<path d="M320 ${y0}L320 ${y1}" stroke="${CC}" stroke-width="${1 + t * 6}" fill="none"/>`; }
 // roadside plants, far to near
 const plant = (x, y, k) => { const g = c => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(2)})">${c}</g>`;
  switch (land) {
   case 'tropical': case 'desert': return g(`<path d="M0 0C2-20 -2-40 3-62" stroke="#7a5a35" stroke-width="5" fill="none"/>${[-60, -25, 15, 50, 160, 200].map(a => `<path d="M3-62q${18 * Math.cos(a * Math.PI / 180)} ${-10 + 14 * Math.sin(a * Math.PI / 180)} ${34 * Math.cos(a * Math.PI / 180)} ${22}" stroke="#2f7d32" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}`);
   case 'conifer': case 'snow': return g(`<rect x="-3" y="-12" width="6" height="12" fill="#5a3d24"/><path d="M0-70L-16-30H-8L-20 0H20L8-30H16Z" fill="${land === 'snow' ? '#2f5a40' : '#24563a'}"/>${land === 'snow' ? '<path d="M0-70L-8-50H8Z" fill="#fff"/>' : ''}`);
   case 'olive': return g(`<path d="M0 0V-22" stroke="#6b5a40" stroke-width="5"/><ellipse cy="-34" rx="22" ry="15" fill="#7d8f5a"/>`);
   case 'cactus': return g(`<path d="M0 0V-48M0-28h-10v-12M0-34h9v-14" stroke="#4f8a3c" stroke-width="7" fill="none" stroke-linecap="round"/>`);
   case 'savanna': return g(`<path d="M0 0V-34M0-26l-10-10M0-28l9-8" stroke="#5e4a30" stroke-width="4" fill="none"/><ellipse cy="-42" rx="34" ry="8" fill="#4f7a2e"/>`);
   case 'flat': return g(`<path d="M0 0V-14" stroke="#5a4430" stroke-width="4"/><ellipse cy="-44" rx="8" ry="32" fill="#3f7a35"/>`);
   case 'fern': return g(`<path d="M0 0V-46" stroke="#4b3a28" stroke-width="5"/>${[-70, -40, -10, 20, 200, 230].map(a => `<path d="M0-46l${26 * Math.cos(a * Math.PI / 180)} ${14 * Math.sin(a * Math.PI / 180) + 8}" stroke="#2e6b3a" stroke-width="6" stroke-linecap="round"/>`).join('')}`);
   default: return g(`<path d="M0 0V-24" stroke="#5a3d24" stroke-width="5"/><circle cy="-40" r="20" fill="#3f8a3a"/><circle cx="-10" cy="-30" r="13" fill="#4a9a40"/>`); } };
 [.15, .35, .62, .95].forEach((t, i) => { const y = H0 + (YB - H0) * t, k = .35 + t * 1.1; s += plant(xAt(y, -1) - 30 - t * 60 - r() * 20, y, k) + plant(xAt(y, 1) + 30 + t * 60 + r() * 20, y + 4, k * (i % 2 ? .9 : 1.05)); });
 if (land === 'flat') s += `<g transform="translate(560,${H0 - 2}) scale(.8)"><path d="M-6 0L-3-40H3L6 0Z" fill="#eee"/><g stroke="#ddd" stroke-width="3"><path d="M0-40l22-16M0-40l-22 16M0-40l16 22M0-40l-16-22"/></g></g>`;
 // pole
 const px = drv === 'L' ? xAt(240, -1) - 40 : xAt(240, 1) + 40;
 s += `<path d="M${px} 240V140" stroke="#6d6a66" stroke-width="5"/><path d="M${px - 26} 146H${px + 26}" stroke="#6d6a66" stroke-width="3"/>`;
 // cars: one ahead in our lane (rear view, plate shows) and one oncoming in the far lane
 const side = drv === 'R' ? 1 : -1, cy = 262, cx = 320 + side * (xAt(cy, 1) - 320) * .5, CW = 86, CH = 50;
 const CC2 = ['#c62f3a', '#2d5fa8', '#e8e8e8', '#1f1f24', '#8a8f98', '#2f7a55'][Math.floor(r() * 6)];
 const oy = 186, ox = 320 - side * (xAt(oy, 1) - 320) * .5;
 s += `<g transform="translate(${ox},${oy}) scale(.38)"><rect x="-43" y="-46" width="86" height="46" rx="10" fill="#8a8f98"/><rect x="-32" y="-40" width="64" height="16" rx="4" fill="#2a3340"/><circle cx="-30" cy="-12" r="6" fill="#fff7c2"/><circle cx="30" cy="-12" r="6" fill="#fff7c2"/><rect x="-46" y="-4" width="92" height="7" rx="3" fill="#1b1b1b"/></g>`;
 const PL = {eu: ['#fff', '#1d47b8', 'band'], nl: ['#f6c900', '#1d47b8', 'band'], uk: ['#f6c900', '', ''], us: ['#f4f6fa', '', 'us'], merc: ['#fff', '#1d47b8', 'top'], jp: ['#fff', '', 'jp'], kr: ['#fff', '', ''], ru: ['#fff', '', 'ru'], th: ['#fff', '', ''], white: ['#fff', '', ''], black: ['#151515', '', 'inv'], yellow: ['#f6c900', '', '']}[plate];
 const pw = plate === 'jp' ? 22 : plate === 'us' ? 26 : 40, ph = plate === 'jp' ? 12 : plate === 'us' ? 13 : 9;
 let pl = `<rect x="${-pw / 2}" y="-15" width="${pw}" height="${ph}" rx="1.5" fill="${PL[0]}" stroke="#222" stroke-width=".6"/>`;
 if (PL[2] === 'band') pl += `<rect x="${-pw / 2}" y="-15" width="5" height="${ph}" fill="${PL[1]}"/>`;
 if (PL[2] === 'top') pl += `<rect x="${-pw / 2}" y="-15" width="${pw}" height="2.6" fill="${PL[1]}"/>`;
 if (PL[2] === 'ru') pl += `<rect x="${pw / 2 - 9}" y="-15" width="9" height="${ph}" fill="none" stroke="#222" stroke-width=".5"/><rect x="${pw / 2 - 6}" y="-9" width="4" height="1" fill="#fff" stroke="#999" stroke-width=".2"/><rect x="${pw / 2 - 6}" y="-8" width="4" height="1" fill="#1d47b8"/><rect x="${pw / 2 - 6}" y="-7" width="4" height="1" fill="#d22"/>`;
 const txt = PL[2] === 'jp' ? '<tspan font-size="3.6">12-34</tspan>' : PL[2] === 'us' ? 'ABC 1234' : 'AB 123 CD';
 pl += `<text x="${PL[2] === 'band' ? 2.5 : 0}" y="${-15 + ph * .72}" text-anchor="middle" font-size="${plate === 'us' ? 5 : 5.6}" font-family="Arial,sans-serif" font-weight="700" fill="${PL[2] === 'inv' ? '#fff' : PL[2] === 'jp' ? '#1d6b3a' : PL[2] === 'us' ? '#1c3b8a' : '#111'}">${txt}</text>`;
 s += `<g transform="translate(${cx.toFixed(1)},${cy})"><ellipse cy="3" rx="50" ry="6" fill="#000" opacity=".25"/><rect x="${-CW / 2}" y="${-CH}" width="${CW}" height="${CH}" rx="11" fill="${CC2}"/><rect x="-32" y="-45" width="64" height="18" rx="5" fill="#26303c"/><rect x="${-CW / 2 + 4}" y="-24" width="13" height="7" rx="2" fill="#e0262f"/><rect x="${CW / 2 - 17}" y="-24" width="13" height="7" rx="2" fill="#e0262f"/>${pl}<rect x="${-CW / 2 - 2}" y="-3" width="${CW + 4}" height="6" rx="3" fill="#1b1b1b"/></g>`;
 // street sign on the pole
 if (show > 0) { const w = Math.max(70, [...sign].length * 7.6 + 20); s += `<g transform="translate(${px},126)"><rect x="${-w / 2}" y="-13" width="${w}" height="24" rx="3" fill="#1f5c3a" stroke="#fff" stroke-width="1.5"/><text y="4" text-anchor="middle" font-size="12.5" font-family="Arial,'Noto Sans',sans-serif" font-weight="700" fill="#fff">${esc(sign)}</text></g>`; }
 else s += `<g transform="translate(${px},126)"><rect x="-38" y="-13" width="76" height="24" rx="3" fill="#2a3a4a" stroke="#8aa" stroke-width="1" stroke-dasharray="3 2"/><text y="4" text-anchor="middle" font-size="11" font-family="Arial,sans-serif" fill="#cfe">? sign</text></g>`;
 // shop on the far side of the road
 const sx = drv === 'L' ? 540 : 30;
 s += `<g transform="translate(${sx},${H0 - 6})"><rect width="76" height="70" fill="#e9e1d2" stroke="#b9ae98"/><rect x="6" y="28" width="30" height="34" fill="#7fa6c4"/><rect x="44" y="30" width="24" height="40" fill="#6b4a33"/><path d="M-2 22h80l-6 8H4z" fill="#c8393b"/>`;
 s += show > 1 ? `<rect x="4" y="2" width="68" height="18" rx="2" fill="#fff" stroke="#c8393b"/><text x="38" y="15.5" text-anchor="middle" font-size="12" font-family="Arial,'Noto Sans',sans-serif" font-weight="700" fill="#c8393b">${esc(price)}</text></g>` : `<rect x="4" y="2" width="68" height="18" rx="2" fill="#2a3a4a" stroke="#8aa" stroke-dasharray="3 2"/><text x="38" y="15" text-anchor="middle" font-size="10.5" font-family="Arial,sans-serif" fill="#cfe">? price</text></g>`;
 return `<svg viewBox="0 0 640 320" role="img" aria-label="A drawn street scene">${s}</svg>`;
}
function streetRound(el, ctx) {
 const p = ctx.pick(D.STREET), name = p[0], seed = ctx.r() * 1e9 | 0, display = name === 'United States of America' ? 'the United States' : name;
 ctx.title('Where in the world is this street?', 'Study the scene: which side cars drive on, road-line colours, number plates and plants. Peek at the street sign (max 85 pts) or the shop price (max 70) if you need more help. Pin inside the right country for the max; every 20 km away costs a point.');
 let show = 0, cap = 100;
 el.innerHTML = `<div class="board street" id="svb"></div><div class="row"><button class="btn ghost" id="sv1" type="button">Street sign · max 85</button><button class="btn ghost" id="sv2" type="button">Shop price · max 70</button></div><div id="mp"></div>`;
 const draw = () => { $('#svb').innerHTML = streetSVG(p, rng(seed), show); $('#sv1').disabled = show > 0; $('#sv2').disabled = show > 1; };
 $('#sv1').onclick = () => { show = Math.max(show, 1); cap = Math.min(cap, 85); draw(); };
 $('#sv2').onclick = () => { show = 2; cap = 70; draw(); };
 draw();
 mapPin($('#mp'), {...ctx, done: (sc, m) => { show = 2; draw(); $('#sv1').disabled = $('#sv2').disabled = true; ctx.done(sc * cap / 100, m + (cap < 100 ? ` You used clues, so the max was ${cap}.` : '')); }},
  {feature: name, score: (km, inside) => inside ? 100 : 100 - km / 20,
   msg: (km, inside) => inside ? `Nailed it — this street is in <b>${esc(display)}</b>.` : `This street is in <b>${esc(display)}</b> (highlighted). You were ${km.toLocaleString()} km from its border.`});
}


/* ================= LANDMARK DROP: real photo from Wikimedia Commons ================= */
const inertText = h => { try { return (new DOMParser().parseFromString(String(h || ''), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) { return ''; } };
async function landmarkPhoto(title) {
 const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
 try {
  let a = null; try { a = await (await fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=pageimages&piprop=name&pilicense=free&titles=${encodeURIComponent(title)}`, {signal: ctl.signal})).json(); } catch (e) { if (ctl.signal.aborted) throw e; }
  let file = a && a.query && a.query.pages && a.query.pages[0] && a.query.pages[0].pageimage;
  if (!file) { // second route: the page summary service
   const sm = await (await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {signal: ctl.signal})).json();
   const src = (sm && sm.originalimage && sm.originalimage.source) || ''; file = decodeURIComponent(src.split('/').pop() || ''); }
  if (!file || /\.svg$/i.test(file)) throw new Error('no photo');
  // photo details: ask Wikipedia (which also serves Commons files), then Commons itself
  const info = async host => { try { const b = await (await fetch(`https://${host}/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&titles=${encodeURIComponent('File:' + file)}`, {signal: ctl.signal})).json();
   const pg = b && b.query && b.query.pages && b.query.pages[0]; return {ii: pg && pg.imageinfo && pg.imageinfo[0], pg}; } catch (e) { if (ctl.signal.aborted) throw e; return {}; } };
  let r1 = await info('en.wikipedia.org'), ii = r1.ii;
  if (!ii || !(ii.thumburl || ii.url)) { const r2 = await info('commons.wikimedia.org'); if (r2.ii) ii = r2.ii; else r1 = r2.pg ? r2 : r1; }
  // candidate image addresses: the API's sized copy, sized copies built from the original, then the original
  const isUp = u => /^https:\/\/upload\.wikimedia\.org\//.test(u || '');
  let orig = ii && ii.url || '';
  if (!isUp(orig)) orig = '';
  const thumbs = [];
  if (ii && isUp(ii.thumburl)) thumbs.push(ii.thumburl);
  if (isUp(orig) && /\/commons\/[0-9a-f]\/[0-9a-f]{2}\//.test(orig)) { const m = orig.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f]\/[0-9a-f]{2})\/(.+)$/);
   if (m) [1280, 960].forEach(w => thumbs.push(`${m[1]}/thumb/${m[2]}/${m[3]}/${w}px-${m[3]}`)); }
  if (isUp(orig)) thumbs.push(orig);
  if (!thumbs.length) throw new Error('no image info: ' + (r1.pg ? Object.keys(r1.pg).join(',') : 'no page') + (ii ? ' / ' + Object.keys(ii).join(',') : ''));
  const md = (ii && ii.extmetadata) || {}, v = k => md[k] && md[k].value;
  let src = '';
  for (const u of [...new Set(thumbs)]) { try { await new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = no; im.src = u; ctl.signal.addEventListener('abort', no); }); src = u; break; } catch (e) { if (ctl.signal.aborted) throw new Error('timed out'); } }
  if (!src) throw new Error('image blocked');
  const licUrl = /^https?:\/\//.test(v('LicenseUrl') || '') ? v('LicenseUrl') : '';
  return {src, page: /^https:\/\/(commons|en)\.wikipedia\.org\/|^https:\/\/commons\.wikimedia\.org\//.test(ii.descriptionurl || '') ? ii.descriptionurl : '', artist: inertText(v('Artist')).slice(0, 80) || 'Unknown photographer', lic: inertText(v('LicenseShortName')).slice(0, 40) || 'Free licence', licUrl};
 } finally { clearTimeout(to); }
}
M['geo.street'] = {name:'Landmark drop', how:'Spot a famous landmark from a photo, then pin it on the map.', async run(el, ctx) {
 const first = ctx.pick(D.LANDMARKS), cands = [first, ...shuffle(D.LANDMARKS.filter(x => x !== first), ctx.r).slice(0, 2)];
 ctx.title('Where is this landmark?', 'Pin it on the map. Within 50 km scores 100, then you lose a point for every 30 km further. Stuck? Reveal the continent, but your max drops to 80.');
 el.innerHTML = '<div class="board photo"><p class="small" style="padding:40px;text-align:center">Loading the photo…</p></div>';
 let lm = null, ph = null;
 let why = '';
 for (const c of cands) { try { ph = await landmarkPhoto(c[0]); lm = c; break; } catch (e) { why = String(e && e.message || e); console.warn('Landmark photo failed for', c[0], e); } if (!el.isConnected) return; }
 if (!el.isConnected) return;
 if (!lm) { streetRound(el, ctx); el.insertAdjacentHTML('afterbegin', `<p class="small" style="color:var(--mid)">The landmark photos couldn't load on this connection, so here's a street scene instead.${why ? ` <span style="opacity:.6">(${esc(why.slice(0, 140))})</span>` : ''}</p>`); return; }
 const [, nm, lat, lon, rad, cont] = lm, R = Math.max(50, rad); let cap = 100;
 el.innerHTML = `<figure class="board photo"><img src="${esc(ph.src)}" alt="A famous landmark. Where is it?"></figure>
  <p class="credit" id="lmc">Photo: ${esc(ph.artist)} · ${ph.licUrl ? `<a href="${esc(ph.licUrl)}" target="_blank" rel="noopener">${esc(ph.lic)}</a>` : esc(ph.lic)} · Wikimedia Commons</p>
  <div class="row"><button class="btn ghost" id="lmh" type="button">Show continent · max 80</button><span class="small" id="lmt"></span></div><div id="mp"></div>`;
 $('#lmh').onclick = () => { cap = 80; $('#lmh').disabled = true; $('#lmt').innerHTML = `It's in <b>${esc(cont)}</b>.`; };
 mapPin($('#mp'), {...ctx, done: (sc, m) => { $('#lmh').disabled = true; if (ph.page) $('#lmc').insertAdjacentHTML('beforeend', ` · <a href="${esc(ph.page)}" target="_blank" rel="noopener">Photo source</a>`);
   ctx.done(sc * cap / 100, m + (cap < 100 ? ' You revealed the continent, so the max was 80.' : '')); }},
  {point: [lon, lat], score: km => km <= R ? 100 : 100 - (km - R) / 30,
   msg: km => km <= R ? `Spot on: that's <b>${esc(nm)}</b>.` : `That's <b>${esc(nm)}</b> (the green dot). You were ${km.toLocaleString()} km away.`});
}};

/* ================= HIGHER OR LOWER (country areas) ================= */
M['geo.higher'] = {name:'Bigger or smaller', how:'Is the next country bigger or smaller? Keep the streak going.', run(el, ctx) {
 const pool = shuffle(D.AREAS, ctx.r), chain = [pool[0]];
 for (const c of pool.slice(1)) { const l = chain[chain.length - 1]; if (chain.length > 11) break; const ra = Math.max(c[1], l[1]) / Math.min(c[1], l[1]); if (ra >= 1.2 && !chain.includes(c)) chain.push(c); }
 ctx.title('Bigger or smaller?', 'Is the new country bigger or smaller by land area than the one before? One wrong answer ends the run. 10 points per correct call, up to 100, in 60 seconds.');
 const fmt = n => n.toLocaleString('en-GB') + ' km²'; let i = 0, streak = 0, over = false;
 el.innerHTML = `${tbar(60)}<div class="hl" id="hlw"></div><div class="opts two" id="hlb"><button class="opt" data-v="1">▲ Bigger</button><button class="opt" data-v="-1">▼ Smaller</button></div><p class="tally" id="hlt"></p>`;
 const paint = rev => { const a = chain[i], b = chain[i + 1];
  $('#hlw').innerHTML = `<div class="hlc"><span>${esc(a[0])}</span><b>${fmt(a[1])}</b></div><div class="hlvs">vs</div><div class="hlc q ${rev || ''}"><span>${esc(b[0])}</span><b>${rev ? fmt(b[1]) : '?'}</b></div>`;
  $('#hlt').textContent = `Streak: ${streak}`; };
 const end = why => { if (over) return; over = true; stop(); disableAll(el); ctx.done(streak * 10, `${streak} in a row. ${why}`); };
 el.querySelectorAll('#hlb .opt').forEach(btn => btn.onclick = () => { if (over || btn.disabled) return; const a = chain[i], b = chain[i + 1], ok = (b[1] > a[1]) === (btn.dataset.v === '1');
  disableAll($('#hlb')); paint(ok ? 'ok' : 'no');
  if (!ok) return setTimeout(() => end(`${esc(b[0])} is ${b[1] > a[1] ? 'bigger' : 'smaller'} than ${esc(a[0])}.`), 700);
  streak++; $('#hlt').textContent = `Streak: ${streak}`;
  setTimeout(() => { if (over) return; i++; if (streak >= 10 || i >= chain.length - 1) return end('Perfect run!'); el.querySelectorAll('#hlb .opt').forEach(x => x.disabled = false); paint(); }, 750); });
 const stop = timer(el, 60, () => end('Out of time.')); paint();
}};

/* ================= MATHS: chain reaction (running total in your head) ================= */
M['maths.chain'] = {name:'Chain reaction', how:'Keep a running total in your head as steps flash past.', run(el, ctx) {
 const r = ctx.r, make = len => { let v = 2 + Math.floor(r() * 11); const steps = [String(v)];
  while (steps.length <= len) { const o = Math.floor(r() * 4); let st = null;
   if (o === 0) { const a = 2 + Math.floor(r() * 18); st = `+ ${a}`; v += a; }
   else if (o === 1 && v > 6) { const a = 2 + Math.floor(r() * Math.min(18, v - 2)); st = `− ${a}`; v -= a; }
   else if (o === 2 && v <= 40) { const k = 2 + Math.floor(r() * 4); st = `× ${k}`; v *= k; }
   else if (o === 3) { const ds = [2, 3, 4, 5].filter(k => v % k === 0 && v / k >= 2); if (ds.length) { const k = ds[Math.floor(r() * ds.length)]; st = `÷ ${k}`; v /= k; } }
   if (st) steps.push(st); }
  return {steps, ans: v}; };
 const chains = [make(4), make(5), make(6)], speed = [1400, 1250, 1100], got = [];
 ctx.title('Chain reaction', 'Steps flash up one at a time. Keep the running total in your head, then type the final answer. Three chains, each longer and faster. Exact is 100; each 1 off costs 25.');
 let ci = 0;
 const run = () => { const c = chains[ci];
  el.innerHTML = `<div class="qcount">${chains.map((_, k) => `<span class="${k < ci ? (got[k] === 100 ? 'y' : 'n') : k === ci ? 'c' : ''}"></span>`).join('')}</div><div class="prompt chainbox" id="chb"><button class="btn" id="chgo">Start chain ${ci + 1} · ${c.steps.length - 1} steps</button></div><div id="chf"></div>`;
  $('#chgo').onclick = () => { let k = 0; const box = $('#chb');
   const tick = () => { if (!el.isConnected) return; if (k < c.steps.length) { box.innerHTML = `<div class="sum chstep">${esc(c.steps[k])}</div><span class="small">step ${k + 1} of ${c.steps.length}</span>`; k++; setTimeout(tick, speed[ci]); return; }
    box.innerHTML = '<div class="sum">= ?</div>';
    $('#chf').innerHTML = `<form class="row" id="chform" autocomplete="off"><input class="inp" id="chi" inputmode="numeric" placeholder="Final total" aria-label="Final total" style="flex:1 1 160px"><button class="btn">Lock it in</button></form>`;
    $('#chi').focus();
    $('#chform').onsubmit = e => { e.preventDefault(); const v = +$('#chi').value.replace(/[^\d-]/g, ''); if ($('#chi').value.trim() === '') return; const d = Math.abs(v - c.ans), sc = Math.max(0, 100 - d * 25); got[ci] = sc; disableAll($('#chform'));
     box.innerHTML = `<div class="small">${esc(c.steps.join(' '))}</div><div class="sum">= ${c.ans}</div>`;
     $('#chf').insertAdjacentHTML('beforeend', `<p class="small">${d ? `You said ${v} — ${d} off, ${sc} pts.` : 'Exactly right — 100 pts.'}</p><div class="row end"><button class="btn" id="chn">${ci < 2 ? 'Next chain' : 'Finish'}</button></div>`);
     $('#chn').onclick = () => { ci++; if (ci < 3) return run(); ctx.done(got.reduce((a, b) => a + b, 0) / 3, `Chains: ${got.join(', ')}. Score = the average.`); }; $('#chn').focus(); }; };
   tick(); };
 };
 run();
}};

/* ================= ENGLISH: connections grid ================= */
M['eng.connect'] = {name:'Connections', how:'Sort 16 words into four hidden groups of four.', run(el, ctx) {
 const P = ctx.pick(D.CONNECT), all = shuffle(P.flatMap((g, gi) => g.slice(1).map(w => ({w, gi}))), ctx.r);
 ctx.title('Connections', 'Find four groups of four words that share something. Watch out for red herrings. 25 points a group, minus 5 for each wrong guess. Four wrong guesses and it\'s over.');
 let left = all.slice(), sel = new Set(), solved = [], mistakes = 0, over = false;
 const CL = ['var(--eng)', 'var(--sci)', 'var(--cyan)', 'var(--hist)'];
 el.innerHTML = `<div id="cxs"></div><div class="cxg" id="cxg"></div><p class="toast" id="cxt" aria-live="polite"></p><div class="row"><span class="small" id="cxm" style="margin-right:auto"></span><button class="btn ghost" id="cxsh" type="button">Shuffle</button><button class="btn ghost" id="cxc" type="button">Clear</button><button class="btn" id="cxgo" disabled>Submit</button></div>`;
 const paint = () => { $('#cxs').innerHTML = solved.map(gi => `<div class="cxsol" style="--c:${CL[solved.indexOf(gi)]}"><b>${esc(P[gi][0])}</b><span>${P[gi].slice(1).map(esc).join(', ')}</span></div>`).join('');
  $('#cxg').innerHTML = left.map((t, k) => `<button class="cxt ${sel.has(t) ? 'on' : ''}${Math.max(...t.w.split(' ').map(x => x.length)) > 8 ? ' xl' : Math.max(...t.w.split(' ').map(x => x.length)) > 6 ? ' l' : ''}" data-k="${k}" ${over ? 'disabled' : ''}>${esc(t.w)}</button>`).join('');
  $('#cxm').innerHTML = `Mistakes left: ${'●'.repeat(4 - mistakes)}${'○'.repeat(mistakes)}`; $('#cxgo').disabled = over || sel.size !== 4;
  el.querySelectorAll('.cxt').forEach(b => b.onclick = () => { const t = left[+b.dataset.k]; if (sel.has(t)) sel.delete(t); else if (sel.size < 4) sel.add(t); paint(); }); };
 const msg = t => { $('#cxt').textContent = t; setTimeout(() => { if ($('#cxt') && $('#cxt').textContent === t) $('#cxt').textContent = ''; }, 1800); };
 const finish = () => { over = true; const found = solved.length; [0, 1, 2, 3].forEach(gi => { if (!solved.includes(gi)) solved.push(gi); }); left = []; sel.clear(); paint(); disableAll(el);
  ctx.done(found * 25 - mistakes * 5, `${found} of 4 groups, ${mistakes} wrong guess${mistakes === 1 ? '' : 'es'}.`); };
 $('#cxsh').onclick = () => { left = shuffle(left, Math.random); paint(); };
 $('#cxc').onclick = () => { sel.clear(); paint(); };
 $('#cxgo').onclick = () => { if (over || sel.size !== 4) return; const s = [...sel], gi = s[0].gi;
  if (s.every(t => t.gi === gi)) { solved.push(gi); left = left.filter(t => !sel.has(t)); sel.clear(); if (solved.length === 4) return finish(); paint(); return; }
  mistakes++; const cnt = Math.max(...[0, 1, 2, 3].map(g => s.filter(t => t.gi === g).length));
  msg(cnt === 3 ? 'One away…' : 'Not a group.'); const g = $('#cxg'); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake');
  if (mistakes >= 4) return setTimeout(finish, 600); paint(); };
 paint();
}};


/* ================= SCIENCE: body map ================= */
const BODY_SVG = (() => {
 const L = [[100, 62, 100, 86, 22], [62, 98, 48, 170, 20], [48, 170, 36, 240, 16], [82, 238, 80, 330, 30], [80, 330, 82, 410, 20]];
 const all = L.concat(L.filter(l => l[0] !== 100).map(([a, b, c, d, w]) => [200 - a, b, 200 - c, d, w]));
 const shapes = (extra, cls) => `<g class="${cls}"><ellipse cx="100" cy="38" rx="${22 + extra}" ry="${28 + extra}"/>` +
  `<path d="M62 92Q100 84 138 92L142 150Q136 200 134 215L140 245Q100 262 60 245L66 215Q64 200 58 150Z" stroke-width="${extra * 2}"/>` +
  all.map(([a, b, c, d, w]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke-width="${w + extra * 2}"/>`).join('') +
  [[33, 255], [167, 255]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="${9 + extra}" ry="${15 + extra}"/>`).join('') +
  [[78, 424], [122, 424]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="${14 + extra}" ry="${8 + extra}"/>`).join('') + '</g>';
 return shapes(1.6, 'bo1') + shapes(0, 'bo2') + '<path d="M100 92V250" class="bmid"/>';
})();
M['sci.body'] = {name:'Body map', how:'Pinpoint obscure body parts on a human outline.', run(el, ctx) {
 const parts = ctx.sample(D.BODY, 3), got = []; let pi = 0;
 ctx.title('Body map', 'Tap where each body part is. They\'re facing you, so their left is on your right, and you can see through the body. Three parts; your score is the average.');
 const step = () => {
  const [q, pts, fact] = parts[pi]; let pin = null, locked = false;
  el.innerHTML = `<div class="qcount">${parts.map((_, k) => `<span class="${k < pi ? (got[k] >= 50 ? 'y' : 'n') : k === pi ? 'c' : ''}"></span>`).join('')}</div>
   <div class="qtext big">${esc(q)}</div><div class="board bodyb"><svg id="bd" viewBox="0 0 200 440" role="img" aria-label="Outline of a human body, front view">${BODY_SVG}<g id="bov"></g></svg></div>
   <div class="row end"><span class="small" style="margin-right:auto">Their left ↔ your right</span><button class="btn" id="lock" disabled>Lock it in</button></div><div id="bv"></div>`;
  const svg = $('#bd');
  const draw = (show, near) => { let o = '';
   if (show) { pts.forEach(p => o += `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="var(--good)" stroke="#fff" stroke-width="1.2"/><circle cx="${p[0]}" cy="${p[1]}" r="12" class="pulse g"/>`); if (pin && near) o = `<line x1="${pin[0]}" y1="${pin[1]}" x2="${near[0]}" y2="${near[1]}" stroke="var(--pink)" stroke-width="1.6" stroke-dasharray="4 3"/>` + o; }
   if (pin) o += `<g transform="translate(${pin[0]},${pin[1]})"><circle r="9" fill="none" stroke="var(--pink)" stroke-width="1.6"/><path d="M-13 0H-5M5 0H13M0-13V-5M0 5V13" stroke="var(--pink)" stroke-width="1.6"/><circle r="2" fill="var(--pink)"/></g>`;
   $('#bov').innerHTML = o; };
  svg.addEventListener('pointerdown', e => { if (locked) return; const m = svg.getScreenCTM(); if (!m) return; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
   pin = [clamp(p.x, 0, 200), clamp(p.y, 0, 440)]; draw(false); $('#lock').disabled = false; });
  $('#lock').onclick = () => { if (!pin || locked) return; locked = true; $('#lock').disabled = true;
   let near = pts[0], d = 1e9; pts.forEach(p => { const dd = Math.hypot(p[0] - pin[0], p[1] - pin[1]); if (dd < d) { d = dd; near = p; } });
   const sc = clamp(100 - Math.max(0, d - 10) * 2.5, 0, 100); got[pi] = sc; draw(true, near);
   $('#bv').innerHTML = `<div class="verdict" style="--v:${sc >= 70 ? 'var(--good)' : sc >= 35 ? 'var(--mid)' : 'var(--bad)'}"><div class="pts">${Math.round(sc)}<small>pts</small></div><p>${sc >= 99 ? 'Bang on.' : sc >= 70 ? 'Close.' : sc > 0 ? 'Not quite.' : 'Way off.'} ${esc(fact)}</p></div><div class="row end"><button class="btn" id="bn">${pi < 2 ? 'Next body part' : 'Finish'}</button></div>`;
   $('#bn').onclick = () => { pi++; if (pi < 3) return step(); ctx.done(got.reduce((a, b) => a + b, 0) / 3, `Your three: ${got.map(g => Math.round(g)).join(', ')}. Score = the average.`); };
   $('#bv').scrollIntoView({block: 'nearest', behavior: 'smooth'}); };
 };
 step();
}};

/* ================= app shell ================= */
let S, practice = false, LINE = lineup(TODAY);
const KEY = 'v2-' + TODAY;
function load() { S = store.get(KEY, null); if (!S || !Array.isArray(S.scores)) S = {scores: [], notes: [], line: LINE}; LINE = S.line && S.line.length === 7 ? S.line : LINE; }
const save = () => { if (!practice) store.set(KEY, S); };
const dateStr = now.toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'});

function ring(vals, center, sub) {
 const R = 92, seg = 360 / 7, gap = 5; let s = '';
 const P = (a, r) => [120 + r * Math.cos((a - 90) * Math.PI / 180), 120 + r * Math.sin((a - 90) * Math.PI / 180)];
 const arcD = (a0, a1, r) => { const [x0, y0] = P(a0, r), [x1, y1] = P(a1, r); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
 CATS.forEach((c, i) => { const a0 = i * seg + gap / 2, a1 = (i + 1) * seg - gap / 2, v = vals ? (vals[i] == null ? 0 : vals[i]) : 100;
  s += `<path d="${arcD(a0, a1, R)}" stroke="${col(c.id)}" stroke-opacity=".18" stroke-width="16" fill="none"/>`;
  if (v > 0) s += `<path class="seg" d="${arcD(a0, a0 + (a1 - a0) * Math.max(.04, v / 100), R)}" stroke="${col(c.id)}" stroke-width="16" fill="none" style="filter:drop-shadow(0 0 6px ${col(c.id)});animation-delay:${i * 80}ms"/>`;
  const [ix, iy] = P((a0 + a1) / 2, 122); s += `<g transform="translate(${ix - 9},${iy - 9})" color="${col(c.id)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${IC[c.id]}</svg></g>`; });
 return `<svg class="ring" viewBox="0 0 240 240" role="img" aria-label="Seven rounds">
  <circle cx="120" cy="120" r="74" fill="rgba(56,234,255,.05)" stroke="var(--cyan)" stroke-opacity=".25"/><circle cx="120" cy="120" r="64" fill="none" stroke="var(--cyan)" stroke-opacity=".15" stroke-dasharray="1 5" class="spin"/>${s}
  <text x="120" y="${sub ? 118 : 128}" text-anchor="middle" class="rc">${esc(center)}</text>${sub ? `<text x="120" y="142" text-anchor="middle" class="rs">${esc(sub)}</text>` : ''}</svg>`;
}
let PR = null; // practice run state
function head(cur) {
 $('#meta').innerHTML = `<span>${esc(dateStr)}</span><b>${PR ? 'Practice mode' : practice ? 'Game lab' : 'No. ' + NUM}</b>`;
 const line = PR ? PR.line : LINE, sc = PR ? PR.scores : practice ? [] : S.scores;
 $('#pips').innerHTML = practice && !PR ? '' : line.map((k, i) => { const c = k.split('.')[0], s = sc[i]; return `<div class="pip ${i === cur ? 'now' : ''}" style="--c:${col(c)}"><i style="width:${s == null ? 0 : Math.max(5, s)}%"></i></div>`; }).join('');
}
function card(html) { const a = $('#app'); a.innerHTML = `<div class="enter">${html}</div>`; window.scrollTo({top: 0}); }

function start() {
 practice = false; PR = null; load(); head(-1); const n = S.scores.length;
 card(`<div class="hero"><div class="hero-t"><p class="kicker">Daily challenge · No. ${NUM}</p><h1>Seven games.<br><span>Never the same day twice.</span></h1>
  <p class="lede">Today's line-up has been generated from ${CATS.reduce((a, c) => a + c.all.length, 0)} different mini-games. One shot each, up to 100 points a round.</p>
  <div class="row"><button class="btn" id="go">${n >= 7 ? 'See today\'s score' : n ? `Resume · round ${n + 1}` : 'Launch today\'s seven'}</button></div></div>
  <div class="hero-r">${ring(n ? S.scores : null, n ? `${S.scores.reduce((a, b) => a + b, 0)}` : '7', n >= 7 ? 'points today' : n ? 'points so far' : 'games today')}</div></div>
  <nav class="modes" aria-label="More ways to play">
   <a class="mode" href="#leagues" style="--c:#ffd54a"><span class="mi">👑</span><span><b>Leagues</b><em>Compete with friends every week</em></span><i>›</i></a>
   <a class="mode" href="#history" style="--c:#ff9f43"><span class="mi">🏆</span><span><b>Leaderboard history</b><em>Top 10 for each of the last 7 days</em></span><i>›</i></a>
   <a class="mode" href="#practice" style="--c:var(--cyan)"><span class="mi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6M4 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span><b>Practice</b><em>Unlimited random sevens</em></span><i>›</i></a>
   <a class="mode" href="#lab" style="--c:var(--pink)"><span class="mi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span><b>Game lab</b><em>Try any of the ${CATS.reduce((a, c) => a + c.all.length, 0)} games</em></span><i>›</i></a>
  </nav>
  <h3 class="lineh">Today's line-up</h3>
  <div class="line">${LINE.map((k, i) => { const c = CATS[i], m = M[k], sc = S.scores[i]; return `<div class="li" style="--c:${col(c.id)}">${icon(c.id)}<div><span>${esc(c.name)}</span><b>${esc(m.name)}</b><em>${esc(m.how)}</em></div>${sc != null ? `<strong>${sc}</strong>` : ''}</div>`; }).join('')}</div>`);
 $('#go').onclick = () => round(S.scores.length);
}

const OCC = {};
function dealtBefore(key, day) { // times this game was in the daily line-up from ROTATE_FROM up to the day before
 const [c, m] = key.split('.'), ci = CATS.findIndex(x => x.id === c); let n = 0;
 for (let d = ROTATE_FROM; d < day; d++) { const k = ci + ':' + d; if (!(k in OCC)) OCC[k] = modeFor(ci, d); if (OCC[k] === m) n++; } return n; }
function ctxFor(key, i, day, onDone, daily) {
 const salt = hash(key), r = rng(salt + day * 131), rot = daily && day >= ROTATE_FROM, occ = rot ? dealtBefore(key, day) : 0;
 return {r, day, cat: key.split('.')[0], pick: pool => rot ? nthItems(pool, 1, salt, occ)[0] : pickFrom(pool, salt, day), sample: (pool, k) => rot ? nthItems(pool, k, salt, occ * k) : sampleK(pool, k, salt, day),
  title: (t, l) => { $('#rt').textContent = t; $('#rl').innerHTML = l; }, done: onDone};
}
function shell(key, idx, label) {
 const c = key.split('.')[0], cat = CATS.find(x => x.id === c);
 card(`<div class="rhead"><span class="tag" style="--c:${col(c)}">${icon(c)}${esc(cat.name)}</span><span class="small">${esc(label)} · ${esc(M[key].name)}</span></div><h2 id="rt"></h2><p class="lede" id="rl"></p><div id="stage"></div><div id="after"></div>`);
}
function verdict(score, note, btn, fn) {
 const c = score >= 80 ? 'var(--good)' : score >= 40 ? 'var(--mid)' : 'var(--bad)';
 $('#after').innerHTML = `<div class="verdict enter" style="--v:${c}"><div class="pts">${score}<small>pts</small></div><p>${note}</p></div><div class="row end"><button class="btn" id="next">${btn}</button></div>`;
 const nb = $('#next'); nb.onclick = fn; nb.focus({preventScroll: true}); setTimeout(() => nb.scrollIntoView({block: 'nearest', behavior: 'smooth'}), 60);
}
function round(i) {
 if (i >= 7) return results();
 const key = LINE[i]; head(i); shell(key, i, `Round ${i + 1} of 7`);
 let fired = false;
 const ctx = ctxFor(key, i, TODAY, (score, note) => { if (fired) return; fired = true; score = Math.round(clamp(score, 0, 100)); S.scores[i] = score; S.notes[i] = note; save(); head(i);
  verdict(score, note, i < 6 ? 'Next round' : 'See your score', () => round(i + 1)); }, true);
 M[key].run($('#stage'), ctx);
}

/* ================= NEW GAMES (from No. 348) ================= */

/* ---- Geography: Compass — point from one landmark to another ---- */
const rhumb = (la1, lo1, la2, lo2) => { const r = Math.PI / 180; let dl = lo2 - lo1; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
 const dp = Math.log(Math.tan(Math.PI / 4 + la2 * r / 2) / Math.tan(Math.PI / 4 + la1 * r / 2)); return (Math.atan2(dl * r, dp) / r + 360) % 360; };
M['geo.compass'] = {name:'Compass', how:'Point the needle from one landmark to another.', run(el, ctx) {
 const pool = ctx.sample(D.LANDMARKS, 6).concat(shuffle(D.LANDMARKS, ctx.r)), Q = []; // six fresh landmarks a day, topped up at random if two are too close
 for (let i = 0; i < pool.length && Q.length < 3; i++) for (let j = i + 1; j < pool.length && Q.length < 3; j++) {
  const a = pool[i], b = pool[j]; if (Q.some(q => q.includes(a) || q.includes(b))) continue; if (Math.hypot(a[2] - b[2], a[3] - b[3]) > 20) Q.push([a, b]); }
 ctx.title('Which way?', 'Drag the needle to point from the first landmark to the second, the way you would head on a flat world map. Three goes. Within 10° scores full marks.');
 el.innerHTML = `<div class="qcount" id="cq"></div><p class="cmpq" id="ct"></p><div class="board dial"><svg id="cmp" viewBox="-130 -130 260 260"></svg></div><p class="small" id="cr" style="min-height:1.4em;text-align:center"></p><div class="row end"><button class="btn" id="lock" disabled>Lock it in</button></div>`;
 const svg = $('#cmp'), pt = (d, r) => [r * Math.sin(d * Math.PI / 180), -r * Math.cos(d * Math.PI / 180)];
 let qi = 0, a = null, drag = false, locked = false; const got = [];
 const ticks = Array.from({length: 72}, (_, i) => { const [x1, y1] = pt(i * 5, 112), [x2, y2] = pt(i * 5, i % 9 ? 117 : 124); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--geo)" stroke-opacity="${i % 9 ? .25 : .8}"/>`; }).join('');
 const lab = ['N', 'E', 'S', 'W'].map((t, i) => { const [x, y] = pt(i * 90, 94); return `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="${i ? '#9fb3d8' : 'var(--pink)'}">${t}</text>`; }).join('');
 const needle = (d, c, w) => { const [x, y] = pt(d, 82), [bx, by] = pt(d + 180, 22); return `<line x1="${bx}" y1="${by}" x2="${x}" y2="${y}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="7" fill="${c}"/>`; };
 const draw = tgt => { svg.innerHTML = `<circle r="122" fill="rgba(56,234,255,.04)" stroke="var(--geo)" stroke-opacity=".35"/>${ticks}${lab}` + (tgt != null ? needle(tgt, 'var(--good)', 6) : '') + (a != null ? needle(a, 'var(--pink)', 5) : '') + '<circle r="7" fill="#dfe9ff"/>'; };
 const show = () => { const [x, y] = Q[qi]; a = null; locked = false; $('#lock').disabled = true; $('#lock').textContent = 'Lock it in'; $('#cr').textContent = '';
  $('#cq').innerHTML = Q.map((_, k) => `<span class="${k < qi ? (got[k] >= .7 ? 'y' : 'n') : k === qi ? 'c' : ''}"></span>`).join('');
  $('#ct').innerHTML = `From <b>${esc(x[1])}</b><br>to <b>${esc(y[1])}</b>`; draw(null); };
 const upd = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 260 - 130, y = (e.clientY - b.top) / b.height * 260 - 130; if (Math.hypot(x, y) < 8) return;
  a = Math.round((Math.atan2(x, -y) * 180 / Math.PI + 360) % 360); $('#lock').disabled = false; draw(null); };
 svg.addEventListener('pointerdown', e => { if (locked) return; drag = true; svg.setPointerCapture(e.pointerId); upd(e); });
 svg.addEventListener('pointermove', e => { if (drag && !locked) upd(e); }); svg.addEventListener('pointerup', () => drag = false);
 $('#lock').onclick = () => {
  if (locked) { qi++; if (qi < Q.length) return show(); disableAll(el); const sc = got.reduce((s, v) => s + v, 0) / Q.length * 100;
   return ctx.done(sc, `Average ${Math.round(got.err.reduce((s, v) => s + v, 0) / Q.length)}° off over ${Q.length} goes.`); }
  if (a == null) return; locked = true; const [x, y] = Q[qi], t = rhumb(x[2], x[3], y[2], y[3]), err = Math.round(Math.abs(((a - t) % 360 + 540) % 360 - 180));
  got.push(err <= 10 ? 1 : Math.max(0, 1 - (err - 10) / 80)); (got.err ||= []).push(err); draw(t);
  $('#cr').textContent = err <= 10 ? `Spot on: ${err}° off.` : `${err}° off. The green needle shows the way.`;
  $('#lock').textContent = qi < Q.length - 1 ? 'Next' : 'Finish'; };
 show();
}};

/* ---- Maths: Balance the scales — put weights on either pan ---- */
M['maths.scales'] = {name:'Balance the scales', how:'Put weights on either pan to balance the beam.', run(el, ctx) {
 const r = ctx.r, P = [];
 while (P.length < 3) { const lvl = P.length, ws = []; while (ws.length < 4 + lvl) { const w = 1 + Math.floor(r() * (12 + lvl * 6)); if (!ws.includes(w)) ws.push(w); }
  const s = ws.map(() => { const x = r(); return x < .45 ? 1 : x < .45 + .2 + lvl * .08 ? -1 : 0; }); const T = ws.reduce((t, w, i) => t + s[i] * w, 0);
  if (T >= 5 && T <= 60 && s.filter(Boolean).length >= 2 && (lvl === 0 || s.includes(-1))) P.push({ws: ws.sort((a, b) => a - b), T}); }
 ctx.title('Balance the scales', 'The left pan holds a load. Tap a weight to put it on the right pan, tap again to move it to the left pan, and once more to take it off. Balance three scales in 90 seconds.');
 el.innerHTML = `${tbar(90)}<div class="qcount" id="sq"></div><div class="board scl"><svg id="sv" viewBox="0 0 320 190"></svg></div><div class="wts" id="sw"></div><p class="toast" id="st" aria-live="polite"></p>`;
 let qi = 0, pos = [], over = false, solved = 0, busy = false;
 const draw = () => { const p = P[qi], L = p.T + p.ws.reduce((t, w, i) => t + (pos[i] === -1 ? w : 0), 0), R = p.ws.reduce((t, w, i) => t + (pos[i] === 1 ? w : 0), 0);
  const tilt = clamp((R - L) * 2.2, -16, 16), rad = tilt * Math.PI / 180, cx = 160, cy = 62, ex = 110 * Math.cos(rad), ey = 110 * Math.sin(rad);
  const pan = (x, y, items) => `<g transform="translate(${x},${y})"><line x1="-34" y1="44" x2="0" y2="0" stroke="#9fb3d8"/><line x1="34" y1="44" x2="0" y2="0" stroke="#9fb3d8"/><path d="M-44 44h88l-10 12h-68z" fill="var(--panel2)" stroke="var(--maths)"/>${items}</g>`;
  const blocks = (arr, load) => { let h = ''; let x = -38; if (load) { h += `<rect x="${x}" y="14" width="40" height="30" rx="4" fill="var(--maths)"/><text x="${x + 20}" y="35" text-anchor="middle" font-size="15" font-weight="700" fill="#0b1020">${p.T}</text>`; x += 44; }
   for (const w of arr) { h += `<rect x="${x}" y="22" width="${w > 9 ? 26 : 20}" height="22" rx="3" fill="var(--cyan)"/><text x="${x + (w > 9 ? 13 : 10)}" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="#0b1020">${w}</text>`; x += w > 9 ? 28 : 22; } return h; };
  $('#sv').innerHTML = `<path d="M160 72l-26 104h52z" fill="var(--panel2)" stroke="var(--edge)"/><line x1="${cx - ex}" y1="${cy - ey}" x2="${cx + ex}" y2="${cy + ey}" stroke="#dfe9ff" stroke-width="6" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="var(--maths)"/>`
   + pan(cx - ex, cy - ey, blocks(p.ws.filter((w, i) => pos[i] === -1), true)) + pan(cx + ex, cy + ey, blocks(p.ws.filter((w, i) => pos[i] === 1), false));
  $('#sw').innerHTML = p.ws.map((w, i) => `<button class="wt ${pos[i] === 1 ? 'r' : pos[i] === -1 ? 'l' : ''}" data-i="${i}" ${over || busy ? 'disabled' : ''}><b>${w}</b><span>${pos[i] === 1 ? 'Right' : pos[i] === -1 ? 'Left' : 'Off'}</span></button>`).join('');
  $('#sq').innerHTML = P.map((_, k) => `<span class="${k < qi ? 'y' : k === qi ? 'c' : ''}"></span>`).join('');
  $('#sw').querySelectorAll('.wt').forEach(b => b.onclick = () => { if (over || busy) return; const i = +b.dataset.i; pos[i] = pos[i] === 1 ? -1 : pos[i] === -1 ? 0 : 1; draw(); check(); });
  return L - R; };
 const check = () => { const p = P[qi], diff = p.T + p.ws.reduce((t, w, i) => t + (pos[i] === -1 ? w : 0) - (pos[i] === 1 ? w : 0), 0); if (diff !== 0) return;
  solved++; busy = true; $('#st').textContent = 'Balanced!'; draw(); setTimeout(() => { busy = false; if (!el.isConnected) return; $('#st').textContent = ''; if (over) return; qi++; if (qi >= P.length) return finish(); pos = []; draw(); }, 900); };
 const finish = () => { if (over) return; over = true; stop(); disableAll(el); ctx.done(solved / P.length * 100, `${solved} of ${P.length} scales balanced.`); };
 const stop = timer(el, 90, finish); draw();
}};

/* ---- Maths: Quick count — estimate a flash of dots ---- */
M['maths.dots'] = {name:'Quick count', how:'Dots flash for a moment. How many were there?', run(el, ctx) {
 const r = ctx.r, N = [18 + Math.floor(r() * 25), 45 + Math.floor(r() * 40), 90 + Math.floor(r() * 80)], got = [];
 ctx.title('Quick count', 'A cloud of dots flashes up for 1.5 seconds. Guess how many there were. Three rounds. Within 10% scores full marks.');
 el.innerHTML = `<div class="qcount" id="dq"></div><div class="board dots"><svg id="dv" viewBox="0 0 320 200"></svg><button class="btn dgo" id="dgo">Show the dots</button></div>
  <form class="row" id="df" autocomplete="off" hidden><input class="inp" id="di" type="number" inputmode="numeric" min="0" max="999" aria-label="How many dots?" placeholder="How many dots?" style="flex:1 1 140px"><button class="btn">Guess</button></form><p class="small" id="dr" style="min-height:1.4em"></p>`;
 let qi = 0, pts = [];
 const scatter = n => { const out = []; let k = 0; while (out.length < n && k++ < 20000) { const x = 14 + r() * 292, y = 14 + r() * 172; if (out.every(([a, b]) => Math.hypot(a - x, b - y) > 9)) out.push([x, y]); } return out; };
 const hd = () => { $('#dq').innerHTML = N.map((_, k) => `<span class="${k < qi ? (got[k] >= .7 ? 'y' : 'n') : k === qi ? 'c' : ''}"></span>`).join(''); };
 const go = () => { pts = scatter(N[qi]); const C = ['var(--maths)', 'var(--cyan)', 'var(--pink)'];
  $('#dgo').hidden = true; $('#dv').innerHTML = pts.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${C[i % 3]}"/>`).join('');
  setTimeout(() => { if (!el.isConnected) return; $('#dv').innerHTML = ''; $('#df').hidden = false; $('#di').value = ''; $('#di').focus(); }, 1500); };
 $('#dgo').onclick = go;
 $('#df').onsubmit = e => { e.preventDefault(); const v = parseInt($('#di').value, 10); if (!(v >= 0)) return; const n = pts.length, off = Math.abs(v - n) / n;
  got.push(off <= .1 ? 1 : Math.max(0, 1 - (off - .1) / .5)); $('#df').hidden = true;
  $('#dv').innerHTML = pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="var(--good)" opacity=".8"/>`).join('');
  $('#dr').textContent = `There were ${n}. You said ${v}.`; qi++; hd();
  if (qi >= N.length) { disableAll(el); return ctx.done(got.reduce((s, x) => s + x, 0) / N.length * 100, `Your guesses were ${got.filter(x => x >= 1).length} of ${N.length} within 10%.`); }
  setTimeout(() => { if (!el.isConnected) return; $('#dr').textContent = ''; $('#dv').innerHTML = ''; $('#dgo').hidden = false; $('#dgo').textContent = 'Next cloud'; }, 1600); };
 hd();
}};

/* ---- Entertainment: Emoji films ---- */
M['ent.emoji'] = {name:'Emoji films', how:'Name the film from a string of emoji.', run(el, ctx) {
 const qs = ctx.sample(D.EMOJI, 5), titles = D.FILMS.map(f => f[0]).concat(D.FILM_EXTRA);
 ctx.title('Name the film from the emoji', 'Five films, 45 seconds, 20 points each.');
 mcq(el, ctx, {seconds: 45, cols: 2, items: qs.map(([t, e]) => ({q: e, qh: `<span class="emo" translate="no">${esc(e)}</span>`, opts: opts4(t, titles, ctx.r), ans: t, recap: e}))});
}};

/* ---- Sport: Penalty shootout ---- */
M['sport.penalty'] = {name:'Penalty shootout', how:'Stop the sliders to place your shot. Beat the keeper.', run(el, ctx) {
 const kr = ctx.r, dives = [...Array(5)].map(() => Math.floor(kr() * 3) - 1);
 ctx.title('Penalty shootout', 'Five penalties. Tap once to stop the side-to-side slider, then again to stop the height slider. The keeper guesses a side — the top corners are hard to save, but aim too high and it flies over. 20 points a goal.');
 el.innerHTML = `<div class="qcount" id="pq"></div><div class="board pen"><svg id="pv" viewBox="0 0 320 210"></svg></div><p class="pres" id="pr" aria-live="polite"></p><div class="row end"><button class="btn" id="pk">Shoot</button></div>`;
 const G = {x0: 40, x1: 280, y0: 46, y1: 168}, res = []; let kick = 0, phase = 0, t0 = performance.now(), sx = .5, sy = .5, raf = 0, anim = null;
 const speed = () => 1.5 + kick * .35;
 const draw = () => { const now = performance.now(), t = (now - t0) / 1000;
  const tri = v => Math.asin(Math.sin(v)) * 2 / Math.PI; // even speed, no lingering at the ends
  const mx = phase === 0 ? .98 * tri(t * speed() * 2) : sx, my = phase === 1 ? .6 + .6 * tri(t * speed() * 2.3) : phase > 1 ? sy : null;
  const X = v => 160 + v * 150, Y = v => G.y1 - v * (G.y1 - G.y0);
  let kx = 160, kw = 34, kh = 64, ky = G.y1 - kh, ball = [160, 196];
  if (anim) { const p = Math.min(1, (now - anim.t) / 450), e = 1 - (1 - p) ** 3; kx = 160 + anim.d * 78 * e; if (anim.d) { kw = 34 + 30 * e; kh = 64 - 26 * e; ky = G.y1 - kh - 30 * e * (anim.hi ? 1 : 0); }
   ball = [160 + (X(sx) - 160) * e, 196 + (Y(sy) - 196) * e]; if (p >= 1 && !anim.shown) { anim.shown = true; anim.cb(); } }
  $('#pv').innerHTML = `<rect x="0" y="${G.y1}" width="320" height="42" fill="rgba(40,200,120,.12)"/><path d="M${G.x0} ${G.y1}V${G.y0}H${G.x1}V${G.y1}" fill="rgba(255,255,255,.03)" stroke="#dfe9ff" stroke-width="4"/>`
   + Array.from({length: 11}, (_, i) => `<line x1="${G.x0 + i * 24}" y1="${G.y0}" x2="${G.x0 + i * 24}" y2="${G.y1}" stroke="#dfe9ff" stroke-opacity=".08"/>`).join('')
   + `<rect x="${kx - kw / 2}" y="${ky}" width="${kw}" height="${kh}" rx="10" fill="var(--sport)" opacity=".9"/><circle cx="${kx}" cy="${ky - 9}" r="9" fill="var(--sport)"/>`
   + `<circle cx="${ball[0]}" cy="${ball[1]}" r="8" fill="#fff" stroke="#0b1020"/>`
   + (phase < 2 && !anim ? `<line x1="${X(mx)}" y1="10" x2="${X(mx)}" y2="206" stroke="var(--pink)" stroke-width="2" stroke-dasharray="4 4"/>` + (my != null ? `<line x1="0" y1="${Y(my)}" x2="320" y2="${Y(my)}" stroke="var(--cyan)" stroke-width="2" stroke-dasharray="4 4"/><circle cx="${X(mx)}" cy="${Y(my)}" r="7" fill="none" stroke="#fff" stroke-width="2"/>` : '') : '');
  if (phase === 0) sx = mx; if (phase === 1) sy = my;
  if (el.isConnected) raf = requestAnimationFrame(draw); };
 const hd = () => { $('#pq').innerHTML = dives.map((_, k) => `<span class="${k < kick ? (res[k] ? 'y' : 'n') : k === kick ? 'c' : ''}"></span>`).join(''); };
 const shoot = () => { const d = dives[kick], bx = sx, by = sy, hi = by > .5;
  let out = null; if (Math.abs(bx) > .8) out = 'Wide!'; else if (by > 1) out = 'Over the bar!';
  const saved = !out && (d === 0 ? Math.abs(bx) < .25 && by < .7 : Math.sign(bx) === d && Math.abs(bx) > .15 && Math.abs(bx) < .72 && by < .62);
  const goal = !out && !saved; res.push(goal);
  anim = {t: performance.now(), d, hi, cb: () => { $('#pr').textContent = goal ? 'GOAL!' : out || 'Saved!'; $('#pr').className = 'pres ' + (goal ? 'ok' : 'no'); hd();
   setTimeout(() => { if (!el.isConnected) return; kick++; anim = null; $('#pr').textContent = ''; $('#pr').className = 'pres';
    if (kick >= 5) { cancelAnimationFrame(raf); disableAll(el); const g = res.filter(Boolean).length; return ctx.done(g * 20, `You scored ${g} of 5 penalties.`); }
    phase = 0; t0 = performance.now(); $('#pk').disabled = false; $('#pk').textContent = 'Shoot'; }, 1100); }}; };
 $('#pk').onclick = () => { if (anim || kick >= 5) return; if (phase === 0) { phase = 1; t0 = performance.now(); $('#pk').textContent = 'Set the height'; } else if (phase === 1) { phase = 2; $('#pk').disabled = true; shoot(); } };
 hd(); draw();
}};

/* ---- History: Match-up — inventions and their inventors ---- */
M['hist.match'] = {name:'Match-up', how:'Pair six inventions with the people behind them.', run(el, ctx) {
 const P = ctx.sample(D.INVENTIONS, 6), L = shuffle(P, ctx.r), R = shuffle(P, ctx.r);
 ctx.title('Who was behind it?', 'Tap an invention or discovery, then the person behind it. Six pairs, 60 seconds. 100 for a clean sweep; each wrong pairing costs 8 points.');
 el.innerHTML = `${tbar(60)}<div class="mtch"><div id="ml"></div><div id="mr"></div></div><p class="toast" id="mt" aria-live="polite"></p>`;
 let selL = null, selR = null, done = new Set(), wrong = 0, over = false;
 const draw = () => { $('#ml').innerHTML = L.map((p, i) => `<button class="opt mi ${done.has(p) ? 'ok' : selL === p ? 'on' : ''}" data-i="${i}" ${done.has(p) || over ? 'disabled' : ''}>${esc(p[0])}</button>`).join('');
  $('#mr').innerHTML = R.map((p, i) => `<button class="opt mi ${done.has(p) ? 'ok' : selR === p ? 'on' : ''}" data-i="${i}" ${done.has(p) || over ? 'disabled' : ''}><span>${esc(p[1])}</span></button>`).join('');
  $('#ml').querySelectorAll('.opt').forEach(b => b.onclick = () => { selL = L[+b.dataset.i]; tryPair(); });
  $('#mr').querySelectorAll('.opt').forEach(b => b.onclick = () => { selR = R[+b.dataset.i]; tryPair(); }); };
 const tryPair = () => { if (over) return; if (!selL || !selR) return draw();
  if (selL === selR) { done.add(selL); selL = selR = null; draw(); if (done.size === P.length) finish(); return; }
  wrong++; $('#mt').textContent = 'Not a match.'; const a = selL, b = selR; draw();
  el.querySelectorAll('.mi.on').forEach(x => x.classList.add('no')); setTimeout(() => { if (!el.isConnected) return; if (selL === a && selR === b) { selL = selR = null; draw(); } $('#mt').textContent = ''; }, 600); };
 const finish = () => { if (over) return; over = true; stop(); selL = selR = null; draw(); disableAll(el);
  const sc = done.size === P.length ? 100 - wrong * 8 : done.size / P.length * 100 - wrong * 8;
  ctx.done(sc, `${done.size} of ${P.length} pairs, ${wrong} wrong.` + (done.size < P.length ? `<span class="miss">${P.filter(p => !done.has(p)).map(p => `${esc(p[0])} → <b>${esc(p[1])}</b>`).join('<br>')}</span>` : '')); };
 const stop = timer(el, 60, finish); draw();
}};

/* ---- Science: Memory — element names and symbols ---- */
M['sci.memory'] = {name:'Element memory', how:'Flip cards to pair each element with its symbol.', run(el, ctx) {
 const pick = ['Fe', 'Au', 'Ag', 'Pb', 'Na', 'K', 'Sn', 'Hg', 'Cu', 'W', 'O', 'C', 'He', 'Ne', 'Ca', 'Zn', 'Cl', 'Mg', 'Ni', 'U', 'Pt', 'Al', 'Si', 'N', 'H', 'S', 'Sb', 'Ra'];
 const E = ctx.sample(pick, 6).map(s => ELS.find(e => e.sym === s));
 const cards = shuffle(E.flatMap(e => [{e, t: e.sym, k: 's'}, {e, t: e.name, k: 'n'}]), ctx.r);
 ctx.title('Element memory', 'Flip two cards at a time to pair each element with its symbol. Six pairs. Clear it in six turns for 100; every extra turn costs 7 points.');
 el.innerHTML = `<div class="mem" id="mg">${cards.map((c, i) => `<button class="mc" data-i="${i}" aria-label="Card ${i + 1}"><span class="mb">?</span><span class="mf ${c.k}">${esc(c.t)}</span></button>`).join('')}</div><p class="small" id="mn" style="text-align:center">Turns: 0</p>`;
 const btns = [...el.querySelectorAll('.mc')]; let open = [], turns = 0, pairs = 0, busy = false;
 btns.forEach(b => b.onclick = () => { if (busy || b.classList.contains('up')) return; b.classList.add('up'); open.push(b); if (open.length < 2) return;
  turns++; $('#mn').textContent = `Turns: ${turns}`; const [x, y] = open.map(o => cards[+o.dataset.i]);
  if (x.e === y.e) { open.forEach(o => { o.classList.add('ok'); o.disabled = true; }); open = []; pairs++;
   if (pairs === E.length) { disableAll(el); ctx.done(100 - Math.max(0, turns - E.length) * 7, `All ${E.length} pairs in ${turns} turns.`); } return; }
  busy = true; setTimeout(() => { open.forEach(o => o.classList.remove('up')); open = []; busy = false; }, 850); });
}};

/* ================= MORE NEW GAMES (from No. 349) ================= */

/* ---- History: Before or after — keep the streak going ---- */
M['hist.before'] = {name:'Before or after', how:'Did it happen before or after the last event? Keep the streak alive.', run(el, ctx) {
 const pool = ctx.sample(D.EVENTS, 14).concat(shuffle(D.EVENTS, ctx.r)), chain = [pool[0]];
 for (const e of pool.slice(1)) { if (chain.length >= 11) break; const l = chain[chain.length - 1]; if (!chain.includes(e) && Math.abs(e[1] - l[1]) >= 8) chain.push(e); }
 const yr = y => y < 0 ? `${-y} BC` : String(y);
 ctx.title('Before or after?', 'Each new event happened before or after the one above it. Ten in a row scores 100. One wrong answer ends the streak.');
 el.innerHTML = `<div class="bfa" id="bf"></div><div class="row bfb"><button class="btn ghost" data-v="-1" id="bb">⬆ Before</button><button class="btn ghost" data-v="1" id="ba">After ⬇</button></div><p class="small" id="bs" style="text-align:center"></p>`;
 let i = 0, over = false;
 const draw = (reveal, ok) => { const a = chain[i], b = chain[i + 1];
  $('#bf').innerHTML = `<div class="bfc"><b>${esc(a[0])}</b><span>${yr(a[1])}</span></div><div class="bfvs">then…</div><div class="bfc q ${reveal ? (ok ? 'ok' : 'no') : ''}"><b>${esc(b[0])}</b><span>${reveal ? yr(b[1]) : '?'}</span></div>`;
  $('#bs').textContent = `Streak: ${i}`; };
 const end = () => { over = true; disableAll(el); ctx.done(i * 10, i >= 10 ? 'A perfect streak of ten!' : `Your streak: ${i}.`); };
 el.querySelectorAll('[data-v]').forEach(btn => btn.onclick = () => { if (over) return; const a = chain[i], b = chain[i + 1], ok = Math.sign(b[1] - a[1]) === +btn.dataset.v;
  draw(true, ok); el.querySelectorAll('[data-v]').forEach(x => x.disabled = true);
  setTimeout(() => { if (!el.isConnected) return; if (!ok) return end(); i++; if (i >= chain.length - 1 || i >= 10) return end(); el.querySelectorAll('[data-v]').forEach(x => x.disabled = false); draw(false); }, ok ? 700 : 1300); });
 draw(false);
}};

/* ---- Geography: Continent dash — 30 seconds of quick-fire continents ---- */
M['geo.dash'] = {name:'Continent dash', how:'Which continent? As many countries as you can in 30 seconds.', run(el, ctx) {
 const list = ctx.sample(D.CONTINENTS, 18).concat(shuffle(D.CONTINENTS, ctx.r)), conts = [...new Set(D.CONTINENTS.map(c => c[1]))];
 ctx.title('Continent dash', 'Tap the right continent for each country. 30 seconds. Each right answer is worth 7 points, each wrong one costs 7.');
 el.innerHTML = `${tbar(30)}<div class="dash" id="dc"></div><div class="opts two" id="do"></div><p class="small" id="ds" style="text-align:center"></p>`;
 let i = 0, right = 0, wrong = 0, over = false; const missed = [];
 const show = () => { const [c, k] = list[i], other = shuffle(conts.filter(x => x !== k), ctx.r)[0], opts = ctx.r() < .5 ? [k, other] : [other, k];
  $('#dc').innerHTML = `<b class="pop">${esc(c)}</b>`; $('#ds').textContent = `${right} right · ${wrong} wrong`;
  $('#do').innerHTML = opts.map(o => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('');
  $('#do').querySelectorAll('.opt').forEach(b => b.onclick = () => { if (over) return; if (b.dataset.o === k) right++; else { wrong++; missed.push(`${esc(c)} → <b>${esc(k)}</b>`); const d = $('#dc'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); } i++; show(); }); };
 const finish = () => { if (over) return; over = true; disableAll(el); ctx.done(right * 7 - wrong * 7, `${right} right, ${wrong} wrong.` + (missed.length ? `<span class="miss">${missed.slice(0, 5).join('<br>')}</span>` : '')); };
 const stop = timer(el, 30, finish); show();
}};

/* ---- Maths: Number pop — whack the numbers that fit the rule ---- */
M['maths.pop'] = {name:'Number pop', how:'Numbers pop up. Tap only the ones that fit the rule.', run(el, ctx) {
 const r = ctx.r, isPrime = n => { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true; };
 const m = 3 + Math.floor(r() * 7), RULES = [[`multiples of ${m}`, n => n % m === 0, 99], ['prime numbers', isPrime, 60], ['square numbers', n => Number.isInteger(Math.sqrt(n)), 144], ['even numbers', n => n % 2 === 0, 99], ['numbers whose digits add up to 10', n => [...String(n)].reduce((a, b) => a + +b, 0) === 10, 99]];
 const [rule, ok, top] = RULES[Math.floor(r() * RULES.length)];
 ctx.title(`Tap the ${rule}`, 'Numbers pop up and vanish fast. Tap the ones that fit the rule, leave the rest. 30 seconds. +8 for a hit, −10 for a wrong tap.');
 el.innerHTML = `${tbar(30)}<div class="pops" id="pg">${[...Array(9)].map((_, k) => `<button class="hole" data-k="${k}" aria-label="Hole ${k + 1}"><span></span></button>`).join('')}</div><p class="small" id="ps" style="text-align:center">Hits 0 · Wrong 0</p>`;
 const holes = [...el.querySelectorAll('.hole')], live = new Map(); let hits = 0, bad = 0, over = false, t0 = performance.now(), last = -1;
 const pickNum = () => { const good = r() < .45; for (let k = 0; k < 200; k++) { const n = 1 + Math.floor(r() * top); if (ok(n) === good) return n; } return 1 + Math.floor(r() * top); };
 const spawn = () => { if (over || !el.isConnected) return; const free = holes.map((h, k) => k).filter(k => !live.has(k) && k !== last); const k = free[Math.floor(r() * free.length)]; last = k;
  const n = pickNum(), h = holes[k], life = Math.max(700, 1500 - (performance.now() - t0) / 30); h.querySelector('span').textContent = n; h.className = 'hole up';
  live.set(k, {n, t: setTimeout(() => { live.delete(k); h.className = 'hole'; }, life)});
  setTimeout(spawn, Math.max(380, 750 - (performance.now() - t0) / 60)); };
 holes.forEach((h, k) => h.onclick = () => { if (over) return; const c = live.get(k); if (!c) return; clearTimeout(c.t); live.delete(k);
  if (ok(c.n)) { hits++; h.className = 'hole hit'; } else { bad++; h.className = 'hole bad'; } setTimeout(() => { if (!live.has(k)) h.className = 'hole'; }, 300);
  $('#ps').textContent = `Hits ${hits} · Wrong ${bad}`; });
 const finish = () => { if (over) return; over = true; live.forEach(c => clearTimeout(c.t)); disableAll(el); ctx.done(hits * 8 - bad * 10, `${hits} hits, ${bad} wrong taps. The rule was: ${rule}.`); };
 timer(el, 30, finish); setTimeout(spawn, 500);
}};

/* ---- English: Vowel thief — phrases with the vowels taken out ---- */
const VOWEL_POOL = (() => { const P = [], add = (cat, arr) => arr.forEach(a => { const s = String(a).replace(/\s*\(.*?\)/g, '').trim(); const cons = s.toUpperCase().replace(/[^A-Z]/g, '').replace(/[AEIOU]/g, '');
  if (/^[A-Za-z' .,&-]+$/.test(s) && cons.length >= 5 && cons.length <= 16) P.push([cat, s]); });
 add('Films', D.FILMS.map(f => f[0])); add('Songs', D.SONGS.map(s => s[0])); add('Famous people', D.FIGURES.map(f => f[0]).concat(D.ENT_PEOPLE.map(f => f[0])));
 add('Countries', D.CONTINENTS.map(c => c[0])); add('Capital cities', D.CAPITALS.map(c => c[1])); add('Sports stars', D.SPORT_PEOPLE.map(f => f[0]));
 return P; })();
M['eng.vowels'] = {name:'Vowel thief', how:'The vowels have been stolen and the spaces moved. What does it say?', run(el, ctx) {
 const pick = ctx.sample(VOWEL_POOL, 5);
 const items = pick.map(([cat, s]) => { const cons = s.toUpperCase().replace(/[^A-Z]/g, '').replace(/[AEIOU]/g, ''); let out = '', k = 0;
  while (k < cons.length) { const n = Math.min(cons.length - k, 2 + Math.floor(ctx.r() * 3)); out += (out ? ' ' : '') + cons.slice(k, k + n); k += n; }
  return {p: `<div class="vcat">${esc(cat)}</div><div class="vword">${out}</div>`, a: s, recap: `${esc(cat)}: ${out}`, check: v => norm(v) === norm(s) || norm(v).replace(/ /g, '') === norm(s).replace(/ /g, '')}; });
 ctx.title('Vowel thief', 'Each answer has lost its vowels and its spaces have moved. Type the full answer. Five puzzles, 75 seconds, 20 points each. Skip if you are stuck.');
 typed(el, ctx, {items, seconds: 75, per: 20, max: 100, skip: true, label: 'Your answer'});
}};

/* ---- English: Word search — drag across the letters ---- */
M['eng.search'] = {name:'Word search', how:'Find the hidden words by dragging across the grid.', run(el, ctx) {
 const P = ctx.pick(D.CONNECT), N = 9, r = ctx.r;
 const groups = [], words = [];
 for (const g of shuffle(P, r)) { if (words.length >= 7) break; const ws = g.slice(1).filter(w => /^[A-Z]{3,9}$/.test(w) && !words.includes(w)); if (ws.length < 3) continue; groups.push(g); words.push(...ws); }
 const grid = [...Array(N)].map(() => Array(N).fill('')), placed = [], DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1]];
 for (const w of words.sort((a, b) => b.length - a.length)) { for (let t = 0; t < 300; t++) { const [dr, dc] = DIRS[Math.floor(r() * DIRS.length)], r0 = Math.floor(r() * N), c0 = Math.floor(r() * N), cells = [];
   let fits = true; for (let k = 0; k < w.length; k++) { const rr = r0 + dr * k, cc = c0 + dc * k; if (rr < 0 || rr >= N || cc >= N || (grid[rr][cc] && grid[rr][cc] !== w[k])) { fits = false; break; } cells.push([rr, cc]); }
   if (!fits) continue; cells.forEach(([rr, cc], k) => grid[rr][cc] = w[k]); placed.push({w, cells}); break; } }
 const AZ = 'EEEAAAIIOONNRRSSTTLLDDUCMPHGBYFWKVXZJQ'; grid.forEach(row => row.forEach((x, c) => { if (!x) row[c] = AZ[Math.floor(r() * AZ.length)]; }));
 ctx.title('Word search', `Find ${placed.length} hidden words: ${groups.map(g => esc(g[0])).join(', ')}. Drag from the first letter to the last. 90 seconds.`);
 el.innerHTML = `${tbar(90)}<div class="ws" id="wsg" style="--n:${N}">${grid.map((row, rr) => row.map((x, cc) => `<div class="wc" data-r="${rr}" data-c="${cc}">${x}</div>`).join('')).join('')}</div><div class="wsl" id="wsl"></div>`;
 const found = new Set(); let start = null, over = false;
 const cellAt = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.classList.contains('wc') ? [+t.dataset.r, +t.dataset.c] : null; };
 const line = (a, b) => { const dr = Math.sign(b[0] - a[0]), dc = Math.sign(b[1] - a[1]), len = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  if (!(a[0] === b[0] || a[1] === b[1] || Math.abs(b[0] - a[0]) === Math.abs(b[1] - a[1]))) return null; return [...Array(len + 1)].map((_, k) => [a[0] + dr * k, a[1] + dc * k]); };
 const cellsEl = [...el.querySelectorAll('.wc')], at = ([rr, cc]) => cellsEl[rr * N + cc];
 const list = () => { $('#wsl').innerHTML = placed.map(p => `<span class="${found.has(p.w) ? 'got' : ''}">${p.w}</span>`).join(''); };
 const mark = cells => { cellsEl.forEach(x => x.classList.remove('sel')); (cells || []).forEach(c => at(c).classList.add('sel')); };
 const g = $('#wsg');
 g.addEventListener('pointerdown', e => { if (over) return; const c = cellAt(e); if (!c) return; start = c; g.setPointerCapture(e.pointerId); mark([c]); e.preventDefault(); });
 g.addEventListener('pointermove', e => { if (!start || over) return; const c = cellAt(e); if (c) mark(line(start, c)); });
 g.addEventListener('pointerup', e => { if (!start || over) return; const c = cellAt(e) || start, cs = line(start, c); start = null; mark(null); if (!cs) return;
  const s = cs.map(x => grid[x[0]][x[1]]).join(''), back = [...s].reverse().join(''), hit = placed.find(p => !found.has(p.w) && (p.w === s || p.w === back));
  if (hit) { found.add(hit.w); hit.cells.forEach(x => at(x).classList.add('fnd')); list(); if (found.size === placed.length) finish(); } });
 const finish = () => { if (over) return; over = true; stop(); placed.filter(p => !found.has(p.w)).forEach(p => p.cells.forEach(x => at(x).classList.add('miss'))); disableAll(el);
  ctx.done(found.size / placed.length * 100, `${found.size} of ${placed.length} words found.`); };
 const stop = timer(el, 90, finish); list();
}};

/* ---- Entertainment: Films explained badly ---- */
M['ent.badly'] = {name:'Films explained badly', how:'Name the film from a terrible description.', run(el, ctx) {
 const qs = ctx.sample(D.BADLY, 5);
 const lev = (a, b) => { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
 const items = qs.map(([t, d]) => { const f = D.FILMS.find(x => x[0] === t), names = [t, ...((f && f[1]) || [])].map(norm);
  return {p: `<span class="bad">“${esc(d)}”</span>`, a: t, recap: `“${esc(d)}”`,
   check: v => { const g = norm(v); return names.some(n => g === n || g.replace(/ /g, '') === n.replace(/ /g, '') || (n.length >= 6 && lev(g, n) <= (n.length >= 12 ? 2 : 1))); }}; });
 ctx.title('Films explained badly', 'Five films described terribly. Type the title. 75 seconds, 20 points each. Small typos are fine. Skip if you are stuck.');
 typed(el, ctx, {items, seconds: 75, per: 20, max: 100, skip: true, label: 'Film title'});
}};

/* ---------- worldwide leaderboard (Supabase) ---------- */
const CFG = window.D7_CONFIG || {};
const LB_ON = !!(CFG.supabaseUrl && CFG.supabaseKey);
let LAST_PCT = null;
const SUPPORT = /^https:\/\/[^\s"'<>]+$/.test(CFG.supportUrl || '') ? CFG.supportUrl : '';
const supportBox = () => SUPPORT ? `<a class="support" href="${esc(SUPPORT)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.4 2.6h1.8c.8-1.4 2.3-2.6 4.4-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" fill="currentColor"/></svg><span><b>Enjoying The Daily Seven?</b><em>It's free and ad-free. Chip in to keep it running.</em></span><strong>Support</strong></a>` : '';

async function rpc(fn, args) {
 const h = {'Content-Type': 'application/json', apikey: CFG.supabaseKey};
 if (/^eyJ/.test(CFG.supabaseKey)) h.Authorization = 'Bearer ' + CFG.supabaseKey;
 const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
 try { const r = await fetch(CFG.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, {method: 'POST', headers: h, body: JSON.stringify(args), signal: ctl.signal});
  const t = await r.text(); if (!r.ok) { let m = ''; try { m = JSON.parse(t).message || ''; } catch (e) {} throw new Error(m || 'HTTP ' + r.status); } return t ? JSON.parse(t) : null; } finally { clearTimeout(to); }
}
function deviceId() { let d = store.get('device', null); if (!d) { d = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); store.set('device', d); } return d; }
function playerName() { let n = store.get('name', null); if (!n) { n = 'Player ' + (1000 + Math.floor(Math.random() * 9000)); store.set('name', n); } return n; }
async function board(total) {
 const el = $('#lb'); if (!el || !LB_ON) return;
 el.hidden = false; el.innerHTML = '<p class="small">Connecting to the worldwide leaderboard…</p>';
 const args = {p_day: TODAY, p_device: deviceId(), p_name: playerName(), p_total: total, p_rounds: S.scores.map(x => x || 0)};
 try {
  await rpc('submit_score', args);
  const st = await rpc('day_stats', {p_day: TODAY, p_device: args.p_device});
  if (!el.isConnected) return;
  const players = +st.players || 0, below = +st.below || 0, rank = (+st.above || 0) + 1;
  const pct = players > 1 ? Math.round(below / (players - 1) * 100) : null; LAST_PCT = pct;
  const top = st.top || [], meIn = top.some(r => r.is_me);
  const PL = []; const row = (r, i) => { PL.push(r); return `<li class="${r.is_me ? 'me' : ''}"><span class="rk">${i}</span><button class="nm pcl" data-p="${PL.length - 1}" title="${esc(T('See {}\'s rounds', r.name))}"><span translate="no">${esc(r.name)}</span>${r.is_me ? ' <em>you</em>' : ''}</button><b>${+r.total}</b></li>`; };
  el.innerHTML = `<div class="lbhead"><div class="pct">${pct == null ? 'First!' : pct + '%'}</div><div><b>${pct == null ? 'You\'re the first player to finish today.' : `You did better than ${pct}% of players today.`}</b><span class="small">Rank ${rank.toLocaleString()} of ${players.toLocaleString()} players worldwide</span></div></div>
   <h3>Today's top 10 · worldwide <span class="small" style="text-transform:none;letter-spacing:0">· tap a name to see their rounds</span></h3><ol class="lbl">${top.map((r, i) => row(r, i + 1)).join('')}${!meIn && st.me ? `<li class="gap">⋯</li>${row({name: st.me.name, total: st.me.total, rounds: st.me.rounds, is_me: true}, rank)}` : ''}</ol>
   <label class="small" for="nmi" style="display:block;margin-top:14px">Your name on the leaderboard · shown publicly, so don't use your full real name</label><form class="row" id="nmf" autocomplete="off" style="margin-top:6px"><input class="inp" id="nmi" maxlength="20" value="${esc(playerName())}" aria-label="Your leaderboard name" style="flex:1 1 180px"><button class="btn ghost">Save name</button></form>`;
  el.querySelectorAll('.pcl').forEach(btn => btn.onclick = () => { const r = PL[+btn.dataset.p]; playerCard(r.name, [{day: TODAY, label: 'Today', rounds: r.rounds && r.rounds.length === 7 ? r.rounds : null}]); });
  $('#nmf').onsubmit = async e => { e.preventDefault(); const v = $('#nmi').value.replace(/[<>]/g, '').trim().slice(0, 20); if (!v) return; store.set('name', v); rpc('league_rename', {p_device: deviceId(), p_name: v}).catch(() => {}); el.querySelector('#nmf button').textContent = 'Saving…'; await board(total); };
 } catch (e) {
  if (el.isConnected) el.innerHTML = '<p class="small">The worldwide leaderboard is unavailable right now. Your score is saved on this device — check back later.</p>';
 }
}

function results() {
 head(-1); const total = S.scores.reduce((a, b) => a + (b || 0), 0);
 if (!S.final) { S.final = true; const st = store.get('stats', {played: 0, streak: 0, best: 0, last: -9}); st.played++; st.streak = st.last === TODAY - 1 ? st.streak + 1 : 1; st.best = Math.max(st.best, total); st.last = TODAY; store.set('stats', st); save(); }
 const st = store.get('stats', {played: 1, streak: 1, best: total});
 const sq = s => s >= 80 ? '🟩' : s >= 40 ? '🟨' : '🟥';
 const share = `${T('The Daily Seven No. {}', NUM)} — ${total}/700\n${S.scores.map(sq).join('')}\nthedailyseven.com`;
 const v = total >= 600 ? 'Off the charts.' : total >= 450 ? 'Seriously strong.' : total >= 300 ? 'Solid run.' : 'Systems recharging — tomorrow brings a new seven.';
 card(`<div class="hero res"><div class="hero-t"><p class="kicker">Today's score · No. ${NUM}</p><div class="big">${total}<small>/700</small></div><p class="lede strong">${v}</p>
  <div class="stats"><div><b>${st.streak}</b><span>Day streak</span></div><div><b>${st.played}</b><span>Played</span></div><div><b>${st.best}</b><span>Best</span></div></div></div>
  <div class="hero-r">${ring(S.scores, total, 'of 700')}</div></div>
  <div class="bars">${LINE.map((k, i) => { const c = k.split('.')[0]; return `<div class="bar" style="--c:${col(c)}"><span>${esc(M[k].name)}</span><div class="tr"><i data-w="${S.scores[i] || 0}"></i></div><b>${S.scores[i] || 0}</b></div>`; }).join('')}</div>
  <section class="lb" id="lb" hidden></section>
  ${supportBox()}
  <div class="row"><button class="btn" id="cp">Copy result</button><a class="btn ghost" href="#leagues">👑 Leagues</a><a class="btn ghost" href="#history">🏆 Past 7 days</a><a class="btn ghost" href="#home">Main menu</a><a class="btn ghost" href="#practice">Keep playing · practice</a><span class="small" id="cd" style="margin-left:auto"></span></div>`);
 requestAnimationFrame(() => document.querySelectorAll('.bar i').forEach(x => x.style.width = x.dataset.w + '%'));
 board(total);
 $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(share + (LAST_PCT != null ? '\n' + T('Better than {}% of players worldwide', LAST_PCT) : '')); $('#cp').textContent = 'Copied!'; } catch (e) { $('#cp').textContent = 'Copy blocked here'; } };
 const tick = () => { const e = $('#cd'); if (!e) return clearInterval(iv); const m = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - new Date(); if (m <= 0) { e.textContent = 'A new seven is ready — refresh!'; return; }
  e.textContent = `Next seven in ${Math.floor(m / 36e5)}h ${String(Math.floor(m % 36e5 / 6e4)).padStart(2, '0')}m ${String(Math.floor(m % 6e4 / 1e3)).padStart(2, '0')}s`; };
 const iv = setInterval(tick, 1000); tick();
}

function lab() {
 practice = true; PR = null; head(-2); $('#pips').innerHTML = '';
 card(`<div class="rhead"><span class="tag" style="--c:var(--cyan)">Game lab</span><span class="small">Practice mode · scores aren't saved</span></div><h2>Every game, any time</h2><p class="lede">Each try deals a random puzzle. Your daily seven is untouched.</p>
  <div class="labgrid">${CATS.map(c => `<div class="labcat" style="--c:${col(c.id)}"><h3>${icon(c.id)}${esc(c.name)}</h3>${c.all.map(m => `<button class="labb" data-k="${c.id}.${m}"><b>${esc(M[c.id + '.' + m].name)}</b><span>${esc(M[c.id + '.' + m].how)}</span></button>`).join('')}</div>`).join('')}</div>
  <div class="row"><a class="link" href="#">← Back to today's seven</a></div>`);
 document.querySelectorAll('.labb').forEach(b => b.onclick = () => labPlay(b.dataset.k));
}
function labPlay(key) {
 const day = Math.floor(Math.random() * 5000); shell(key, 0, 'Game lab'); let fired = false;
 M[key].run($('#stage'), ctxFor(key, 0, day, (score, note) => { if (fired) return; fired = true; verdict(Math.round(clamp(score, 0, 100)), note, 'Back to the lab', lab);
  $('#after .row').insertAdjacentHTML('afterbegin', '<button class="btn ghost" id="again">Another one</button>'); $('#again').onclick = () => labPlay(key); }));
}
window.D7_TEST = {M, CATS, lineup, labPlay, TODAY, playerCard, ctxFor};

/* ---------- unlimited practice: endless random sevens ---------- */
function practiceStart() {
 practice = true; const R = Math.random;
 PR = {line: CATS.map(c => c.id + '.' + c.all[Math.floor(R() * c.all.length)]), days: CATS.map(() => 1000 + Math.floor(R() * 200000)), scores: [], set: (PR ? PR.set : 0) + 1};
 prRound(0);
}
function prRound(i) {
 if (i >= 7) return prResults();
 const key = PR.line[i]; head(i); shell(key, i, `Practice set ${PR.set} · round ${i + 1} of 7`); let fired = false;
 M[key].run($('#stage'), ctxFor(key, i, PR.days[i], (score, note) => { if (fired) return; fired = true; score = Math.round(clamp(score, 0, 100)); PR.scores[i] = score; head(i);
  verdict(score, note, i < 6 ? 'Next round' : 'See your score', () => prRound(i + 1));
  $('#after .row').insertAdjacentHTML('afterbegin', '<a class="btn ghost" href="#">Quit practice</a>'); }));
}
function prResults() {
 head(-1); const total = PR.scores.reduce((a, b) => a + b, 0);
 const pb = store.get('pbest', 0); if (total > pb) store.set('pbest', total); const played = store.get('pplayed', 0) + 1; store.set('pplayed', played);
 card(`<div class="hero res"><div class="hero-t"><p class="kicker">Practice set ${PR.set} · not counted in your streak</p><div class="big">${total}<small>/700</small></div>
  <p class="lede strong">${total > pb && pb ? 'New practice best!' : total >= 450 ? 'Strong set.' : 'Warming up — go again.'}</p>
  <div class="stats"><div><b>${Math.max(pb, total)}</b><span>Practice best</span></div><div><b>${played}</b><span>Sets played</span></div><div><b>${PR.set}</b><span>This session</span></div></div></div>
  <div class="hero-r">${ring(PR.scores, total, 'of 700')}</div></div>
  <div class="bars">${PR.line.map((k, i) => `<div class="bar" style="--c:${col(k.split('.')[0])}"><span>${esc(M[k].name)}</span><div class="tr"><i data-w="${PR.scores[i]}"></i></div><b>${PR.scores[i]}</b></div>`).join('')}</div>
  ${supportBox()}
  <div class="row"><button class="btn" id="again7">Play another seven</button><a class="link" href="#lab">Pick a game in the lab</a><a class="link" href="#">Back to today's daily</a></div>`);
 requestAnimationFrame(() => document.querySelectorAll('.bar i').forEach(x => x.style.width = x.dataset.w + '%'));
 $('#again7').onclick = practiceStart;
}



/* ---------- player cards: tap a name to see their round-by-round scores ---------- */
function playerCard(name, entries, start) {
 // entries: [{day, label, rounds (array of 7) or null}]
 const old = $('#pcard'); if (old) old.remove();
 let at = start == null ? Math.max(0, entries.findIndex(e => e.rounds)) : start;
 document.body.insertAdjacentHTML('beforeend', `<div class="pcwrap" id="pcard" role="dialog" aria-modal="true" aria-labelledby="pcn"><div class="pc"><button class="pcx" id="pcx" aria-label="Close">✕</button><div id="pcb"></div></div></div>`);
 const close = () => { const w = $('#pcard'); if (w) w.remove(); document.removeEventListener('keydown', esc_); };
 const esc_ = e => { if (e.key === 'Escape') close(); };
 document.addEventListener('keydown', esc_);
 $('#pcard').onclick = e => { if (e.target.id === 'pcard') close(); }; $('#pcx').onclick = close;
 const draw = () => {
  const e = entries[at], line = e.day === TODAY ? LINE : lineup(e.day), mine = e.day === TODAY && S && S.scores.length ? S.scores : null;
  const total = e.rounds ? e.rounds.reduce((a, b) => a + (+b || 0), 0) : 0;
  const tabs = entries.length > 1 ? `<div class="pctabs">${entries.map((x, k) => `<button class="${k === at ? 'on' : ''}" data-k="${k}" ${x.rounds ? '' : 'disabled'}>${esc(x.label)}${x.rounds ? `<b>${x.rounds.reduce((a, b) => a + (+b || 0), 0)}</b>` : '<b>–</b>'}</button>`).join('')}</div>` : '';
  $('#pcb').innerHTML = `<p class="kicker">${esc(e.day === TODAY ? 'Today · No. ' + NUM : fmtDay(e.day) + ' · No. ' + (e.day + 1))}</p><h2 id="pcn" translate="no">${esc(name)}</h2>${tabs}
   ${e.rounds ? `<div class="pctot"><b>${total}</b><span>/700</span>${mine && e.day === TODAY ? `<em>You: ${mine.reduce((a, b) => a + (b || 0), 0)}${S.scores.length < 7 ? ' so far' : ''}</em>` : ''}</div>
   <div class="pcrows">${line.map((k, i) => { const c = k.split('.')[0], cat = CATS.find(x => x.id === c), sc = +e.rounds[i] || 0, me = mine && mine[i] != null ? mine[i] : null;
    return `<div class="pcr" style="--c:${col(c)}"><span class="pci">${icon(c)}</span><span class="pcg"><em>${esc(cat.name)}</em><b>${esc(M[k] ? M[k].name : '')}</b></span><span class="pcbar"><i style="width:${sc}%"></i>${me != null ? `<u style="left:${me}%" title="You: ${me}"></u>` : ''}</span><strong>${sc}</strong></div>`; }).join('')}</div>
   ${mine ? '<p class="small">The white tick on each bar is your score.</p>' : ''}` : '<p class="lede">No game played that day.</p>'}`;
  $('#pcb').querySelectorAll('.pctabs button').forEach(b => b.onclick = () => { at = +b.dataset.k; draw(); });
 };
 draw(); $('#pcx').focus({preventScroll: true});
}
/* ---------- leaderboard history: the top 10 for each of the last seven days ---------- */
function history() {
 practice = false; PR = null; load(); head(-2); $('#pips').innerHTML = '';
 const days = [...Array(7)].map((_, i) => TODAY - i), loc = 'en-GB', cache = {}, dev = LB_ON ? deviceId() : null; let at = 0;
 card(`<div class="rhead"><span class="tag" style="--c:#ffd54a">🏆 Leaderboard</span><span class="small">Past 7 days · worldwide</span></div><h2>Leaderboard history</h2>
  <p class="lede">The top 10 for each of the last seven days. Tap a name to see their rounds.</p>
  <div class="pctabs" id="hd">${days.map((d, k) => `<button data-k="${k}">${k ? esc(dayDate(d).toLocaleDateString(loc, {weekday: 'short'})) : 'Today'}<b>${dayDate(d).getDate()}</b></button>`).join('')}</div>
  <section class="lb" id="hb"></section><div class="row"><a class="btn ghost" href="#home">Main menu</a></div>`);
 if (!LB_ON) { $('#hb').innerHTML = '<p class="small">The worldwide leaderboard is unavailable right now. Please try again later.</p>'; return; }
 const draw = async () => {
  const k = at, d = days[k], el = $('#hb'); if (!el) return;
  $('#hd').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.k === k));
  const title = `<h3>${k === 0 ? 'Today' : k === 1 ? 'Yesterday' : esc(fmtDay(d))} · No. ${d + 1}</h3>`;
  if (!cache[d]) el.innerHTML = title + '<p class="small">Loading…</p>';
  let st; try { st = cache[d] || (cache[d] = await rpc('day_stats', {p_day: d, p_device: dev})); } catch (e) { if (at === k && el.isConnected) el.innerHTML = title + '<p class="small">Couldn\'t load this day. Check your connection and try again.</p>'; return; }
  if (at !== k || !el.isConnected) return;
  const players = +st.players || 0, top = st.top || [], rank = (+st.above || 0) + 1, meIn = top.some(r => r.is_me), PL = [];
  const row = (r, i) => { PL.push(r); return `<li class="${r.is_me ? 'me' : ''}"><span class="rk">${i}</span><button class="nm pcl" data-p="${PL.length - 1}" title="${esc(T('See {}\'s rounds', r.name))}"><span translate="no">${esc(r.name)}</span>${r.is_me ? ' <em>you</em>' : ''}</button><b>${+r.total}</b></li>`; };
  const meLine = st.me ? `You scored ${+st.me.total} · rank ${rank.toLocaleString(loc)} of ${players.toLocaleString(loc)}` : (k === 0 ? 'You haven\'t finished today\'s seven yet.' : 'You didn\'t play this day.');
  el.innerHTML = title + (players ? `<p class="small">${players === 1 ? '1 player' : `${players.toLocaleString(loc)} players`} · ${meLine}</p>
   <ol class="lbl">${top.map((r, i) => row(r, i + 1)).join('')}${!meIn && st.me ? `<li class="gap">⋯</li>${row({name: st.me.name, total: st.me.total, rounds: st.me.rounds, is_me: true}, rank)}` : ''}</ol>`
   : `<p class="small">${k === 0 ? 'No scores yet today.' : 'No scores for this day.'}</p>`);
  el.querySelectorAll('.pcl').forEach(b => b.onclick = () => { const r = PL[+b.dataset.p]; playerCard(r.name, [{day: d, label: fmtDay(d), rounds: r.rounds && r.rounds.length === 7 ? r.rounds : null}]); });
 };
 $('#hd').querySelectorAll('button').forEach(b => b.onclick = () => { at = +b.dataset.k; draw(); });
 draw();
}
/* ---------- private leagues: weekly totals, Monday to Sunday ---------- */
const dayDate = d => new Date(2026, 0, 1 + d);
const fmtDay = d => dayDate(d).toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'});
const LG_ERR = {'no such league': 'No league has that code. Check it and try again.', 'league full': 'That league is full (50 players max).',
 'too many leagues joined': "You're in 20 leagues already. Leave one first.", 'too many leagues created': "You've already created 10 leagues.", 'wrong day': "Your device's date looks wrong. Check it and refresh."};
const lgErr = e => LG_ERR[String(e && e.message || '')] || "Couldn't reach the leagues right now. Check your connection and try again.";
const lgShell = (title, body) => { practice = false; PR = null; load(); head(-2); $('#pips').innerHTML = '';
 card(`<div class="rhead"><span class="tag" style="--c:var(--pink)">👑 Leagues</span><span class="small">Private · weekly</span></div><h2>${title}</h2>${body}`); };
const lgOff = () => lgShell('Leagues', '<p class="lede">Leagues aren\'t available right now. Please try again later.</p><div class="row"><a class="link" href="#home">← Main menu</a></div>');

async function leaguesHome() {
 if (!LB_ON) return lgOff();
 lgShell('Leagues', `<p class="lede">Make a private league for friends, family or work. Everyone plays the normal daily seven, your scores add up from Monday to Sunday, and the top scorer is crowned champion when the week ends.</p>
  <div id="lgl" class="lgl"><p class="small">Loading your leagues…</p></div>
  <div class="lgforms"><form id="lgc" class="lgbox" autocomplete="off"><h3>Create a league</h3><input class="inp" id="lgcn" maxlength="30" placeholder="League name, e.g. The Whelans" aria-label="League name"><button class="btn">Create league</button></form>
  <form id="lgj" class="lgbox" autocomplete="off"><h3>Join a league</h3><input class="inp code" id="lgjc" maxlength="6" placeholder="6-character code" aria-label="League code" autocapitalize="characters" spellcheck="false"><button class="btn ghost">Join</button></form></div>
  <form id="lgn" class="row" autocomplete="off" style="margin-top:14px"><label class="small" for="lgnm" style="flex:1 1 100%">Your name in leagues (also used on the worldwide leaderboard)</label><input class="inp" id="lgnm" maxlength="20" value="${esc(playerName())}" style="flex:1 1 180px"><button class="btn ghost">Save name</button></form>
  <p class="toast" id="lgt" aria-live="polite"></p><div class="row"><a class="link" href="#home">← Main menu</a></div>`);
 const msg = t => { $('#lgt').textContent = t; };
 $('#lgc').onsubmit = async e => { e.preventDefault(); const n = $('#lgcn').value.trim(); if (!n) return msg('Give your league a name first.'); msg('Creating…');
  try { const r = await rpc('league_create', {p_device: deviceId(), p_league: n, p_name: playerName(), p_day: TODAY}); location.hash = '#league/' + r.code; } catch (err) { msg(lgErr(err)); } };
 $('#lgj').onsubmit = e => { e.preventDefault(); const c = $('#lgjc').value.replace(/[^a-z0-9]/gi, '').toUpperCase(); if (c.length !== 6) return msg('League codes are 6 characters.'); location.hash = '#join/' + c; };
 $('#lgn').onsubmit = async e => { e.preventDefault(); const v = $('#lgnm').value.replace(/[<>]/g, '').trim().slice(0, 20); if (!v) return; store.set('name', v); msg('Saving…');
  try { await rpc('league_rename', {p_device: deviceId(), p_name: v}); msg('Name saved.'); } catch (err) { msg(lgErr(err)); } };
 try { const ls = await rpc('my_leagues', {p_device: deviceId(), p_day: TODAY}); const el = $('#lgl'); if (!el) return;
  el.innerHTML = ls && ls.length ? `<h3>Your leagues</h3>${ls.map(l => `<a class="lgitem" href="#league/${esc(l.code)}"><b translate="no">${esc(l.name)}</b><span>${+l.members} player${+l.members === 1 ? '' : 's'} · you: ${(+l.my_total).toLocaleString()} this week</span><em>›</em></a>`).join('')}`
   : '<p class="small">You\'re not in any leagues yet. Create one below, or join with a code from a friend.</p>';
 } catch (err) { const el = $('#lgl'); if (el) el.innerHTML = `<p class="small">${esc(lgErr(err))}</p>`; }
}

async function leagueView(code) {
 if (!LB_ON) return lgOff();
 lgShell('Loading league…', '<p class="small">Fetching this week\'s standings…</p>');
 let v; try { v = await rpc('league_view', {p_code: code, p_device: deviceId(), p_day: TODAY}); }
 catch (err) { if (/not a member/.test(err.message)) { location.replace('#join/' + code); return; } return lgShell('League', `<p class="lede">${esc(lgErr(err))}</p><div class="row"><a class="link" href="#leagues">← Your leagues</a></div>`); }
 if (location.hash !== '#league/' + code) return;
 const ws = +v.week_start, end = dayDate(ws + 7), left = end - new Date(), ti = TODAY - ws;
 const ends = left > 0 ? `Ends in ${Math.floor(left / 864e5)}d ${Math.floor(left % 864e5 / 36e5)}h` : 'Week over: refresh to see the champion';
 const mem = v.members || []; let rank = 0, prev = null;
 const rows = mem.map((m, i) => { if (m.total !== prev) { rank = i + 1; prev = m.total; }
  const days = (m.days || []).map((d, k) => `<span class="${d == null ? (k >= ti ? 'fut' : 'miss') : d >= 560 ? 'hi' : d >= 280 ? 'mid' : 'lo'}${k === ti ? ' today' : ''}" title="${fmtDay(ws + k)}: ${d == null ? (k >= ti ? 'still to come' : 'not played') : d}">${d == null ? (k >= ti ? '' : '–') : d}</span>`).join('');
  const crowns = +m.titles ? `<i class="ttl" title="${m.titles} weekly title${m.titles > 1 ? 's' : ''}">👑${m.titles > 1 ? '×' + m.titles : ''}</i>` : '';
  return `<li class="${m.is_me ? 'me' : ''}${rank === 1 && m.total > 0 ? ' lead' : ''}"><span class="rk">${rank}</span><button class="nm pcl" data-m="${i}" title="${esc(T('See {}\'s rounds', m.name))}"><span translate="no">${esc(m.name)}</span>${m.is_me ? ' <em>you</em>' : ''} ${crowns}</button><span class="lgd">${days}</span><b>${(+m.total).toLocaleString()}</b></li>`; }).join('');
 const ch = v.champions || [];
 const champ = ch.length ? `<div class="champ"><span class="cr">👑</span><div><b>${ch.length > 1 ? 'Joint champions' : 'Last week\'s champion'}</b><span>${ch.map(c => esc(c.name)).join(' & ')} · ${(+ch[0].total).toLocaleString()} points</span></div></div>`
  : (+v.start_week < ws ? '' : '<p class="small">The first champion is crowned when this week ends on Sunday at midnight.</p>');
 const link = `https://thedailyseven.com/#join/${v.code}`;
 lgShell(`<span translate="no">${esc(v.name)}</span>`, `<p class="lede">${fmtDay(ws)} – ${fmtDay(ws + 6)} · <b>${ends}</b>. Your daily scores add up all week; the top total is crowned champion.</p>${champ}
  <div class="lgtable"><div class="lghead"><span></span><span>Player · tap for rounds</span><span class="lgd">${T('MTWTFSS').split('').map((d, k) => `<span class="${k === ti ? 'today' : ''}">${d}</span>`).join('')}</span><b>Week</b></div><ol class="lgrows">${rows}</ol></div>
  ${S.scores.length < 7 && ti >= 0 && ti < 7 ? `<div class="row"><a class="btn" href="#">Play today's seven to add to your total</a></div>` : ''}
  <div class="invite"><div><b>Invite friends</b><span>Code <strong class="code">${esc(v.code)}</strong> · or send the link</span></div><button class="btn" id="lgs">Share invite</button><button class="btn ghost" id="lgcp">Copy link</button></div>
  <p class="toast" id="lgt" aria-live="polite"></p>
  <div class="row"><a class="link" href="#leagues">← Your leagues</a><button class="link danger" id="lglv" style="margin-left:auto">Leave league</button></div>`);
 document.querySelectorAll('.lgrows .pcl').forEach(btn => btn.onclick = () => { const m = mem[+btn.dataset.m], R = m.rounds || [];
  const entries = [0, 1, 2, 3, 4, 5, 6].filter(k => ws + k <= TODAY).map(k => ({day: ws + k, label: T('MTWTFSS')[k] + ' ' + dayDate(ws + k).getDate(), rounds: R[k] && R[k].length === 7 ? R[k] : null}));
  let st = -1; for (let k = entries.length - 1; k >= 0; k--) if (entries[k].rounds) { st = k; break; }
  playerCard(m.name, entries.length ? entries : [{day: TODAY, label: 'Today', rounds: null}], st < 0 ? entries.length - 1 : st); });
 const msg = t => { $('#lgt').textContent = t; };
 const text = T('Join my league "{}" on The Daily Seven! Seven mini-games a day, scores add up all week. Code: {}', v.name, v.code);
 $('#lgcp').onclick = async () => { try { await navigator.clipboard.writeText(link); msg('Invite link copied.'); } catch (e) { msg('Copy blocked here. The code is ' + v.code + '.'); } };
 $('#lgs').onclick = async () => { if (navigator.share) { try { await navigator.share({title: T('The Daily Seven league'), text, url: link}); } catch (e) {} } else $('#lgcp').click(); };
 let sure = false; $('#lglv').onclick = async () => { if (!sure) { sure = true; $('#lglv').textContent = 'Tap again to leave'; return; }
  try { await rpc('league_leave', {p_code: v.code, p_device: deviceId()}); location.hash = '#leagues'; } catch (err) { msg(lgErr(err)); } };
}

async function leagueJoin(code) {
 if (!LB_ON) return lgOff();
 lgShell('Join a league', '<p class="small">Looking up the league…</p>');
 let p = null; try { p = await rpc('league_peek', {p_code: code}); } catch (err) { return lgShell('Join a league', `<p class="lede">${esc(lgErr(err))}</p><div class="row"><a class="link" href="#leagues">← Leagues</a></div>`); }
 if (!p) return lgShell('Join a league', `<p class="lede">No league has the code <b>${esc(code)}</b>. Check it with whoever sent it.</p><div class="row"><a class="link" href="#leagues">← Leagues</a></div>`);
 try { await rpc('league_view', {p_code: code, p_device: deviceId(), p_day: TODAY}); location.replace('#league/' + code); return; } catch (e) {}
 lgShell(`Join ${esc(p.name)}?`, `<p class="lede">${+p.members} player${+p.members === 1 ? '' : 's'} so far. Play the daily seven as normal: your scores add up from Monday to Sunday, and the week's top total is crowned champion.</p>
  <form id="lgjf" class="row" autocomplete="off"><label class="small" for="lgjn" style="flex:1 1 100%">Your name in the league</label><input class="inp" id="lgjn" maxlength="20" value="${esc(playerName())}" style="flex:1 1 180px"><button class="btn">Join league</button></form>
  <p class="toast" id="lgt" aria-live="polite"></p><div class="row"><a class="link" href="#leagues">← Leagues</a></div>`);
 $('#lgjf').onsubmit = async e => { e.preventDefault(); const n = $('#lgjn').value.replace(/[<>]/g, '').trim().slice(0, 20) || playerName(); store.set('name', n); $('#lgt').textContent = 'Joining…';
  try { await rpc('league_join', {p_code: code, p_device: deviceId(), p_name: n}); location.hash = '#league/' + code; } catch (err) { $('#lgt').textContent = lgErr(err); } };
}

function footerSupport() { const f = document.querySelector('footer'); if (SUPPORT && f && !f.querySelector('.fs')) f.insertAdjacentHTML('beforeend', ` · <a class="fs" href="${esc(SUPPORT)}" target="_blank" rel="noopener">Support the game</a>`); }
footerSupport();
function route() { const h = location.hash, lm = h.match(/^#(league|join)\/([A-Za-z0-9]{6})$/);
 if (h === '#leagues') return leaguesHome(); if (h === '#history') return history(); if (lm) return lm[1] === 'league' ? leagueView(lm[2].toUpperCase()) : leagueJoin(lm[2].toUpperCase());
 if (location.hash === '#practice') return practiceStart(); if (location.hash === '#lab') return lab(); if (location.hash === '#home') return start(); practice = false; PR = null; load(); if (S.scores.length >= 7) results(); else start(); }
window.addEventListener('hashchange', route);
route();
})();
