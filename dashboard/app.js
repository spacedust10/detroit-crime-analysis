/* The page around the figures: chapters, overview, index by skill, controls, tooltips, theme. */
const CH = [
  { id: 'place', name: 'Where', q: 'Where is crime reported?', p: 'The same reports by kind of crime, as land, by precinct and by neighborhood.' },
  { id: 'hot', name: 'Hot spots', q: 'Which hot spots are real?', p: 'A busy-looking map is not proof. Three statistical tests and one clustering method check what is left after chance.' },
  { id: 'liquor', name: 'Liquor licenses', q: 'Do liquor licenses go with crime?', p: 'A common claim, tested against all 1,977 licenses in the city.' },
  { id: 'time', name: 'When', q: 'When is crime reported?', p: 'Seasons, weekdays and hours, what was reported, and how well the past repeats itself.' },
  { id: 'next', name: 'Forecasts', q: 'Can it be predicted?', p: 'A statistical model (SARIMAX) against a neural network (LSTM), both tested on periods they had not been trained on.' },
  { id: 'data', name: 'Data quality', q: 'Can the data be trusted?', p: 'The checks behind everything else: where positions come from, which columns are copies, and what is missing.' },
];
const SKILLS = { clean: 'Data cleaning', map: 'Mapping', cluster: 'Clustering', stats: 'Spatial statistics', series: 'Time series', model: 'Forecasting' };
const FOUND = [['hot', 'skyline', 'Real hot spots are rare', 'Only 31 of 1,639 city squares pass a strict test, 27 of them downtown or in Midtown.'], ['data', 'corners', 'A few corners dominate', 'The busiest tenth of corners holds 37% of all reports.'], ['liquor', 'link', 'Liquor licenses explain little', 'Without ten central squares, the correlation drops from 0.50 to 0.35.'], ['time', 'seasons', 'Summers are busiest', 'Reports peak every July or August. Spikes at noon and midnight are partly paperwork.'], ['next', 'score', 'The simpler model wins on direction', 'SARIMAX calls the next move right 79% of the time, the LSTM 48%. A coin gets 50%.']];
const still = matchMedia('(prefers-reduced-motion: reduce)'), seen = new Set(); let timers = {}, watch = null, skill = '';
FIGS.forEach((f) => { f.st = Object.fromEntries([...(f.ctl || []), ...(f.range ? [f.range] : [])].map((c) => [c.key, c.value])); Object.assign(f, NOTES[f.id]); });
const fig = (id) => FIGS.find((f) => f.id === id), word = (v, f) => (typeof v === 'string' ? v : v[f.word ? f.word(f.st) : f.st.v ?? f.st.by]);
const table = (rows) => `<div class="scroll"><table><thead><tr>${rows[0].map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c, i) => `<${i ? 'td' : 'th'}>${typeof c === 'number' && !/^(19|20)\d\d$/.test(c) ? c.toLocaleString('en-US') : esc(c)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table></div>`;

function figure(f) {
  /* a legend that is also the control: one row per group, its color once, then its members */
  const press = (c, [v, t]) => `<button data-k="${c.key}" data-v="${v}">${t}</button>`, groups = (c) => `<div class="groups" role="group" aria-label="${c.label}">${c.legend.map((a, g) => `<div><i style="background:var(--${KIND[g]})"></i>${a.map((v) => press(c, c.options.find(([o]) => o === v))).join('')}</div>`).join('')}</div>`;
  const ctl = (f.ctl || []).map((c) => `<div class="ctl" role="group" aria-label="${c.label}"><span>${c.label}</span>${f.play?.key === c.key ? '<button class="play" data-play></button>' : ''}${(c.legend ? c.options.slice(0, 1) : c.options).map((o) => press(c, o)).join('')}</div>${c.legend ? groups(c) : ''}`).join(''), r = f.range;
  return `<article class="fig" id="${f.id}"><h3>${esc(f.h)}</h3><div class="show">${ctl}${r ? `<div class="ctl run">${f.play ? '<button class="play" data-play></button>' : ''}<label><span>${r.label} <output></output></span><input type="range" min="${r.min}" max="${r.max}" step="${r.step || 1}" aria-label="${r.label}"></label></div>` : ''}<div class="plot"></div><div class="key"></div>${f.now ? '<p class="now" aria-live="polite"></p>' : ''}</div><div class="text"><p>${esc(f.p)}</p><p class="read"><b>How to read it.</b> <span></span></p>${f.notes.map(([k, v]) => `<p><b>${k}.</b> ${esc(v)}${/[.?]$/.test(v) ? '' : '.'}</p>`).join('')}<ul class="tech" aria-label="Built with">${f.tech.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div><details data-d="table"><summary>Data table</summary><div></div></details></article>`;
}
function paint(f) {
  const el = $(`#${f.id}`); if (!el) return; const box = $('.plot', el); if (!box.clientWidth) return; f.draw ? f.draw(box, f.st) : stage(f, box, f.st, f.on);
  $('.read span', el).textContent = word(f.read, f); if (f.now) $('.now', el).textContent = f.now(f.st);
  const k = f.key?.(f.st) || []; $('.key', el).innerHTML = typeof k === 'string' ? `<span>Fewer reports</span><i class="ramp" style="background:linear-gradient(90deg,${k === 'ramp' ? [0, 0.5, 1].map(ramp) : [mix(C.lo, C[k], 0.15), C[k]]})"></i><span>More</span>` : k.map(([c, t]) => `<span>${c ? `<i style="background:${c}"></i>` : ''}${t}</span>`).join('');
  el.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(f.st[b.dataset.k]) === b.dataset.v)); if (f.range) { const v = f.st[f.range.key]; $('input', el).value = v; $('input', el).setAttribute('aria-valuetext', f.range.show(v)); $('output', el).textContent = f.range.show(v); } if (f.play) button(f);
  const d = $('[data-d="table"]', el); if (d.open) $('div', d).innerHTML = table(f.rows(f.st));
}
/* the text flows around its chart: try a few widths and keep the one that leaves the least empty space */
function settle(f) {
  const el = $(`#${f.id}`), show = $('.show', el); show.style.width = ''; paint(f); if (innerWidth <= 1000) return; let best = [Infinity];
  for (const part of [0.64, 0.58, 0.7, 0.52, 0.76, 0.46]) { show.style.width = `${part * 100}%`; paint(f); const gap = show.getBoundingClientRect().bottom - $('.text', el).getBoundingClientRect().bottom, empty = Math.max(0, gap) * (1 - part); if (empty < best[0] - 6) best = [empty, part]; if (empty < 12) break; }
  show.style.width = `${best[1] * 100}%`; paint(f);
}
const button = (f) => { const b = $(`#${f.id} .play`); if (b) { b.textContent = timers[f.id] ? 'Pause' : 'Play'; } };
/* some figures run through their steps once and rest, the others go round until they are paused or leave the screen */
const held = new Set();
function play(f) {
  const { seq, pace, loop } = f.play, k = f.play.key || f.range.key; clearTimeout(timers[f.id]); if (!loop) f.st[k] = seq[0];
  const go = () => { const i = seq.indexOf(f.st[k]) + 1; if (i === seq.length && !loop) return stop(f); f.st[k] = seq[i % seq.length]; timers[f.id] = setTimeout(go, pace); paint(f); };
  timers[f.id] = setTimeout(go, pace); paint(f); button(f);
}
const stop = (f) => { clearTimeout(timers[f.id]); timers[f.id] = 0; button(f); };
function onScreen(f, on) {
  if (on) live.get(f.id)?.view?.wake(); if (!f.play || still.matches) return;
  if (f.play.loop) { if (!on) stop(f); else if (!held.has(f.id) && !timers[f.id]) play(f); } else if (on && !seen.has(f.id)) { seen.add(f.id); play(f); }
}

