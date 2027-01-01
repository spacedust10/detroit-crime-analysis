/* Numbers, place names and the few drawing helpers that all figures share. */
const $ = (q, el = document) => el.querySelector(q), sum = (a) => a.reduce((x, y) => x + y, 0), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = (n) => Math.round(n).toLocaleString('en-US'), pct = (v, d = 0) => `${(v * 100).toFixed(d)}%`, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`), reports = (n) => `${fmt(n)} ${Math.round(n) === 1 ? 'report' : 'reports'}`, card = (t, ...l) => `<b>${esc(t)}</b>${l.map((x) => `<br>${esc(x)}`).join('')}`, tip = (...a) => `data-t="${esc(card(...a))}"`;
const K = D.corners, NC = K.length, KN = K.map((k) => sum(k.slice(5))), ALL = sum(KN), YEARS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const TYPES = ['Property', 'Violent', 'Vandalism', 'Drugs', 'Everything else'], TT = TYPES.map((_, j) => sum(K.map((k) => k[5 + j])));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/* ---------- colors come from the page's CSS, so both themes stay in one place ---------- */
const C = {}, RGB = {}; let SHADES; /* hex for charts, 0 to 1 for the graphics card */
function readColors() { const s = getComputedStyle(document.documentElement); ['panel', 'ink', 'soft', 'line', 'land', 'edge', 'main', 'mark', 'quiet', 'lo', 'mid', 'hi', 'plate', 'clay', 'a', 'b', 'c', 'd'].forEach((n) => { C[n] = s.getPropertyValue(`--${n}`).trim(); RGB[n] = rgb(C[n]).map((v) => v / 255); }); SHADES = Array.from({ length: 65 }, (_, i) => rgb(ramp(i / 64)).map((v) => v / 255)); }
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join('')}`; }, ramp = (t) => (t < 0.5 ? mix(C.lo, C.mid, t * 2) : mix(C.mid, C.hi, t * 2 - 1));
const shade = (t) => SHADES[Math.round(clamp(t || 0, 0, 1) * 64)], blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1)), FONT = () => getComputedStyle(document.body).fontFamily;
/* gray shows an amount, a hue shows which group it is: one per kind of crime, and the rest stays gray */
const GROUP = ['a', 'b', 'c', 'main']; /* the four largest DBSCAN groups; no fourth hue stays distinct for color blind readers */
const KIND = ['a', 'b', 'c', 'd', 'main'], tint = (k, t) => (k < 0 ? shade(t) : blend(RGB.lo, RGB[KIND[k]], 0.15 + 0.85 * t));
/* a second mark keeps the meaning without color: a hole for a category, a stroke for a minus sign */
const HOLE = (c) => `linear-gradient(${C.panel}, ${C.panel}) 50% / 5px 5px no-repeat ${c}`, DOTTED = () => `radial-gradient(circle, ${C.mark} 40%, transparent 48%) 0 50% / 6px 6px repeat-x`, STROKE = (c) => `linear-gradient(135deg, transparent 44%, ${C.panel} 44% 56%, transparent 56%) ${c}`;

