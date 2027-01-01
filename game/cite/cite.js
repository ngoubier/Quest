// LA CITÉ SOUS LE LAC : une conque fait monter ou descendre l'eau du lac de lune. En bas on marche dans les rues, en haut on nage jusqu'aux toits.
// Une vue 3D à part, posée sur le jeu (CiteScene.js l'ouvre et la ferme).
// La ville, l'eau et ce qui arrête le héros : ville.js. La rive et le ciel : rive.js. Les calculs : ceux du grand vol. L'écran : ecran.js.
import * as THREE from '../vue3d/three.js';
import { glowDots } from '../vue3d/etincelles.js';
import { buildModel, humanAnim } from '../vue3d/models.js';
import { instance } from '../vue3d/kit.js';
import '../vue3d/models2.js';
import '../vue3d/sylve.js';
import { LAMP } from './rive.js';
import { CAGE, GARDEN, HOUSES, LEVELS, QUAY, RIM, STONES, TEMPLE, YARD, boxes, buildCity, floorAt, lake as cliff, mix, range, smooth, supportAt } from './ville.js';
import { questionsFor } from '../vol/calculs.js';
import { nice } from '../typo.js';

const { sin, cos, PI, max, min, abs, floor, hypot, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v)), turn = (a) => atan2(sin(a), cos(a));
/** Les deux calculs de la porte. `at` : [en bas, au milieu, en haut] ; la bonne réponse n'est jamais en bas d'abord, ni deux fois à la même hauteur. */
export const quizFor = (age, r = Math.random) => { const a = r() < 0.5 ? 1 : 2, b = r() < 0.5 ? 0 : 3 - a; return questionsFor(age, 2).map((q, i) => { const k = i ? b : a, at = q.choices.filter((c) => c !== q.answer); at.splice(k, 0, q.answer); return { text: q.text, answer: q.answer, at, k }; }); };

/**
 * @param {ShadowRoot} root  l'écran (ecran.js)
 * @param {object} o
 * @param {object} o.audio  le son du jeu : volumes et musique du joueur
 * @param {'f'|'m'} o.sex   héroïne ou héros
 * @param {number} o.age    pour les calculs, et pour le moment où Étoile aide
 * @param {number} o.best   record de gouttes de lune
 * @param {string} o.portrait  celui d'Étoile
 * @param {(r:object)=>void} o.onFinish  la lanterne retrouvée, à chaque partie
 * @param {()=>void} o.leave  revenir au jeu
 */
export function visitCity(root, { audio, sex, age = 8, best = 0, portrait: faceOf, onFinish, leave }) {
const box = root.querySelector('.cite'), $ = (q) => root.querySelector(q), off = new AbortController(), on = (el, name, f, capture = false) => el.addEventListener(name, f, { signal: off.signal, capture });
const timers = new Set(), later = (f, ms) => { const id = setTimeout(() => (timers.delete(id), f()), ms); timers.add(id); return id; };
const api = { stop: false, steer: null, close() { off.abort(); timers.forEach(clearTimeout); gl.dispose(); gl.forceContextLoss(); } }; // stop, steer : pour les essais (arrêt, pilote)
const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700;

// ------------------------------------------------------------------ l'image
const gl = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true, powerPreference: 'high-performance' }); gl.toneMapping = 7; gl.toneMappingExposure = 1.12; gl.shadowMap.enabled = true; gl.shadowMap.type = 1;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, 0.3, 900); scene.fog = new THREE.Fog('#4a4290', 60, 330);
const hemi = new THREE.HemisphereLight('#b4bcff', '#4a4a92', 1.9), light = new THREE.DirectionalLight('#dfe6ff', 2.5); light.castShadow = true; light.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); light.shadow.bias = -0.0008; light.shadow.normalBias = 0.1; Object.assign(light.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 }); scene.add(hemi, light, light.target);
let ratio = min(devicePixelRatio || 1, mobile ? 1.6 : 2), portrait = false;
const resize = () => { const w = innerWidth, h = innerHeight; portrait = h > w; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = portrait ? 72 : 56; cam.updateProjectionMatrix(); }; on(window, 'resize', resize); resize();

// ------------------------------------------------------------------ le son
const SCALE = [587, 659, 740, 880, 988, 1175, 1319, 1480, 1760, 1976]; let combo = 0, comboAt = 0;
const chime = (n) => audio.play({ type: 'harp', vol: 0.18, notes: [[SCALE[n % 10], 0.16]] }), fanfare = (l, vol = 0.24) => audio.play({ type: 'bell', vol, notes: l.map((f) => [f, 0.11]) });

// ------------------------------------------------------------------ étincelles, gouttes de lune
const fx = new THREE.Group(); scene.add(fx);
const dots = (n, size) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), C = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', P); g.setAttribute('color', C); const m = glowDots(size), p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; fx.add(p); return { p, P, C, n, m }; };
const pearls = dots(64, 1.5), cores = dots(64, 0.6), sparks = dots(460, 0.7), air = dots(mobile ? 70 : 140, 0.42), live = []; air.seed = range(air.n).map(() => range(4).map(() => Math.random()));
const burst = (at, n, color, speed = 6, life = 0.8, size = 1, lift = 0) => { const c = new THREE.Color(color); for (const _ of range(n)) { if (live.length >= sparks.n) live.shift(); const a = Math.random() * PI * 2, b = Math.acos(Math.random() * 2 - 1), v = speed * (0.4 + Math.random() * 0.6); live.push({ x: at.x, y: at.y, z: at.z, vx: sin(b) * cos(a) * v, vy: abs(cos(b)) * v + lift, vz: sin(b) * sin(a) * v, t: 0, life: life * (0.6 + Math.random() * 0.6), c, size }); } };

