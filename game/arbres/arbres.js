// LA CIME DES ÉTOILES : ramener un bébé chouette dans son nid, de branche en branche, de pont en pont, de liane en liane.
// Une vue 3D à part, posée sur le jeu (ArbresScene.js l'ouvre et la ferme).
// Le chemin et le décor : foret.js. Les calculs : ceux du grand vol. L'écran : ecran.js.
import * as THREE from '../vue3d/three.js';
import { glowDots } from '../vue3d/etincelles.js';
import { MODELS, buildModel, humanAnim } from '../vue3d/models.js';
import { Kit, instance } from '../vue3d/kit.js';
import '../vue3d/models2.js';
import '../vue3d/sylve.js';
import { BRIDGE, D, FRUITS, NEST, P1, P2, P3, ROPE, ROUTE, START, SUN, SUPS, TREES, VINES, along, buildForest, grip, mix, place, rad, range, smooth, surf } from './foret.js';
import { questionsFor } from '../vol/calculs.js';
import { nice } from '../typo.js';

const { sin, cos, PI, max, min, abs, floor, hypot, atan2, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), turn = (a) => atan2(sin(a), cos(a));
const SIZE = 1.25, SPEED = 7.6, UP = 27, DOWN = 34, HANG = 2.0;

/**
 * @param {ShadowRoot} root  l'écran (ecran.js)
 * @param {object} o
 * @param {object} o.audio  le son du jeu : volumes et musique du joueur
 * @param {'f'|'m'} o.sex   héroïne ou héros
 * @param {number} o.age    pour les calculs, et pour le moment où lâcher la liane
 * @param {number} o.best   record de lucioles
 * @param {string} o.portrait  celui de l'elfe des lianes
 * @param {(r:object)=>void} o.onFinish  Plumeau au nid, à chaque partie
 * @param {()=>void} o.leave  revenir au jeu
 */
export function climbTrees(root, { audio, sex, age = 8, best = 0, portrait, onFinish, leave }) {
const box = root.querySelector('.arbres'), $ = (q) => root.querySelector(q), off = new AbortController(), on = (el, name, f, capture = false) => el.addEventListener(name, f, { signal: off.signal, capture });
const timers = new Set(), later = (f, ms) => { const id = setTimeout(() => (timers.delete(id), f()), ms); timers.add(id); return id; };
const api = { stop: false, steer: null, close() { off.abort(); timers.forEach(clearTimeout); gl.dispose(); gl.forceContextLoss(); } }; // stop, steer : pour les essais (arrêt, pilote)
const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700;

// ------------------------------------------------------------------ l'image
const gl = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true, powerPreference: 'high-performance' }); gl.toneMapping = 7; gl.toneMappingExposure = 1.08; gl.shadowMap.enabled = true; gl.shadowMap.type = 1;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, 0.25, 1600); scene.fog = new THREE.Fog('#9cc8bc', 30, 230);
const hemi = new THREE.HemisphereLight('#dcf0ff', '#5d7a62', 1.8), light = new THREE.DirectionalLight('#ffeec8', 3.2); light.castShadow = true; light.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); light.shadow.bias = -0.0008; light.shadow.normalBias = 0.1; Object.assign(light.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 130 }); scene.add(hemi, light, light.target);
let ratio = min(devicePixelRatio || 1, mobile ? 1.6 : 2), upright = false;
const resize = () => { const w = innerWidth, h = innerHeight; upright = h > w; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = upright ? 72 : 56; cam.updateProjectionMatrix(); }; on(window, 'resize', resize); resize();

// ------------------------------------------------------------------ le son
const SCALE = [587, 659, 740, 880, 988, 1175, 1319, 1480]; let combo = 0, comboAt = 0;
const chime = (n) => audio.play({ type: 'harp', vol: 0.2, notes: [[SCALE[n % 8], 0.16]] }), fanfare = (l, vol = 0.24) => audio.play({ type: 'bell', vol, notes: l.map((f) => [f, 0.11]) }), cheep = () => audio.play({ type: 'flute', vol: 0.09, notes: [[1760, 0.05], [0, 0.03], [2093, 0.08]] });

// ------------------------------------------------------------------ ce qui se touche : on y passe en marchant
for (const s of [...BRIDGE, ROPE]) s.roll = 0; // on y est peut-être déjà venu
const touching = new Map(SUPS.map((s) => [s, []])); for (const s of SUPS) if (s.shape === 'strip') for (const q of SUPS) if (q.shape === 'disc') for (const t of [s.t0, s.t1]) { const p = along(s, t).clone(), f = surf(q, p.x, p.z, 0); if (f.d < 0.2 && abs(f.y - p.y) < 1.2) (touching.get(s).push(q), touching.get(q).push(s)); }

// ------------------------------------------------------------------ les lucioles à attraper
const LIGHTS = []; { const add = (x, y, z) => LIGHTS.push({ x, y, z }); let last = [0, 0, -3]; const mid = (s) => (s.shape === 'vine' ? [s.x, s.top - s.L - 0.6, s.z] : s.shape === 'climb' ? [s.x, s.y0, s.z] : s.shape === 'disc' ? [s.x, s.y, s.z] : (() => { const v = along(s, s.tree ? mix(s.l0, s.l1, 0.35) : s.l0); return [v.x, v.y, v.z]; })());
  for (const [i, s] of ROUTE.entries()) { if (!i) continue; const p = mid(s), hop = !touching.get(s)?.includes(ROUTE[i - 1]), n = s.shape === 'climb' ? 0 : 3; if (hop && ROUTE[i - 1].kind !== 'champi') for (const k of range(n)) { const u = (k + 1) / (n + 1); add(mix(last[0], p[0], u), mix(last[1], p[1], u) + 1.2 + sin(u * PI) * (s.shape === 'vine' ? 0.5 : 1.7), mix(last[2], p[2], u)); } if (s.shape === 'climb') for (let y = s.y0 + 2.4; y < s.y1; y += 2.2) { const t = s.tree, a = s.a, R = hypot(s.x - t.x, s.z - t.z) + 0.5; add(t.x + sin(a) * R, y, t.z + cos(a) * R); } if (ROUTE[i - 1].kind === 'champi') for (const k of range(4)) add(mix(last[0], p[0], k * 0.16), last[1] + 2 + k * 1.7, mix(last[2], p[2], k * 0.16)); if (s.shape === 'strip' && !s.tree) for (let t = s.t0 + 0.06; t < s.t1 - 0.02; t += 3.2 / s.len) { const v = along(s, t); add(v.x, v.y + 1.1, v.z); } const e = s.shape === 'strip' && !s.tree ? along(s, s.t1) : null; last = e ? [e.x, e.y, e.z] : s.shape === 'climb' ? [s.x, s.y1, s.z] : p; } }

const fx = new THREE.Group(); scene.add(fx);
const dots = (n, size, map) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), C = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', P); g.setAttribute('color', C); const m = glowDots(size); if (map) (m.map = map), (m.blending = 1); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; fx.add(p); return { p, P, C, n, m }; };
const flyMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 6, 48, 48, 48); g.addColorStop(0, 'rgba(255,240,140,.95)'); g.addColorStop(0.4, 'rgba(255,214,90,.4)'); g.addColorStop(1, 'rgba(255,200,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); x.fillStyle = 'rgba(255,255,255,.75)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(48 + s * 15, 38, 13, 7, s * -0.5, 0, 7); x.fill(); } const h = x.createRadialGradient(46, 48, 2, 48, 52, 16); h.addColorStop(0, '#fffef0'); h.addColorStop(0.6, '#ffe45a'); h.addColorStop(1, '#f0a820'); x.fillStyle = h; x.beginPath(); x.ellipse(48, 52, 11, 15, 0, 0, 7); x.fill(); return new THREE.CanvasTexture(c); })();
const grains = dots(LIGHTS.length + 4, 1.25, flyMap), sparks = dots(420, 0.6), air = dots(mobile ? 60 : 120, 0.34), live = []; let halo; grains.C.array.fill(1); { air.seed = range(air.n).map(() => range(4).map(() => Math.random())); }
const burst = (at, n, color, speed = 6, life = 0.8, size = 1, lift = 0) => { const c = new THREE.Color(color); for (const _ of range(n)) { if (live.length >= sparks.n) live.shift(); const a = Math.random() * PI * 2, b = Math.acos(Math.random() * 2 - 1), v = speed * (0.4 + Math.random() * 0.6); live.push({ x: at.x, y: at.y, z: at.z, vx: sin(b) * cos(a) * v, vy: cos(b) * v + lift, vz: sin(b) * sin(a) * v, t: 0, life: life * (0.6 + Math.random() * 0.6), c, size }); } };
// l'ombre sous les pieds, et le rond qui montre où le saut va arriver
const flat = (frag, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { k: { value: 1 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vP;void main(){vP=position.xy*2.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: `uniform float k;varying vec2 vP;void main(){float r=length(vP);${frag}}` })); m.rotation.x = -PI / 2; m.renderOrder = order; m.visible = false; fx.add(m); return m; };
const shade = flat('gl_FragColor=vec4(0.03,0.02,0.08,smoothstep(1.0,0.2,r)*0.5*k);', 3), ring = flat('float a=smoothstep(0.12,0.0,abs(r-0.84))+smoothstep(0.9,0.2,r)*0.22+smoothstep(0.1,0.0,abs(r-0.4))*0.5;gl_FragColor=vec4(1.0,0.9,0.42,a*k);', 4); ring.scale.setScalar(2.3);
const marker = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 4), new THREE.MeshBasicMaterial({ color: '#ffd84a' })); marker.rotation.x = PI; fx.add(marker);

