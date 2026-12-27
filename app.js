'use strict';
/* One render per lamp, added together in the browser. ORD is the order the lamps come on. */
const ORD = ['lan1', 'lan2', 'front', 'bulb1', 'bulb2', 'tube'], LAY = ['city', ...ORD], KEY = 'night-stall';
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search);
const still = Q.has('t'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let items; try { items = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!Array.isArray(items)) items = ['Fold the laundry', 'Reply to one email', 'Take out the trash', 'Lay out clothes for tomorrow'].map(t => ({ t, d: false }));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} };

/* ---- list ---- */
function draw() {
  const ul = $('#list'); ul.textContent = '';
  items.forEach((it, i) => {
    const li = document.createElement('li'); li.className = it.d ? 'done' : '';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'do'; b.setAttribute('aria-pressed', it.d);
    const m = document.createElement('i'), s = document.createElement('span'); m.textContent = '済'; /* sumi: "done", the stamp Japanese shops use */ m.setAttribute('aria-hidden', 'true'); s.textContent = it.t; b.append(m, s);
    b.onclick = () => { it.d = !it.d; change(); $('#list').children[i]?.querySelector('.do').focus({ preventScroll: true }); };
    const x = document.createElement('button'); x.type = 'button'; x.className = 'del'; x.textContent = '×'; x.setAttribute('aria-label', 'Delete ' + it.t); x.onclick = () => { items.splice(i, 1); change(); };
    li.append(b, x); ul.append(li);
  });
  const n = items.length, d = items.filter(i => i.d).length, all = n > 0 && d === n;
  $('#state').textContent = !n ? 'Write something down to start the prep.' : all ? 'All done. The stall is open.' : d ? `${n - d} more and the stall opens.` : 'The lights are still off.';
  $('#reset').hidden = !all;
  const lit = all ? ORD.length : d ? Math.max(1, Math.floor(d / n * ORD.length)) : 0;
  ORD.forEach((g, i) => goal[g] = i < lit ? 1 : 0); goalOpen = all ? 1 : 0;
  document.documentElement.style.setProperty('--lit', (.62 + .34 * lit / ORD.length).toFixed(2));
}
const goal = {}, now = {}, since = {}; let goalOpen = 0, open = 0; ORD.forEach(g => now[g] = 0);
const change = () => { save(); draw(); };
$('#add').onsubmit = e => { e.preventDefault(); const v = $('#in').value.trim(); if (!v) return; items.push({ t: v, d: false }); $('#in').value = ''; change(); $('#list').scrollTop = 1e6; };
$('#reset').onclick = () => { items = []; change(); $('#in').focus(); };
if (Q.has('v')) document.documentElement.classList.add('v');
draw();

/* ---- picture ---- */
const cv = $('#gl'), gl = cv.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
const FS = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray T; uniform float W[14]; uniform float t, open_, warm, top, zoom; uniform vec2 R, A; uniform vec4 P[4]; in vec2 v; out vec4 o;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
vec3 lay(vec2 u, int k){ vec3 c = texture(T, vec3(u, float(k))).rgb; return c * c * c * W[k]; }
float steam(vec2 u, vec4 p, float s){ /* p: base x, base y, width, height */
  float y = (p.y - u.y) / p.w; if (y < 0. || y > 1.) return 0.;
  float x = (u.x - p.x) / p.z - (fb(vec2(y * 1.6 - t * .28, s)) - .5) * 1.1 * y; float w = .16 + .30 * y;
  float a = smoothstep(.38, .82, fb(vec2(x * 2.6 + s, y * 2.4 + t * .55) + .7 * fb(vec2(x * 3. - s, y * 3. + t * .4))));
  return a * exp(-x * x / (w * w)) * smoothstep(0., .1, y) * (1. - smoothstep(.35, 1., y)); }