const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 60, 16, 1, true).translate(0, 30, 0), new THREE.ShaderMaterial({ uniforms: { k: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: 2, vertexShader: 'varying float h;void main(){h=position.y/60.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'uniform float k;varying float h;void main(){gl_FragColor=vec4(vec3(1.0,0.86,0.45)*pow(1.0-h,1.6)*0.5*k,1.0);}' })); beam.visible = false; scene.add(beam);
const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 p;void main(){p=uv*2.0-1.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'varying vec2 p;void main(){gl_FragColor=vec4(0.01,0.02,0.1,smoothstep(1.0,0.1,length(p))*0.5);}' })); shade.scale.set(1.9, 1, 1.9); fx.add(shade);

// ------------------------------------------------------------------ les perles, les pierres à nombre, les gouttes de lune
const face = (text) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f0c860'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.fillStyle = '#2a2470'; x.beginPath(); x.arc(128, 128, 106, 0, 7); x.fill(); const t = String(text); x.fillStyle = '#fff6cf'; x.font = `600 ${t.length > 2 ? 104 : 136}px Fredoka, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 136); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m; };
const PEARLS = [{ x: GARDEN.x, y: 1.1, z: GARDEN.z, name: 'La perle du jardin' }, { x: CAGE.x + 2.1, y: CAGE.ledge + 1.5, z: CAGE.z, name: 'La perle de la tour' }, { x: YARD.x, y: 1.1, z: YARD.plate - 5, name: 'La perle de la barque' }];
const ball = new THREE.SphereGeometry(0.55, 20, 14); for (const p of PEARLS) { p.at = new THREE.Vector3(p.x, p.y, p.z); p.mesh = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: '#f4f0ff' })); p.halo = dots(1, 7); scene.add(p.mesh); }
const stones = STONES.map((o) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ transparent: true }), d = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), m), rim = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.13, 8, 32), new THREE.MeshLambertMaterial({ color: '#f0c860', emissive: '#a07820', emissiveIntensity: 0.5 })); g.add(d, rim); g.position.set(o.x, o.y, o.z); g.visible = false; scene.add(g); return { ...o, g, m, shy: 0 }; });
const DROPS = []; { const put = (x, y, z) => DROPS.push({ x, y: y + 0.9, z }); for (const z of [22, 16, 10, -13, -19, -25]) put(0, 0, z); for (const x of [-14, -8, 8, 14]) put(x, 0, x < 0 ? -12.2 : -6 + (x > 10 ? 6 : 0)); for (const h of HOUSES) { if (h.dome) for (const s of [-1, 1]) put(h.x + s * h.w * 0.38, h.h, h.z + h.d * 0.36); else for (const s of [-1, 0, 1]) put(h.x + s * 2.1, h.h, h.z); } for (const x of [-26, -12]) put(x, 0, 17); for (const s of [-1, 1]) for (const y of [3.4]) put(s * 5, 8.5, s > 0 ? 4.5 : -17), void y; }

let city, hero, horse;
const S = { mode: 'titre', x: 0, y: RIM, z: 51, vx: 0, vz: 0, vy: 0, sp: 0, face: PI, yaw: 0, tilt: 0, time: 0, t: 0, run: 0, hand: 0, air: false, swim: false, water: LEVELS[2], lv: 2, k: 0, got: [], q: 0, miss: 0, wrong: 0, wait: 0, drops: 0, moves: 0, shake: 0 };
const keys = { x: 0, y: 0 }, stick = { x: 0, y: 0 }, eye = new THREE.Vector3(), look = new THREE.Vector3(), A = new THREE.Vector3(), tmp = new THREE.Vector3();

