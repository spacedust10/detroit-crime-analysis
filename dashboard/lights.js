/* Figures made of lights. A figure says where each of up to 20,000 lights goes, the graphics card flies them there. */
const LIGHTS = 20000, GOLD = Math.PI * (3 - Math.sqrt(5));
const LUCK = Float32Array.from({ length: LIGHTS }, ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(7));
const LIGHT_VS = `attribute vec4 p0,c0,p1,c1;attribute float d;uniform float t,dpr,sway,deep;uniform vec4 cam;uniform vec2 mid,res;uniform vec3 view;varying vec4 c;varying float R;
void main(){float k=smoothstep(0.,1.,clamp(t*1.45-d*.45,0.,1.));vec4 p=mix(p0,p1,k);c=mix(c0,c1,k);float s=sin(k*3.14159)*sway;p.xy+=s*vec2(cos(d*40.),sin(d*40.));
float x=p.x*cam.w-p.y*cam.z,y=p.x*cam.z+p.y*cam.w;float yy=y*cam.y-p.z*cam.x,dep=y*cam.x+p.z*cam.y;float f=1500./max(300.,1500.-dep);
vec2 q=mid+view.xy+view.z*f*vec2(x,yy);gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,deep*clamp(-dep/2000.,-.99,.99),1.);
float r=max(0.,p.w)*f*sqrt(view.z);R=r*dpr;gl_PointSize=c.a<.004||r<.02?0.:2.*(R+1.);}`;
const LIGHT_FS = `precision highp float;varying vec4 c;varying float R;void main(){float a=(1.-smoothstep(R-.6,R+.6,length(gl_PointCoord*2.-1.)*(R+1.)))*c.a;if(a<.02)discard;gl_FragColor=vec4(c.rgb*a,a);}`;

