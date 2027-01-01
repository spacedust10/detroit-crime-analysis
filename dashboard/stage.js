/* The drawing surface of a moving figure: two canvases in its card, zoom buttons, and hands that turn, slide and zoom it. */
const live = new Map();

/* Draws figure `f` into `box`. The first call opens a view, later calls only send it the new state. */
function stage(f, box, st, engine) {
  let v = live.get(f.id);
  if (!v || v.box !== box) live.set(f.id, v = openStage(f, box, engine));
  if (!v.view) return;
  if (v.w !== box.clientWidth) fitStage(f, v);
  const state = JSON.stringify(st);
  if (v.state !== state) { v.state = state; v.view.set(v.changed(st)); }
  v.view.redraw();
}

function openStage(f, box, engine) {
  const turns = engine === solids || f.turn;
  box.innerHTML = `<div class="stage"><canvas></canvas><canvas class="marks" ${turns ? 'tabindex="0"' : ''} role="img" aria-label="${esc(f.name)}. ${turns ? 'Arrow keys turn it, shift and arrow keys move it, plus and minus zoom. ' : ''}The data table below has the numbers."></canvas>${turns ? '<div class="zoom"><button data-z="1.3" aria-label="Zoom in">+</button><button data-z=".77" aria-label="Zoom out">−</button><button data-z="0">Reset view</button></div>' : ''}</div>${turns ? `<p class="hint">${matchMedia('(pointer: coarse)').matches ? 'Drag to turn. Tap it first, then use two fingers to move and zoom.' : 'Drag to turn, shift and drag to move. Click it, then scroll to zoom.'}</p>` : ''}`;
  const [cv, marks] = box.querySelectorAll('canvas'), v = { box, cv, marks, w: 0, state: '', last: {} };
  v.changed = (st) => { const k = Object.keys(st).filter((n) => st[n] !== v.last[n]); v.last = { ...st }; return k; };
  v.view = engine(f, cv, marks);
  if (!v.view) { box.innerHTML = '<p class="hint">This figure needs WebGL, which is turned off here. The data table below has its numbers.</p>'; return v; }
  marks.hit = v.view.hit;
  if (turns) hands(marks, v.view, $('.zoom', box));
  return v;
}

function fitStage(f, v) {
  const w = v.w = v.box.clientWidth, h = Math.round(f.tall ? f.tall(w) : clamp(w * 0.66, 290, 560)), q = Math.min(2, devicePixelRatio || 1);
  for (const c of [v.cv, v.marks]) { c.width = w * q; c.height = h * q; c.style.width = `${w}px`; c.style.height = `${h}px`; }
  $('.stage', v.box).style.height = `${h}px`;
  v.view.resize(w, h, q);
}

function closeStages() { live.forEach((v) => v.view?.close()); live.clear(); }
const recolorStages = () => live.forEach((v) => { v.state = ''; });

/* A page has to stay scrollable, so the wheel zooms only after a click on the figure, until the pointer leaves. Pinching always zooms. */
function hands(cv, view, buttons) {
  const held = new Map(); let awake = false;
  const rouse = (on) => { awake = on; cv.style.touchAction = on ? 'none' : 'pan-y'; };
  rouse(false);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.offsetX, e.offsetY]); rouse(true); });
  const drop = (e) => held.delete(e.pointerId);
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
  cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !held.size) rouse(false); });
  cv.addEventListener('blur', () => rouse(false));
  cv.addEventListener('pointermove', (e) => {
    const p = held.get(e.pointerId); if (!p) return;
    const n = [e.offsetX, e.offsetY], dx = n[0] - p[0], dy = n[1] - p[1], other = [...held].find(([k]) => k !== e.pointerId)?.[1];
    held.set(e.pointerId, n);
    if (other) {
      const d = (a) => Math.hypot(a[0] - other[0], a[1] - other[1]) || 1;
      view.zoomAt(d(n) / d(p), (n[0] + other[0]) / 2, (n[1] + other[1]) / 2); view.slide(dx / 2, dy / 2);
    } else if (e.shiftKey || e.buttons & 6) view.slide(dx, dy); else view.turn(dx, dy);
  });
  cv.addEventListener('wheel', (e) => {
    const pinch = e.ctrlKey || e.metaKey; if (!awake && !pinch) return;
    e.preventDefault(); view.zoomAt(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (pinch ? 0.01 : 0.0016)), e.offsetX, e.offsetY);
  }, { passive: false });
  cv.addEventListener('dblclick', (e) => view.zoomAt(1.8, e.offsetX, e.offsetY));
  cv.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (k) { e.preventDefault(); e.shiftKey ? view.slide(k[0] * 40, k[1] * 40) : view.turn(k[0] * 24, k[1] * 20); } else if (e.key === '+' || e.key === '=') view.zoomAt(1.25); else if (e.key === '-') view.zoomAt(0.8);
  });
  buttons.addEventListener('click', (e) => { const z = e.target.dataset.z; if (z === '0') view.home(); else if (z) view.zoomAt(+z); });
}
