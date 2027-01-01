// LE THÉÂTRE DES OMBRES : l'ombre du héros s'est enfuie. On déplace une lanterne, les ombres des jouets changent, et leur bord doré est solide.
// Une vue 3D à part, posée sur le jeu (OmbresScene.js l'ouvre et la ferme).
// Les salles et la projection des ombres : regles.js. Le décor et les jouets : decor.js. L'écran : ecran.js.
import * as THREE from '../vue3d/three.js';
import { glowDots } from '../vue3d/etincelles.js';
import { buildModel, humanAnim } from '../vue3d/models.js';
import { instance } from '../vue3d/kit.js';
import { END, FLAME, FLOOR, RISE, ROOMS, START, allStars, ground, heartGap, ledges, onLedge, roomAt, shadows, starsFor, wolfBig } from './regles.js';
import { buildStage } from './decor.js';
import { nice } from '../typo.js';

const { sin, cos, PI, max, min, abs, hypot, atan2, sqrt, tan } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, range = (n) => Array.from({ length: n }, (_, i) => i), turn = (a) => atan2(sin(a), cos(a));

const SIZE = 1.25, SPEED = 5.2, UP = 27, DOWN = 34, HOP = sqrt(2 * UP * RISE), DEEP = 0.75, SLOPE = 0.42;

/**
 * @param {ShadowRoot} root  l'écran (ecran.js)
 * @param {object} o
 * @param {object} o.audio  le son du jeu : volumes et musique du joueur
 * @param {'f'|'m'} o.sex   héroïne ou héros
 * @param {number} o.age    pour l'aide : plus l'enfant est petit, plus elle vient vite
 * @param {number} o.best   record d'étoiles ramassées
 * @param {(r:object)=>void} o.onFinish  l'ombre est retrouvée, à chaque partie
 * @param {()=>void} o.leave  revenir au jeu
 */
export function openTheatre(root, { audio, sex, age = 8, best = 0, onFinish, leave }) {
const box = root.querySelector('.ombres'), $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)], off = new AbortController(), on = (el, name, f, capture = false) => el.addEventListener(name, f, { signal: off.signal, capture });
const timers = new Set(), wait = (f, ms) => { const id = setTimeout(() => (timers.delete(id), f()), ms); timers.add(id); return id; };
const api = { stop: false, dark: false, close() { off.abort(); timers.forEach(clearTimeout); gl.dispose(); gl.forceContextLoss(); } }; // stop, dark : pour les essais (arrêt, sans image)
const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700;

// ------------------------------------------------------------------ l'image
const gl = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true, powerPreference: 'high-performance' }); gl.toneMapping = 7; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true; gl.shadowMap.type = 1;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.5, 200); scene.background = new THREE.Color('#0b0820');
const hemi = new THREE.HemisphereLight('#8f86e0', '#3a2450', 0.8), spot = new THREE.SpotLight('#ffd08a', 5, 0, 1.12, 1, 0), near = new THREE.PointLight('#ff9d4a', 26, 13, 1.6), rim = new THREE.DirectionalLight('#a8b4ff', 0.75); rim.position.set(-6, 12, 14); spot.castShadow = true; spot.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); spot.shadow.camera.near = 0.4; spot.shadow.camera.far = 40; spot.shadow.bias = -0.002; spot.shadow.normalBias = 0.03; scene.add(hemi, spot, spot.target, near, rim, rim.target);
let ratio = min(devicePixelRatio || 1, mobile ? 1.7 : 2), portrait = false;
const resize = () => { const w = innerWidth, h = innerHeight; portrait = h > w; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = portrait ? 46 : 38; cam.updateProjectionMatrix(); }; on(window, 'resize', resize); resize();

// ------------------------------------------------------------------ le son
const chime = (n) => audio.play({ type: 'harp', vol: 0.2, notes: [[[587, 659, 740, 880, 988, 1175, 1319, 1480][n % 8], 0.16]] }), fanfare = (l, vol = 0.24) => audio.play({ type: 'bell', vol, notes: l.map((f) => [f, 0.11]) }), yap = () => audio.play('shade_yap');

// ------------------------------------------------------------------ l'ombre dessinée, avec le même contour que l'ombre solide
const dyn = (tris, mat, order) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(tris * 9), 3); g.setAttribute('position', P); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return { m, P, n: 0, v(x, y, z) { if (this.n < P.count) P.setXYZ(this.n++, x, y, z); }, quad(a, b, c, d) { this.v(...a); this.v(...b); this.v(...c); this.v(...a); this.v(...c); this.v(...d); }, done() { g.setDrawRange(0, this.n); P.needsUpdate = true; this.n = 0; } }; };
const dark = dyn(900, new THREE.MeshBasicMaterial({ color: '#130b33', transparent: true, opacity: 0.9, side: 2, depthWrite: false, stencilWrite: false }), 1); dark.m.material.blending = 1;
const planks = dyn(2600, new THREE.MeshBasicMaterial({ color: '#ffc94a', side: 2 }), 2), lips = dyn(2600, new THREE.MeshBasicMaterial({ color: '#8a4a12', side: 2 }), 2);
const ghost = dyn(4000, new THREE.MeshBasicMaterial({ color: '#fff2b8', transparent: true, opacity: 0, depthWrite: false, side: 2 }), 3);