/* ---------- the city: one unit is about 2.4 km ---------- */
const S0 = 12 / 29200, at = (u, v) => [(u * 0.739 - 14800) * S0, -(v - 10300) * S0], METERS = 1.11 / S0, KP = K.map((k) => at(k[0], k[1]));
const PLATES = D.prec.flatMap(([id, rings]) => rings.map((r) => ({ id: +id, p: r.map((q) => at(q[0], q[1])) }))), PID = [...new Set(PLATES.map((p) => p.id))].sort((a, b) => a - b), pad = (i) => String(i).padStart(2, '0');
const PC = Object.fromEntries(PID.map((id) => { const a = KP.filter((_, i) => K[i][4] === id); return [id, [sum(a.map((p) => p[0])) / a.length, sum(a.map((p) => p[1])) / a.length]]; }));
const EDGE = [0, 1].map((j) => { const a = PLATES.flatMap((q) => q.p.map((p) => p[j])); return [Math.min(...a), Math.max(...a)]; });
const cornerName = (i) => K[i][2].map((s) => D.streets[s]).join(' & ');
const HX = {}; function hexes(meters) { /* corners gathered into hexagons, `meters` from side to side */
  return (HX[meters] ??= (() => { const w = meters / METERS, h = w * Math.sqrt(3) / 2, o = new Map(); K.forEach((k, i) => { const [x, z] = KP[i], r0 = Math.round(z / h); let best = null; for (const r of [r0 - 1, r0, r0 + 1]) { const c = Math.round(x / w - (r & 1) / 2), cx = (c + (r & 1) / 2) * w, d = (cx - x) ** 2 + (r * h - z) ** 2; if (!best || d < best[0]) best = [d, `${c},${r}`, cx, r * h]; } let e = o.get(best[1]); if (!e) o.set(best[1], e = { x: best[2], z: best[3], v: [0, 0, 0, 0, 0], n: 0, top: i }); for (let j = 0; j < 5; j++) e.v[j] += k[5 + j]; e.n += KN[i]; if (KN[i] > KN[e.top]) e.top = i; }); return { w, a: [...o.values()] }; })());
}
const G = D.grid, NG = G.length, GP = G.map((g) => at(g[0], g[1])), GW = [500 * 0.739 * S0, 500 * S0], GMAX = Math.max(...G.map((g) => g[2])), LISA = ['No clear pattern', 'Busy among busy', 'Quiet among busy', 'Quiet among quiet', 'Busy among quiet'];
const hoodOf = (x, z) => { let b = 1e9, r = 0; KP.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (K[i][3] >= 0 && d < b) { b = d; r = K[i][3]; } }); return D.hoodNames[r]; }, GH = {}, gridHood = (i) => (GH[i] ??= hoodOf(...GP[i]));
const moran = (v) => { const m = sum(v) / NG; let a = 0, b = 0; v.forEach((x, i) => { let l = 0; for (let j = i * 8; j < i * 8 + 8; j++) l += v[D.nb[j]] - m; a += (x - m) * l / 8; b += (x - m) ** 2; }); return a / b; };

/* ---------- DBSCAN groups, named after where they are ---------- */
const GSIZE = D.lab.map((l) => { const o = []; l.forEach((x) => { if (x >= 0) o[x] = (o[x] || 0) + 1; }); return o; }), NOISE = D.lab.map((l) => l.filter((x) => x < 0).length), EPS = D.eps.map((e) => Math.round(e * 11100) * 10);
function who(e, g) { const [h, n, p, share, [u, v], s] = D.who[e][g], nm = h.map((i) => (i < 0 ? 'the city edge' : D.hoodNames[i])), a = v > 14300 ? 'north' : v < 8800 ? 'south' : '', b = u < 14800 ? 'west' : u > 24500 ? 'east' : '', side = a + b, lean = share.map((x, j) => [x / (TT[j] / ALL), j]).filter((x) => x[1] < 4).sort((x, y) => y[0] - x[0])[0];
  return { name: n > 2 ? `${nm[0]}, ${nm[1]}${n > 12 ? ` and ${n - 2} more` : ''}` : nm.join(' and '), short: n > 12 ? `${nm[0]} and ${n - 1} more` : nm[0], side: side ? `${side[0].toUpperCase()}${side.slice(1)} side` : 'Center of town', hoods: n, precincts: `${p.length > 1 ? 'precincts' : 'precinct'} ${list([...p].sort((x, y) => x - y))}`, street: D.streets[s], n: GSIZE[e][g], lean: lean[0] > 1.15 ? `${TYPES[lean[1]].toLowerCase()} ${lean[0].toFixed(1)} times the city's share` : 'an ordinary mix of crime', at: at(u, v) }; }
const whoCard = (e, g) => { if (g < 0) return card('In no group', 'Too few reports close by'); const w = who(e, g); return card(`Group ${g + 1}: ${w.name}`, `${w.side}, ${w.precincts}`, `Main street ${w.street}`, `${fmt(w.n)} of 20,000 sampled reports`, `Mix: ${w.lean}`); };