// ------------------------------------------------------------------ l'écran du jeu
const NAMES = { licornevive: 'Étoile' };
const say = (who, text, time = 5200) => { $('#bulle img').src = faceOf; $('#bulle b').textContent = NAMES[who]; $('#bulle p').textContent = nice(text); $('#bulle').classList.add('on'); clearTimeout(say.t); if (time) say.t = later(hush, time); }, hush = () => $('#bulle').classList.remove('on');
const count = (n) => { S.drops += n; $('#pollen b').textContent = S.drops; const e = $('#pollen'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
const bonus = (text, bad) => { root.querySelectorAll('.bonus').forEach((o) => o.remove()); const e = document.createElement('div'); e.className = `bonus${bad ? ' non' : ''}`; e.textContent = nice(text); $('#jeu').append(e); later(() => e.remove(), 1700); };
const goal = (text, big) => { const e = $('#but span'), t = nice(text); if (e.textContent !== t) { e.textContent = t; $('#but').classList.toggle('calcul', !!big); $('#but').classList.remove('pop'); void $('#but').offsetWidth; $('#but').classList.add('pop'); } };
const touchy = matchMedia('(pointer: coarse)').matches, DOWN = touchy ? 'le bouton « Baisser l’eau »' : 'la touche R', RISE = touchy ? '« Monter l’eau »' : 'la touche E';

// ------------------------------------------------------------------ la conque : l'eau monte, l'eau descend
const canTide = () => S.mode === 'jeu' || S.mode === 'libre';
function tide(d) { if (!canTide() || paused || S.lock) return; let n = S.lv + d; if (S.k === 0) { if (d > 0) return; n = 0; } if (n < 0 || n > 2 || abs(S.water - LEVELS[S.lv]) > 1.2) return; S.lv = n; S.moves++; S.wait = 0; audio.play('city_flood'); audio.play(d > 0 ? 'city_magic' : 'city_bells'); S.shake = 1; fanfare(d > 0 ? [440, 587, 740, 880] : [880, 740, 587, 440], 0.12); burst(tmp.set(S.x, S.y + 1.6, S.z), 22, '#a8dcff', 5, 0.9, 1); if (S.k === 0) { S.mode = 'reveil'; S.t = 0; hush(); goal('Regarde le lac !'); } showTide(); }
const showTide = () => { $('#monte').disabled = S.lv > 1 || !S.k; $('#baisse').disabled = S.lv < 1; root.querySelectorAll('#niveau i').forEach((e, i) => e.classList.toggle('oui', 2 - i === S.lv)); };

// ------------------------------------------------------------------ l'histoire
const GOALS = ['Trouve la perle du jardin', 'Trouve la perle de la tour dorée', 'Trouve la perle sous la barque'];
const TALK = [
  `La première perle est dans un jardin, tout en bas. Entre par la petite porte dorée !`,
  `La deuxième est tout en haut de la tour dorée, et la seule porte est en bas. Entre à pied, puis fais monter l’eau !`,
  `La dernière dort dans la cour fermée. La dalle dorée ouvre la coquille : il faut poser la barque dessus. Fais-la passer par-dessus le mur !`,
];
const HELP = [`Il faut que l’eau soit tout en bas pour marcher dans le jardin.`, `Entre dans la tour quand l’eau est en bas. Une fois dedans, fais monter l’eau : elle te portera jusqu’en haut.`, `Mets l’eau au milieu, nage derrière la barque et pousse-la au-dessus de la dalle. Puis baisse l’eau.`];
const nextPearl = () => range(3).find((i) => !S.got[i]);
const tell = () => { const i = nextPearl(); if (i != null) { goal(GOALS[i]); say('licornevive', TALK[i], 9000); } else { S.k = 4; goal('Porte les trois perles au temple'); say('licornevive', 'Les trois perles ! Cours au grand temple, tout au bout de la rue.', 7000); } S.wait = 0; S.told = 0; };
const ask = () => { const q = S.quiz[S.q]; stones.forEach((o, i) => { o.g.visible = true; o.shy = 0; o.m.map?.dispose(); o.m.map = face(q.at[i]); o.m.opacity = 1; o.m.needsUpdate = true; o.value = q.at[i]; o.near = i !== q.k; }); goal(q.text, true); S.miss = 0; S.wait = 0; };

function story(dt) { const { time } = S; S.wait += dt;
  if (S.k >= 1 && S.k < 4) { for (const [i, p] of PEARLS.entries()) { if (S.got[i] || (i === 2 && !S.plate)) continue; if (hypot(p.x - S.x, p.z - S.z) < 1.9 && abs(p.y - S.y - 0.9) < 1.9) { S.got[i] = true; count(5); audio.play('city_magic'); fanfare([587, 740, 880, 1175, 1480]); burst(p.at, 60, '#f0e0ff', 8, 1.2, 1.5, 3); bonus(`${p.name} !`); root.querySelectorAll('#perles i')[S.got.filter(Boolean).length - 1]?.classList.add('oui'); S.pause = 1.6; hush(); } }
    if (S.pause > 0 && (S.pause -= dt) <= 0) tell();
    const n = nextPearl(); if (n != null && S.wait > (age < 8 ? 26 : 38)) { S.wait = 0; say('licornevive', HELP[n], 7000); S.told++; } }
  // la barque s'est posée sur la dalle : la coquille s'ouvre
  if (!S.plate && S.water < 0.6 && abs(S.boat.z - YARD.plate) < 2.3 && S.boat.y < 0.7) { S.plate = true; S.lid = 0; audio.play('city_bells'); fanfare([740, 988, 1480]); bonus('La coquille s’ouvre !'); if (S.k < 4) goal('Prends la perle dans la coquille'); burst(tmp.set(YARD.x, 1, YARD.plate), 30, '#8ae8ff', 6, 1, 1.2, 2); }
  if (S.k === 4 && abs(S.x) < 5 && S.z < TEMPLE.z + 7 && S.y < 3) { S.k = 5; S.q = 0; S.mode = 'serrure'; S.t = 0; S.sp = 0; hush(); goal('Regarde la porte !'); }
  if (S.k === 5) for (const [i, o] of stones.entries()) { o.shy = max(0, o.shy - dt); if (hypot(o.x - S.x, o.z - S.z) > 2.5 || abs(o.y - S.y - 1) > 1.9) { o.near = false; continue; } if (!o.g.visible || o.shy > 0 || o.near) continue; const q = S.quiz[S.q];
    if (o.value === q.answer) { audio.play('city_magic'); fanfare([587, 880, 1175, 1760]); burst(o.g.position, 44, '#ffe9a0', 8, 1, 1.4, 2); bonus('Bravo !'); count(5); S.q++; for (const s of stones) s.g.visible = false; if (S.q > 1) { S.k = 6; S.lv = 0; S.lock = true; showTide(); S.mode = 'porte'; S.t = 0; hush(); goal('La porte s’ouvre !'); } else S.next = 1.3; break; }
    o.shy = 3; S.miss++; S.wrong++; audio.play('city_wrong'); bonus('Pas celle-là', true); burst(o.g.position, 12, '#b0a0ff', 5, 0.6); say('licornevive', S.miss > 1 ? `Refais le calcul doucement : ${q.text}` : 'Regarde bien les autres pierres. Elles ne sont pas à la même hauteur !', 4500); }
  if (S.k === 5 && S.next > 0 && (S.next -= dt) <= 0) ask();
  if (S.k === 5 && S.wait > 30) { S.wait = 0; say('licornevive', 'Fais monter ou descendre l’eau pour toucher la bonne pierre.', 5000); }
  if (S.k === 6 && abs(S.x) < 2.4 && S.z < TEMPLE.z - 2.6) finish(); }

/** Ce que montre la flèche : l'endroit où aller. */
const target = () => { if (S.k === 0 || S.mode === 'libre') return null; if (S.k < 4) { const i = nextPearl(); if (i == null) return null; if (i === 0) return S.x > -9 ? A.set(-8, 1, GARDEN.z) : A.copy(PEARLS[0].at); if (i === 1) return hypot(S.x - CAGE.x, S.z - CAGE.z) < CAGE.r ? A.copy(PEARLS[1].at) : A.set(CAGE.x - CAGE.r - 0.5, 1, CAGE.z); return S.plate ? A.copy(PEARLS[2].at) : A.set(YARD.x, S.boat.y + 1, S.boat.z); } if (S.k === 5) { const i = S.quiz[S.q]?.k; return stones[i]?.g.visible && S.miss > 1 ? A.copy(stones[i].g.position) : null; } return S.k === 6 ? A.set(0, 1.5, TEMPLE.z - 6.4) : A.set(0, 1, TEMPLE.z + 5); };

// ------------------------------------------------------------------ marcher, sauter, nager
const jump = () => { if (!canTide() || paused || S.air) return; S.air = true; S.vy = S.swim ? 8.6 : 9.6; S.swim = false; audio.play('city_jump'); };
const RAD = 0.45, HIGH = 1.9;
function push(b, dx, dz) { // la barque : trop lourde au sec, légère sur l'eau
  if (b !== city.boat.box || S.water < 1) return; const o = S.boat, was = o.z, want = dz * 0.62; let z = clamp(o.z + want, YARD.z0 + 3.6, -13.2); if (S.boat.y < YARD.wall + 0.1) { const south = o.z > YARD.z1; z = south ? max(z, YARD.z1 + 3.4) : min(z, YARD.z1 - 3.4); } o.z = z; o.v = z - was; }
function move(dt) {
  let ix = clamp(keys.x + stick.x, -1, 1), iy = clamp(keys.y + stick.y, -1, 1), l = hypot(ix, iy); if (l > 1) (ix /= l), (iy /= l), (l = 1); let wx = cos(S.yaw) * ix - sin(S.yaw) * iy, wz = -sin(S.yaw) * ix - cos(S.yaw) * iy; { const p = api.steer?.(dt); if (p) [wx, wz, l] = p; }
  const top = S.swim ? 5.6 : 7.4; S.sp += ((l > 0.12 ? l * top : 0) - S.sp) * min(1, dt * (S.swim ? 5 : 10)); if (l > 0.12) S.face += turn(atan2(wx, wz) - S.face) * min(1, dt * 12);
  const go = l > 0.12 ? atan2(wx, wz) : S.face, dx = sin(go) * S.sp * dt, dz = cos(go) * S.sp * dt, ox = S.x, oz = S.z, up = S.swim ? 1.35 : 0.5;
  const hit = (x, z) => { for (const b of boxes) if (!b.off && x > b.x0 - RAD && x < b.x1 + RAD && z > b.z0 - RAD && z < b.z1 + RAD && b.y1 > S.y + up && b.y0 < S.y + HIGH) return b; const f = floorAt(x, z); return cliff(x, z) > 0 && !(z > QUAY.z0 && abs(x) < 7.6 && z < QUAY.z0 + 11) || f > S.y + up + 0.3 ? 'mur' : null; };
  // déjà dans un mur (l'eau l'a déposé là) : on le laisse sortir
  const stuck = hit(S.x, S.z); let b = hit(S.x + dx, S.z); if (!b || stuck) S.x += dx; else if (b !== 'mur') push(b, dx, 0); b = hit(S.x, S.z + dz); if (!b || stuck) S.z += dz; else if (b !== 'mur') { push(b, 0, dz); if (b === city.boat.box) { place(); if (!hit(S.x, S.z + dz * 0.6)) S.z += dz * 0.6; } }
  S.sp = min(S.sp, hypot(S.x - ox, S.z - oz) / dt + 2.5);
  const sup = supportAt(S.x, S.z, S.y, S.swim ? 1.35 : 0.5, 0.2), float = S.water - 1.15;
  if (S.air) { S.vy -= 24 * dt; const was = S.y; S.y += S.vy * dt; for (const q of boxes) if (!q.off && S.vy > 0 && S.x > q.x0 && S.x < q.x1 && S.z > q.z0 && S.z < q.z1 && was + HIGH <= q.y0 + 0.1 && S.y + HIGH > q.y0) (S.vy = 0), (S.y = q.y0 - HIGH); if (S.vy < 0) { const s = supportAt(S.x, S.z, max(was, S.y), 0.1, 0.2).y; if (float > s && S.y < float - 0.3) { S.air = false; S.swim = true; S.vy = 0; splash(); } else if (S.y <= s) { S.y = s; S.air = false; audio.play('city_grass'); } } }
  else if (float > sup.y + 0.05) { if (!S.swim) { S.swim = true; splash(); } S.y += (float + sin(S.time * 2.1) * 0.06 - S.y) * min(1, dt * 7); }
  else { if (S.swim) S.swim = false; if (S.y > sup.y + 0.6) { S.air = true; S.vy = 0; } else S.y += (sup.y - S.y) * min(1, dt * 16); }
  const was = S.run; S.run += dt * S.sp * (S.swim ? 0.9 : 1.55); if (S.sp > 1.5 && !S.air && floor(S.run / PI) !== floor(was / PI)) { if (S.swim) audio.play('city_swim'); else audio.play(S.water > S.y + 0.05 ? 'city_hoof' : 'city_grass'); if (S.swim || S.water > S.y + 0.05) burst(tmp.set(S.x, S.water + 0.1, S.z), 4, '#c8ecff', 3, 0.5, 0.7, 1.2); }
  if (l > 0.12 && !S.hand) { const f = turn(S.face + PI - S.yaw); if (abs(f) < 2.5) S.yaw += f * min(1, dt * 1.5); }
}
const splash = () => { audio.play('city_splash'); burst(tmp.set(S.x, S.water + 0.2, S.z), 24, '#c8ecff', 5, 0.7, 0.9, 2.5); };
/** La barque flotte, ou se pose sur ce qu'il y a dessous. */
function place() { const o = S.boat, b = city.boat.box; b.off = true; let rest = 0; if (abs(o.z - YARD.plate) < 5.6) rest = 0.38; if (abs(o.z - YARD.z1) < 3.3) rest = YARD.wall + 0.05; b.off = false; o.y = max(rest, S.water - 0.35); b.z0 = o.z - 2.8; b.z1 = o.z + 2.8; b.y0 = o.y; b.y1 = o.y + 0.85; }

const reset = () => { live.length = 0; for (const o of DROPS) o.done = false; Object.assign(S, { x: 0, z: 51, y: RIM, vy: 0, sp: 0, face: PI, yaw: 0, tilt: 0, t: 0, air: false, swim: false, water: LEVELS[2], lv: 2, k: 0, got: [], q: 0, miss: 0, wrong: 0, wait: 0, told: 0, drops: 0, moves: 0, pause: 0, plate: false, lid: 9, lock: false, next: 0, in: false, plan: '', open: 0, awake: 0, fresh: true, t0: S.time, boat: { x: YARD.x, z: -15.2, y: 0 }, quiz: quizFor(age), way: 0 }); city.gate.box.off = false; for (const o of stones) o.g.visible = false; $('#pollen b').textContent = 0; root.querySelectorAll('#perles i').forEach((e) => e.classList.remove('oui')); showTide(); };
const wear = (sex) => { hero?.group.removeFromParent(); hero = instance(buildModel(sex === 'f' ? 'heroine' : 'player')); hero.group.rotation.order = 'YXZ'; scene.add(hero.group); };

// ------------------------------------------------------------------ une image
function step(dt) {
  S.dt = dt; S.time += dt; S.t += dt; S.hand = max(0, S.hand - dt); if (!S.hand) S.tilt *= 1 - min(1, dt * 1.5); const { time } = S;
  const want = LEVELS[S.lv], gap = want - S.water, v = (S.mode === 'reveil' ? 1.75 : 2.1) * min(1, abs(gap) * 1.2 + 0.12); if (abs(gap) > 0.002) S.water += clamp(gap, -v * dt, v * dt); S.shake = max(0, S.shake - dt * 0.5);
  // l'eau qui bouge fait de l'écume le long des murs
  if (abs(gap) > 0.3) for (const h of HOUSES) if (Math.random() < dt * 9 && S.water < h.h + 0.4 && hypot(h.x - S.x, h.z - S.z) < 34) { const s = Math.random() < 0.5 ? -1 : 1, e = Math.random() - 0.5, side = Math.random() < 0.5; burst(tmp.set(h.x + (side ? s * h.w / 2 : e * h.w), S.water + 0.15, h.z + (side ? e * h.d : s * h.d / 2)), 2, '#d8f0ff', 2.4, 0.7, 1, 1); }
  place(); S.boat.v = 0; city.U.uAwake.value = S.awake;
  if (canTide()) { move(dt); story(dt); for (const o of DROPS) if (!o.done && abs(o.y - S.y - 0.9) < 1.6 && hypot(o.x - S.x, o.z - S.z) < 1.5) { o.done = true; combo = time - comboAt < 1.6 ? combo + 1 : 0; comboAt = time; chime(combo); count(1); burst(o, 8, '#c8e8ff', 3, 0.5, 0.9); } }
  if (S.mode === 'reveil' && S.t > 6.4) { S.mode = 'jeu'; S.k = 1; S.fresh = false; S.yaw = 0; showTide(); tell(); }
  if (S.mode === 'serrure') { if (S.q < 3 && S.t > 0.8 + S.q * 0.7) { S.q++; chime(S.q * 2); audio.play('city_bells'); } if (S.t > 3.3 && S.q === 3) { const q = S.q; S.q = 0; ask(); S.q = q + 1; fanfare([587, 880, 1175], 0.14); } if (S.t > 6.4) { S.mode = 'jeu'; S.q = 0; S.wait = 0; say('licornevive', 'Touche la bonne réponse ! Les pierres ne sont pas à la même hauteur.', 4500); } }
  if (S.mode === 'porte') { S.open = smooth(1.6, 4, S.t); if (!S.air) { const f = max(supportAt(S.x, S.z, S.y, 0.5, 0.2).y, S.water - 1.15); S.swim = S.water - 1.15 > supportAt(S.x, S.z, S.y, 0.5, 0.2).y; S.y += clamp(f - S.y, -4 * dt, 4 * dt); } if (S.t > 4.8) { S.mode = 'jeu'; city.gate.box.off = true; goal('Entre dans le temple'); } }
  if (S.mode === 'fin') { S.awake = min(1, S.awake + dt * 0.4); if (Math.random() < dt * 3.4) burst(tmp.set((Math.random() - 0.5) * 40, 13 + Math.random() * 9, TEMPLE.z + 14 + Math.random() * 24), 26, ['#ffd84a', '#ff9ad8', '#8ae8ff', '#c8b0ff'][floor(Math.random() * 4)], 8, 1.4, 2.4); }

  // ---------------------------------------------------------------- le héros, Étoile, la barque, la porte, les perles
  const m = min(1, S.sp / 6), sw = (S.sw = mix(S.sw ?? 0, S.swim ? 1 : 0, min(1, dt * 7))), cheer = S.mode === 'fin' && S.t < 5; humanAnim(hero.j, { t: time, walk: S.run, move: m * (1 - sw * 0.4), arms: cheer ? 1 : 0, attack: null, glide: 0, side: 0 }); const { armL, armR, legL, legR } = hero.j; if (sw > 0.05) { armL.rotation.x = mix(armL.rotation.x, -1.7 + sin(S.run) * 1.2 * m + sin(time * 2) * 0.25, sw); armR.rotation.x = mix(armR.rotation.x, -1.7 - sin(S.run) * 1.2 * m - sin(time * 2) * 0.25, sw); legL.rotation.x = sin(time * 7) * 0.45 * sw; legR.rotation.x = -legL.rotation.x; } if (cheer) armL.rotation.x = armR.rotation.x = -2.75; if (S.air) { armL.rotation.x = armR.rotation.x = -2.2; legL.rotation.x = 0.5; legR.rotation.x = -0.4; }
  const g = hero.group; g.position.set(S.x - sin(S.face) * 0.7 * sw * m, S.y + sw * m * 0.45, S.z - cos(S.face) * 0.7 * sw * m); g.rotation.set(sw * m * 0.95, S.face, 0); g.scale.setScalar(1.35);
  city.lantern.visible = S.mode === 'fin'; if (S.mode === 'fin') { const e = smooth(3, 6, S.t); city.lantern.position.set(0, mix(S.y + 2.5 + smooth(0, 1, S.t) * 0.25, TEMPLE.h + 8.5, e), mix(S.z + 0.1, TEMPLE.z - 5, e)); city.lantern.scale.setScalar(mix(1, 3.4, e)); city.lantern.rotation.y = time * 0.8; }
  { const { j } = horse; horse.group.position.set(5.4, RIM, 49.5); horse.group.rotation.y = PI + 0.5 + (S.mode === 'recit' || S.mode === 'titre' ? 1.5 : 0) + sin(time * 0.3) * 0.1; j.head.rotation.x = sin(time * 1.4) * 0.05; j.tail.rotation.y = sin(time * 2.2) * 0.25; }
  { const o = S.boat; city.boat.position.set(o.x, o.y + (S.water > 0.8 ? sin(time * 1.6) * 0.05 : 0), o.z); city.boat.rotation.z = S.water > 0.8 ? sin(time * 1.3) * 0.03 : 0; S.lid += dt; city.clams[1].lid.rotation.x = S.plate ? -1.15 * smooth(0.2, 1.4, S.lid) : -0.02; city.plate.position.y = S.plate ? -0.12 : 0; city.gate.position.y = 0.6 - S.open * 6.4; }
  for (const [i, p] of PEARLS.entries()) { const got = S.got[i], lock = S.k >= 5 && got, b = -PI / 2 + (i * PI) / 2; if (got && !lock) { const a = time * 1.8 + i * 2.1; p.mesh.position.lerp(tmp.set(S.x + sin(a) * 1.3, S.y + 2.3, S.z + cos(a) * 1.3), min(1, dt * 6)); p.mesh.scale.setScalar(0.5); } else if (lock) { const k = S.mode === 'serrure' ? smooth(0.5 + i * 0.7, 1.3 + i * 0.7, S.t) : 1; tmp.set(sin(b) * 1.7, city.gate.position.y + 3 + cos(b) * 1.7, TEMPLE.z - 1.2); p.mesh.position.lerp(tmp, k >= 1 ? 1 : k * 0.2); p.mesh.scale.setScalar(0.68); } else { p.mesh.position.set(p.x, p.y + sin(time * 1.8 + i) * 0.12, p.z); p.mesh.scale.setScalar(1); }
    const seen = got || i !== 2 || (S.plate && S.lid > 0.5); p.mesh.visible = seen && S.mode !== 'titre'; p.halo.P.setXYZ(0, p.mesh.position.x, p.mesh.position.y, p.mesh.position.z); const h = p.mesh.visible ? (got ? 0.18 : 0.5 + 0.12 * sin(time * 3)) : 0; p.halo.C.setXYZ(0, h * 0.8, h * 0.75, h); p.halo.P.needsUpdate = p.halo.C.needsUpdate = true; }
  for (const [i, o] of stones.entries()) if (o.g.visible) { o.g.position.set(o.x + (o.shy > 2 ? sin(time * 40) * 0.12 : 0), o.y + sin(time * 1.6 + i) * 0.08, o.z); o.m.opacity = o.shy > 0 ? 0.5 : 1; }
  city.halos.material.opacity = 1; { const t = target(); beam.visible = !!t; if (t) { beam.position.set(t.x, 0, t.z); beam.material.uniforms.k.value = (0.55 + 0.2 * sin(time * 4)) * smooth(2, 8, hypot(t.x - S.x, t.z - S.z)); $('#but i').style.transform = `rotate(${turn(atan2(-(t.x - S.x), -(t.z - S.z)) - S.yaw) * -57.3}deg)`; } $('#but i').style.display = t ? '' : 'none'; }
  { const s = supportAt(S.x, S.z, S.y, 0.5, 0.1).y; shade.position.set(S.x, s + 0.07, S.z); shade.visible = !S.swim; }
  $('#monte').classList.toggle('appel', S.k === 1 && S.told > 0 && false); $('#baisse').classList.toggle('appel', canTide() && S.k === 0); city.water.material.uniforms.me.value.set(S.x, S.z, S.swim ? 0.5 + m * 0.5 : S.water > S.y ? 0.6 : 0, 0);
  city.update(time, dt, S.water, cam); camera(dt); draw(dt);
}

const free = (a, b) => { let k = 1; for (const o of boxes) { if (o.see || o.off) continue; let t0 = 0, t1 = 1; for (const [p, q, lo, hi] of [[a.x, b.x, o.x0 - 0.3, o.x1 + 0.3], [a.y, b.y, o.y0, o.y1 + 0.3], [a.z, b.z, o.z0 - 0.3, o.z1 + 0.3]]) { const d = q - p; if (abs(d) < 1e-5) { if (p < lo || p > hi) t0 = 2; continue; } const u = (lo - p) / d, w = (hi - p) / d; t0 = max(t0, min(u, w)); t1 = min(t1, max(u, w)); } if (t0 <= t1 && t0 > 0 && t0 < k) k = t0; } return k; };
function camera(dt) { const { time } = S, k = S.fresh ? 1 : min(1, dt * 5); let back = portrait ? 9.6 : 8.8, high = (portrait ? 5.6 : 4.3) + S.tilt, lx = S.x - sin(S.yaw) * 2.6, ly = S.y + 1.5 - S.tilt * 0.2, lz = S.z - cos(S.yaw) * 2.6;
  if (S.k === 5 && canTide()) { if (!S.hand) S.yaw += turn(-S.yaw) * min(1, dt * 1.6); back = portrait ? 14 : 12.5; high = 5.4 + S.tilt; ly = max(S.y + 1.5, 4.6); lx = S.x * 0.5; lz = TEMPLE.z + 2; }
  A.set(S.x, S.y + 1.9, S.z); tmp.set(S.x + sin(S.yaw) * back, S.y + high, S.z + cos(S.yaw) * back);
  if (canTide()) { // un mur derrière : la caméra passe par-dessus, puis se rapproche
    const at = free(A, tmp); if (at < 1) { B.set(S.x + sin(S.yaw) * back * 0.55, S.y + high * 1.75, S.z + cos(S.yaw) * back * 0.55); const up = free(A, B); if (up > at) { tmp.copy(B); tmp.lerpVectors(A, B, max(0.3, up - 0.04)); } else tmp.lerpVectors(A, tmp, max(0.3, at - 0.04)); } }
  if (S.mode === 'titre') { const a = sin(time * 0.12) * 0.12; tmp.set(sin(a) * 60 - 2, portrait ? 27 : 23, 14 + cos(a) * 48); lx = portrait ? 0 : -9; ly = portrait ? -1 : 3; lz = -16; }
  if (S.mode === 'recit') { tmp.set(-3.4, RIM + 3, 58.5); lx = 2.4; ly = RIM + (portrait ? 1.9 : 1.6); lz = 50; }
  if (S.mode === 'reveil') { const e = smooth(0, 1.4, S.t) * (1 - smooth(5.2, 6.4, S.t)), a = -0.35 + S.t * 0.11; B.set(sin(a) * (portrait ? 58 : 46), portrait ? 34 : 24, cos(a) * (portrait ? 58 : 46)); tmp.lerp(B, e); lx = mix(lx, 0, e); ly = mix(ly, 1, e); lz = mix(lz, -8, e); }
  if (S.mode === 'serrure' || S.mode === 'porte') { const e = smooth(0, 0.8, S.t); tmp.lerp(B.set(S.mode === 'porte' ? 2.5 : 0, max(3.2, S.water + 2.4), TEMPLE.z + (portrait ? 15 : 11)), e); lx = mix(lx, 0, e); ly = mix(ly, 3.6, e); lz = mix(lz, TEMPLE.z, e); }
  if (S.mode === 'serrure' && S.t > 2.8) { const e = smooth(2.8, 3.8, S.t); tmp.lerp(B.set(0, 6, TEMPLE.z + (portrait ? 24 : 16)), e); ly = mix(ly, 5.6, e); }
  if (S.mode === 'fin') { const e = smooth(3.2, 6.2, S.t), a = sin(time * 0.1) * 0.35; tmp.set(0.6, 3.4, TEMPLE.z + 1.4).lerp(B.set(sin(a) * 46, portrait ? 30 : 21, cos(a) * 46), e); lx = mix(0, portrait ? 0 : -9, e); ly = mix(1.9, portrait ? 6 : 5, e); lz = mix(TEMPLE.z - 6, -14, e); }
  if (S.mode !== 'fin' || S.t > 6) tmp.y = max(tmp.y, S.water + 0.9); if (S.mode === 'fin' && S.t < 0.1) eye.copy(tmp); eye.lerp(tmp, S.mode === 'reveil' || S.mode === 'fin' ? min(1, dt * 9) : k); tmp.set(lx, ly, lz); look.lerp(tmp, S.fresh ? 1 : min(1, dt * 7)); eye.y = max(eye.y, S.water + 0.35, floorAt(eye.x, eye.z) + 0.6); S.fresh = false; cam.position.copy(eye); if (S.shake > 0) cam.position.y += sin(time * 46) * 0.05 * S.shake; cam.lookAt(look);
  const s = (68 / (mobile ? 1024 : 2048)) * 6, r = (v) => Math.round(v / s) * s, wide = S.mode === 'titre' || S.mode === 'reveil' || (S.mode === 'fin' && S.t > 4); light.target.position.set(r(wide ? 0 : S.x - sin(S.yaw) * 8), 0, r(wide ? 0 : S.z - cos(S.yaw) * 8)); light.position.copy(light.target.position).addScaledVector(LAMP, 60); }

function draw(dt) { const { time } = S; let n = 0; if (S.k > 0) for (const [i, o] of DROPS.entries()) { if (o.done || n >= 64) continue; const y = o.y + sin(time * 2.2 + i) * 0.12, deep = o.y < S.water ? 0.45 : 1; pearls.P.setXYZ(n, o.x, y, o.z); const f = smooth(2, 7, hypot(cam.position.x - o.x, cam.position.y - y, cam.position.z - o.z)) * deep; pearls.C.setXYZ(n, 0.2 * f, 0.42 * f, 0.85 * f); cores.P.setXYZ(n, o.x, y, o.z); cores.C.setXYZ(n++, f, f, f); } for (const q of [pearls, cores]) { q.p.geometry.setDrawRange(0, n); q.P.needsUpdate = q.C.needsUpdate = true; }
  n = 0; for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; o.t += dt; if (o.t > o.life) { live.splice(i, 1); continue; } o.vy -= dt * 7; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const k = (1 - o.t / o.life) * min(1.4, o.size) * 0.8; sparks.P.setXYZ(n, o.x, o.y, o.z); sparks.C.setXYZ(n++, o.c.r * k, o.c.g * k, o.c.b * k); } sparks.p.geometry.setDrawRange(0, n); sparks.P.needsUpdate = sparks.C.needsUpdate = true;
  const W = 44, wrap = (v, c) => c + ((((v - c) % W) + W * 1.5) % W) - W / 2; air.seed.forEach(([a, b, c, d], i) => { air.P.setXYZ(i, wrap(a * W + time * (0.3 + d) + sin(time * 0.5 + i) * 0.8, cam.position.x), 0.6 + ((b * 9 + time * 0.25 * d) % 9), wrap(c * W + cos(time * 0.4 + i) * 0.8, cam.position.z)); const k = (0.3 + d * 0.5) * (0.5 + 0.5 * sin(time * 1.7 + i)); air.C.setXYZ(i, k * (i % 2 ? 1 : 0.5), k * 0.9, k * (i % 2 ? 0.5 : 1)); }); air.P.needsUpdate = air.C.needsUpdate = true; }

const total = DROPS.length + 25;
/** Une étoile pour la lanterne, une de plus pour les gouttes ou un calcul sans faute, trois pour les deux. */
function finish() { S.mode = 'fin'; S.t = 0; S.sp = 0; S.x = 0; S.z = TEMPLE.z - 4.2; S.y = 0.7; S.face = 0; S.took = S.time - S.t0; box.dataset.etat = 'fin'; audio.play('city_bells'); fanfare([587, 740, 880, 1175, 1480, 1760], 0.28); bonus('La lanterne de lune !'); burst(tmp.set(0, 2.4, TEMPLE.z - 6.4), 70, '#fff0b0', 9, 1.4, 1.8, 3); hush(); later(() => S.mode === 'fin' && say('licornevive', 'La cité se réveille ! Ses lumières attendaient depuis mille ans.', 5600), 3300); const n = S.wrong < 2 && S.drops >= total * 0.7 ? 3 : S.wrong < 3 || S.drops >= total * 0.5 ? 2 : 1, record = S.drops > best; best = max(best, S.drops); onFinish?.({ lights: S.drops, stars: n }); $('#fin .etoiles').innerHTML = range(3).map((i) => `<i class="${i < n ? 'oui' : ''}" style="animation-delay:${0.4 + i * 0.35}s"></i>`).join(''); const s = (v) => (v > 1 ? 's' : ''); $('#fin .bilan').textContent = `3 perles, ${S.drops} goutte${s(S.drops)} de lune sur ${total}, ${S.wrong ? `${S.wrong} erreur${s(S.wrong)}` : 'aucune erreur'}${record ? '\nNouveau record !' : ''}`; const run = S.t0; later(() => S.mode === 'fin' && S.t0 === run && $('#fin').classList.add('on'), 8200); }

// ------------------------------------------------------------------ commandes
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] }, held = new Set(), playing = () => box.dataset.etat === 'jeu';
const read = () => { keys.x = keys.y = 0; for (const k of held) (keys.x += KEYS[k][0]), (keys.y += KEYS[k][1]); };
on(window, 'keydown', (e) => { e.stopImmediatePropagation(); // le jeu, dessous, n'entend rien
  if (/Escape|KeyP/.test(e.code)) { if (!e.repeat) playing() ? pause() : leave(); return; }
  if (!playing() || paused) { if (e.repeat) e.preventDefault(); return; }
  if (KEYS[e.code]) { held.add(e.code); read(); e.preventDefault(); } const f = /Space|Enter/.test(e.code) ? jump : /KeyE|PageUp/.test(e.code) ? () => tide(1) : /KeyR|PageDown/.test(e.code) ? () => tide(-1) : null; if (f) { e.preventDefault(); if (!e.repeat) f(); } }, true);