const fx = new THREE.Group(); scene.add(fx);
const dots = (n, size) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), C = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', P); g.setAttribute('color', C); const p = new THREE.Points(g, glowDots(size)); p.frustumCulled = false; p.renderOrder = 7; fx.add(p); return { p, P, C, n }; };
const sparks = dots(360, 0.5), dust = dots(mobile ? 50 : 90, 0.2), live = [], seed = range(dust.n).map(() => range(4).map(Math.random));
const burst = (x, y, z, n, color, speed = 5, life = 0.8, size = 1) => { const c = new THREE.Color(color); for (const _ of range(n)) { if (live.length >= sparks.n) live.shift(); const a = Math.random() * PI * 2, b = Math.acos(Math.random() * 2 - 1), v = speed * (0.4 + Math.random() * 0.6); live.push({ x, y, z, vx: sin(b) * cos(a) * v, vy: cos(b) * v, vz: sin(b) * sin(a) * v, t: 0, life: life * (0.6 + Math.random() * 0.6), c, size }); } };

let stage, hero, her, paused = false; const STARS = allStars(), total = STARS.length;
const S = { mode: 'titre', x: START, y: 0, vx: 0, vy: 0, face: 0.4, time: 0, t: 0, walk: 0, room: 0, on: null, u: 0, air: false, stars: 0, falls: 0, L: { x: ROOMS[0].lamp.at[0], z: ROOMS[0].lamp.at[1] }, want: { x: ROOMS[0].lamp.at[0], z: ROOMS[0].lamp.at[1] }, flip: -1, age: clamp(age, 6, 10), list: [], edges: [], stuck: 0, cx: 6, w: 14 };
const keys = { x: 0, y: 0, lx: 0, lz: 0 }, stick = { x: 0, y: 0 };

// ------------------------------------------------------------------ l'écran du jeu
const svg = (s) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${s}</svg>`)}`;
const FACES = { flame: svg('<rect width="100" height="100" fill="#2b1d5c"/><circle cx="50" cy="54" r="46" fill="#ff9d3a" opacity=".25"/><path d="M50 8C58 28 82 38 80 64A30 30 0 0 1 20 64C19 46 34 42 36 26C42 32 46 24 50 8Z" fill="#ff8a2a"/><path d="M52 32C56 46 70 50 69 68A19 19 0 0 1 31 68C31 56 44 52 52 32Z" fill="#ffe27a"/><circle cx="42" cy="66" r="4.5" fill="#4a2410"/><circle cx="59" cy="66" r="4.5" fill="#4a2410"/><path d="M43 75Q50 83 58 75" stroke="#4a2410" stroke-width="3.5" fill="none" stroke-linecap="round"/>'), her: svg('<rect width="100" height="100" fill="#ffcf7a"/><circle cx="50" cy="46" r="25" fill="#17103a"/><path d="M18 100C20 74 80 74 82 100Z" fill="#17103a"/><circle cx="41" cy="46" r="4.5" fill="#fff"/><circle cx="59" cy="46" r="4.5" fill="#fff"/>') }, NAMES = { flame: 'Loupiote', her: 'Ton ombre' };
const hush = () => $('#bulle').classList.remove('on'), say = (who, text, time = 6500) => { $('#bulle img').src = FACES[who]; $('#bulle b').textContent = NAMES[who]; $('#bulle p').textContent = nice(text); $('#bulle').classList.add('on'); clearTimeout(say.t); if (time) say.t = wait(hush, time); };
const bonus = (text, bad) => { $$('.bonus').forEach((o) => o.remove()); const e = document.createElement('div'); e.className = `bonus${bad ? ' non' : ''}`; e.textContent = nice(text); $('#jeu').append(e); wait(() => e.remove(), 1700); };
const goal = (text) => { const t = nice(text); if ($('#but').textContent !== t) $('#but').textContent = t; };
const count = () => { $('#etoiles b').textContent = `${S.stars}/${STARS.length}`; const e = $('#etoiles'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };

// ------------------------------------------------------------------ l'histoire, salle par salle
const HANDLE = mobile ? 'Glisse ton doigt sur l’écran pour me déplacer' : 'Glisse la souris pour me déplacer (ou touches Z, Q, S, D)';
const TELL = [
  ['Fais un escalier avec l’ombre de la chaise', `${HANDLE} : l’ombre de la chaise bougera. Son bord doré est solide, tu peux grimper dessus !`],
  ['Fais grandir l’ombre de la table', 'Quand je m’approche d’un jouet, son ombre grandit. Quand je recule, elle rapetisse. Fais un pont !'],
  ['Traverse sur l’ombre du bateau', 'Trop large pour un pont ! Monte sur l’ombre du bateau, puis déplace-moi : elle t’emportera.'],
  ['Rends le loup tout petit', 'Un loup ! Ce n’est qu’une ombre : recule-moi loin de lui, et il deviendra minuscule.'],
  ['Aligne le tambour et le château', 'Deux jouets, un seul escalier ! Le plus près de moi fait l’ombre qui bouge le plus.'],
  ['Recolle les deux moitiés du cœur', 'Elle est là, toute triste… Cherche l’endroit d’où les deux moitiés font un seul cœur.'],
];
const goals = () => (S.heart ? 'Va retrouver ton ombre' : S.room === 3 && S.friend ? 'Fais grandir le loup et grimpe sur lui' : TELL[S.room][0]);
const enter = (i) => { S.room = i; const r = ROOMS[i]; S.since = 0; const at = S.saved[i] ?? { x: r.lamp.at[0], z: r.lamp.at[1] }; S.want = { ...at }; S.fly = 0; S.from = { ...S.L }; S.on = null; if (!S.seen[i]) { S.seen[i] = true; say('flame', TELL[i][1], 9000); if (i) fanfare([587, 740, 988], 0.16); } goal(goals()); audio.play('shade_whoosh'); outline(); };
/** Le contour qui aide : l'ombre telle qu'elle doit être. Plus l'enfant est petit, plus il vient vite. */
const outline = () => { const r = ROOMS[S.room], k = r.key(S), key = JSON.stringify([S.room, k, S.flip]); if (S.outline === key) return; S.outline = key; const list = shadows(r, { x: k[0], z: k[1] }, S.flip); for (const s of list) { if (s.book || s.thin) continue; let run = 0; s.h.forEach((a, i) => { const b = s.h[(i + 1) % s.h.length], l = hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < l; ) { const on = run % 0.36 < 0.2, left = (on ? 0.2 : 0.36) - (run % 0.36), e = min(l, d + left + 1e-3); if (on) { const nx = (-(b[1] - a[1]) / l) * 0.045, ny = ((b[0] - a[0]) / l) * 0.045, p = (t, q) => [mix(a[0], b[0], t / l) + nx * q, mix(a[1], b[1], t / l) + ny * q, 0.09]; ghost.quad(p(d, -1), p(e, -1), p(e, 1), p(d, 1)); } run += e - d; d = e; } }); } ghost.done(); };
const WAIT = { 6: 4, 7: 12, 8: 30, 9: 60, 10: 75 };