let forest, hero, chick, maman, squirrel, elf, siblings = [];
const S = { mode: 'titre', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, face: PI, yaw: 0, time: 0, t: 0, walk: 0, on: START, ot: 0, air: false, aim: null, v: null, lights: 0, right: 0, fruits: 0, falls: 0, tilt: 0, stun: 0, hand: 0, quiz: null, night: 0, arms: 0 };
const keys = { x: 0, y: 0 }, stick = { x: 0, y: 0 }, tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3();
const young = () => age < 8, thr = () => ({ 6: 0.05, 7: 0.12, 8: 0.28 }[age] ?? 0.42);

// ------------------------------------------------------------------ l'écran du jeu
const FACES = { elf: portrait }, NAMES = { chick: 'Plumeau', squirrel: 'Noisette l’écureuil', elf: 'Elfe des lianes', maman: 'Maman chouette' };
const say = (who, text, time = 5200) => { $('#bulle img').src = FACES[who]; $('#bulle b').textContent = NAMES[who]; $('#bulle p').textContent = nice(text); $('#bulle').classList.add('on'); clearTimeout(say.t); if (time) say.t = later(hush, time); }, hush = () => $('#bulle').classList.remove('on');
const count = (n) => { S.lights = max(0, S.lights + n); $('#pollen b').textContent = S.lights; const e = $('#pollen'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
const bonus = (text, bad) => { root.querySelectorAll('.bonus').forEach((o) => o.remove()); const e = document.createElement('div'); e.className = `bonus${bad ? ' non' : ''}`; e.textContent = nice(text); $('#jeu').append(e); later(() => e.remove(), 1700); };
const goal = (text) => { const t = nice(text); if ($('#but span').textContent !== t) $('#but span').textContent = t; };
/** Une question : trois réponses. Juste ou non, l'histoire continue ; la bonne réponse est toujours montrée. */
const ask = (who, text, q, then) => { say(who, text, 0); S.quiz = q; S.vx = S.vz = 0; root.querySelectorAll('.bonus').forEach((o) => o.remove()); stick.x = stick.y = 0; $('#question b').textContent = q.text; $('#question').className = 'on'; $('#question div').innerHTML = q.choices.map((c) => `<button>${c}</button>`).join('');
  [...$('#question div').children].forEach((b, i) => (b.onclick = () => { if (q.done) return; q.done = true; const ok = q.choices[i] === q.answer; $('#question b').textContent = q.full; $('#question').classList.add(ok ? 'oui' : 'non'); [...$('#question div').children].forEach((x, k) => x.classList.toggle('juste', q.choices[k] === q.answer)); if (ok) { S.right++; count(10); fanfare([784, 988, 1175, 1568]); bonus('Bravo ! +10'); } else audio.play('tree_wrong'); later(() => { if (S.quiz !== q) return; $('#question').className = ''; hush(); S.quiz = null; then(ok); }, ok ? 1300 : 3000); })); };

// ------------------------------------------------------------------ l'histoire : ce que dit le chemin, étape par étape
const TELL = [[0, 'Monte de branche en branche'], [P1.n, 'Parle à l’écureuil'], [BRIDGE[0].n, 'Traverse le pont, saute les trous'], [BRIDGE[2].n + 1, 'Monte jusqu’à l’elfe'], [P2.n, 'Parle à l’elfe'], [P2.n + 1, 'Saute de liane en liane'], [P3.n, 'Grimpe à la liane'], [P3.n + 2, 'Monte encore'], [ROPE.n - 1, 'Traverse le pont de singe'], [ROPE.n + 1, 'Le nid est tout en haut']];
const HINTS = { [BRIDGE[0].n]: ['chick', 'Il manque des planches ! Avance et saute par-dessus les trous.'], [P2.n + 1]: ['chick', 'Saute sur la liane, puis saute encore quand le bouton devient rouge !'], [ROPE.n]: ['chick', 'Une seule corde sous les pieds… Si le vent souffle, accroche-toi !'], [ROPE.n + 1]: ['chick', 'Je vois mon arbre ! Maman est là-haut !'] };
const cur = () => (S.mode === 'liane' ? S.v : S.mode === 'grimpe' ? S.c : S.on ?? S.cur ?? START);
const arrive = (o) => { S.cur = o; if (o.n > S.leg) { S.leg = o.n; const h = HINTS[o.n]; if (h) say(h[0], h[1], 5200), cheep(); } const g = TELL.findLast((q) => q[0] <= S.leg); const got = (o === P1 && !BRIDGE[0].off) ? 'Traverse le pont, saute les trous' : (o === P2 && S.vines) ? 'Saute de liane en liane' : null; goal(got ?? g[1]); if (o === NEST) finish(); };

/** Le point suivant du chemin : la vue s'y tourne toute seule, la flèche le montre. */
const nextPoint = (out = tmp2) => { const c = cur(), n = ROUTE[(c.n ?? S.leg) + 1]; if (!n) return null; if (c === S.on && c.shape === 'strip' && !c.tree && S.ot < c.l1 - 0.03) return along(c, c.l1, out);
  if (c === P1 && BRIDGE[0].off) return out.copy(squirrel.group.position); if (c === P2 && !S.vines) return out.copy(elf.group.position);
  return n.shape === 'vine' ? grip(n, 0, out) : n.shape === 'climb' ? out.set(n.x, n.y0, n.z) : n.shape === 'disc' ? place(n, S.time, out) : along(n, n.tree ? mix(n.l0, n.l1, 0.4) : touching.get(n).includes(c) ? min(n.l1, n.t0 + 5 / n.len) : n.l0, out); };

// ------------------------------------------------------------------ le saut qui vise
const flight = (dy, hop = 1.15) => { const vy = max(11.5, sqrt(2 * UP * (max(dy, 0) + hop))), top = (vy * vy) / (2 * UP); return { vy, T: vy / UP + sqrt((2 * max(0.05, top - dy)) / DOWN) }; };
const LP = new THREE.Vector3();
/** Où l'on arriverait sur `o` si on y était dans T secondes. */
const landing = (o, T, x = S.x, z = S.z) => { if (o.shape === 'vine') { const p = grip(o, o.amp * sin(o.phase + OM * T), LP); p.y -= HANG; return p; } if (o.shape === 'disc') { const p = place(o, S.time + T, LP), dx = x - p.x, dz = z - p.z, d = hypot(dx, dz) || 1, r = min(d, o.r * 0.4); return LP.set(p.x + (dx / d) * r, p.y, p.z + (dz / d) * r); } let best = o.l0, bd = 1e9; for (const i of range(9)) { const t = mix(o.l0, o.l1, i / 8), p = along(o, t, LP), d = hypot(p.x - x, p.z - z); if (d < bd) (bd = d), (best = t); } return along(o, best, LP); };
const OM = (PI * 2) / 3.3;
const plan = (o) => { let T = 0.9, f, p; for (const _ of range(3)) { p = landing(o, T); f = flight(p.y - S.y); T = f.T; } const d = hypot(p.x - S.x, p.z - S.z); return { ...f, d, x: p.x, y: p.y, z: p.z, o }; };
/** Le meilleur endroit où sauter, dans la direction (dx, dz). */
const pick = (dx, dz) => { let best = null, score = 1e9; const near = S.on ? touching.get(S.on) : []; for (const o of [...SUPS, ...VINES]) { if (o === S.on || o.off || near?.includes(o) || o.kind === 'sol') continue; const far = o.shape === 'vine' ? 14 : 9; const c = o.shape === 'disc' || o.shape === 'vine' ? o : null; if (c && hypot(c.x - S.x, c.z - S.z) > far + 7) continue; const p = plan(o), dy = p.y - S.y; if (p.d < 1.3 || p.d > far || dy > 3.7 || dy < -7) continue; const q = ((p.x - S.x) * dx + (p.z - S.z) * dz) / p.d; const next = o.n === (S.on?.n ?? -9) + 1; if (q < (next ? 0.3 : 0.7)) continue; const s = p.d * (2.3 - q) * (next ? 0.5 : 1); if (s < score) (score = s), (best = p); } return best; };
const leap = (p) => { S.vy = p.vy; S.air = true; S.aim = { o: p.o, at: S.time + p.T, T: p.T }; S.on = null; S.jump = 0; audio.play('tree_jump'); };

const say1 = {};
/** Ce que fait le grand bouton, ici et maintenant. */
const action = () => { if (S.mode === 'recit') return S.t > 0.6 ? { label: 'Monter !', call: true, run: () => { hush(); S.mode = 'jeu'; S.t = 0; cheep(); burst(tmp.set(S.x, 2, S.z), 20, '#ffe08a', 4); goal(TELL[0][1]); say('chick', 'Youpi ! Avance, et appuie sur « Sauter » pour attraper la branche.', 5600); } } : null; if (S.quiz) return null;
  if (S.mode === 'liane') { const ok = good(); return { label: 'Sauter', call: ok, run: () => release(ok) }; }
  if (S.mode === 'grimpe') return { label: 'Grimper', call: true, hold: true, run: () => { S.pull = 1.3; } };
  if (S.mode !== 'jeu' || S.stun > 0.3) return null;
  if (S.on === P1 && BRIDGE[0].off && hypot(S.x - squirrel.group.position.x, S.z - squirrel.group.position.z) < 4) return { label: 'Parler', call: true, run: () => ask('squirrel', 'Le pont ? Je l’ai rangé ! Aide-moi à compter mes noisettes et je le déroule.', S.quizzes[0], () => { for (const s of BRIDGE) s.off = false; S.roll0 = S.time; audio.play('tree_rope'); fanfare([587, 740, 880, 1175]); say('squirrel', 'Et voilà ! Attention, il manque des planches.', 4200); goal('Traverse le pont, saute les trous'); }) };
  if (S.on === P2 && !S.vines && hypot(S.x - elf.group.position.x, S.z - elf.group.position.z) < 4) return { label: 'Parler', call: true, run: () => ask('elf', 'Tu veux passer par les lianes ? Un petit calcul, et je les fais descendre !', S.quizzes[1], () => { S.vines = S.time; audio.play('tree_magic'); fanfare([587, 740, 880, 1175]); say('elf', 'Une liane, puis la suivante… Ne regarde pas en bas !', 4200); goal('Saute de liane en liane'); }) };
  if (S.on?.kind === 'singe' && S.wind && S.wind.t < 2.9) return { label: S.grip ? 'Tiens bon' : 'S’accrocher', call: !S.grip, run: () => { if (!S.grip) { S.grip = true; audio.play('tree_grab'); } } };
  const c = S.on && ROUTE[S.on.n + 1]; if (c?.shape === 'climb' && hypot(S.x - c.x, S.z - c.z) < 2.6) return { label: 'Grimper', call: true, hold: true, run: () => { S.mode = 'grimpe'; S.c = c; S.t = 0; S.pull = 1; S.on = null; arrive(c); audio.play('tree_grab'); } };
  return { label: 'Sauter', run: () => { S.jump = 0.3; } }; };
let act = null, paused = false; const doAct = () => { if (!paused) act?.run(); };

const reset = () => { for (const o of LIGHTS) o.done = false; for (const f of FRUITS) f.done = false; for (const s of BRIDGE) s.off = true; for (const s of [BRIDGE[0], ROPE]) for (const q of s.whole) q.roll = 0; VINES.forEach((v, i) => Object.assign(v, { off: i < 3 ? 1 : 0, amp: 0.3, phase: i * 1.3, th: 0 })); live.length = 0; S.quizzes = questionsFor(age, 2); Object.assign(S, { mode: 'recit', x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, face: 0, yaw: 0, t: 0, on: START, ot: 0, air: false, aim: null, v: null, c: null, cur: START, cand: null, leg: 0, lights: 0, right: 0, fruits: 0, falls: 0, tilt: 0, stun: 0, hand: 0, quiz: null, vines: 0, wind: null, gust: 1.2, grip: false, jump: 0, roll0: 0, arms: 0, fresh: true, t0: S.time, safe: null, home: 0 }); $('#pollen b').textContent = 0; $('#question').className = ''; };
const wear = (sex) => { hero?.group.removeFromParent(); hero = instance(buildModel(sex === 'f' ? 'heroine' : 'player')); hero.group.scale.setScalar(SIZE); scene.add(hero.group); };

// ------------------------------------------------------------------ les lianes
const good = () => { const p = S.v.phase, near = plan(ROUTE[S.v.n + 1]); return S.t > 0.35 && sin(p) > thr() && cos(p) > -0.4 && near.d < 17; };
function grab(v) { S.mode = 'liane'; S.v = v; S.t = 0; S.air = false; S.aim = null; S.on = null; S.wasGood = false; S.safe = { v }; audio.play('tree_grab'); burst(tmp.set(S.x, S.y + 2, S.z), 10, '#9affb0', 4); arrive(v); }
function release(ok) { const v = S.v, th = v.th, w = v.amp * cos(v.phase) * OM * v.L; S.mode = 'jeu'; S.v = null; S.t = 0; if (ok) { leap(plan(ROUTE[v.n + 1])); burst(tmp.set(S.x, S.y + 2, S.z), 8, '#ffe08a', 4); } else { S.air = true; S.on = null; S.aim = null; S.vx = v.a[0] * w * cos(th); S.vz = v.a[1] * w * cos(th); S.vy = 6; S.dead = true; audio.play('tree_jump'); } }
function swing(dt) { for (const v of VINES) { const on = S.v === v; v.phase += OM * dt; v.amp += ((on ? 0.7 : 0.28) - v.amp) * min(1, dt * (on ? 1.6 : 0.8)); v.th = v.amp * sin(v.phase); if (v !== VINES[3]) v.off = S.vines ? 1 - smooth(0, 1.6, S.time - S.vines - VINES.indexOf(v) * 0.25) : 1; if (v.off < 0.5) v.ready = true; } }

/** Tombé : un nuage de lucioles le ramène là d'où il a sauté. */
function rescue() { S.mode = 'porte'; S.t = 0; S.from = [S.x, S.y, S.z]; S.dead = false; S.aim = null; S.falls++; count(-2); bonus(S.falls === 1 ? 'Les lucioles te rattrapent !' : 'Hop ! On recommence', true); audio.play('tree_magic'); if (S.falls < 3) cheep(); }
const safeAt = (out) => { const q = S.safe; if (q?.v) { const p = grip(q.v, q.v.th, out); p.y -= HANG; return p; } if (!q) return out.set(0, 0, 1); return q.s.shape === 'disc' ? place(q.s, S.time, out) : along(q.s, q.t, out); };

// ------------------------------------------------------------------ une image
function step(dt) {
  S.time += dt; S.t += dt; const { time } = S; S.stun = max(0, S.stun - dt); S.hand = max(0, S.hand - dt); swing(dt); const want = S.quiz ? null : api.steer?.();
  // les ponts se balancent, et le vent souffle sur la corde
  { const k = BRIDGE[0].off ? 0 : 1, idle = sin(time * 1.3) * 0.06; for (const s of BRIDGE) s.roll = idle * k; const onRope = S.on === ROPE; if (onRope && S.mode === 'jeu') { S.gust -= dt; if (S.gust < 0 && !S.wind && S.ot > 0.12 && S.ot < 0.86) { S.wind = { t: 0, d: Math.random() < 0.5 ? 1 : -1 }; S.grip = false; audio.play('tree_wind'); bonus('Le vent !', true); } } const w = S.wind; let roll = sin(time * 1.1) * 0.05; if (w) { w.t += dt; roll += w.d * (S.grip ? 0.28 : 0.42) * smooth(1.1, 1.7, w.t) * (1 - smooth(2.3, 3.1, w.t)); if (w.t > 1.25 && !w.hit && !S.grip && onRope) { w.hit = true; S.stun = 1.3; count(-3); bonus('Ouh là ! −3', true); audio.play('tree_ouch'); } if (w.t > 1.25 && S.grip && !w.held) { w.held = true; fanfare([988, 1319], 0.14); bonus('Bien accroché !'); } if (w.t > 3.1) { S.wind = null; S.grip = false; S.gust = 2.4; } if (Math.random() < dt * 60) burst(tmp.set(S.x - w.d * 12, S.y + Math.random() * 5 - 1, S.z + (Math.random() - 0.5) * 16), 1, '#e0c8ff', 0.5, 1.1, 0.8), (live.at(-1).vx = w.d * 24); } ROPE.roll = roll; }
  if (S.mode === 'jeu') walk(dt, want); else if (S.mode === 'liane') hang(dt); else if (S.mode === 'grimpe') climb(dt, want); else if (S.mode === 'porte') { const k = smooth(0, 1.25, S.t), p = safeAt(tmp); S.x = mix(S.from[0], p.x, k); S.z = mix(S.from[2], p.z, k); S.y = mix(S.from[1], p.y, k) + sin(k * PI) * 2; S.vx = S.vz = S.vy = 0; if (Math.random() < dt * 50) burst(tmp.set(S.x + (Math.random() - 0.5) * 1.6, S.y + Math.random() * 1.6, S.z + (Math.random() - 0.5) * 1.6), 1, '#ffe88a', 1, 0.9, 1.4); if (S.t > 1.25) { if (S.safe?.v) grab(S.safe.v); else { S.mode = 'jeu'; S.on = S.safe?.s ?? START; S.ot = S.safe?.t ?? 0; S.cur = S.on; S.air = false; } } }
  if (S.mode === 'titre') { S.x = 0; S.z = 1; S.y = 0; S.face = 0.3; }
  if (S.mode === 'fin' && S.t > 1) S.face += turn(0.25 - S.face) * min(1, dt * 3);
  if (S.mode === 'fin' && Math.random() < dt * 4 && S.t > 1.5) burst(tmp.set(NEST.x + (Math.random() - 0.5) * 40, NEST.y + 9 + Math.random() * 12, NEST.z - 16), 26, ['#ffd84a', '#ff9ad8', '#8ae8ff', '#b8ffa0'][floor(Math.random() * 4)], 9, 1.5, 2.6);
  const want2 = S.mode === 'titre' ? 0.05 : smooth(4, 66, S.y); S.night += (want2 - S.night) * min(1, dt * (S.fresh ? 100 : 1.2));

  // ---------------------------------------------------------------- le héros
  const g = hero.group, moving = S.mode === 'jeu' && !S.air ? clamp(hypot(S.vx, S.vz) / SPEED, 0, 1) : 0, arms = S.mode === 'liane' ? 1 : S.mode === 'fin' && S.t > 1 ? 1 : S.stun > 0 ? 0.9 : S.aim?.o.shape === 'vine' ? 0.95 : 0; S.arms += (arms - S.arms) * min(1, dt * 12);
  g.position.set(S.x, S.y, S.z); g.rotation.set(0, S.face, 0, 'YXZ'); humanAnim(hero.j, { t: time, walk: S.walk, move: S.air ? 0.35 : moving, arms: S.arms, attack: null, glide: 0, side: 0 }); const { armL, armR, legL, legR, head } = hero.j; armL.rotation.z = armR.rotation.z = legL.rotation.z = legR.rotation.z = 0; head.rotation.x = 0;
  if (S.air) { legL.rotation.x = -0.75; legR.rotation.x = 0.5; if (S.arms < 0.5) { armL.rotation.z = -0.8; armR.rotation.z = 0.8; } }
  if (S.mode === 'liane') { g.rotation.x = -S.v.th * 0.85; const q = cos(S.v.phase) * 0.6; legL.rotation.x = -q - 0.25; legR.rotation.x = -q + 0.15; armL.rotation.z = 0.28; armR.rotation.z = -0.28; }
  if (S.mode === 'grimpe') { const q = sin(S.y * 2.6); armL.rotation.x = -2.35 + q * 0.4; armR.rotation.x = -2.35 - q * 0.4; armL.rotation.z = 0.25; armR.rotation.z = -0.25; legL.rotation.x = -0.6 - q * 0.45; legR.rotation.x = -0.6 + q * 0.45; }
  if (S.on?.kind === 'singe' && S.mode === 'jeu') { g.rotation.z = -(ROPE.roll ?? 0) * 0.8 * cos(S.face); armL.rotation.x = armR.rotation.x = -0.5; armL.rotation.z = -1.0 - (S.grip ? 0.15 : 0); armR.rotation.z = 1.0 + (S.grip ? 0.15 : 0); if (S.stun > 0) { g.rotation.z += sin(time * 14) * 0.22 * S.stun; legL.rotation.x = sin(time * 13) * 0.8; } }
  const p = (S.mode === 'titre' || S.mode === 'recit') ? tmp.set(1.5, 0.02, S.mode === 'titre' ? 1.8 : -0.2) : null; if (S.mode === 'fin' && S.t > 0.6) { const k = smooth(0.6, 1.7, S.t); chick.group.position.set(mix(S.x, NEST.x - 1.7, k), mix(S.y + 1.7, NEST.y + 0.05, k) + sin(k * PI) * 1.6, mix(S.z, NEST.z + 0.6, k)); chick.group.rotation.set(0, 0.3, 0); chick.flap = k < 1 ? 1 : 0.4; } else if (p) { chick.group.position.copy(p); chick.group.rotation.set(0, S.mode === 'titre' ? 0.1 : -0.35, 0); chick.flap = 0.12; } else { g.updateMatrixWorld(true); chick.group.position.copy(hero.j.head.localToWorld(tmp.set(0, TOP, -0.02))); chick.group.quaternion.copy(g.quaternion); chick.flap = S.air || S.mode === 'liane' || S.mode === 'porte' ? 1 : S.stun > 0 ? 0.8 : 0.1; }
  chick.update(time); squirrel.update(time, dt, S.on === P1); elf.update(time, dt, S.on === P2); maman.update(time); for (const o of siblings) o.update(time);
  { const s = forest.spans[0], k = BRIDGE[0].off ? 0 : smooth(0, 1.5, time - S.roll0); s.g.visible = k > 0; const L = hypot(s.s.len, 2); s.g.scale.z = max(0.001, k); s.g.position.z = (-(1 - k) * L) / 2; }
  forest.update(time, S.night); camera(dt); collect(); draw(dt);
  const a = action(), b = $('#agir'); if ((a?.label ?? '') !== (act?.label ?? '')) { b.textContent = a?.label ?? ''; b.classList.toggle('on', !!a); } b.classList.toggle('appel', !!a?.call); b.classList.toggle('long', (a?.label.length ?? 0) > 8); if (S.mode === 'liane' && a.call && !S.wasGood) chime(5); S.wasGood = !!a?.call; act = a;
}

const PLACES = [];
/** À pied et en l'air. */
function walk(dt, want) {
  const { time } = S; let ix = clamp(keys.x + stick.x, -1, 1), iy = clamp(keys.y + stick.y, -1, 1), l = hypot(ix, iy); if (l > 1) (ix /= l), (iy /= l), (l = 1); if (S.quiz || S.stun > 0.3 || S.grip) l = ix = iy = 0;
  let wx = cos(S.yaw) * ix - sin(S.yaw) * iy, wz = -sin(S.yaw) * ix - cos(S.yaw) * iy; if (want && !S.quiz && S.stun <= 0.3 && !S.grip) [wx, wz, l] = want;
  // le support bouge : il emporte le héros
  if (S.on && !S.air) { const s = S.on, q = s.shape === 'disc' ? place(s, time, tmp) : along(s, S.ot, tmp); if (S.was) { S.x += q.x - S.was[0]; S.z += q.z - S.was[2]; } }
  const v = S.on?.kind === 'singe' ? 5 : SPEED;
  if (!S.aim) { const k = min(1, dt * (S.air ? 5 : 12)); if (!S.dead) (S.vx += (wx * v - S.vx) * k), (S.vz += (wz * v - S.vz) * k); }
  if (l > 0.12) { const f = atan2(wx, wz); S.face += turn(f - S.face) * min(1, dt * 12); } S.push = l;
  // la vue se tourne toute seule vers la suite du chemin, sauf si l'on repart en arrière ou si un doigt la tient
  const n = nextPoint(); let back = false; if (n) { const dx = n.x - S.x, dz = n.z - S.z, d = hypot(dx, dz); back = l > 0.3 && (dx * wx + dz * wz) / (d * l || 1) < -0.15; if (d > 1.2 && !S.hand && !back) S.yaw += turn(clearYaw(atan2(-dx, -dz)) - S.yaw) * min(1, dt * (S.air ? 2.4 : 2.2)); }

  S.jump = max(0, S.jump - dt); const D2 = l > 0.2 ? [wx / l, wz / l] : null; S.cand = !S.air && D2 && S.on?.kind !== 'singe' ? pick(...D2) : null;
  if (S.jump > 0 && !S.air && S.stun <= 0 && !S.quiz) { if (S.cand) leap(S.cand); else { S.jump = 0; S.vy = 11.5; S.air = true; S.base = S.on; S.on = null; audio.play('tree_jump'); } }
  if (S.air) {
    const aim = S.aim; if (aim) { const T = aim.at - time, p = landing(aim.o, max(0, T)); if (T > 0.02) { S.vx = (p.x - S.x) / (T + dt); S.vz = (p.z - S.z) / (T + dt); const m = hypot(S.vx, S.vz); if (m > 19) (S.vx *= 19 / m), (S.vz *= 19 / m); } const f = atan2(S.vx, S.vz); if (hypot(S.vx, S.vz) > 1) S.face += turn(f - S.face) * min(1, dt * 12); if (aim.o.shape === 'vine' && (T < 0.03 || hypot(p.x - S.x, p.y - S.y, p.z - S.z) < 0.7)) { S.x += S.vx * dt; S.z += S.vz * dt; return grab(aim.o); } }
    const y0 = S.y; S.vy -= dt * (S.vy > 0 ? UP : DOWN); S.vy = max(S.vy, -30); S.x += S.vx * dt; S.z += S.vz * dt; S.y += S.vy * dt;
    // les petits ne sautent pas dans le vide par mégarde
    if (S.base && young()) hold(S.base, true);
    if (S.vy <= 0) for (const s of SUPS) { if (s.off || abs((s.y ?? s.a[1]) - S.y) > 9) continue; const f = surf(s, S.x, S.z, time); if (f.d < (aim?.o === s ? 0.8 : 0.3) && y0 >= f.y - 0.25 && S.y <= f.y + 0.02) { land(s, f); break; } }
    if (S.air && (S.y < (safeAt(tmp).y) - 9 || S.y < -1)) return rescue();
  } else { S.x += S.vx * dt; S.z += S.vz * dt; hold(S.on, false); const f = surf(S.on, S.x, S.z, time); S.ot = f.t; S.y += (f.y - S.y) * min(1, dt * 18); const was = S.walk, sp = hypot(S.vx, S.vz); S.walk += dt * sp * 1.6; if (sp > 1.6 && floor(S.walk / PI) !== floor(was / PI)) audio.play(['sol', 'feuille', 'branche', 'nid'].includes(S.on.kind) ? 'tree_step' : S.on.kind === 'singe' ? 'tree_rope' : 'tree_wood'); if (S.on.kind !== 'singe') S.gust = min(S.gust, 1); }
  for (const t of TREES) { const r = rad(t, S.y) + 1.0 + smooth(11, 0, S.y) * 2.6, dx = S.x - t.x, dz = S.z - t.z, d = hypot(dx, dz) || 1; if (d < r && S.y < t.h - 1) (S.x = t.x + (dx / d) * r), (S.z = t.z + (dz / d) * r); }
  if (S.on) { const q = S.on.shape === 'disc' ? place(S.on, time, tmp) : along(S.on, S.ot, tmp); S.was = [q.x, q.y, q.z]; } else S.was = null;
}
/** On ne quitte pas un support en marchant : seulement en sautant. Il laisse passer vers ceux qui le touchent. */
function hold(s, air) { const near = [s, ...touching.get(s).filter((o) => !o.off)]; let best = null, bd = 1e9; for (const o of near) { const f = surf(o, S.x, S.z, S.time), d = f.d; if (d <= 0 && (o === s || !air)) { if (best == null || bd > 0 || abs(f.y - S.y) < abs(best.f.y - S.y) - 0.05) (best = { o, f }), (bd = d); } else if (d < bd && bd > 0) (best = { o, f }), (bd = d); }
  if (bd > 0) { const { o, f } = best, dx = S.x - f.cx, dz = S.z - f.cz, d = hypot(dx, dz) || 1, r = (o.shape === 'disc' ? o.r : o.w) * 0.995; S.x = f.cx + (dx / d) * r; S.z = f.cz + (dz / d) * r; } if (!air && best.o !== s) { S.on = best.o; S.ot = best.f.t; S.was = null; S.safe = { s: best.o, t: clamp(best.f.t, best.o.t0 ?? 0, best.o.t1 ?? 0) }; arrive(best.o); } }
function land(s, f) { S.air = false; S.aim = null; S.base = null; S.dead = false; S.on = s; S.ot = f.t; S.y = f.y; S.vy = 0; S.was = null; S.vx *= 0.3; S.vz *= 0.3; burst(tmp.set(S.x, S.y + 0.15, S.z), 7, s.kind === 'bois' ? '#e0c090' : '#8ae0a0', 2.6, 0.5, 0.8); if (s.kind === 'champi') { s.squash = 1; audio.play('tree_boing'); arrive(s); leap(plan(s.to)); return; } audio.play('tree_land'); S.safe = { s, t: s.shape === 'strip' ? clamp(f.t, s.l0, s.l1) : 0 }; arrive(s); }
function hang(dt) { const v = S.v, p = grip(v, v.th, tmp), k = min(1, S.t * 5); S.x = mix(S.x, p.x, k); S.y = mix(S.y, p.y - HANG, k); S.z = mix(S.z, p.z, k); const f = atan2(v.a[0], v.a[1]); S.face += turn(f - S.face) * min(1, dt * 8); if (!S.hand) S.yaw += turn(clearYaw(f + PI) - S.yaw) * min(1, dt * 2.4); S.vx = S.vz = 0; if (abs(v.th) < 0.05 && cos(v.phase) > 0 && !(S.whoosh > S.time - 1)) (audio.play('tree_swing'), (S.whoosh = S.time)); if (S.jump > 0) S.jump = 0; }
function climb(dt, want) { const c = S.c, t = c.tree, R = hypot(c.x - t.x, c.z - t.z) + 0.42, x = t.x + sin(c.a) * R, z = t.z + cos(c.a) * R, k = min(1, dt * 9); S.x += (x - S.x) * k; S.z += (z - S.z) * k; S.pull = max(0, (S.pull ?? 0) - dt * 3); const y = want ? 1 : clamp(keys.y + stick.y, -1, 1), v = holdBtn ? 5 : S.pull > 0.02 ? 5.5 : y * 4.8, was = floor(S.y * 0.83); S.y = clamp(S.y + v * dt, c.y0, c.y1); if (floor(S.y * 0.83) !== was) audio.play('tree_step'); S.face += turn(c.a + PI - S.face) * min(1, dt * 8); if (!S.hand) S.yaw += turn(clearYaw(c.a + 0.35) - S.yaw) * min(1, dt * 1.8); S.vx = S.vz = 0;
  if (S.y > c.y1 - 0.15) { S.mode = 'jeu'; S.t = 0; S.c = null; leap(plan(ROUTE[c.n + 1])); } else if (y < -0.5 && S.y <= c.y0 + 0.05 && S.t > 0.5) { S.mode = 'jeu'; S.on = ROUTE[c.n - 1]; S.air = false; S.c = null; } }

/** L'œil ne rentre jamais dans un tronc. */
const push = (p) => { for (const t of TREES) { const r = rad(t, p.y) + 1.4 + smooth(11, 0, p.y) * 3.4, dx = p.x - t.x, dz = p.z - t.z, d = hypot(dx, dz) || 1; if (d < r && p.y < t.h + 1) (p.x = t.x + (dx / d) * r), (p.z = t.z + (dz / d) * r); } return p; };
/** Un tronc cache-t-il le héros, vu de là ? */
const behind = (p) => TREES.some((t) => { const ax = S.x - p.x, az = S.z - p.z, l = ax * ax + az * az || 1, k = clamp(((t.x - p.x) * ax + (t.z - p.z) * az) / l, 0, 0.94), y = mix(p.y, S.y + 1.2, k); return y < t.h && hypot(p.x + ax * k - t.x, p.z + az * k - t.z) < rad(t, y) + 0.35; });
const seat = (yaw, out) => out.set(S.x + sin(yaw) * (S.back ?? 9), S.y + (S.high ?? 3.5), S.z + cos(yaw) * (S.back ?? 9)), EYE = new THREE.Vector3();
/** L'angle le plus proche d'où l'on voit le héros. Sans issue : l'angle demandé. */
const clearYaw = (yaw) => { const free = (a) => !behind(push(seat(yaw + a, EYE))); if (free(0)) return yaw; for (let a = 0.1; a < PI; a += 0.1) { if (free(a)) return yaw + a + 0.05; if (free(-a)) return yaw - a - 0.05; } return yaw; };
function camera(dt) { const { time } = S; let back = upright ? 9.6 : 8.6, high = 3.5 + S.tilt, lx = S.x, ly = S.y + 1.7 - S.tilt * 0.3, lz = S.z, yaw = S.yaw, k = S.fresh ? 1 : min(1, dt * 6);
  if (S.mode === 'titre') { const a = 0.42 + sin(time * 0.17) * 0.22, d = upright ? 6 : 5.4, side = upright ? 0 : -1.9; cam.position.set(S.x + sin(a) * d, 1.05, S.z + cos(a) * d); look.set(S.x + cos(a) * side + 0.6, upright ? 1.0 : 2.1, S.z - sin(a) * side); eye.copy(cam.position); cam.lookAt(look); return lights(); }
  if (S.mode === 'recit') { const a = 0.35; back = upright ? 6.4 : 5; high = 1.7; lx = 0.7; ly = upright ? 1.6 : 1.4; yaw = a; }
  if (S.mode === 'liane') { back = upright ? 13 : 11; high = 3; ly = S.y + 1.2; lx = S.x + S.v.a[0] * 4; lz = S.z + S.v.a[1] * 4; }
  if (S.mode === 'grimpe') { back = upright ? 9 : 7.6; high = 0.6; ly = S.y + 2.6; }
  if (S.aim?.o.shape === 'vine') back += 1.5; if (S.on?.kind === 'singe') (back = upright ? 9 : 7.6), (high = 2.7 + S.tilt);
  if (S.mode === 'fin') { const q = smooth(0.8, 4, S.t); yaw = mix(S.yaw, -0.12 + sin(S.t * 0.16) * 0.3, q); back = mix(9, upright ? 19 : 14.5, q); high = mix(3.5, 3.4, q); lx = mix(S.x, NEST.x, q); lz = mix(S.z, NEST.z, q); ly = mix(S.y + 1.7, NEST.y + (upright ? 0.4 : 3), q); S.yaw = S.yaw; tmp.set(lx + sin(yaw) * back, NEST.y + high, lz + cos(yaw) * back); } else tmp.set(S.x + sin(yaw) * back, S.y + high, S.z + cos(yaw) * back);
  if (S.mode !== 'fin') push(tmp); S.back = back; S.high = high;
  // Un tronc entre le héros et l'œil : la vue tourne jusqu'au premier angle dégagé, et les commandes tournent avec elle.
  if (S.mode !== 'fin' && S.mode !== 'recit' && behind(tmp)) { const to = turn(clearYaw(yaw) - yaw); S.yaw += S.fresh ? to : clamp(to * 5, -2.6, 2.6) * dt; push(seat(S.yaw, tmp)); }
  tmp.y = max(tmp.y, 0.7);
  eye.x += (tmp.x - eye.x) * k; eye.z += (tmp.z - eye.z) * k; eye.y += (tmp.y - eye.y) * (S.fresh ? 1 : min(1, dt * 4.5)); look.x += (lx - look.x) * (S.fresh ? 1 : min(1, dt * 10)); look.z += (lz - look.z) * (S.fresh ? 1 : min(1, dt * 10)); look.y += (ly - look.y) * (S.fresh ? 1 : min(1, dt * 7)); S.fresh = false; cam.position.copy(eye); cam.lookAt(look); lights(); }
const TONE = [['#9ccabc', '#f0a08c', '#6a58b0'], ['#ffeec8', '#ffc894', '#c4ccff'], ['#dcf0ff', '#ffd8e0', '#a8a8ff'], ['#5d7a62', '#8a6a70', '#5c4a94']].map((l) => l.map((c) => new THREE.Color(c))), TC = new THREE.Color(), blend = (i, k) => (k < 0.5 ? TC.copy(TONE[i][0]).lerp(TONE[i][1], k * 2) : TC.copy(TONE[i][1]).lerp(TONE[i][2], k * 2 - 1));
function lights() { const k = S.night, s = 48 / (mobile ? 1024 : 2048) * 6, q = (v) => Math.round(v / s) * s; light.target.position.set(q(S.x - sin(S.yaw) * 7), q(S.y), q(S.z - cos(S.yaw) * 7)); light.position.copy(light.target.position).addScaledVector(SUN, 62); scene.fog.color.copy(blend(0, k)); light.color.copy(blend(1, k)); hemi.color.copy(blend(2, k)); hemi.groundColor.copy(blend(3, k)); light.intensity = mix(3.2, 2.3, k); hemi.intensity = mix(1.7, 2.1, k); scene.fog.near = mix(24, 60, k); scene.fog.far = mix(170, 360, k); }

function collect() { if (!['jeu', 'liane', 'grimpe'].includes(S.mode)) return; for (const o of LIGHTS) if (!o.done && abs(o.y - S.y - 1.1) < 2.1 && hypot(o.x - S.x, o.z - S.z) < 1.8) { o.done = true; combo = S.time - comboAt < 1.6 ? combo + 1 : 0; comboAt = S.time; chime(combo); count(1); burst(o, 5, '#ffe08a', 3, 0.5, 0.8); }
  for (const f of FRUITS) if (!f.done && !f.s.off) { const p = f.mesh.position; if (hypot(p.x - S.x, p.z - S.z) < 1.5 && abs(p.y - S.y - 1) < 1.7) { f.done = true; S.fruits++; count(5); audio.play('tree_take'); fanfare([1175, 1480, 1760], 0.16); burst(p, 34, '#fff0b0', 6, 1, 1.2, 1); bonus('Fruit de lune ! +5'); } } }

function draw(dt) { const { time } = S; let n = 0; const playing = !['titre', 'recit'].includes(S.mode);
  if (playing) for (const [i, o] of LIGHTS.entries()) { if (o.done || abs(o.y - S.y) > 34 || hypot(o.x - S.x, o.z - S.z) > 80) continue; grains.P.setXYZ(n++, o.x + sin(time * 1.3 + i) * 0.1, o.y + sin(time * 2.3 + i) * 0.14, o.z + cos(time * 1.1 + i) * 0.1); } grains.p.geometry.setDrawRange(0, n); grains.P.needsUpdate = true;
  n = 0; for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; o.t += dt; if (o.t > o.life) { live.splice(i, 1); continue; } o.vy -= dt * 3; o.vx *= 1 - dt * 0.8; o.vz *= 1 - dt * 0.8; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const k = (1 - o.t / o.life) * min(1.4, o.size) * 0.7; sparks.P.setXYZ(n, o.x, o.y, o.z); sparks.C.setXYZ(n++, o.c.r * k, o.c.g * k, o.c.b * k); } sparks.p.geometry.setDrawRange(0, n); sparks.P.needsUpdate = sparks.C.needsUpdate = true; sparks.m.size = S.mode === 'fin' ? 0.85 : 0.6;
  const W = 32, wrap = (v, c) => c + ((((v - c) % W) + W * 1.5) % W) - W / 2; air.seed.forEach(([a, b, c, d], i) => { air.P.setXYZ(i, wrap(a * W + time * (0.3 + d) + sin(time * 0.5 + i) * 0.8, cam.position.x), wrap(b * W + time * 0.2 * d, cam.position.y), wrap(c * W + cos(time * 0.4 + i) * 0.8, cam.position.z)); const k = (0.25 + d * 0.4) * (0.6 + 0.4 * sin(time * 1.7 + i)) * mix(0.8, 1.5, S.night); air.C.setXYZ(i, k, k * 0.95, k * mix(0.55, 0.8, S.night)); }); air.P.needsUpdate = air.C.needsUpdate = true; if (halo) halo.m.opacity = mix(0.3, 0.75, S.night) + sin(time * 5) * 0.02;
  // l'ombre du héros, le rond d'arrivée
  let under = null; for (const s of SUPS) { if (s.off) continue; const f = surf(s, S.x, S.z, time); if (f.d < 0.1 && f.y < S.y + 0.3 && (!under || f.y > under)) under = f.y; } shade.visible = under != null && S.y - under < 14 && S.on?.kind !== 'singe'; if (shade.visible) { shade.position.set(S.x, under + 0.06, S.z); shade.scale.setScalar(1.5 + min(1, (S.y - under) * 0.1)); shade.material.uniforms.k.value = 1 - (S.y - under) / 16; }
  const c = S.mode === 'jeu' && !S.quiz ? S.cand ?? (S.aim ? { ...landing(S.aim.o, max(0, S.aim.at - time)), o: S.aim.o } : null) : null; ring.visible = !!c; if (c) { const vn = c.o.shape === 'vine', p = vn ? landing(c.o, 0) : c; ring.position.set(p.x, p.y + (vn ? HANG : 0.12), p.z); ring.material.uniforms.k.value = 0.7 + 0.3 * sin(time * 8); ring.scale.setScalar(vn ? 2.8 : 2.2); if (vn) ring.quaternion.copy(cam.quaternion); else ring.rotation.set(-PI / 2, 0, 0); }
  const t = playing && !S.quiz && S.mode !== 'fin' ? nextPoint(tmp) : null; marker.visible = !!t && !ring.visible && S.mode === 'jeu'; $('#but i').style.visibility = t ? 'visible' : 'hidden'; if (t) { marker.position.set(t.x, t.y + 3 + abs(sin(time * 3)) * 0.6, t.z); marker.rotation.y = time * 2; $('#but i').style.transform = `rotate(${turn(atan2(-(t.x - S.x), -(t.z - S.z)) - S.yaw) * -57.3}deg)`; } }

const total = LIGHTS.length + FRUITS.length * 5 + 20;
function finish() { S.mode = 'fin'; S.t = 0; S.vx = S.vz = 0; S.cand = null; S.took = S.time - S.t0; box.dataset.etat = 'fin'; audio.play('tree_owl'); fanfare([587, 740, 880, 1175, 1480, 1760], 0.28); say('maman', 'Mon Plumeau ! Tu l’as porté jusqu’ici ? Repose-toi : d’ici, on voit tout Sylvelune.', 5600); const n = S.lights >= total * 0.65 ? 3 : S.lights >= total * 0.35 ? 2 : 1, record = S.lights > best; best = max(best, S.lights); $('#fin .etoiles').innerHTML = range(3).map((i) => `<i class="${i < n ? 'oui' : ''}" style="animation-delay:${0.4 + i * 0.35}s"></i>`).join(''); const s = (v) => (v > 1 ? 's' : ''); $('#fin .bilan').textContent = `${S.lights} luciole${s(S.lights)}, ${S.fruits} fruit${s(S.fruits)} de lune sur ${FRUITS.length}, ${S.right} calcul${s(S.right)} juste${s(S.right)} sur 2${record ? '\nNouveau record !' : ''}`; onFinish?.({ lights: S.lights, right: S.right, stars: n }); later(() => S.mode === 'fin' && ($('#fin').classList.add('on'), $('#encore').focus({ preventScroll: true, focusVisible: !mobile })), 5200); }

// ------------------------------------------------------------------ commandes
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] }, held = new Set(), playing = () => box.dataset.etat === 'jeu'; let holdBtn = false;
const read = () => { keys.x = keys.y = 0; for (const k of held) (keys.x += KEYS[k][0]), (keys.y += KEYS[k][1]); };
on(window, 'keydown', (e) => { e.stopImmediatePropagation(); // le jeu, dessous, n'entend rien
  if (/Escape|KeyP/.test(e.code)) { if (!e.repeat) playing() ? pause() : leave(); return; }
  if (S.quiz && !paused && playing()) { const l = [...$('#question div').children], n = /^(?:Digit|Numpad)([123])$/.exec(e.code)?.[1], d = { ArrowLeft: 2, ArrowRight: 1 }[e.code]; if (n) l[n - 1].click(); if (d) l[(l.indexOf(root.activeElement) + d + (l.includes(root.activeElement) ? 0 : d === 2 ? 2 : 0)) % 3].focus(); if (n || d || e.repeat) e.preventDefault(); return; }
  if (!playing() || paused) { if (e.repeat) e.preventDefault(); return; }
  if (KEYS[e.code]) { held.add(e.code); read(); e.preventDefault(); } if (/Space|Enter/.test(e.code)) { e.preventDefault(); if (!e.repeat) { holdBtn = true; doAct(); } } }, true);