void main(){
  vec2 u = (v - .5) * A + .5; u.y = 1. - u.y; if (top > 0.) u.y = (1. - v.y) * A.y; u = (u - vec2(.49, .19)) * zoom + vec2(.49, .19);
  /* ripples on the river and the puddles */
  float riv = smoothstep(P[2].x, P[2].x + .015, u.y) * (1. - smoothstep(P[2].y - .015, P[2].y, u.y)) * max(1. - smoothstep(P[3].z - .02, P[3].z, u.x), smoothstep(P[3].w, P[3].w + .02, u.x));
  float pud = smoothstep(P[2].z, P[2].z + .06, u.y);
  u.x += (riv * .0016 + pud * .0007) * (n(vec2(u.x * 30., u.y * 240. + t * 1.6)) - .5) * 2.;
  float wipe = smoothstep(0., .12, open_ * 1.24 - .12 - (u.x - P[3].x) / P[3].y * 1.0 + .06);
  if (open_ <= 0.) wipe = 0.; if (open_ >= 1.) wipe = 1.;
  vec3 c = vec3(0.);
  for (int k = 0; k < 7; k++) { if (wipe < 1.) c += lay(u, k) * (1. - wipe); if (wipe > 0.) c += lay(u, k + 7) * wipe; }
  float st = steam(u, P[0], 1.7) + steam(u, P[1], 9.2) * .8;
  c = mix(c, vec3(1., .82, .62) * warm * .85, clamp(st * .95 * open_, 0., .8));
  c *= 1.7;
  c = c * mat3(.59719, .35458, .04823, .076, .90834, .01566, .0284, .13383, .83777);
  c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
  c = clamp(c * mat3(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602), 0., 1.);
  c = pow(c, vec3(1. / 2.2)); vec2 q = v - .5; c *= 1. - .55 * dot(q, q);
  c += (h(v * R + fract(t) * 91.) - .5) * .018; o = vec4(c, 1.);
}`;
const VS = `#version 300 es
out vec2 v; void main(){ v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2. - 1., 0, 1); }`;
/* Places in the picture (0-1): two steam sources, river and puddle heights, left edge and width of the curtain */
const SET = {
  w: { ar: 16 / 9, P: [[.72, .52, .10, .26], [.62, .525, .06, .16], [.555, .715, .82, 0], [.53, .40, .355, .945]] },
  p: { ar: 9 / 16, P: [[.60, .245, .17, .105], [.41, .25, .10, .06], [.25, .325, .45, 0], [.22, .62, .14, .84]] }
};
let pr, U = {}, cur = '', meta = null, ready = false;
function sh(ty, s) { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; }
async function load(k) {
  cur = k; ready = false; const dirs = [k + '0', k + '1'];
  const ms = await Promise.all(dirs.map(d => fetch(`img/${d}/m.json`).then(r => r.json())));
  const im = await Promise.all(dirs.flatMap(d => LAY.map(g => fetch(`img/${d}/${g}.webp`).then(r => r.blob()).then(b => createImageBitmap(b)))));
  if (cur !== k) return;
  if (load.tx) gl.deleteTexture(load.tx); load.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, load.tx);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, im[0].width, im[0].height, 14);
  im.forEach((b, i) => { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, b.width, b.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close(); });
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, b);
  meta = ms; ready = true;
}
function size() {
  const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * d), hh = Math.round(innerHeight * d);
  if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; gl.viewport(0, 0, w, hh); }
  const k = w > hh ? 'w' : 'p'; if (k !== cur) load(k).catch(e => console.error(e));
}
/* How each lamp comes on: bulbs at once, the tube flickers first, paper lanterns slowly */
function level(g, s) {
  if (g === 'tube') return s < .9 ? ([.0, .7, 0, .1, .9, .1, 0, 1, .3][Math.floor(s * 10)] ?? 1) : 1;
  if (g.startsWith('lan')) return 1 - Math.exp(-s * 2.6);
  return s < .5 ? 1.35 * Math.min(1, s / .09) - .35 * Math.min(1, s / .5) : 1;
}
let last = 0;
function frame(ms) {
  const t = still ? window.__t || 0 : ms / 1000, dt = Math.min(.05, Math.max(0, t - last)); last = t; size();
  ORD.forEach((g, i) => {
    if (goal[g] && since[g] == null) since[g] = t; if (!goal[g]) { since[g] = null; now[g] *= Math.exp(-dt * 6); if (now[g] < .002) now[g] = 0; }
    else now[g] = level(g, t - since[g]) * (1 + (calm ? 0 : .025 * Math.sin(t * (2.1 + i * .7) + i) + .015 * Math.sin(t * (7.3 + i))));
  });
  const readyToOpen = goalOpen && ORD.every(g => since[g] != null && t - since[g] > 1);
  open = readyToOpen ? Math.min(1, open + dt / 1.6) : goalOpen ? open : Math.max(0, open - dt / .8);
  if (ready) {
    const w = new Float32Array(14); for (let s = 0; s < 2; s++) LAY.forEach((g, i) => w[s * 7 + i] = meta[s][g] * (g === 'city' ? 1 : now[g]));
    const S = SET[cur], a = cv.width / cv.height, A = a > S.ar ? [1, S.ar / a] : [a / S.ar, 1];
    gl.uniform1fv(U.W, w); gl.uniform1f(U.t, calm ? 3 : t); gl.uniform1f(U.open_, open); gl.uniform1f(U.warm, .15 + .28 * (now.front + now.bulb1 + now.bulb2));
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.A, A[0], A[1]); gl.uniform1f(U.top, cur === 'p' ? 1 : 0); gl.uniform1f(U.zoom, Q.has('v') && cur === 'p' ? .90 - .10 * open * open * (3 - 2 * open) : 1); gl.uniform4fv(U.P, S.P.flat()); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
if (gl) {
  pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  for (const k of ['t', 'open_', 'warm', 'R', 'A', 'top', 'zoom']) U[k] = gl.getUniformLocation(pr, k); U.W = gl.getUniformLocation(pr, 'W'); U.P = gl.getUniformLocation(pr, 'P');
  if (still) { window.__draw = t => { window.__t = t; frame(0); }; window.__ready = () => ready; size(); }
  else { const loop = m => { frame(m); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