const reset = () => { const l = ROOMS[0].lamp.at; for (const o of STARS) o.got = false; live.length = 0; Object.assign(S, { mode: 'recit', x: START, y: 0, vx: 0, vy: 0, face: 0.6, t: 0, room: 0, on: null, air: false, stars: 0, falls: 0, L: { x: l[0], z: l[1] }, want: { x: l[0], z: l[1] }, saved: [], seen: [], since: 0, fly: 1, friend: false, heart: 0, flip: -1, safe: START, jump: 0, coyote: 0, outline: '', fear: 0, t0: S.time, herX: START + 1.2, herY: 0, herRoom: -1, near: 0, cut: true, moved: 0, z: DEEP, y3: 0, together: false }); count(); relight(); };
const wear = (sex) => { for (const o of [hero?.group, her?.flat, ...(her?.eyes ?? [])]) o?.removeFromParent(); const parts = () => instance(buildModel(sex === 'f' ? 'heroine' : 'player')); hero = parts(); hero.group.scale.setScalar(SIZE); scene.add(hero.group); her = parts(); her.group.scale.setScalar(SIZE); her.flat = new THREE.Group(); her.flat.scale.z = 0.05; her.flat.add(her.group); her.group.traverse((o) => { if (o.isMesh) { o.material = shade; o.castShadow = o.receiveShadow = false; } }); her.eyes = range(2).map((i) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); e.renderOrder = 5; scene.add(e); return e; }); scene.add(her.flat); own(false); };
const shade = new THREE.MeshBasicMaterial({ color: '#130b33' });
/** Tant qu'il n'a pas retrouvé son ombre, le héros n'en a pas : la lanterne passe à travers lui. */
const own = (on) => hero.group.traverse((o) => { if (o.isMesh) o.castShadow = on; });