/* ---------- time ---------- */
const MO = D.monthly, TEST = 77, moLabel = (i) => `${MON[(i + 7) % 12]} ${2016 + Math.floor((i + 7) / 12)}`, weekDate = (i) => { const d = new Date(`${D.weekStart}T00:00Z`); d.setUTCDate(d.getUTCDate() + 7 * i); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); };
const pearson = (x, y) => { const n = x.length, mx = sum(x) / n, my = sum(y) / n; let a = 0, b = 0, c = 0; x.forEach((v, i) => { a += (v - mx) * (y[i] - my); b += (v - mx) ** 2; c += (y[i] - my) ** 2; }); return { r: a / Math.sqrt(b * c), slope: a / b, zero: my - a / b * mx }; };
const ranks = (v) => { const ix = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]), o = []; for (let i = 0; i < ix.length;) { let j = i; while (j < ix.length && ix[j][0] === ix[i][0]) j++; for (let k = i; k < j; k++) o[ix[k][1]] = (i + j - 1) / 2; i = j; } return o; };
const acf = (v, k) => { const m = sum(v) / v.length; let a = 0, b = 0; v.forEach((x, i) => { b += (x - m) ** 2; if (i >= k) a += (x - m) * (v[i - k] - m); }); return a / b; };
const pacf = (v, n) => { const r = Array.from({ length: n + 1 }, (_, k) => acf(v, k)), o = [1]; let f = []; for (let k = 1; k <= n; k++) { const a = (r[k] - sum(f.map((p, j) => p * r[k - 1 - j]))) / (1 - sum(f.map((p, j) => p * r[j + 1]))); f = [...f.map((p, j) => p - a * f[k - 2 - j]), a]; o.push(a); } return o; };
const weekTrue = D.weekly.slice(-85), weekGuess = weekTrue.map((v, i) => v - D.errW[i]), monthTrue = MO.slice(TEST), monthGuess = monthTrue.map((v, i) => v - D.errM[i]);
function score(y, e) { const n = y.length, m = sum(y) / n, p = y.map((v, i) => v - e[i]); let up = 0; for (let i = 1; i < n; i++) up += (y[i] > y[i - 1]) === (p[i] > p[i - 1]); return { mean: m, mae: sum(e.map(Math.abs)) / n, rmse: Math.sqrt(sum(e.map((v) => v * v)) / n), r2: 1 - sum(e.map((v) => v * v)) / sum(y.map((v) => (v - m) ** 2)), up: up / (n - 1), mape: sum(e.map((v, i) => Math.abs(v / y[i]))) / n }; }

