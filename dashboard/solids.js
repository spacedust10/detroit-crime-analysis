/* Figures made of solid shapes, with one lamp, real shadows and a camera that goes anywhere. WebGL 2, no libraries. */
const SHAPE = {}, unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mid = (a, b, t) => a + (b - a) * t;

/* ---------- shapes: unit sized, standing on y = 0, corners listed counter-clockwise from above ---------- */
const tri = (o, a, b, c, n) => [a, b, c].forEach((p) => o.push(...p, ...n)), quad = (o, a, b, c, d, n) => { tri(o, a, b, c, n); tri(o, a, c, d, n); };
function prism(pts, tris, smooth) {
  const o = [], n = pts.length;
  tris.forEach((t) => { tri(o, ...t.map((i) => [pts[i][0], 1, pts[i][1]]), [0, 1, 0]); tri(o, ...[t[0], t[2], t[1]].map((i) => [pts[i][0], 0, pts[i][1]]), [0, -1, 0]); });
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], m = unit([a[1] - b[1], 0, b[0] - a[0]]), na = smooth ? [a[0] * 2, 0, a[1] * 2] : m, nb = smooth ? [b[0] * 2, 0, b[1] * 2] : m; [[a, 0, na], [b, 0, nb], [b, 1, nb], [a, 0, na], [b, 1, nb], [a, 1, na]].forEach(([p, y, k]) => o.push(p[0], y, p[1], ...k)); }
  return o;
}
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
function ears(p) { // ear clipping; the outlines have a few hundred points, so the slow way is fine
  const id = p.map((_, i) => i), out = [], turn = (a, b, c) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]), s = Math.sign(area(p)); let guard = 0;
  while (id.length > 3 && guard++ < 9000) { let cut = false; for (let i = 0; i < id.length; i++) { const a = id[(i + id.length - 1) % id.length], b = id[i], c = id[(i + 1) % id.length]; if (turn(a, b, c) * s <= 0 || id.some((k) => k !== a && k !== b && k !== c && turn(a, b, k) * s >= 0 && turn(b, c, k) * s >= 0 && turn(c, a, k) * s >= 0)) continue; out.push([a, b, c]); id.splice(i, 1); cut = true; break; } if (!cut) id.splice(0, 1); }
  return [...out, id];
}
const circle = (n, off = 0) => Array.from({ length: n }, (_, i) => [0.5 * Math.cos(-(i + off) * Math.PI * 2 / n), 0.5 * Math.sin(-(i + off) * Math.PI * 2 / n)]), fan = (n) => Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]);
SHAPE.box = () => prism([[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]], [[0, 1, 2], [0, 2, 3]]);
SHAPE.cell = SHAPE.box;
SHAPE.cyl = () => prism(circle(40), fan(40), true);
SHAPE.hex = () => prism(circle(6, 0.5), fan(6));
SHAPE.floor = () => { const o = []; quad(o, [-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60], [0, 1, 0]); return o; };
/* one hour of a 24 hour clock face, pointing away from the viewer */
SHAPE.petal = () => { const o = [], r0 = 0.9, r1 = 4.3, w = Math.PI / 24 * 0.84, n = 4, P = (r, a, y) => [r * Math.sin(a), y, -r * Math.cos(a)], N = (a, s) => [s * Math.sin(a), 0, -s * Math.cos(a)];
  for (let i = 0; i < n; i++) { const a = mid(-w, w, i / n), b = mid(-w, w, (i + 1) / n); quad(o, P(r0, a, 1), P(r1, a, 1), P(r1, b, 1), P(r0, b, 1), [0, 1, 0]); quad(o, P(r1, a, 0), P(r1, b, 0), P(r1, b, 1), P(r1, a, 1), N((a + b) / 2, 1)); quad(o, P(r0, a, 0), P(r0, b, 0), P(r0, b, 1), P(r0, a, 1), N((a + b) / 2, -1)); }
  [[-w, -1], [w, 1]].forEach(([a, s]) => quad(o, P(r0, a, 0), P(r1, a, 0), P(r1, a, 1), P(r0, a, 1), [s * Math.cos(a), 0, s * Math.sin(a)])); return o; };