// ------------------------------------------------------------------ la lanterne et les ombres
const relight = () => { S.list = shadows(ROOMS[S.room], S.L, S.flip); S.edges = S.room === 3 && !S.friend ? [] : ledges(S.list); };
const aimLamp = (x, z) => { const l = ROOMS[S.room].lamp; S.want.x = clamp(x, l.x[0], l.x[1]); S.want.z = clamp(z, l.z[0], l.z[1]); };
function lamp(dt) {
  if (S.mode === 'fin') { S.L.x += (S.want.x - S.L.x) * min(1, dt * 2); S.L.z += (S.want.z - S.L.z) * min(1, dt * 2); relight(); return; }
  if (S.fly < 1) { S.fly = min(1, S.fly + dt / 0.9); const k = smooth(0, 1, S.fly); S.L.x = mix(S.from.x, S.want.x, k); S.L.z = mix(S.from.z, S.want.z, k); relight(); return; }
  if ((keys.lx || keys.lz) && S.mode === 'jeu') aimLamp(S.want.x + keys.lx * dt * 5, S.want.z + keys.lz * dt * 5);
  const dx = S.want.x - S.L.x, dz = S.want.z - S.L.z, d = hypot(dx, dz); S.speed = d; if (d < 1e-4) return;
  // jamais plus vite que ce qu'on peut suivre des yeux, et doucement quand l'ombre porte quelqu'un
  const v = min(d, min(d * 14, S.on ? 5 : 11) * dt), old = S.edges; S.L.x += (dx / d) * v; S.L.z += (dz / d) * v; S.moved += v; if (S.moved > 1.6) { S.moved = 0; audio.play('shade_lamp'); } S.saved[S.room] = { x: S.want.x, z: S.want.z }; relight();
  if (S.mode !== 'jeu') return;
  if (S.on) { const e = S.edges.find((q) => q.id === S.on); if (e) { const x = mix(e.x0, e.x1, S.u); if (ground(x + 0.3) <= onLedge(e, x) + 0.05 && ground(x - 0.3) <= onLedge(e, x) + 0.05) S.x = x; const y = onLedge(e, clamp(S.x, e.x0, e.x1)); if (S.x >= e.x0 - 0.2 && S.x <= e.x1 + 0.2 && y > ground(S.x) - 0.02) S.y = y; else S.on = null; } else S.on = null; }
  // une ombre qui monte sous les pieds soulève le héros
  if (!S.on) for (const e of S.edges) { const y = onLedge(e, S.x), was = old.find((q) => q.id === e.id), y0 = was && onLedge(was, S.x); if (y != null && y0 != null && y0 <= S.y + 0.03 && y > S.y && y - S.y < 0.6) { board(e); break; } }
}
const board = (e) => { S.on = e.id; S.y = onLedge(e, clamp(S.x, e.x0, e.x1)); S.u = clamp((S.x - e.x0) / (e.x1 - e.x0), 0, 1); S.vy = 0; if (S.air) { audio.play('shade_land'); S.air = false; } };

// ------------------------------------------------------------------ marcher, sauter, tomber
const doJump = () => { S.jump = 0.14; };
function walk(dt) {
  const l = clamp(keys.x + stick.x, -1, 1); S.fear = max(0, S.fear - dt); if (S.fear <= 0) S.vx += (l * SPEED - S.vx) * min(1, dt * (S.air ? 7 : 14)); if (abs(l) > 0.1) S.face = l > 0 ? 1 : -1;
  let nx = clamp(S.x + S.vx * dt, 0.6, END - 0.6); const side = S.vx > 0 ? 0.32 : -0.32; if (ground(nx + side) > S.y + 0.4 && ground(nx + side) > ground(S.x)) { nx = S.x; S.vx = 0; } S.x = nx;
  if (S.x < START - 0.9) S.x = START - 0.9;
  S.jump = max(0, S.jump - dt); S.coyote = S.air ? max(0, S.coyote - dt) : 0.1; if (S.jump > 0 && S.coyote > 0) { S.vy = HOP; S.air = true; S.on = null; S.jump = S.coyote = 0; audio.play('shade_jump'); }
  const g = max(ground(S.x - 0.18), ground(S.x + 0.18));
  if (S.on) { const e = S.edges.find((q) => q.id === S.on && onLedge(q, S.x, 0.16) != null); if (e) { S.y = onLedge(e, S.x, 0.16); S.u = clamp((S.x - e.x0) / (e.x1 - e.x0), 0, 1); const o = S.edges.find((q) => q !== e && onLedge(q, S.x) != null && onLedge(q, S.x) > S.y && onLedge(q, S.x) < S.y + 0.4); if (o) board(o); } else { const o = S.edges.find((q) => { const y = onLedge(q, S.x, 0.1); return y != null && abs(y - S.y) < 0.4; }); if (o) board(o); else { S.on = null; if (g > S.y - 0.3 && g <= S.y + 0.4) S.y = g; else S.air = true; } } if (S.on && g >= S.y - 0.02) { S.y = g; S.on = null; } }
  else if (!S.air) { const o = S.edges.find((q) => { const y = onLedge(q, S.x); return y != null && y > S.y && y < S.y + 0.4; }); if (o) board(o); else if (g < S.y - 0.05) S.air = true; else S.y = g; }
  if (S.air) { const y0 = S.y; S.vy -= dt * (S.vy > 0 ? UP : DOWN); S.vy = max(S.vy, -22); S.y += S.vy * dt; if (S.vy <= 0) { let best = null; for (const e of S.edges) { const y = onLedge(e, S.x, 0.2); if (y != null && y0 >= y - 0.12 && S.y <= y && (!best || y > best.y)) best = { e, y }; } if (g > -90 && y0 >= g - 0.4 && S.y <= g && (!best || g >= best.y)) { S.y = g; S.vy = 0; S.air = false; S.on = null; audio.play('shade_land'); } else if (best) board(best.e); } if (S.y < -2.3) drown(); }
  else if (!S.on && ground(S.x - 0.9) > -90 && ground(S.x + 0.9) > -90 && abs(S.vx) < SPEED * 1.1) S.safe = S.x;
  if (!S.air) { const w = S.walk; S.walk += abs(S.vx) * dt * 2.3; if (Math.floor(w / PI) !== Math.floor(S.walk / PI) && abs(S.vx) > 1) audio.play('shade_step'); }
  const i = roomAt(S.x); if (i !== S.room && !S.air && !S.on) enter(i);
}
function drown() { S.mode = 'porte'; S.t = 0; S.falls++; S.home = [S.x, S.y]; S.on = null; audio.play('shade_fall'); burst(S.x, FLOOR + 0.6, 1.4, 26, '#9ab8ff', 4); bonus(S.falls === 1 ? 'La brume te ramène !' : 'Hop ! On recommence', true); }