on(window, 'keyup', (e) => { held.delete(e.code); read(); }, true); on(window, 'blur', () => { held.clear(); read(); });
{ const pad = $('#manette'), knob = $('#manette b'), zone = $('#toucher'); let id = null, cx = 0, cy = 0, eyeId = null, ex = 0, ey = 0; const move = (e) => { const r = pad.offsetWidth * 0.36, dx = e.clientX - cx, dy = e.clientY - cy, l = max(1, hypot(dx, dy) / r); stick.x = dx / r / l; stick.y = -dy / r / l; knob.style.transform = `translate(${stick.x * r}px,${-stick.y * r}px)`; };
  on(zone, 'pointerdown', (e) => { if (!playing()) return; zone.setPointerCapture(e.pointerId); if (e.clientX > innerWidth * 0.6 || id != null || e.pointerType === 'mouse') { if (eyeId == null) (eyeId = e.pointerId), (ex = e.clientX), (ey = e.clientY); return; } id = e.pointerId; const w = pad.offsetWidth / 2; cx = clamp(e.clientX, w + 4, innerWidth - w - 4); cy = clamp(e.clientY, w + 4, innerHeight - w - 4); pad.style.left = `${cx - w}px`; pad.style.top = `${cy - w}px`; pad.style.bottom = 'auto'; pad.classList.add('on'); move(e); });
  on(zone, 'pointermove', (e) => { if (e.pointerId === id) move(e); if (e.pointerId === eyeId) { S.yaw -= (e.clientX - ex) * 0.006; S.tilt = clamp(S.tilt + (e.clientY - ey) * 0.04, -3, 9); S.hand = 2; ex = e.clientX; ey = e.clientY; } }); const up = (e) => { if (e.pointerId === eyeId) eyeId = null; if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); pad.style.left = pad.style.top = pad.style.bottom = ''; }; for (const n of ['pointerup', 'pointercancel']) on(zone, n, up); }