/* the precincts as a plate to stand things on */
const PLATE = PLATES.map((q, i) => { const p = Math.hypot(q.p[0][0] - q.p.at(-1)[0], q.p[0][1] - q.p.at(-1)[1]) < 1e-6 ? q.p.slice(0, -1) : q.p; SHAPE[`plate${i}`] = () => { const r = area(p) > 0 ? [...p].reverse() : p; return prism(r, ears(r)); }; return p; });
function cityPlate(m, lines) { PLATE.forEach((p, i) => { m.add(`plate${i}`, 0, -0.12, 0, 1, 0.12, 1, RGB.plate); if (lines) p.forEach((a, j) => { const b = p[(j + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.03) m.box((a[0] + b[0]) / 2, -0.01, (a[1] + b[1]) / 2, l, 0.016, 0.018, RGB.clay, -1, Math.atan2(b[1] - a[1], b[0] - a[0])); }); }); }

/* ---------- shaders ---------- */
const SOLID_VS = `#version 300 es
in vec3 aP,aN;in vec4 iA,sA,iB,sB;in vec3 cA,cB;uniform float uT;uniform mat4 uM;out vec3 vW,vN,vC;flat out int vId;
void main(){float k=clamp(uT*(1.+sA.w)-sA.w*fract(sin(dot(iB.xz,vec2(12.9,78.2)))*43758.5),0.,1.);k=k*k*(3.-2.*k);vec4 i=mix(iA,iB,k);vec3 s=max(mix(sA.xyz,sB.xyz,k),vec3(1e-4));
float c=cos(i.w),q=sin(i.w);vec3 p=aP*s,n=normalize(aN/s);p=vec3(p.x*c-p.z*q,p.y,p.x*q+p.z*c);vN=vec3(n.x*c-n.z*q,n.y,n.x*q+n.z*c);
vW=p+i.xyz;vC=mix(cA,cB,k);vId=int(sB.w);gl_Position=mix(sA.y,sB.y,k)<4e-4?vec4(2.,2.,2.,1.):uM*vec4(vW,1.);}`;
const SOLID_FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 vW,vN,vC;flat in int vId;uniform int uMode;uniform vec3 uSun,uEye,uBg;uniform float uDark;uniform mat4 uL;uniform sampler2DShadow uS;out vec4 o;
float lit(vec3 p,vec3 n){vec4 q=uL*vec4(p+n*.035,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;float a=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)a+=texture(uS,vec3(s.xy+vec2(x,y)*1.1/2048.,s.z-.0012));return a/9.;}
void main(){if(uMode==1){o=vec4(1.);return;}if(uMode==2){int i=vId+1;o=vec4(float(i&255),float((i>>8)&255),float((i>>16)&255),255.)/255.;return;}
if(uMode==3){float s=lit(vW,vec3(0.,1.,0.)),r=1.-smoothstep(9.,17.,length(vW.xz));o=vec4(uBg*mix(1.,mix(.8,1.,s),r),1.);return;}
vec3 n=normalize(vN);float nl=max(dot(n,uSun),0.),s=nl>0.?lit(vW,n):0.;vec3 e=normalize(uEye-vW);float shine=pow(max(dot(n,normalize(e+uSun)),0.),42.)*.1*s;
float sky=.5+.5*n.y,l=uDark>.5?mix(.34,.47,sky)+.66*nl*s:mix(.6,.72,sky)+.36*nl*s;l*=mix(.9,1.,smoothstep(0.,.5,vW.y));o=vec4(vC*l+shine+(1.-uDark)*.17*nl*s,1.);}`;
const SUN = unit([-0.5, 0.86, 0.52]), FOV = 28 * Math.PI / 180, ROW = 22; // numbers per solid: place and turn, size and delay, the same again for the goal, two colors

function solids(f, cv, marks) {
  const gl = cv.getContext('webgl2', { antialias: true }), g2 = marks.getContext('2d'); if (!gl) return null;
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, SOLID_VS], [gl.FRAGMENT_SHADER, SOLID_FS]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(prog, o); });
  gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
  const U = {}; for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(prog, i).name; U[n] = gl.getUniformLocation(prog, n); }
  const shadow = gl.createTexture(), lamp = gl.createFramebuffer(), pick = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() };
  gl.bindTexture(gl.TEXTURE_2D, shadow); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  gl.bindFramebuffer(gl.FRAMEBUFFER, lamp); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0); gl.drawBuffers([gl.NONE]);
  const buffers = {}; function shape(name) {
    if (buffers[name]) return buffers[name]; const d = new Float32Array(SHAPE[name]()), vao = gl.createVertexArray(), rows = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    const attr = (n, size, stride, at, each) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, at * 4); gl.vertexAttribDivisor(l, each); };
    attr('aP', 3, 6, 0, 0); attr('aN', 3, 6, 3, 0); gl.bindBuffer(gl.ARRAY_BUFFER, rows); [['iA', 4, 0], ['sA', 4, 4], ['iB', 4, 8], ['sB', 4, 12], ['cA', 3, 16], ['cB', 3, 19]].forEach(([n, s, o]) => attr(n, s, ROW, o, 1)); return (buffers[name] = { vao, rows, n: d.length / 6 });
  }

  /* ---------- a figure is a list of solids; the ones in both the old and the new state move, the rest grow or sink ---------- */
  let now = {}, T = 1, began = 0, lasts = 1, W = 0, H = 0, dpr = 1, awake = false, asked = 0, last = 0, axes = null, M = null;
  const ease = (t) => t * t * (3 - 2 * t);
  function make(ms, fresh) {
    const parts = {}, m = { add(g, x, y, z, sx, sy, sz, c, id = -1, turn = 0) { (parts[g] ??= []).push([x, y, z, turn, sx, sy, sz, id, c[0], c[1], c[2]]); }, box(...a) { this.add('box', ...a); } }, next = {}; f.build(m, f.st);
    new Set([...Object.keys(now), ...Object.keys(parts)]).forEach((g) => {
      const B = parts[g] || [], old = now[g], n = Math.max(B.length, old ? old.live : 0); if (!n) return; const d = new Float32Array(n * ROW);
      for (let i = 0; i < n; i++) {
        const b = B[i]; let a = null;
        if (old && i < old.n) { const p = i * ROW, e = old.d, late = e[p + 7], r = Math.sin(e[p + 8] * 12.9 + e[p + 10] * 78.2) * 43758.5, k = ease(clamp(T * (1 + late) - late * (r - Math.floor(r)), 0, 1)); a = [0, 1, 2, 3, 4, 5, 6].map((j) => mid(e[p + j], e[p + 8 + j], k)).concat([0, 1, 2].map((j) => mid(e[p + 16 + j], e[p + 19 + j], k))); }
        const to = b || [...a.slice(0, 5), 0, a[6], -1, ...a.slice(7)], from = a || [...b.slice(0, 5), 0, b[6], ...b.slice(8)];
        d.set([...from.slice(0, 7), fresh ? 0.7 : 0, ...to.slice(0, 8), ...from.slice(7), ...to.slice(8)], i * ROW);
      }
      next[g] = { d, n, live: B.length }; gl.bindBuffer(gl.ARRAY_BUFFER, shape(g).rows); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    });
    now = next; T = 0; began = performance.now(); lasts = still.matches ? 1 : ms; ask();
  }

  /* ---------- camera ---------- */
  const view = { yaw: 0, pitch: 0.6, dist: 20, x: 0, y: 0, z: 0 }, goal = { ...view }; let home = { ...view };
  const focal = () => H / 2 / Math.tan(FOV / 2), frameOf = (v) => { const c = Math.cos(v.pitch), b = [Math.sin(v.yaw) * c, Math.sin(v.pitch), Math.cos(v.yaw) * c], r = [Math.cos(v.yaw), 0, -Math.sin(v.yaw)]; return { r, u: cross(b, r), b, e: [v.x + b[0] * v.dist, v.y + b[1] * v.dist, v.z + b[2] * v.dist] }; };
  function matrix(v) { const { r, u, b, e } = axes = frameOf(v), n = v.dist * 0.02 + 0.02, z = v.dist + 90, sx = 2 * focal() / W, sy = 2 * focal() / H, A = (z + n) / (n - z), o = []; for (let i = 0; i < 4; i++) { const [x, y, w] = i < 3 ? [r[i], u[i], b[i]] : [-dot(r, e), -dot(u, e), -dot(b, e)]; o.push(sx * x, sy * y, A * w + (i === 3 ? 2 * z * n / (n - z) : 0), -w); } return new Float32Array(o); }
  function project(x, y, z) { const d = [x - axes.e[0], y - axes.e[1], z - axes.e[2]], w = -dot(d, axes.b); if (w < 0.05) return null; const k = focal() / w; return [W / 2 + dot(d, axes.r) * k, H / 2 - dot(d, axes.u) * k, k]; }
  function whole() { // the closest distance at which the whole model fits in the card
    const [bx, by, bz] = f.size, v = { yaw: f.cam[0], pitch: f.cam[1], x: 0, y: by * 0.36, z: 0 }; let lo = 2, hi = 120;
    for (let i = 0; i < 24; i++) { v.dist = (lo + hi) / 2; axes = frameOf(v); const fits = [-1, 1].every((x) => [0, by].every((y) => [-1, 1].every((z) => { const p = project(x * bx / 2, y, z * bz / 2); return p && Math.abs(p[0] - W / 2) < W / 2 - 14 && Math.abs(p[1] - H / 2) < H / 2 - 18; }))); fits ? (hi = v.dist) : (lo = v.dist); }
    v.dist = hi * (f.near || 1); return v;
  }
  const hold = () => { const r = home.dist * 0.6; goal.dist = clamp(goal.dist, home.dist * 0.08, home.dist * 2.2); goal.pitch = clamp(goal.pitch, -1.5, 1.55); for (const k of 'xyz') goal[k] = clamp(goal[k], home[k] - r, home[k] + r); ask(); };
  function slide(dx, dy) { const a = frameOf(goal), k = goal.dist / focal(); ['x', 'y', 'z'].forEach((n, i) => { goal[n] += (-a.r[i] * dx + a.u[i] * dy) * k; }); hold(); }
  function zoomAt(s, x = W / 2, y = H / 2) { const d = clamp(goal.dist / s, home.dist * 0.08, home.dist * 2.2), a = frameOf(goal), k = (goal.dist - d) / focal(); ['x', 'y', 'z'].forEach((n, i) => { goal[n] += (a.r[i] * (x - W / 2) - a.u[i] * (y - H / 2)) * k; }); goal.dist = d; hold(); }

  /* ---------- drawing ---------- */
  function sunMatrix() { const s = 1 / (Math.hypot(...f.size) * 0.56 + 0.6), r = unit(cross([0, 1, 0], SUN)), u = cross(SUN, r), c = [0, f.size[1] * 0.35, 0], o = []; for (let i = 0; i < 3; i++) o.push(r[i] * s, u[i] * s, -SUN[i] / 30, 0); o.push(-dot(r, c) * s, -dot(u, c) * s, dot(SUN, c) / 30, 1); return new Float32Array(o); }
  function pass(mode, mat, sun, floor) {
    gl.uniformMatrix4fv(U.uM, false, mat); gl.uniformMatrix4fv(U.uL, false, sun); gl.uniform1i(U.uMode, mode); gl.uniform3fv(U.uSun, SUN); gl.uniform3fv(U.uEye, axes.e); gl.uniform3fv(U.uBg, RGB.panel); gl.uniform1f(U.uDark, RGB.panel[0] < 0.5 ? 1 : 0); gl.uniform1f(U.uT, T);
    for (const g in now) { const b = shape(g); gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.n, now[g].n); }
    if (floor && axes.e[1] > 0) { const b = shape('floor'); gl.uniform1i(U.uMode, 3); gl.uniform1f(U.uT, 1); gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b.rows); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -0.13, 0, 0, 1, 1, 1, 0, 0, -0.13, 0, 0, 1, 1, 1, -1, 1, 1, 1, 1, 1, 1]), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.n, 1); }
  }
  const pen = { used: [], small: false,
    free(r) { if (this.used.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) return false; this.used.push(r); return true; },
    write(s, x, y, o) { g2.lineJoin = 'round'; g2.textBaseline = 'middle'; g2.lineWidth = 4; g2.strokeStyle = C.panel; g2.strokeText(s, x, y); g2.fillStyle = o.color || C.ink; g2.fillText(s, x, y); },
    text(s, x, y, z, o = {}) { const p = project(x, y, z); if (!p) return; const size = o.size || 12.5, al = o.align || 'center', px = p[0] + (o.dx || 0), py = p[1] + (o.dy || 0); g2.font = `${o.weight || 500} ${size}px ${FONT()}`; const w = g2.measureText(s).width, l = al === 'center' ? px - w / 2 : px; if (!this.free([l - 2, py - size * 0.62, l + w + 2, py + size * 0.62])) return; g2.textAlign = al; this.write(s, px, py, o); },
    /* a name on a short stalk */
    tag(s, x, y, z, o = {}) { const p = project(x, y, z); if (!p) return; const size = o.size || 12.5; g2.font = `600 ${size}px ${FONT()}`; const w = g2.measureText(s).width, px = p[0] > 0 && p[0] < W ? clamp(p[0], w / 2 + 6, W - w / 2 - 6) : p[0], py = p[1] - 22; if (!this.free([px - w / 2 - 3, py - 15, px + w / 2 + 3, py + 1])) return; g2.beginPath(); g2.moveTo(p[0], p[1]); g2.lineTo(px, py); g2.lineWidth = 1; g2.strokeStyle = C.ink; g2.stroke(); g2.textAlign = 'center'; this.write(s, px, py - 7, o); } };
  const ask = () => { asked ||= requestAnimationFrame(frame); };
  function frame(t) {
    asked = 0; if (!awake || !W) return; const dt = Math.min(50, t - last || 16); last = t; let moving = T < 1; T = clamp((performance.now() - began) / lasts, 0, 1);
    const e = still.matches ? 1 : 1 - Math.exp(-dt / 85); for (const k in view) { const d = goal[k] - view[k]; if (Math.abs(d) > 1e-4) moving = true; view[k] += d * e; }
    M = matrix(view); const sun = sunMatrix();
    gl.bindFramebuffer(gl.FRAMEBUFFER, lamp); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, null); pass(1, sun, sun);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, shadow); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(...RGB.panel, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pass(0, M, sun, true);
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, W, H); pen.used = []; pen.small = W < 560; f.mark?.(pen, f.st); if (moving) ask();
  }

  return {
    set() { if (awake && W) make(850); },
    resize(w, h, q) {
      W = w; H = h; dpr = q; gl.bindRenderbuffer(gl.RENDERBUFFER, pick.c); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, W, H); gl.bindRenderbuffer(gl.RENDERBUFFER, pick.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, pick.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, pick.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pick.d);
      home = whole(); Object.assign(goal, home); ask();
    },
    wake() { if (awake) return; awake = true; Object.assign(view, goal, still.matches ? {} : { dist: goal.dist * 1.5, yaw: goal.yaw - 0.6 }); make(1300, true); },
    turn(dx, dy) { goal.yaw -= dx * 0.006; goal.pitch += dy * 0.006; hold(); }, slide, zoomAt,
    home() { Object.assign(goal, home); view.yaw -= Math.round((view.yaw - goal.yaw) / (2 * Math.PI)) * 2 * Math.PI; ask(); },
    /* which solid is under the pointer: draw each one in its own number and read a single pixel */
    hit(x, y) {
      if (!M || !awake) return ''; x = Math.round(x); y = H - 1 - Math.round(y); gl.bindTexture(gl.TEXTURE_2D, shadow); gl.bindFramebuffer(gl.FRAMEBUFFER, pick.f); gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, 1, 1); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pass(2, M, M);
      const b = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); const id = b[0] + b[1] * 256 + b[2] * 65536 - 1; return id < 0 ? '' : f.tip(id, f.st);
    },
    redraw: ask, close() { awake = false; cancelAnimationFrame(asked); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