function wolf(dt) {
  if (S.room !== 3) return; const big = wolfBig(S.L), body = S.list.filter((s) => !s.book), a = min(...body.map((s) => s.x0)), b = max(...body.map((s) => s.x1)); S.big = big;
  if (S.friend) { S.flip = min(1, S.flip + dt * 4); if (S.flip < 1) relight(); return; } if (S.mode !== 'jeu') return;
  if (S.x > a - 0.7 && S.x < b + 0.5) { if (big) { if (S.fear <= 0) { S.fear = 0.55; S.vx = -8.5; S.vy = 5; S.air = true; audio.play('shade_growl'); bonus('GRRR !', true); S.scares = (S.scares ?? 0) + 1; if (S.scares === 2) say('flame', 'Il est trop gros ! Éloigne-moi de lui : il rapetissera.'); } } else if (S.fly >= 1) { S.friend = true; S.flip = -0.99; yap(); fanfare([784, 988, 1175], 0.2); burst((a + b) / 2, 0.8, 0.8, 24, '#ffd0e8', 4); bonus('Un nouvel ami !'); say('flame', 'Ce n’était qu’un louveteau ! Il veut bien t’aider. Rapproche-moi de lui, et monte sur son dos.', 8000); goal(goals()); S.since = 0; } }
}
function heart(dt) { if (S.room !== 5 || S.heart || S.mode !== 'jeu') return; const gap = heartGap(S.L), ok = { 6: 0.95, 7: 0.8, 8: 0.65 }[S.age] ?? 0.5; S.near = gap < ok && S.fly >= 1 ? S.near + dt : 0; if (S.near > 0.35) { const l = ROOMS[5].heart.L; S.want = { x: l[0], z: l[1] }; S.heart = S.time; fanfare([587, 740, 880, 1175, 1480], 0.28); audio.play('shade_magic'); bonus('Un cœur entier !'); say('her', 'Oh… Tu l’as fait pour moi ? J’en avais assez de toujours marcher derrière toi. Viens me donner la main !', 9000); goal(goals()); ghost.m.material.opacity = 0; } }
function finish() { S.mode = 'fin'; S.t = 0; S.together = true; own(true); S.took = S.time - S.t0; box.dataset.etat = 'fin'; hush(); $$('.bonus').forEach((o) => o.remove()); audio.play('shade_magic'); fanfare([587, 740, 880, 1175, 1480, 1760], 0.28); burst(S.x, S.y + 1.4, 1, 60, '#ffe08a', 7, 1.2, 1.4); S.x3 = S.x; S.want = { x: ROOMS[5].her - 0.25, z: 5.9 };
  const n = starsFor(S.stars), record = S.stars > best; best = max(best, S.stars); onFinish?.({ lights: S.stars, stars: n }); $('#fin .etoiles').innerHTML = range(3).map((i) => `<i class="${i < n ? 'oui' : ''}" style="animation-delay:${0.4 + i * 0.35}s"></i>`).join(''); $('#fin .bilan').textContent = `${S.stars} étoile${S.stars > 1 ? 's' : ''} sur ${total}${record ? '\nNouveau record !' : ''}`; const run = S.t0; wait(() => S.mode === 'fin' && S.t0 === run && $('#fin').classList.add('on'), 4200); }