for (const [id, f] of [['#sauter', jump], ['#monte', () => tide(1)], ['#baisse', () => tide(-1)]]) { const b = $(id); on(b, 'pointerdown', (e) => { e.preventDefault(); f(); }); on(b, 'click', (e) => { if (e.detail === 0 && !e.pointerType) f(); }); on(b, 'contextmenu', (e) => e.preventDefault()); }
let paused = false; const pause = (yes = !paused) => { if (yes && !playing()) return; paused = yes; box.classList.toggle('pause', yes); held.clear(); read(); if (yes) $('#reprendre').focus({ preventScroll: true, focusVisible: !mobile }); else root.activeElement?.blur(); }; $('#pause').onclick = () => pause(true); $('#reprendre').onclick = () => pause(false); on(document, 'visibilitychange', () => document.hidden && pause(true));
const start = () => { audio.music?.play('sylve'); reset(); S.mode = 'jeu'; box.dataset.etat = 'jeu'; $('#fin').classList.remove('on'); root.activeElement?.blur(); goal('Baisse l’eau du lac'); say('licornevive', `Une cité dort sous ce lac depuis mille ans. Cette conque commande l’eau : essaie ${DOWN} !`, 0); }; $('#partir').onclick = start; $('#encore').onclick = start; for (const b of root.querySelectorAll('.finir')) b.onclick = () => leave();
$('#promener').onclick = () => { $('#fin').classList.remove('on'); root.activeElement?.blur(); hush(); box.dataset.etat = 'jeu'; Object.assign(S, { mode: 'libre', lock: false, t: 0, yaw: 0, tilt: 0, x: 0, z: TEMPLE.z + 4, y: 0.7, face: 0, fresh: true }); goal('Explore la cité !'); showTide(); };