on(window, 'keyup', (e) => { held.delete(e.code); read(); if (/Space|Enter/.test(e.code)) holdBtn = false; }, true); on(window, 'blur', () => { held.clear(); read(); holdBtn = false; });
{ const pad = $('#manette'), knob = $('#manette b'), zone = $('#toucher'); let id = null, cx = 0, cy = 0, eyeId = null, ex = 0, ey = 0; const move = (e) => { const r = pad.offsetWidth * 0.36, dx = e.clientX - cx, dy = e.clientY - cy, l = max(1, hypot(dx, dy) / r); stick.x = dx / r / l; stick.y = -dy / r / l; knob.style.transform = `translate(${stick.x * r}px,${-stick.y * r}px)`; };
  // à gauche, la manette vient sous le doigt ; à droite, le doigt tourne la vue
  on(zone, 'pointerdown', (e) => { if (!playing() || S.quiz) return; zone.setPointerCapture(e.pointerId); if (e.clientX > innerWidth * 0.6 || id != null || e.pointerType === 'mouse') { if (eyeId == null) (eyeId = e.pointerId), (ex = e.clientX), (ey = e.clientY); return; } id = e.pointerId; const w = pad.offsetWidth / 2; cx = clamp(e.clientX, w + 4, innerWidth - w - 4); cy = clamp(e.clientY, w + 4, innerHeight - w - 4); pad.style.left = `${cx - w}px`; pad.style.top = `${cy - w}px`; pad.style.bottom = 'auto'; pad.classList.add('on'); move(e); });
  on(zone, 'pointermove', (e) => { if (e.pointerId === id) move(e); if (e.pointerId === eyeId) { S.yaw -= (e.clientX - ex) * 0.006; S.tilt = clamp(S.tilt + (e.clientY - ey) * 0.02, -3, 5); S.hand = 2.2; ex = e.clientX; ey = e.clientY; } }); const up = (e) => { if (e.pointerId === eyeId) eyeId = null; if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); pad.style.left = pad.style.top = pad.style.bottom = ''; }; for (const n of ['pointerup', 'pointercancel']) on(zone, n, up); }
{ on($('#agir'), 'pointerdown', (e) => { e.preventDefault(); holdBtn = true; doAct(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) on($('#agir'), n, () => (holdBtn = false)); on($('#agir'), 'click', (e) => { if (e.detail === 0 && !e.pointerType) doAct(); }); on($('#agir'), 'contextmenu', (e) => e.preventDefault()); }
const pause = (yes = !paused) => { if (yes && !playing()) return; paused = yes; box.classList.toggle('pause', yes); held.clear(); read(); holdBtn = false; if (yes) $('#reprendre').focus({ preventScroll: true, focusVisible: !mobile }); else root.activeElement?.blur(); }; $('#pause').onclick = () => pause(true); $('#reprendre').onclick = () => pause(false); on(document, 'visibilitychange', () => document.hidden && pause(true));
const start = () => { audio.music?.play('sylve'); reset(); box.dataset.etat = 'jeu'; $('#fin').classList.remove('on'); root.activeElement?.blur(); goal('Ramène Plumeau dans son nid'); say('chick', 'Hou… Je suis tombé du nid ! Maman est tout en haut du plus grand arbre. Tu me ramènes ?', 0); };
$('#partir').onclick = start; $('#encore').onclick = start; for (const b of root.querySelectorAll('.finir')) b.onclick = () => leave();

// ------------------------------------------------------------------ les personnages
const TOP = 0.42;
/** Une chouette toute ronde. `baby` : du duvet et de grands yeux. */
function owlet(baby, c1, c2) { const k = new Kit(), b = k.part('body', 0, 0, 0); b.ball(c1, 0, 0.5, 0, 0.44, 0.5, 0.42).ball(c2, 0, 0.44, 0.13, 0.33, 0.38, 0.32); for (const i of range(9)) b.ball(c1, (i % 3 - 1) * 0.17, 0.3 + floor(i / 3) * 0.13, 0.4 - abs(i % 3 - 1) * 0.05 - floor(i / 3) * 0.02, 0.07, 0.05, 0.04); for (const s of [-1, 1]) b.ball('#f0a030', s * 0.16, 0.04, 0.14, 0.11, 0.05, 0.16); b.ball(c1, 0, 0.26, -0.44, 0.18, 0.08, 0.26, [0.35, 0, 0]);
  const h = k.part('head', 0, 0.86, 0), r = baby ? 0.43 : 0.36; h.ball(c1, 0, 1.0, 0.02, r, r * 0.88, r * 0.9); for (const s of [-1, 1]) h.ball(c2, s * 0.16, 1.02, r * 0.62, 0.2, 0.22, 0.12).ball('#3a2a4a', s * 0.16, 1.03, r * 0.86, 0.135, 0.15, 0.08).ball('#ffffff', s * 0.16 - 0.04, 1.09, r * 0.86 + 0.07, 0.045, 0.05, 0.03, undefined, true).ball(c1, s * 0.27, 1.0 + r * 0.8, 0, 0.09, 0.19, 0.08, [0, 0, -s * 0.45]); h.cyl('#f0a030', 0, 0.94, r * 0.98, 0.005, 0.06, 0.15, [2.3, 0, 0]);
  for (const s of [-1, 1]) k.part(s > 0 ? 'wR' : 'wL', s * 0.4, 0.66, 0).ball(c1, s * 0.47, 0.46, -0.02, 0.1, 0.32, 0.24, [0, 0, s * 0.16]).ball(c2, s * 0.53, 0.36, -0.04, 0.05, 0.17, 0.15, [0, 0, s * 0.2]);
  const a = instance(k.done()); a.flap = 0; const ph = Math.random() * 6; a.update = (t) => { const f = a.flap * (0.9 + sin(t * 22 + ph) * 0.7) + 0.04 * sin(t * 2 + ph); a.j.wR.rotation.z = f; a.j.wL.rotation.z = -f; a.j.head.rotation.y = sin(t * 0.9 + ph) ** 3 * 0.6; a.j.head.rotation.z = sin(t * 0.63 + ph) ** 5 * 0.35; a.j.body.scale.y = 1 + sin(t * 3 + ph) * 0.02; }; return a; }
/** Le upright d'une bête, photographiée une fois au chargement. */
function photo(a, y, z, d, side = 0.35) { const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.1, 50), was = [a.group.scale.x, a.group.position.clone()]; a.group.scale.setScalar(1); a.group.position.set(0, 0, 0); s.add(new THREE.HemisphereLight('#ffffff', '#a0a0b0', 2.6)); const l = new THREE.DirectionalLight('#fff4d8', 2.4); l.position.set(2, 4, 5); s.add(l, a.group); c.position.set(d * side, y + d * 0.1, z + d); c.lookAt(0, y, z); gl.setPixelRatio(1); gl.setSize(168, 168, false); gl.setClearColor('#b8c8f0', 1); gl.render(s, c); const u = $('canvas').toDataURL('image/png'); a.group.removeFromParent(); a.group.scale.setScalar(was[0]); a.group.position.copy(was[1]); return u; }
const person = (name, x, y, z, face, size) => { const a = instance(buildModel(name)), anim = MODELS[name][1]; a.group.position.set(x, y, z); a.group.rotation.y = face; a.group.scale.setScalar(size); let f = face; a.update = (t, dt = 0, near) => { anim?.(a.j, { t, walk: t * 5, move: 0, arms: 0, attack: null, glide: 0, side: 0 }); const w = near ? atan2(S.x - x, S.z - z) : face; f += turn(w - f) * min(1, dt * 5); a.group.rotation.y = f; }; return a; };
function populate() {
  chick = owlet(true, '#b8a0dc', '#fff4e4'); chick.update(0); FACES.chick = photo(chick, 0.72, 0, 3.1); chick.group.scale.setScalar(0.78); maman = owlet(false, '#7a68b8', '#f4e8dc'); maman.update(0); FACES.maman = photo(maman, 0.8, 0, 2.9); maman.group.scale.setScalar(4.4); maman.group.position.set(NEST.x + 1.2, NEST.y, NEST.z - 1.7); maman.group.rotation.y = -0.1;
  squirrel = person('squirrel', 2.9, P1.y, -25, 0, 1.5); squirrel.update(0); FACES.squirrel = photo(squirrel, 0.5, 0, 2.6); squirrel.group.scale.setScalar(1.5); elf = person('elfette', P2.x + 2.2, P2.y, P2.z + 0.4, 0, 1.2); siblings = [[-2.9, 1.2, '#e0a8c8'], [-0.6, -2.6, '#98b8e8']].map(([x, z, c]) => { const o = owlet(true, c, '#fff4e4'); o.group.scale.setScalar(0.95); o.group.position.set(NEST.x + x, NEST.y, NEST.z + z); o.group.rotation.y = 0.3; o.flap = 0.1; return o; });
  for (const a of [chick, maman, squirrel, elf, ...siblings]) scene.add(a.group); halo = dots(forest.glows.length, 3.2); forest.glows.forEach(([x, y, z, c], i) => { const q = new THREE.Color(c); halo.P.setXYZ(i, x, y, z); halo.C.setXYZ(i, q.r * 0.6, q.g * 0.6, q.b * 0.6); }); resize(); }
let last = 0, slow = 0, seen = 0, built = 0; const work = buildForest({ mobile });
const loop = (now) => { if (off.signal.aborted) return; requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now;
  if (!forest) { const t = performance.now(); while (performance.now() - t < (api.hurry ? 200 : 26)) { const r = work.next(); built++; $('#avance i').style.width = `${min(100, built / 0.36)}%`; if (r.done) { forest = r.value; scene.add(forest.root); populate(); wear(sex === 'f' ? 'f' : 'm'); reset(); S.mode = 'titre'; $('#partir').disabled = false; box.classList.add('pret'); $('#partir').focus({ preventScroll: true, focusVisible: !mobile }); break; } } return; }
  if (paused) return; const dt = min(0.05, raw); if (!api.stop) step(dt); if (!api.dark) gl.render(scene, cam);
  // l'image s'allège toute seule si le téléphone peine
  if (!document.hidden && raw < 0.4) { seen++; slow = mix(slow || raw, raw, 0.04); if (seen > 80 && slow > 1 / 38 && ratio > 0.8) { ratio = max(0.8, ratio * 0.82); if (ratio < 1.15 && slow > 1 / 26) light.castShadow = false; resize(); seen = 0; slow = 0; } } };
requestAnimationFrame(loop);
return Object.defineProperties(api, Object.getOwnPropertyDescriptors({ state: S, start, step, doAct, nextPoint, touching, ROUTE, LIGHTS, FRUITS, total, stick, cam, get act() { return act; }, get forest() { return forest; }, get speed() { return { ratio, slow }; } }));
}