// ------------------------------------------------------------------ une image
function step(dt) {
  S.time += dt; S.t += dt; S.since += dt; const { time } = S; lamp(dt); wolf(dt); heart(dt);
  if (S.mode === 'jeu') walk(dt); else if (S.mode === 'porte') { const k = smooth(0, 1, S.t), y = ground(S.safe); S.x = mix(S.home[0], S.safe, k); S.y = mix(S.home[1], y, k) + sin(k * PI) * 3; S.vx = S.vy = 0; if (Math.random() < dt * 60) burst(S.x, S.y + 0.8, 0.9, 1, '#b8ccff', 1.2, 0.9, 1.3); if (S.t > 1) { S.mode = 'jeu'; S.air = false; S.y = y; } }
  else if (S.mode === 'recit') { if (S.t > 4.2) begin(); }
  for (const [i, o] of STARS.entries()) if (!o.got && S.mode === 'jeu' && abs(o.x - S.x) < 0.75 && o.y - S.y > -0.6 && o.y - S.y < 2.3) { o.got = true; S.stars++; count(); chime(S.stars); audio.play('shade_take'); burst(o.x, o.y, DEEP, 16, '#ffe88a', 4); }
  if (S.heart && S.mode === 'jeu' && abs(S.x - S.herX) < 1.1 && abs(S.herX - ROOMS[5].her) < 0.1 && !S.air && S.t > 0.5) finish();
  people(dt); camera(dt); draw(dt);
}
const begin = () => { if (S.mode !== 'recit') return; S.mode = 'jeu'; S.t = 0; S.seen = []; enter(0); S.fly = 1; };
function people(dt) {
  const { time } = S, g = hero.group, mv = S.mode === 'jeu' && !S.air ? clamp(abs(S.vx) / SPEED, 0, 1) : 0; let z = DEEP, y = S.y, arms = S.mode === 'porte' ? 0.8 : S.fear > 0 ? 1 : 0;
  // la fin : le héros descend devant le mur, et sa vraie ombre danse, immense, derrière lui
  if (S.mode === 'fin') { const k = smooth(0.2, 1.3, S.t); S.x = mix(S.x3, ROOMS[5].her, k); z = mix(DEEP, 4, k); y = mix(0, FLOOR + 1, k) + sin(k * PI) * 1.8; arms = S.t > 1.6 ? 0.5 + 0.5 * sin(time * 5) : 0.8; S.face = 0; if (Math.random() < dt * 3 && S.t > 1.5) burst(S.x + (Math.random() - 0.5) * 12, 5 + Math.random() * 4, 1.5, 20, ['#ffd84a', '#ff9ad8', '#8ae8ff'][Math.floor(Math.random() * 3)], 6, 1.4, 2); }
  g.position.set(S.x, y, z); const to = S.mode === 'fin' ? 0.25 * sin(time * 2.5) : S.mode === 'titre' ? 0.4 : S.face * 1.25; g.rotation.y += turn(to - g.rotation.y) * min(1, dt * 12); humanAnim(hero.j, { t: time, walk: S.walk, move: S.air ? 0.35 : mv, arms, attack: null, glide: 0, side: 0 }); const { armL, armR, legL, legR } = hero.j; armL.rotation.z = armR.rotation.z = legL.rotation.z = legR.rotation.z = 0; if (S.air) { legL.rotation.x = -0.75; legR.rotation.x = 0.5; armL.rotation.z = -0.8; armR.rotation.z = 0.8; } if (S.mode === 'fin') { legL.rotation.z = -max(0, sin(time * 5)) * 0.3; legR.rotation.z = max(0, -sin(time * 5)) * 0.3; }
  // son ombre, enfuie : elle attend au bout de la salle, puis file dès qu'on approche
  const i = S.room, spotX = S.mode === 'titre' || S.mode === 'recit' ? (S.mode === 'recit' && S.t > 1.6 ? 30 : START + 1.7) : i === 5 ? ROOMS[5].her : S.x > ROOMS[i].her - 2.6 ? ROOMS[i + 1].her : ROOMS[i].her, dx = spotX - S.herX, v = sign(dx) * min(abs(dx) / max(dt, 1e-3), S.mode === 'recit' ? 7 : abs(dx) > 40 ? 60 : 11); S.herX += v * dt; if (S.herX > 11.2 && S.mode === 'recit') S.herX = 13.4; const gy = max(0, ground(S.herX)); S.herY += (gy - S.herY) * min(1, dt * 7); const run = abs(v) > 0.5 ? 1 : 0; S.herW = (S.herW ?? 0) + abs(v) * dt * 2; her.flat.visible = !S.together; her.flat.position.set(S.herX, S.herY + run * abs(sin(time * 9)) * 0.25, 0.14); her.group.rotation.y = run ? 1.3 : i === 5 && !S.heart ? -0.5 : -0.35; humanAnim(her.j, { t: time, walk: S.herW, move: run, arms: S.heart ? 0.6 + 0.3 * sin(time * 6) : 0, attack: null, glide: 0, side: 0 }); her.j.armL.rotation.z = her.j.armR.rotation.z = 0; if (!run && i < 5 && S.mode !== 'titre') { her.j.armR.rotation.z = 2.3 + sin(time * 8) * 0.3; } her.eyes.forEach((e, k) => { e.visible = !S.together; e.position.set(S.herX + (k ? 0.15 : -0.15) + (run ? 0.2 : -0.08), her.flat.position.y + 1.55, 0.3); e.scale.set(1.1, sin(time * 0.9 + 1) > 0.985 ? 0.1 : i === 5 && !S.heart ? 0.6 : 1, 1); });
  if (S.mode === 'recit' && S.t > 1.6 && !S.said) { S.said = true; audio.play('shade_whoosh'); }
}
const sign = Math.sign;