function populate() { horse = instance(buildModel('licornevive')); horse.group.scale.setScalar(1.45); scene.add(horse.group); resize(); }
const B = new THREE.Vector3(); let last = 0, slow = 0, seen = 0, built = 0; const work = buildCity({ mobile });
const loop = (now) => { if (off.signal.aborted) return; requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now;
  if (!city) { const t = performance.now(); while (performance.now() - t < (api.hurry ? 200 : 26)) { const r = work.next(); built++; $('#avance i').style.width = `${min(100, built / 0.31)}%`; if (r.done) { city = r.value; scene.add(city.root); populate(); wear(sex === 'f' ? 'f' : 'm'); reset(); S.mode = 'titre'; $('#partir').disabled = false; box.classList.add('pret'); $('#partir').focus({ preventScroll: true, focusVisible: !mobile }); break; } } return; }
  if (paused) return; const dt = min(0.05, max(0.001, raw)); if (!api.stop) step(dt); if (!api.dark) gl.render(scene, cam);
  // l'image s'allège toute seule si le téléphone peine
  if (!document.hidden && raw < 0.4) { seen++; slow = mix(slow || raw, raw, 0.04); if (seen > 80 && slow > 1 / 38 && ratio > 0.8) { ratio = max(0.8, ratio * 0.82); if (ratio < 1.15 && slow > 1 / 26) light.castShadow = false; resize(); seen = 0; slow = 0; } } };
requestAnimationFrame(loop);
return Object.defineProperties(api, Object.getOwnPropertyDescriptors({ state: S, start, step, tide, jump, stones, DROPS, total, stick, get city() { return city; }, get speed() { return { ratio, slow }; } }));
}