/* ---------- drawing ---------- */
const lin = (a, b, c, d) => (v) => c + (v - a) / (b - a) * (d - c), T = (x, y, s, a = 'start', cls = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}"${cls ? ` class="${cls}"` : ''}>${esc(s)}</text>`;
const svg = (box, h, inner, label) => { box.innerHTML = `<svg width="${box.clientWidth}" height="${h}" role="img" aria-label="${esc(label)}">${inner}</svg>`; };
const gridY = (ticks, y, x0, x1, f = fmt) => ticks.map((v) => `<line x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}" class="${v === 0 ? 'base' : 'grid'}"/>${T(x0 - 8, y(v) + 4, f(v), 'end')}`).join('');
const path = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(''), line = (pts, c, extra = '') => `<path d="${path(pts)}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" ${extra}/>`;
const column = (x, y, w, h, c) => { const r = Math.min(3, w / 2, h); return `<path d="M${x} ${y + h}v${r - h}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${c}"/>`; }; /* rounded at the value, square on the baseline */
const hover = (n, x, w, y0, y1, t) => Array.from({ length: n }, (_, i) => `<rect class="hit" x="${(x(i) - w / 2).toFixed(1)}" y="${y0}" width="${w.toFixed(1)}" height="${y1 - y0}" ${t(i)}/>`).join('');
const hbars = (box, rows, max, label) => { box.innerHTML = `<div class="hbars" role="img" aria-label="${esc(label)}">${rows.map(([n, v, c, show, t]) => `<div class="hb" ${t}><span>${esc(n)}</span><i><u style="width:${v / max * 100}%;background:${c}"></u></i><b>${show}</b></div>`).join('')}</div>`; };
/* a flat city map; `paint(g, P, s)` draws on it, `hit(x, z)` names what is under the pointer */
function cityMap(box, label, { paint, hit, lines = true, land = true, pad: m = 6 }) {
  const w = box.clientWidth, s = (w - 2 * m) / (EDGE[0][1] - EDGE[0][0]), h = Math.ceil((EDGE[1][1] - EDGE[1][0]) * s + 2 * m), q = Math.min(3, devicePixelRatio || 1), cv = document.createElement('canvas'), g = cv.getContext('2d'), P = (x, z) => [m + (x - EDGE[0][0]) * s, m + (z - EDGE[1][0]) * s];
  cv.width = w * q; cv.height = h * q; cv.style.cssText = `width:${w}px;height:${h}px`; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', label); g.scale(q, q); g.font = `600 ${w < 420 ? 11 : 12.5}px ${getComputedStyle(document.body).fontFamily}`;
  const trace = (p) => { g.beginPath(); p.forEach((a, i) => g[i ? 'lineTo' : 'moveTo'](...P(...a))); g.closePath(); }; if (land) PLATES.forEach((p) => { trace(p.p); g.fillStyle = C.land; g.fill(); g.strokeStyle = C.land; g.stroke(); });
  const text = (t, x, z, o = {}) => { const [a, b] = P(x, z), l = g.measureText(t).width / 2 + 4; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = o.halo || C.panel; g.fillStyle = o.color || C.ink; const X = clamp(a, l, w - l), Y = Math.max(13, b + (o.dy || 0)); g.strokeText(t, X, Y); g.fillText(t, X, Y); return [X - l, Y - 12, X + l, Y + 4]; };
  const edges = () => lines && PLATES.forEach((p) => { trace(p.p); g.strokeStyle = C.edge; g.lineWidth = 1; g.stroke(); }); paint(g, P, s, { g, P, text, trace, edges, w, h }); if (hit) cv.hit = (x, y) => hit((x - m) / s + EDGE[0][0], (y - m) / s + EDGE[1][0], s); box.replaceChildren(cv);
}
const hexPath = (g, [x, y], r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; g[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a)); } g.closePath(); };
const closest = (pts, x, z, max) => { let b = max * max, r = -1; pts.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < b) { b = d; r = i; } }); return r; };
const hexMap = (box, label, meters, color, t) => { const q = hexes(meters), pts = (q.pts ??= q.a.map((h) => [h.x, h.z])); cityMap(box, label, { paint(g, P, s, { edges }) { q.a.forEach((h) => { const c = color(h); if (c) { hexPath(g, P(h.x, h.z), q.w * s / Math.sqrt(3) * 0.96); g.fillStyle = c; g.fill(); } }); edges(); }, hit: (x, z) => { const i = closest(pts, x, z, q.w * 0.62); return i < 0 ? '' : t(q.a[i]); } }); };
const squareMap = (box, label, color, t, after) => cityMap(box, label, { paint(g, P, s, o) { G.forEach((v, i) => { const c = color(v, i); if (!c) return; const [x, y] = P(GP[i][0] - GW[0] / 2, GP[i][1] - GW[1] / 2); g.fillStyle = c; g.fillRect(x, y, GW[0] * s - 0.6, GW[1] * s - 0.6); }); o.edges(); after?.(g, P, s, o); }, hit: (x, z) => { const i = closest(GP, x, z, GW[1] * 0.75); return i < 0 ? '' : t(G[i], i); } });
/* names on a map, skipping any that would cover an earlier one */
const labels = (o, items) => { const used = []; items.forEach(([t, x, z, l]) => { const P = o.g.measureText(t).width / 2 + 4, [a, b] = o.P(x, z), c = clamp(a, P, o.w - P), r = [c - P, b - 12, c + P, b + 4]; if (used.some((u) => u[0] < r[2] && u[2] > r[0] && u[1] < r[3] && u[3] > r[1])) return; used.push(o.text(t, x, z, l)); }); };