const view = { x: 4, w: 13, y: 0 };
function camera(dt) {
  const r = ROOMS[S.room], fin = S.mode === 'fin', title = S.mode === 'titre'; let a = S.x, b = S.x; if (!fin && !title) { a = min(a, S.L.x); b = max(b, S.L.x); for (const t of r.toys) (a = min(a, t.x)), (b = max(b, t.x)); } let w = clamp(b - a + (portrait ? 5 : 9), portrait ? 12 : 17, portrait ? 20 : 27), x = (a + b) / 2, y = max(0, S.y - 2.5) * 0.7; if (S.room === 5 && !fin && !title) { x = mix(x, 133.6, 0.6); w = max(w, portrait ? 15 : 20); } if (fin) { w = portrait ? 12 : 19; y = 0.6; x = ROOMS[5].her - (portrait ? 0 : 3); } if (title) { x = portrait ? 6.4 : 1.2; w = portrait ? 13 : 20; S.L.x = mix(S.L.x, 9 + sin(S.time * 0.6) * 1.1, min(1, dt * 2)); S.want.x = S.L.x; relight(); }
  const k = S.cut ? 1 : min(1, dt * 2.6); S.cut = false; view.x += (x - view.x) * k; view.w += (w - view.w) * k; view.y += (y - view.y) * k;
  // la largeur voulue donne la distance ; il faut aussi voir la lanterne en bas et le haut du mur
  const high = 17.5, half = tan((cam.fov * PI) / 360), d = max(view.w / (2 * half * cam.aspect), portrait ? 0 : high / (2 * half)), p = SLOPE, lift = portrait ? -half * d * 0.09 : -1.7, cy = 1.6 + view.y + lift; view.d = d; cam.position.set(view.x, cy + sin(p) * d, cos(p) * d + 2); cam.lookAt(view.x, cy, 2); }

function draw(dt) {
  const { time } = S, flick = 1 + sin(time * 11) * 0.02 + sin(time * 17.3) * 0.02; spot.position.set(S.L.x, FLAME, S.L.z); spot.target.position.set(S.L.x, 2.4, 0); spot.intensity = 5.2 * flick; near.position.set(S.L.x, FLAME + 0.5, S.L.z + 0.6); near.intensity = 15 * flick; rim.target.position.set(view.x, 0, 0); rim.position.set(view.x - 6, 12, 14);
  if (S.mode !== 'fin') for (const s of S.list) for (let i = 1; i < s.h.length - 1; i++) { dark.v(s.h[0][0], s.h[0][1], 0.03); dark.v(s.h[i][0], s.h[i][1], 0.03); dark.v(s.h[i + 1][0], s.h[i + 1][1], 0.03); } dark.done();
  if (S.mode !== 'fin') for (const e of S.edges) for (let i = 1; i < e.p.length; i++) { const [a, b] = [e.p[i - 1], e.p[i]], D = 1.25, h = 0.13; planks.quad([a[0], a[1], 0.03], [b[0], b[1], 0.03], [b[0], b[1], D], [a[0], a[1], D]); lips.quad([a[0], a[1] - h, D], [b[0], b[1] - h, D], [b[0], b[1], D], [a[0], a[1], D]); } planks.done(); lips.done(); planks.m.material.color.setHSL(0.115, 1, 0.6 + 0.05 * sin(time * 4));
  const help = S.mode === 'jeu' && !S.heart ? smooth(WAIT[S.age] ?? 30, (WAIT[S.age] ?? 30) + 1.5, S.since) : 0; if (help) outline(); ghost.m.material.opacity = help * (0.6 + 0.3 * sin(time * 4)); $('#aide').classList.toggle('on', S.mode === 'jeu' && !help && S.since > 12 && !S.heart);
  stage.update(time, dt, S, STARS);
  let n = 0; for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; o.t += dt; if (o.t > o.life) { live.splice(i, 1); continue; } o.vy -= dt * 4; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const k = (1 - o.t / o.life) * min(1.4, o.size) * 0.7; sparks.P.setXYZ(n, o.x, o.y, o.z); sparks.C.setXYZ(n++, o.c.r * k, o.c.g * k, o.c.b * k); } sparks.p.geometry.setDrawRange(0, n); sparks.P.needsUpdate = sparks.C.needsUpdate = true;
  seed.forEach(([a, b, c, d], i) => { const x = S.L.x + (((a * 16 + time * 0.2 * (d - 0.3)) % 16) - 8), y = -2.5 + ((b * 9 + time * 0.15 * d) % 9), z = 1 + c * S.L.z * 0.8, k = 0.35 * d * (0.6 + 0.4 * sin(time + i)); dust.P.setXYZ(i, x, y, z); dust.C.setXYZ(i, k, k * 0.75, k * 0.4); }); dust.P.needsUpdate = dust.C.needsUpdate = true; }

// ------------------------------------------------------------------ commandes
const KEYS = { ArrowLeft: ['x', -1], ArrowRight: ['x', 1], KeyA: ['lx', -1], KeyD: ['lx', 1], KeyW: ['lz', -1], KeyS: ['lz', 1] }, held = new Set(), playing = () => box.dataset.etat === 'jeu';
const read = () => { keys.x = keys.lx = keys.lz = 0; for (const k of held) keys[KEYS[k][0]] += KEYS[k][1]; };
on(window, 'keydown', (e) => { e.stopImmediatePropagation(); // le jeu, dessous, n'entend rien
  if (!playing()) { if (e.code === 'Escape' && !e.repeat) leave(); return; } if (e.code === 'Escape' || e.code === 'KeyP') return void (e.repeat || pause()); if (paused) return; if (KEYS[e.code]) { held.add(e.code); read(); e.preventDefault(); } if (/Space|ArrowUp|Enter/.test(e.code)) { e.preventDefault(); if (!e.repeat) doAct(); } }, true); on(window, 'keyup', (e) => { e.stopImmediatePropagation(); held.delete(e.code); read(); }, true); on(window, 'blur', () => { held.clear(); read(); });