function lights(f, cv, marks) {
  const gl = cv.getContext('webgl', { antialias: false }), g2 = marks.getContext('2d'); if (!gl) return null;
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, LIGHT_VS], [gl.FRAGMENT_SHADER, LIGHT_FS]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(prog, o); });
  gl.linkProgram(prog); gl.useProgram(prog);
  const U = Object.fromEntries(['t', 'dpr', 'sway', 'deep', 'cam', 'mid', 'res', 'view'].map((n) => [n, gl.getUniformLocation(prog, n)])), buffers = [0, 1, 2].map(() => gl.createBuffer());
  const attr = (b, n, size, stride, at) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[b]); const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, at); };
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers[2]); gl.bufferData(gl.ARRAY_BUFFER, LUCK, gl.STATIC_DRAW);
  attr(2, 'd', 1, 0, 0); attr(0, 'p0', 4, 32, 0); attr(0, 'c0', 4, 32, 16); attr(1, 'p1', 4, 32, 0); attr(1, 'c1', 4, 32, 16);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);

  const A = new Float32Array(LIGHTS * 8), B = new Float32Array(LIGHTS * 8), who = new Int32Array(LIGHTS).fill(-1);
  const rest = { tilt: f.turn?.[1] || 0, yaw: f.turn?.[0] || 0, x: 0, y: 0, zoom: 1 }, drop = f.turn?.[2] || 0 /* how far down the ground sits, as a share of the height */, cam = { ...rest, tilt: 0, yaw: 0 }, goal = { ...rest };
  let W = 0, H = 0, dpr = 1, T = 1, began = 0, lasts = 1, sway = 0, first = true, awake = false, hit = -1, asked = 0, last = 0;

  /* ---------- what a figure can use to place its lights, in pixels from the middle ---------- */
  const S = { w: 0, h: 0, small: false, n: 0,
    put(x, y, r, c, a = 1, z = 0, id = 0) { if (this.n < LIGHTS) { B.set([x, y, z, r, c[0], c[1], c[2], a], this.n * 8); who[this.n++] = id; } },
    at(u, v) { const s = this.scale(); return [(u * 0.739 - 14800) * s, -(v - 10300) * s]; },
    scale() { return Math.min(this.w / 29200, this.h / 20300); },
    /* lights along a line, evenly by length */
    path(pts, n, r, c, a = 1, id = (i) => i) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); let j = 1; n = Math.round(n); for (let i = 0; i < n; i++) { const d = i / (n - 1) * L.at(-1); while (j < L.length - 1 && L[j] < d) j++; const t = (d - L[j - 1]) / (L[j] - L[j - 1] || 1), p = pts[j - 1], q = pts[j]; this.put(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, r, c, a, 0, id(t < 0.5 ? j - 1 : j)); } },
    dots(pts, c, id) { this.path(pts, this.w / 5, 1.9, c, 1, id); }, // the second series is dotted, so it never depends on its shade
    disc(n, x, y, gap, c, id) { for (let i = 0; i < n; i++) { const r = gap * 0.55 * Math.sqrt(i + 0.5), t = i * GOLD; this.put(x + r * Math.cos(t), y + r * Math.sin(t), gap * 0.42, c, 1, 0, id); } },
    plot(x0, x1, y0, y1) { const L = -this.w / 2 + 46, R = this.w / 2 - 10, top = -this.h / 2 + 26, bottom = this.h / 2 - 34; return { L, R, T: top, B: bottom, x: lin(x0, x1, L, R), y: lin(y0, y1, bottom, top) }; } };
  function project(x, y, z = 0) {
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), st = Math.sin(cam.tilt), ct = Math.cos(cam.tilt), X = x * cy - y * sy, Y = x * sy + y * cy, p = 1500 / Math.max(300, 1500 - (Y * st + z * ct));
    return [W / 2 + cam.x + cam.zoom * p * X, H / 2 + cam.y + cam.zoom * p * (Y * ct - z * st), p];
  }
  const pen = {
    text(s, x, y, o = {}) { const p = project(x, y, o.z || 0), px = p[0] + (o.dx || 0), py = p[1] + (o.dy || 0); g2.font = `${o.weight || 450} ${o.size || 12.5}px ${FONT()}`; g2.textAlign = o.align || 'center'; g2.textBaseline = 'middle'; g2.lineWidth = 4; g2.lineJoin = 'round'; g2.strokeStyle = C.panel; g2.strokeText(s, px, py); g2.fillStyle = o.color || C.soft; g2.fillText(s, px, py); },
    line(pts, o = {}) { g2.beginPath(); pts.forEach((p, i) => { const q = project(...p); g2[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g2.setLineDash(o.dash || []); g2.lineWidth = o.width || 1; g2.strokeStyle = o.color || C.line; g2.stroke(); g2.setLineDash([]); },
    grid(p, values, show = fmt) { values.forEach((v) => { this.line([[p.L, p.y(v)], [p.R, p.y(v)]]); this.text(show(v), p.L - 8, p.y(v), { align: 'right' }); }); } };

  /* freeze the lights where they are, so that a new flight starts from there */
  function settle() { for (let i = 0; i < LIGHTS; i++) { const t = clamp(T * 1.45 - LUCK[i] * 0.45, 0, 1), k = t * t * (3 - 2 * t); if (k > 0) for (let o = i * 8; o < i * 8 + 8; o++) A[o] += (B[o] - A[o]) * k; } }
  function fly(ms, wave) {
    settle(); S.n = 0; who.fill(-1); f.build(S, f.st);
    for (let i = S.n; i < LIGHTS; i++) { const o = i * 8; for (let k = 0; k < 7; k++) B[o + k] = A[o + k]; B[o + 3] = B[o + 7] = 0; }
    [A, B].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); });
    T = 0; began = performance.now(); lasts = still.matches ? 1 : ms; sway = wave * W / 1000; hit = -1; ask();
  }
  const ask = () => { asked ||= requestAnimationFrame(frame); };
  function frame(now) {
    asked = 0; if (!awake || !W) return; const dt = Math.min(50, now - last || 16); last = now; let moving = T < 1;
    T = clamp((performance.now() - began) / lasts, 0, 1); if (T === 1) first = false;
    const e = still.matches ? 1 : 1 - Math.exp(-dt / (first ? 420 : 90)); for (const k in cam) { const d = goal[k] - cam[k]; if (Math.abs(d) > 1e-4) moving = true; cam[k] += d * e; }
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(...RGB.panel, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl[f.turn ? 'enable' : 'disable'](gl.DEPTH_TEST);
    gl.uniform1f(U.t, T); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.sway, sway); gl.uniform1f(U.deep, f.turn ? 1 : 0); gl.uniform4f(U.cam, Math.sin(cam.tilt), Math.cos(cam.tilt), Math.sin(cam.yaw), Math.cos(cam.yaw)); gl.uniform2f(U.mid, W / 2, H / 2); gl.uniform2f(U.res, W, H); gl.uniform3f(U.view, cam.x, cam.y, cam.zoom); gl.drawArrays(gl.POINTS, 0, LIGHTS);
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, W, H); g2.globalAlpha = first ? Math.max(0, T * 2 - 1) : 1; f.mark?.(pen, S, f.st);
    if (hit >= 0) { const p = project(...B.subarray(hit * 8, hit * 8 + 3)); g2.beginPath(); g2.arc(p[0], p[1], B[hit * 8 + 3] * p[2] * Math.sqrt(cam.zoom) + 4, 0, 7); g2.lineWidth = 1.5; g2.strokeStyle = C.ink; g2.stroke(); }
    if (moving) ask();
  }
  const hold = () => { goal.zoom = clamp(goal.zoom, 0.5, 8); goal.tilt = clamp(goal.tilt, 0, 3.1); goal.x = clamp(goal.x, -W * goal.zoom, W * goal.zoom); goal.y = clamp(goal.y, -H * goal.zoom, H * goal.zoom); first = false; ask(); };

  return { S,
    /* numbers on a slider change fast and a little, everything else is a flight */
    set(keys) { if (!awake || !W) return; const slides = !first && keys.length === 1 && keys[0] === f.range?.key; fly(first ? 1900 : slides ? Math.min(420, (f.play?.pace || 420) * 1.7) : 850, slides ? 0 : first ? 46 : 20); },
    resize(w, h, q) { W = w; H = h; dpr = q; rest.y = goal.y = cam.y = drop * h; S.small = w < 600; S.w = w - (f.turn ? 20 : 0); S.h = h - (f.turn ? 40 : 0); if (awake) fly(200, 0); },
    wake() { if (awake) return; awake = true; for (let i = 0; i < LIGHTS; i++) { const r = H * 0.42 * Math.cbrt(LUCK[i]), z = 2 * LUCK[(i * 7 + 3) % LIGHTS] - 1, q = Math.sqrt(1 - z * z); A.set([r * q * Math.cos(i * GOLD), r * z, r * q * Math.sin(i * GOLD), 1.4, ...shade(0.2 + LUCK[i] * 0.6), 0.8], i * 8); } B.set(A); fly(1900, 46); },
    turn(dx, dy) { goal.yaw -= dx * 0.006; goal.tilt -= dy * 0.006; hold(); },
    slide(dx, dy) { goal.x += dx; goal.y += dy; hold(); },
    zoomAt(k, x = W / 2, y = H / 2) { const z = clamp(goal.zoom * k, 0.5, 8) / goal.zoom; goal.x = (x - W / 2) * (1 - z) + goal.x * z; goal.y = (y - H / 2) * (1 - z) + goal.y * z; goal.zoom *= z; hold(); },
    home() { goal.yaw = rest.yaw + Math.round((cam.yaw - rest.yaw) / (2 * Math.PI)) * 2 * Math.PI; Object.assign(goal, { tilt: rest.tilt, x: 0, y: rest.y, zoom: 1 }); ask(); },
    hit(mx, my) {
      let best = 16, at = -1; if (T < 1) return '';
      for (let i = 0; i < S.n; i++) { const o = i * 8; if (B[o + 7] < 0.05) continue; const p = project(B[o], B[o + 1], B[o + 2]), d = Math.max(0, Math.hypot(p[0] - mx, p[1] - my) - B[o + 3] * p[2] * Math.sqrt(cam.zoom)); if (d < best) { best = d; at = i; } }
      if (at !== hit) { hit = at; ask(); } return at < 0 ? '' : f.tip(who[at], f.st);
    },
    redraw: ask, close() { awake = false; cancelAnimationFrame(asked); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