const overview = () => `<section class="intro"><div><h1 tabindex="-1">What nine years of crime reports say about Detroit</h1><p>750,650 police reports from 2016 to 2025, checked, mapped, tested and used to train two forecasting models. Every figure comes with its method, its libraries and its limits.</p><p class="go"><a class="button" href="#/place">Start with the map</a><a href="#index">Find a method or skill</a></p></div><figure><div id="hero"></div><figcaption>Every dot is a street corner with at least one report.</figcaption></figure></section>
<section><h2>What came out of it</h2><ol class="found">${FOUND.map(([c, f, n, t]) => `<li><a href="#/${c}/${f}"><b>${n}</b><span>${t}</span></a></li>`).join('')}</ol></section>
<section id="index"><h2>All ${FIGS.length} figures, by question or by skill</h2><div class="ctl" role="group" aria-label="Skill"><span>Skill</span><button data-skill="">All</button>${Object.entries(SKILLS).map(([k, t]) => `<button data-skill="${k}">${t}</button>`).join('')}</div><div class="index">${CH.map((c) => `<div data-ch="${c.id}"><h3><a href="#/${c.id}">${c.q}</a></h3><ul>${FIGS.filter((f) => f.ch === c.id).map((f) => `<li data-s="${f.skill}"><a href="#/${c.id}/${f.id}">${f.name}</a><span>${esc(f.tech.slice(0, 2).join(', '))}</span></li>`).join('')}</ul></div>`).join('')}</div></section>
<section class="about"><h2>How it was made</h2><dl><dt>Data</dt><dd>City of Detroit police incident records and liquor licenses, August 2016 to October 24, 2025.</dd><dt>Analysis</dt><dd>One Jupyter notebook in Python: pandas, GeoPandas, SciPy, scikit-learn, PySAL, statsmodels and Keras.</dd><dt>This page</dt><dd>Plain JavaScript, SVG, canvas and WebGL. No chart library.</dd><dt>Keep in mind</dt><dd>These are reports, not crimes. Places with more visitors or more police can have more of them, and nothing here says how safe a person is.</dd></dl></section>`;
const chapter = (c, i) => `<header class="ch"><h1 tabindex="-1">${c.q}</h1><p>${c.p}</p></header><div>${FIGS.filter((f) => f.ch === c.id).map(figure).join('')}</div><nav class="next" aria-label="Next question">${CH[i + 1] ? `<a href="#/${CH[i + 1].id}"><span>Next question</span><b>${CH[i + 1].q}</b></a>` : '<a href="#/"><span>That was the last one</span><b>Back to the overview</b></a>'}</nav>`;
function hero() { const b = $('#hero'); if (b?.clientWidth) { b.replaceChildren(); cityMap(b, 'Map of Detroit drawn by its crime reports', { lines: false, paint(g, P, s, o) { KP.forEach((p, i) => { const v = Math.sqrt(KN[i] / KN[NC - 1]), [x, y] = P(...p); g.beginPath(); g.arc(x, y, (0.55 + v * 5) * o.w / 760, 0, 7); g.fillStyle = ramp(0.3 + v); g.fill(); }); } }); } }
function pick() { document.querySelectorAll('[data-skill]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.skill === skill)); document.querySelectorAll('[data-s]').forEach((l) => { l.hidden = !!skill && l.dataset.s !== skill; }); document.querySelectorAll('[data-ch]').forEach((d) => { d.hidden = !$('li:not([hidden])', d); }); }
let here = null; const shown = () => FIGS.filter((f) => f.ch === here);
function route(first) {
  const [, c = '', f] = (location.hash.match(/^#\/(\w*)\/?(\w*)/) || []), i = CH.findIndex((x) => x.id === c), now = i < 0 ? '' : c; if (location.hash === '#index' && here === '') return;
  if (now !== here) { shown().forEach(stop); closeStages(); here = now; $('main').innerHTML = i < 0 ? overview() : chapter(CH[i], i); document.title = `${i < 0 ? 'Detroit crime analysis' : CH[i].q}${i < 0 ? '' : ' | Detroit crime analysis'}`; document.querySelectorAll('#nav a').forEach((a) => (a.hash === `#/${now}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))); $('#nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); all(); pick(); scrollTo(0, 0); if (!first && !f) $('h1').focus({ preventScroll: true });
    watch?.disconnect(); watch = new IntersectionObserver((es) => es.forEach((e) => onScreen(fig(e.target.closest('.fig').id), e.isIntersecting)), { threshold: 0.3 }); shown().filter((g) => g.play || g.on).forEach((g) => watch.observe($(`#${g.id} .plot`))); }
  if (location.hash === '#index') $('#index')?.scrollIntoView(); else if (f) $(`#${f}`)?.scrollIntoView();
}
const all = () => { hero(); shown().forEach(settle); };

$('#nav').innerHTML = `<a href="#/">Overview</a>${CH.map((c) => `<a href="#/${c.id}">${c.name}</a>`).join('')}`;
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('skill' in b.dataset) { skill = b.dataset.skill; pick(); return; } const el = b.closest('.fig'), f = el && fig(el.id); if (!f) return; if (b.dataset.k) { const c = f.ctl.find((x) => x.key === b.dataset.k); f.st[c.key] = c.options.find(([v]) => String(v) === b.dataset.v)[0]; timers[f.id] && f.play.loop ? play(f) : paint(f); } else if ('play' in b.dataset) { if (timers[f.id]) { held.add(f.id); stop(f); } else { held.delete(f.id); play(f); } } });
document.addEventListener('input', (e) => { const el = e.target.closest('.fig'); if (!el || e.target.type !== 'range') return; const f = fig(el.id); f.st[f.range.key] = +e.target.value; if (timers[f.id] && f.play.loop) play(f); else { if (f.play) stop(f); paint(f); } });
document.addEventListener('toggle', (e) => { if (e.target.dataset?.d === 'table' && e.target.open) { const f = fig(e.target.closest('.fig').id); $('div', e.target).innerHTML = table(f.rows(f.st)); } }, true);
const over = (e) => { const t = $('#tip'), m = e.target.closest?.('[data-t]'), h = e.buttons && e.type !== 'pointerdown' ? '' : m ? m.dataset.t : e.target.hit ? e.target.hit(e.offsetX, e.offsetY) : ''; t.hidden = !h; if (h) { t.innerHTML = h; const r = t.getBoundingClientRect(); t.style.left = `${clamp(e.clientX + 14, 8, innerWidth - r.width - 8)}px`; t.style.top = `${e.clientY + 18 + r.height > innerHeight ? e.clientY - r.height - 12 : e.clientY + 18}px`; } };
document.addEventListener('pointermove', over); document.addEventListener('pointerdown', over); addEventListener('scroll', () => { $('#tip').hidden = true; }, { passive: true });
const theme = (t) => { if (t) document.documentElement.dataset.theme = t; readColors(); document.querySelectorAll('.race').forEach((r) => r.remove()); recolorStages(); all(); };
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('theme', t); } catch {} theme(t); };
let t0; try { t0 = localStorage.getItem('theme'); } catch {} let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; all(); } }); addEventListener('hashchange', () => route());
if (t0) document.documentElement.dataset.theme = t0; readColors(); route(true); document.fonts?.ready.then(all);