const doAct = () => { if (paused) return; if (S.mode === 'recit') begin(); else if (S.mode === 'jeu') doJump(); };
{ const pad = $('#manette'), knob = $('#manette b'), zone = $('#toucher'); let id = null, cx = 0, lid = null, lx = 0, ly = 0; const move = (e) => { const r = pad.offsetWidth * 0.36, v = clamp((e.clientX - cx) / r, -1, 1); stick.x = abs(v) < 0.15 ? 0 : v; knob.style.transform = `translate(${v * r}px,0)`; };
  // sur la manette, on marche ; partout ailleurs, le doigt fait glisser la lanterne
  on(zone, 'pointerdown', (e) => { if (!playing()) return; const r = pad.getBoundingClientRect(), on = r.width && hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.85; zone.setPointerCapture(e.pointerId); if (on && id == null && e.pointerType !== 'mouse') { id = e.pointerId; cx = r.left + r.width / 2; pad.classList.add('on'); move(e); } else if (lid == null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; S.want.x = S.fly >= 1 ? S.L.x : S.want.x; S.want.z = S.fly >= 1 ? S.L.z : S.want.z; box.classList.add('tient'); } });
  on(zone, 'pointermove', (e) => { if (e.pointerId === id) move(e); if (e.pointerId === lid) { const u = (2 * view.d * tan((cam.fov * PI) / 360)) / innerHeight; if (S.mode === 'jeu' && S.fly >= 1) aimLamp(S.want.x + (e.clientX - lx) * u * 1.05, S.want.z + ((e.clientY - ly) * u) / sin(SLOPE) * 0.8); lx = e.clientX; ly = e.clientY; } });
  const up = (e) => { if (e.pointerId === lid) { lid = null; box.classList.remove('tient'); } if (e.pointerId === id) { id = null; stick.x = 0; knob.style.transform = ''; pad.classList.remove('on'); } }; for (const n of ['pointerup', 'pointercancel']) on(zone, n, up); }
{ const b = $('#sauter'); on(b, 'pointerdown', (e) => { e.preventDefault(); doAct(); }); on(b, 'click', (e) => { if (e.detail === 0 && !e.pointerType) doAct(); }); on(b, 'contextmenu', (e) => e.preventDefault()); }
{ const help = () => { S.since = 999; say('flame', 'Regarde le mur : l’ombre doit remplir le dessin en pointillés.'); }; on($('#aide'), 'pointerdown', help); on($('#aide'), 'click', (e) => { if (e.detail === 0 && !e.pointerType) help(); }); }
const pause = (yes = !paused) => { if (yes && !playing()) return; paused = yes; box.classList.toggle('pause', yes); held.clear(); read(); if (yes) $('#reprendre').focus({ preventScroll: true, focusVisible: !mobile }); else root.activeElement?.blur(); }; $('#pause').onclick = () => pause(true); $('#reprendre').onclick = () => pause(false); on(document, 'visibilitychange', () => document.hidden && pause(true));
const start = () => { audio.music.play('sylve_iles'); own(false); S.said = false; reset(); box.dataset.etat = 'jeu'; $('#fin').classList.remove('on'); pause(false); goal('Rattrape ton ombre'); say('flame', 'Je suis Loupiote ! Ton ombre s’est enfuie au fond du théâtre. Viens, je t’éclaire !', 0); }; $('#partir').onclick = $('#encore').onclick = start;
for (const b of $$('.finir')) b.onclick = () => leave();

// ------------------------------------------------------------------ la boucle ; sur l'écran d'accueil, la lanterne se promène
let last = 0, slow = 0, seen = 0;
const loop = (now) => { if (off.signal.aborted) return; requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (paused) return; const dt = min(0.05, max(0.001, raw)); if (!api.stop) step(dt); if (!api.dark) gl.render(scene, cam);
  if (!document.hidden && raw < 0.4) { seen++; slow = mix(slow || raw, raw, 0.04); if (seen > 80 && slow > 1 / 38 && ratio > 0.8) { ratio = max(0.8, ratio * 0.82); resize(); seen = 0; slow = 0; } } };
Promise.all([document.fonts?.load('600 40px "Iris Fredoka"'), document.fonts?.load('800 18px "Iris Nunito"')]).catch(() => {}).then(() => { if (off.signal.aborted) return; stage = buildStage(scene, STARS); wear(sex); reset(); S.mode = 'titre'; $('#partir').disabled = false; box.classList.add('pret'); $('#partir').focus({ preventScroll: true, focusVisible: !mobile }); requestAnimationFrame(loop); });
return Object.defineProperties(api, Object.getOwnPropertyDescriptors({ state: S, start, step, keys, stick, STARS, ROOMS, aimLamp, doJump, enter, begin, relight, ground, view, gl, get speed() { return { ratio, slow }; } }));
}
