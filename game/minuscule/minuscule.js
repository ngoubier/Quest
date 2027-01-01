// MINUSCULE : une potion, et le jardin de Luciole devient une forêt. Fourmis, poule géante, coccinelle à chevaucher.
// Une vue 3D à part, posée sur le jeu (MinusculeScene.js l'ouvre et la ferme).
// Le jardin : jardin.js. Les bêtes : betes.js. Les calculs : ceux du grand vol. L'écran : ecran.js.
import * as THREE from '../vue3d/three.js';
import { glowDots } from '../vue3d/etincelles.js';
import { buildModel, humanAnim } from '../vue3d/models.js';
import '../vue3d/models2.js';
import { actor, ant, butterfly, flask, hen, key, ladybug } from './betes.js';
import { ANTS, BRIDGE, BUG, CLOCKS, DROPS, LAKE, SHELTERS, SHROOMS, STUMP, SUN, YARD, buildGarden, edge, ground, lakeAt, mix, range, smooth } from './jardin.js';
import { questionsFor } from '../vol/calculs.js';
import { nice } from '../typo.js';

const { sin, cos, PI, max, min, abs, floor, hypot, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v)), turn = (a) => atan2(sin(a), cos(a));
const TINY = 1.25, HUGE = 46, SPEED = 8.4, KEY = new THREE.Vector3(STUMP.x + STUMP.r - 4.5, STUMP.hole, STUMP.z);

/**
 * @param {ShadowRoot} root  l'écran (ecran.js)
 * @param {object} o
 * @param {object} o.audio  le son du jeu : volumes et musique du joueur
 * @param {'f'|'m'} o.sex   héroïne ou héros
 * @param {number} o.age    pour les calculs
 * @param {number} o.best   record de pollen
 * @param {string} o.portrait  celui de Luciole
 * @param {(r:object)=>void} o.onFinish  la clé rapportée, à chaque partie
 * @param {()=>void} o.leave  revenir au jeu
 */
export function shrink(root, { audio, sex, age = 8, best = 0, portrait, onFinish, leave }) {
const box = root.querySelector('.mini'), $ = (q) => root.querySelector(q), off = new AbortController(), on = (el, name, f, capture = false) => el.addEventListener(name, f, { signal: off.signal, capture });
const timers = new Set(), later = (f, ms) => { const id = setTimeout(() => (timers.delete(id), f()), ms); timers.add(id); return id; };
const api = { rush: 0, stop: false, steer: null, close() { off.abort(); timers.forEach(clearTimeout); gl.dispose(); gl.forceContextLoss(); } }; // rush, stop, steer : pour les essais (tours par image, arrêt, pilote)
const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ l'image
const gl = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true, powerPreference: 'high-performance' }); gl.toneMapping = 7; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true; gl.shadowMap.type = 1;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, 0.25, 3200); scene.fog = new THREE.Fog('#ccdbd6', 40, 330);
const hemi = new THREE.HemisphereLight('#dcecff', '#7d8a4c', 1.9), light = new THREE.DirectionalLight('#fff0cc', 3.5); light.castShadow = true; light.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); light.shadow.bias = -0.0006; light.shadow.normalBias = 0.12; scene.add(hemi, light, light.target);
let ratio = min(devicePixelRatio || 1, mobile ? 1.6 : 2), upright = false;
const resize = () => { const w = innerWidth, h = innerHeight; upright = h > w; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = upright ? 72 : 56; cam.updateProjectionMatrix(); }; on(window, 'resize', resize); resize();

const SCALE = [587, 659, 740, 880, 988, 1175, 1319, 1480]; let combo = 0, comboAt = 0;
const chime = (n) => audio.play({ type: 'harp', vol: 0.2, notes: [[SCALE[n % 8], 0.16]] }), fanfare = (l, vol = 0.24) => audio.play({ type: 'bell', vol, notes: l.map((f) => [f, 0.11]) }), cluck = () => audio.play({ type: 'flute', vol: 0.12, notes: [[520, 0.06], [0, 0.03], [480, 0.06], [0, 0.03], [700, 0.12]] });

// ------------------------------------------------------------------ le pollen à suivre
const LIGHTS = [], along = (pts, step, fly) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = hypot(...a.map((v, q) => b[q] - v)); for (let d = 0; d < l; d += step) { const k = d / l, [x, y, z] = a.map((v, q) => mix(v, b[q], k)); LIGHTS.push({ x, y: fly ? y : ground(x, z) + 1.1, z, fly }); } } };
along([[1.5, 0, -7], [7, 0, -23], [8, 0, -28], [1, 0, -38], [-4, 0, -47]], 3.2);
for (const z of range(8)) LIGHTS.push({ x: BRIDGE.x, y: 2, z: -70 - z * 4 });
along([[-4, 0, -105], [-13, 0, -116], [-10, 0, -121], [-14, 0, -132], [-3, 0, -146], [6, 0, -155], [18, 0, -177]], 4.4); along([[2, 0, -112], [12, 0, -124], [9, 0, -133], [17, 0, -140]], 4.4);
for (const [x, z, , h] of SHROOMS) for (const y of [2.4, 4, 5.6]) LIGHTS.push({ x, y: ground(x, z) + h + y, z });
const FLIGHT = [[21, 6, -184], [30, 13, -174], ...CLOCKS.map(([x, y, z]) => [x, y, z]), [-34, 28, -130], [-38, 28, -140]]; along(FLIGHT, 5, true);

const fx = new THREE.Group(); scene.add(fx);
const dots = (n, size, map) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), C = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', P); g.setAttribute('color', C); const m = glowDots(size); if (map) (m.map = map), (m.blending = 1); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; fx.add(p); return { p, P, C, n, m }; };
const pollenMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 8, 48, 48, 48); g.addColorStop(0, 'rgba(255,214,80,.8)'); g.addColorStop(0.5, 'rgba(255,200,60,.28)'); g.addColorStop(1, 'rgba(255,190,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); x.fillStyle = '#f0a01c'; for (const i of range(12)) { const a = (i / 12) * PI * 2; x.beginPath(); x.arc(48 + cos(a) * 21, 48 + sin(a) * 21, 4.4, 0, 7); x.fill(); } const h = x.createRadialGradient(42, 40, 2, 48, 48, 22); h.addColorStop(0, '#fffbd8'); h.addColorStop(0.5, '#ffd84a'); h.addColorStop(1, '#f0a01c'); x.fillStyle = h; x.beginPath(); x.arc(48, 48, 21, 0, 7); x.fill(); return new THREE.CanvasTexture(c); })();
const grains = dots(150, 1.5, pollenMap), sparks = dots(420, 0.6), air = dots(mobile ? 70 : 130, 0.32), live = []; grains.C.array.fill(1); { const s = range(air.n).map(() => [Math.random(), Math.random(), Math.random(), Math.random()]); air.seed = s; for (const i of range(air.n)) { const k = 0.25 + s[i][3] * 0.45; air.C.setXYZ(i, k, k * 0.95, k * 0.6); } }
const burst = (at, n, color, speed = 6, life = 0.8, size = 1, lift = 0) => { const c = new THREE.Color(color); for (const i of range(n)) { if (live.length >= sparks.n) live.shift(); const a = Math.random() * PI * 2, b = Math.acos(Math.random() * 2 - 1), v = speed * (0.4 + Math.random() * 0.6); live.push({ x: at.x, y: at.y, z: at.z, vx: sin(b) * cos(a) * v, vy: cos(b) * v + lift, vz: sin(b) * sin(a) * v, t: 0, life: life * (0.6 + Math.random() * 0.6), c, size }); } };

// l'ombre du bec, le repère au-dessus du but
const spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vP;void main(){vP=position.xy*2.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'uniform float k;varying vec2 vP;void main(){float r=length(vP);float a=smoothstep(1.0,0.55,r)*0.5*k;float ring=smoothstep(0.07,0.0,abs(r-mix(0.98,0.3,k)))*step(r,1.0);float e=smoothstep(0.06,0.0,abs(r-0.93));gl_FragColor=vec4(mix(vec3(0.05,0.03,0.02),vec3(1.0,0.32,0.12),max(ring,e)),max(a,max(ring,e*0.9)*min(1.0,k*5.0)));}' })); spot.rotation.x = -PI / 2; spot.renderOrder = 2; spot.visible = false; fx.add(spot);
const marker = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 4), new THREE.MeshBasicMaterial({ color: '#ffd84a' })); marker.rotation.x = PI; fx.add(marker);

let garden, hero, bottle, trophy, queen, ants = [], cocci, poule, reach, flies = [], bridge = 0;
const S = { mode: 'titre', stage: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scale: TINY, face: PI, time: 0, t: 0, walk: 0, lights: 0, right: 0, drops: 0, hits: 0, yaw: 0, tilt: 0, stun: 0, shake: 0, air: false, arms: 0, bank: 0, idle: 0, quiz: null };
const H = { x: 0, z: -140, face: 0, mode: 'walk', t: 0, wait: 1.5, down: 0, look: 0 };
const keys = { x: 0, y: 0, up: 0 }, stick = { x: 0, y: 0, up: 0 }, tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3(), P = new THREE.Vector3();

// ------------------------------------------------------------------ l'écran du jeu
const FACES = { luciole: portrait }, NAMES = { luciole: 'Luciole', reine: 'La reine des fourmis', cocci: 'Capucine la coccinelle' };
const say = (who, text, time = 5200) => { $('#bulle img').src = FACES[who]; $('#bulle b').textContent = NAMES[who]; $('#bulle p').textContent = nice(text); $('#bulle').classList.add('on'); clearTimeout(say.t); if (time) say.t = later(hush, time); }, hush = () => $('#bulle').classList.remove('on');
const count = (n) => { S.lights = max(0, S.lights + n); $('#pollen b').textContent = S.lights; const e = $('#pollen'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
const bonus = (text, bad) => { root.querySelectorAll('.bonus').forEach((o) => o.remove()); const e = document.createElement('div'); e.className = `bonus${bad ? ' non' : ''}`; e.textContent = nice(text); $('#jeu').append(e); later(() => e.remove(), 1700); };
const goal = (text) => { $('#but span').textContent = nice(text); };

/** Une question : trois réponses. Juste ou non, l'histoire continue ; la bonne réponse est toujours montrée. */
const ask = (who, text, q, then) => { say(who, text, 0); S.quiz = q; root.querySelectorAll('.bonus').forEach((o) => o.remove()); stick.x = stick.y = 0; $('#question b').textContent = q.text; $('#question').className = 'on'; $('#question div').innerHTML = q.choices.map((c) => `<button>${c}</button>`).join('');
  $('#question button')?.focus({ preventScroll: true, focusVisible: !mobile });
  [...$('#question div').children].forEach((b, i) => (b.onclick = () => { if (q.done || paused) return; q.done = true; const ok = q.choices[i] === q.answer; $('#question b').textContent = q.full; $('#question').classList.add(ok ? 'oui' : 'non'); [...$('#question div').children].forEach((x, k) => x.classList.toggle('juste', q.choices[k] === q.answer)); if (ok) { S.right++; count(10); fanfare([784, 988, 1175, 1568]); bonus('Bravo ! +10'); } else { audio.play('fly_wrong'); } later(() => { $('#question').className = ''; root.activeElement?.blur(); hush(); S.quiz = null; then(ok); }, ok ? 1300 : 3000); })); };

// ------------------------------------------------------------------ l'histoire
const STAGES = {
  1: () => { goal('Suis le pollen dans l’herbe'); },
  2: () => { goal('Les fourmis posent un pont'); S.t = 0; say('reine', 'Merci ! Allez, les filles : un pont pour traverser la flaque !', 4200); },
  3: () => { goal('Traverse la flaque'); for (const a of ants) a.cheer = 1; fanfare([587, 740, 880, 1175]); },
  4: () => { goal('Traverse la cour de la poule'); cluck(); bonus('Une poule géante !', true); later(() => S.stage === 4 && say('reine', 'Attention à son bec ! Fuis l’ombre rouge, ou file sous un champignon.', 6500), 900); },
  5: () => { goal('Rejoins la coccinelle'); },
  6: () => { goal('Vole jusqu’à la vieille souche'); S.mode = 'vol'; S.t = 0; S.vy = 5; box.dataset.vol = '1'; audio.play('mini_wings'); say('cocci', 'Accroche-toi à mes antennes ! Suis le pollen, là-haut.', 4600); },
  7: () => { goal('La clé de Luciole !'); S.mode = 'cle'; S.t = 0; delete box.dataset.vol; fanfare([587, 740, 880, 1175, 1480, 1760], 0.28); audio.play('mini_take'); bonus('La clé de Luciole !'); burst(KEY, 90, '#ffd84a', 9, 1.4, 1.5); say('cocci', 'Tu l’as trouvée ! Je te ramène au point de départ.', 4200); },
};
const stage = (n) => { S.stage = n; STAGES[n]?.(); };
const target = () => S.stage === 1 ? [ANTS.x - 4, 3.6, ANTS.z - 3] : S.stage === 3 ? [BRIDGE.x, 3.4, S.z > -99 ? max(-103, S.z - 14) : -103] : S.stage === 4 ? [8, 3.4, -158] : S.stage === 5 ? [BUG.x, 5.6, BUG.z] : S.stage === 6 ? [KEY.x + 6, KEY.y + 7, KEY.z] : null;
/** Ce que fait le grand bouton, ici et maintenant. */
const action = () => { if (S.mode === 'recit') return S.t > 0.6 ? { label: 'Boire', run: drink, call: true } : null; if (S.mode === 'grand') return { label: 'Grandir', run: grow, call: true }; if (S.mode !== 'jeu' || S.quiz) return null;
  if (S.stage === 1 && hypot(S.x - ANTS.x + 5, S.z - ANTS.z + 3) < 6.5) return { label: 'Parler', call: true, run: () => ask('reine', 'Quelqu’un de notre taille ! Compte nos miettes, et nous t’aiderons à traverser.', S.quizzes[0], () => stage(2)) };
  if (S.stage === 5 && hypot(S.x - BUG.x, S.z - BUG.z) < 6.5) return { label: S.met ? 'Monter' : 'Parler', call: true, run: () => (S.met ? stage(6) : ask('cocci', 'La souche ? Trop haute pour des jambes ! Un petit calcul, et je t’emmène.', S.quizzes[1], () => { S.met = true; say('cocci', 'Parfait ! Grimpe sur mon dos.', 4000); })) };
  return { label: 'Sauter', run: () => { S.jump = 0.35; } }; };
let act = null, paused = false; const doAct = () => { if (!paused) act?.run(); };

const reset = () => { for (const o of LIGHTS) o.done = false; garden.drops.forEach((m, i) => { m.visible = true; DROPS[i].done = false; }); garden.clocks.forEach((m) => ((m.visible = true), (m.done = false))); garden.twig.visible = false; bridge = 0; live.length = 0; S.quizzes = questionsFor(age, 2); Object.assign(S, { mode: 'recit', stage: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scale: HUGE, face: 0, t: 0, lights: 0, right: 0, drops: 0, hits: 0, yaw: 0, tilt: 0, stun: 0, shake: 0, arms: 0, bank: 0, quiz: null, met: false, fresh: true, t0: S.time, near: 0 }); Object.assign(H, { x: 3, z: -142, face: 0, mode: 'walk', t: 0, wait: 2, down: 0, look: 0 }); for (const a of ants) a.cheer = 0; cocci.group.position.set(BUG.x, ground(BUG.x, BUG.z), BUG.z); cocci.group.rotation.set(0, 0.5, 0); cocci.group.visible = true; trophy.scale.setScalar(1.25); $('#pollen b').textContent = 0; $('#question').className = ''; delete box.dataset.vol; bottle.visible = true; };
const wear = (sex) => { hero?.group.removeFromParent(); hero = actor(buildModel(sex === 'f' ? 'heroine' : 'player')); scene.add(hero.group); hero.j.armR.add(bottle); bottle.position.set(0.1, -0.34, 0.12); };
const drink = () => { hush(); S.mode = 'boire'; S.t = 0; audio.play('mini_drop'); };
const grow = () => { S.mode = 'pousse'; S.t = 0; hush(); audio.play('mini_magic'); fanfare([587, 740, 880, 1175]); };

// ------------------------------------------------------------------ une image
function step(dt) {
  S.time += dt; S.t += dt; const { time } = S; S.shake = max(0, S.shake - dt * 2.2); S.stun = max(0, S.stun - dt);
  let want = api.steer?.() ?? null, big = 0;
  if (S.mode === 'titre') { S.x = S.z = 0; S.y = ground(0, 0); S.scale = TINY; S.face = 0.35; big = 0; }
  if (S.mode === 'recit') S.arms = 0;
  if (S.mode === 'boire') { S.drink = smooth(0, 0.7, S.t) * (1 - smooth(1.3, 1.6, S.t)); if (S.t > 1.5) { S.mode = 'change'; S.t = 0; bottle.visible = false; audio.play('mini_magic'); fanfare([1760, 1480, 1175, 880, 740, 587, 440], 0.2); } } else S.drink = 0;
  if (S.mode === 'change') { const k = smooth(0, 3.4, S.t); S.scale = HUGE * (TINY / HUGE) ** k; S.face = k * (calm ? 1 : 5) * PI; S.arms = sin(k * PI); if (Math.random() < dt * 40) { const a = Math.random() * 6.3; burst(tmp.set(sin(a) * S.scale * 0.5, S.scale * (0.2 + Math.random()), cos(a) * S.scale * 0.5), 1, ['#c8a0ff', '#8ae8ff', '#ffe08a'][floor(Math.random() * 3)], S.scale * 0.2, 0.8, 1 + S.scale * 0.12); } if (S.t > 3.5) { S.mode = 'jeu'; S.scale = TINY; S.face = PI; S.yaw = 0; S.arms = 0; stage(1); bonus('Minuscule !'); audio.play('mini_bird'); } }
  if (S.mode === 'pousse') { const k = smooth(0, 3, S.t); S.scale = TINY * (HUGE / TINY) ** k; S.face = PI + k * (calm ? 1 : 3) * PI; S.arms = 1; if (S.t > 3.1) finish(); }
  if (S.mode === 'fin') { S.scale = HUGE; S.arms = 1; S.face = 0; if (Math.random() < dt * 5) burst(tmp.set((Math.random() - 0.5) * 110, 60 + Math.random() * 40, (Math.random() - 0.5) * 40 - 10), 26, ['#ffd84a', '#ff8a6a', '#8ae8ff', '#b8ffa0'][floor(Math.random() * 4)], 26, 1.5, 9); }
  if (S.mode === 'jeu') walk(dt, want); if (S.mode === 'vol') fly(dt, want);
  if (S.mode === 'cle') { S.vx *= 0.9; S.vz *= 0.9; S.y += sin(time * 3) * dt; if (S.t > 3.4 && !S.fade) { S.fade = true; $('#voile').classList.add('on'); later(() => { S.fade = false; Object.assign(S, { mode: 'grand', t: 0, x: 0, z: 0, y: ground(0, 0), face: 0, yaw: 0, vx: 0, vz: 0, fresh: true }); cocci.group.position.set(4.2, ground(4.2, -2.5), -2.5); cocci.group.rotation.set(0, -0.5, 0); goal('Retrouve ta taille'); $('#but span').textContent = 'Retour au village'; say('cocci', 'Nous y voilà. Reviens me voir quand tu veux !', 5000); $('#voile').classList.remove('on'); }, 450); } }
  big = smooth(4, 30, S.scale); P.set(S.x, S.y, S.z);

  // ---------------------------------------------------------------- le héros
  const riding = S.mode === 'vol' || S.mode === 'cle', g = hero.group, moving = clamp(hypot(S.vx, S.vz) / SPEED, 0, 1); g.scale.setScalar(S.scale);
  if (!riding) { g.position.copy(P); g.rotation.set(0, S.face, 0); humanAnim(hero.j, { t: time, walk: S.walk, move: S.air ? 0.4 : S.mode === 'jeu' ? moving : 0, arms: S.stun > 0 ? 1 : S.arms, attack: null, glide: 0, side: 0 }); hero.j.legL.rotation.z = hero.j.legR.rotation.z = 0; hero.j.armR.rotation.z = 0; if (S.drink > 0 || (S.mode === 'recit')) hero.j.armR.rotation.x = -0.9 - S.drink * 1.35; hero.j.head.rotation.x = -S.drink * 0.35; }
  // ---------------------------------------------------------------- la coccinelle, et le héros dessus
  if (riding) { const c = cocci.group; c.position.copy(P); c.rotation.set(-S.vy * 0.03 + hypot(S.vx, S.vz) * 0.008, S.face, S.bank, 'YXZ'); c.updateMatrixWorld(true); cocci.seat.getWorldPosition(g.position); g.quaternion.setFromEuler(c.rotation); g.scale.setScalar(1.15); g.position.y -= 0.24; humanAnim(hero.j, { t: time, walk: 0, move: 0, arms: S.mode === 'cle' ? 1 : 0, attack: null, glide: 0, side: 0 }); hero.j.legL.rotation.set(-0.95, 0, -0.95); hero.j.legR.rotation.set(-0.95, 0, 0.95); if (S.mode !== 'cle') hero.j.armL.rotation.x = hero.j.armR.rotation.x = -1; hero.j.cape.rotation.x = 0.35 + moving * 0.6 + sin(time * 9) * 0.1; if (S.mode === 'vol' && time - (S.flapAt ?? 0) > 0.5) (audio.play('mini_wings'), (S.flapAt = time)); }
  cocci.update(time, dt, { fly: riding ? 1 : S.met ? 0.12 : 0, move: 0 });
  // ---------------------------------------------------------------- la clé
  { const held = S.mode === 'cle' || S.mode === 'grand' || S.mode === 'pousse' || S.mode === 'fin'; trophy.visible = S.mode !== 'titre'; if (!held) { trophy.position.copy(KEY); trophy.position.y += sin(time * 1.7) * 0.5; trophy.rotation.set(0, time * 1.1, 0.3); } else { const s = S.scale / TINY; trophy.scale.setScalar(S.mode === 'fin' || S.mode === 'pousse' ? mix(0.6, 7.5, smooth(TINY, HUGE, S.scale)) : riding ? 1.25 : 0.6); trophy.position.set(P.x, P.y + (riding ? -2.2 : 1.62 * S.scale + 1.5 + smooth(TINY, HUGE, S.scale) * 13), P.z); trophy.rotation.set(0, time * 1.6, 0); } }

  bridgeAndAnts(dt); chicken(dt); garden.update(time, tmp2.set(S.x, S.mode === 'vol' ? 99 : S.y, S.z), big, S.mode === 'vol' ? 1.9 : 1);
  garden.clocks.forEach((m, i) => { m.rotation.set(sin(time * 0.7 + i) * 0.06, time * 0.05, cos(time * 0.6 + i) * 0.06); });
  garden.bouncers.forEach((m) => { m.squash = max(0, (m.squash ?? 0) - dt * 2.2); const q = sin(m.squash * 16) * m.squash * 0.35; m.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5); });
  flies.forEach((f, i) => { const t = time * 0.32 + i * 2.2, on = S.mode === 'vol'; const x = on ? S.x - sin(S.yaw) * 20 + cos(S.yaw) * (i - 1) * 11 + sin(t * 1.6) * 5 : sin(t) * 22 + [3, -10, 12][i], z = on ? S.z - cos(S.yaw) * 20 - sin(S.yaw) * (i - 1) * 11 + cos(t * 1.9) * 5 : -34 - i * 44 + cos(t * 0.8) * 16, y = (on ? S.y + 3 : 15) + sin(t * 2.3) * 3, p = f.group.position; f.group.rotation.set(0, atan2(x - p.x, z - p.z), 0); p.set(x, y, z); f.update(time + i); f.group.visible = big < 0.4; });
  camera(dt, big); collect(); draw(dt, big);
  const a = action(); if ((a?.label ?? '') !== (act?.label ?? '')) { const b = $('#agir'); b.textContent = a?.label ?? ''; b.classList.toggle('on', !!a); b.classList.toggle('appel', !!a?.call); } act = a;
}

/** À pied : le manche, le saut, les bords, le pont, les champignons. */
function walk(dt, want) {
  let ix = clamp(keys.x + stick.x, -1, 1), iy = clamp(keys.y + stick.y, -1, 1), l = hypot(ix, iy); if (l > 1) (ix /= l), (iy /= l), (l = 1); if (S.quiz || S.stage === 2 || S.stun > 0.45) l = ix = iy = 0;
  let wx = cos(S.yaw) * ix - sin(S.yaw) * iy, wz = -sin(S.yaw) * ix - cos(S.yaw) * iy; if (want && !S.quiz && S.stage !== 2 && S.stun <= 0.45) [wx, wz, l] = [...want, 1];
  const k = min(1, dt * (S.air ? 7 : 10)); if (S.stun <= 0.45) (S.vx += (wx * SPEED - S.vx) * k), (S.vz += (wz * SPEED - S.vz) * k); else (S.vx *= 1 - dt * 3), (S.vz *= 1 - dt * 3);
  if (l > 0.12 && S.stun <= 0.45) { const f = atan2(wx, wz); S.face += turn(f - S.face) * min(1, dt * 11); const h = turn(f + PI - S.yaw); if (abs(h) < 2.3) S.yaw += h * dt * (want ? 2.2 : 1.05) * l; }
  S.x += S.vx * dt; S.z += S.vz * dt; const was = S.walk; S.walk += dt * hypot(S.vx, S.vz) * 1.55; const spd = hypot(S.vx, S.vz);
  const built = S.stage >= 3, on = built && S.z < BRIDGE.z0 && S.z > BRIDGE.z1 && abs(S.x - BRIDGE.x) < 2.6; let floorY;
  if (on) { S.x += clamp(BRIDGE.x - S.x, -dt * 9, dt * 9); S.x = clamp(S.x, BRIDGE.x - 1.6, BRIDGE.x + 1.6); floorY = max(ground(S.x, S.z), 1.05 * smooth(BRIDGE.z0, BRIDGE.z0 - 3, S.z) * smooth(BRIDGE.z1, BRIDGE.z1 + 3, S.z)); }
  else { for (const _ of range(3)) { const e = edge(S.x, S.z) + 0.6; if (e > 0) { const gx = edge(S.x + 0.1, S.z) - edge(S.x - 0.1, S.z), gz = edge(S.x, S.z + 0.1) - edge(S.x, S.z - 0.1), n = hypot(gx, gz) || 1; S.x -= (gx / n) * e; S.z -= (gz / n) * e; } const d = lakeAt(S.x, S.z); if (d < LAKE.r + 1.3) { S.x = LAKE.x + ((S.x - LAKE.x) / d) * (LAKE.r + 1.3); S.z = LAKE.z + ((S.z - LAKE.z) / d) * (LAKE.r + 1.3); } } if (built && abs(S.x - BRIDGE.x) < 6 && (abs(S.z - BRIDGE.z0) < 5 || abs(S.z - BRIDGE.z1) < 5)) S.x += (BRIDGE.x - S.x) * min(1, dt * 3 * min(1, spd)); floorY = ground(S.x, S.z); }
  for (const [x, z, r] of SHELTERS) { const d = hypot(S.x - x, S.z - z), q = r * 0.36 + 0.5; if (d < q) (S.x = x + ((S.x - x) / d) * q), (S.z = z + ((S.z - z) / d) * q); }
  SHROOMS.forEach(([x, z, r, h], i) => { const d = hypot(S.x - x, S.z - z), up = S.y - ground(x, z); if (S.air && d < r + 0.7 && up > h * 0.3 && up < h + 1.2 && S.vy < 9) { S.vy = 18.5; garden.bouncers[i].squash = 1; audio.play('mini_boing'); burst(tmp.set(x, ground(x, z) + h, z), 12, '#ffd8a0', 5); } else if (!S.air && d < r * 0.55 + 0.4) (S.x = x + ((S.x - x) / d) * (r * 0.55 + 0.4)), (S.z = z + ((S.z - z) / d) * (r * 0.55 + 0.4)); });
  S.jump = max(0, (S.jump ?? 0) - dt); if (S.jump > 0 && !S.air && S.stun <= 0 && !S.quiz) { S.jump = 0; S.vy = 13; S.air = true; audio.play('mini_jump'); burst(tmp.set(S.x, S.y + 0.1, S.z), 6, '#a08060', 2.4, 0.4, 0.8); }
  if (S.air) { S.vy -= dt * (S.vy > 0 ? 27 : 34); S.y += S.vy * dt; if (S.y <= floorY && S.vy < 0) { S.y = floorY; S.air = false; S.vy = 0; burst(tmp.set(S.x, S.y + 0.1, S.z), 6, '#a08060', 2.4, 0.4, 0.8); audio.play('mini_step'); } } else { S.y += (floorY - S.y) * min(1, dt * 14); if (spd > 2 && floor(S.walk / PI) !== floor(was / PI)) audio.play(on ? 'mini_wood' : 'mini_step'); }
  if (S.stage === 3 && S.z < -102) stage(4); if (S.stage === 4 && S.z < -156) stage(5);
  audio.music?.play(S.stage === 4 && S.z < -106 ? 'boss' : 'sylve');
}

/** Sur la coccinelle : on plane au-dessus de l'herbe. Sans bouton pressé, elle prend toute seule la hauteur du pollen. */
function fly(dt, want) {
  let ix = clamp(keys.x + stick.x, -1, 1), iy = clamp(keys.y + stick.y, -1, 1), up = clamp(keys.up + stick.up, -1, 1), l = hypot(ix, iy); if (l > 1) (ix /= l), (iy /= l), (l = 1); let wx = cos(S.yaw) * ix - sin(S.yaw) * iy, wz = -sin(S.yaw) * ix - cos(S.yaw) * iy; if (want) [wx, wz, l] = [...want, 1];
  const v = 17, k = min(1, dt * 2.6); S.vx += (wx * v - S.vx) * k; S.vz += (wz * v - S.vz) * k; if (up) S.idle = 0; else S.idle += dt;
  const next = LIGHTS.find((o) => o.fly && !o.done && hypot(o.x - S.x, o.z - S.z) < 26); let vy = up * 11; if (!up && S.idle > 0.6) vy = clamp(((next?.y ?? (hypot(S.x - KEY.x, S.z - KEY.z) < 45 ? KEY.y : max(12, S.y))) - 1 - S.y) * 0.9, -7, 7); if (S.t < 1.6) vy = 9; S.vy += (vy - S.vy) * min(1, dt * 3.4);
  if (l > 0.12) { const f = atan2(wx, wz), h = turn(f - S.face); S.face += h * min(1, dt * 4.5); S.bank += (clamp(-h * 0.9, -0.55, 0.55) - S.bank) * min(1, dt * 4); const q = turn(f + PI - S.yaw); if (abs(q) < 2.4) S.yaw += q * dt * (want ? 2.4 : 1.25) * l; } else S.bank *= 1 - min(1, dt * 3);
  S.x = clamp(S.x + S.vx * dt, -92, 62); S.z = clamp(S.z + S.vz * dt, -226, 22); S.y = clamp(S.y + S.vy * dt, ground(S.x, S.z) + 0.6, 50);
  const d = hypot(S.x - STUMP.x, S.z - STUMP.z), R = STUMP.r + 3; if (d < R && S.y < STUMP.h + 2) { S.x = STUMP.x + ((S.x - STUMP.x) / d) * R; S.z = STUMP.z + ((S.z - STUMP.z) / d) * R; }
  garden.clocks.forEach((m) => { if (!m.done && m.position.distanceTo(tmp.set(S.x, S.y + 1.5, S.z)) < 5.6) { m.done = true; m.visible = false; burst(m.position, 70, '#fffaf0', 7, 3.2, 1.5, 1.6); audio.play('mini_puff'); count(5); fanfare([988, 1319], 0.16); bonus('Pfff ! +5'); } });
  if (tmp.set(S.x, S.y + 1, S.z).distanceTo(KEY) < 8.8) stage(7); audio.music?.play('sylve_iles');
}

function bridgeAndAnts(dt) { const { time } = S; if (S.stage === 2) { bridge = min(1, bridge + dt / 3.6); if (floor(bridge * 8) !== floor((bridge - dt / 3.6) * 8)) audio.play('mini_push'); S.yaw += turn(0 - S.yaw) * min(1, dt * 2); if (abs(S.x - BRIDGE.x) < 3) S.x += (S.x > BRIDGE.x ? 1 : -1) * dt * 5; if (bridge >= 1) stage(3); }
  const t = garden.twig, off = 36 * (1 - smooth(0, 1, bridge)), L = LAKE.z + off; t.visible = S.stage >= 2 && S.mode !== 'titre'; t.position.set(BRIDGE.x, -0.05 + off * 0.03, L); t.rotation.x = 0;
  ants.forEach((a, i) => { const g = a.group; let x, z, move = 0; const from = g.position; if (S.stage === 2) { const s = i % 2 ? 1 : -1; x = BRIDGE.x + s * 1.9; z = max(BRIDGE.z0 + 1.6, L + 17 - floor(i / 2) * 3.4 + 1); a.j.crumb.visible = false; move = 1; } else if (S.stage >= 3 && S.stage < 7 && S.mode !== 'titre') { const s = i % 2 ? 1 : -1; x = BRIDGE.x + s * (2.7 + floor(i / 2) * 1.3); z = BRIDGE.z0 + 3 + floor(i / 2) * 1.6; a.j.crumb.visible = false; } else { const q = (time * 0.055 + i / ants.length) % 1, go = q < 0.5, u = go ? q * 2 : 2 - q * 2; x = mix(-15.5, 4.6, u); z = -61.6 - sin(u * 5) * 1.2 - (go ? 0 : 2.6); a.j.crumb.visible = go; move = 0.8; }
    const dx = x - from.x, dz = z - from.z, d = hypot(dx, dz), far = d > 40; const k = far ? 1 : min(1, (dt * 7) / max(d, 0.001)); from.x += dx * k; from.z += dz * k; const f = d > 0.06 && !far ? atan2(dx, dz) : atan2(S.x - from.x, S.z - from.z); g.rotation.y += turn(f - g.rotation.y) * min(1, dt * 8); a.update(time + i, dt, d > 0.06 ? 1 : 0, a.cheer ? 1 - smooth(12, 16, abs(S.z + 66)) : 0); from.y = ground(from.x, from.z) + a.lift; });
  queen.update(time, dt, 0, S.stage === 3 ? 0.6 : 0); const q = queen.group; q.position.y = ground(q.position.x, q.position.z) + queen.lift; q.rotation.y = atan2(S.x - q.position.x, S.z - q.position.z); }

/** La poule : elle s'approche, vise (l'ombre rouge), pique. Sous un champignon, elle ne voit plus rien. */
function chicken(dt) { const g = poule.group, active = S.mode === 'jeu' && S.stage === 4 && S.z < -106, hidden = SHELTERS.some(([x, z, r]) => hypot(S.x - x, S.z - z) < r * 0.9); g.visible = true; let move = 0; H.t += dt; H.wait -= dt; let tx = H.x, tz = H.z, face = H.face, down = 0, aim = 0;
  if (H.mode === 'walk') { if (active && !hidden) { const dx = H.x - S.x, dz = H.z - S.z, d = hypot(dx, dz) || 1; tx = S.x + (dx / d) * reach; tz = S.z + (dz / d) * reach; face = atan2(S.x - H.x, S.z - H.z); if (abs(d - reach) < 2.4 && abs(turn(face - H.face)) < 0.2 && H.wait < 0) { H.mode = 'aim'; H.t = 0; cluck(); } } else { const a = S.time * 0.16; tx = YARD.x + sin(a) * 15; tz = YARD.z + cos(a) * 13; face = atan2(tx - H.x, tz - H.z); }
    const dx = tx - H.x, dz = tz - H.z, d = hypot(dx, dz), v = min(d * 1.5, active && !hidden ? 7.4 : 4.5); if (d > 0.3) { H.x += (dx / d) * v * dt; H.z += (dz / d) * v * dt; move = clamp(v / 5, 0, 1); } H.face += turn(face - H.face) * min(1, dt * 2.6); }
  const bx = H.x + sin(H.face) * reach, bz = H.z + cos(H.face) * reach; if (H.mode === 'aim') { aim = 1; spot.visible = true; spot.position.set(bx, ground(bx, bz) + 0.14, bz); spot.scale.setScalar(6.4); spot.material.uniforms.k.value = min(1, H.t / 1.15); if (H.t > 1.15) { H.mode = 'peck'; H.t = 0; } }
  if (H.mode === 'peck') { down = 1; if (H.t > 0.15 && !H.hit) { H.hit = true; audio.play('mini_peck'); S.shake = 1; burst(tmp.set(bx, 0.4, bz), 30, '#c09868', 9, 0.8, 1.3, 3); if (S.mode === 'jeu' && hypot(S.x - bx, S.z - bz) < 3.3) { const a = atan2(S.x - bx, S.z - bz); S.vx = sin(a) * 15; S.vz = cos(a) * 15; S.vy = 9; S.air = true; S.stun = 1.1; S.hits++; count(-3); bonus('Ouille ! −3', true); audio.play('fly_bump'); } } if (H.t > 0.5) { H.mode = 'walk'; H.hit = false; H.wait = 1.7; spot.visible = false; } }
  if (H.mode !== 'walk') spot.visible = true; H.down += (down - H.down) * min(1, dt * (down ? 22 : 5)); H.look += (aim - H.look) * min(1, dt * 6); H.move = mix(H.move ?? 0, move, min(1, dt * 5)); if (poule.update(S.time, dt, { move: H.move, down: H.down, look: H.look }) && abs(S.z - H.z) < 45 && S.mode === 'jeu') { audio.play('mini_thud'); S.shake = max(S.shake, 0.22 * (1 - smooth(10, 45, hypot(S.x - H.x, S.z - H.z)))); } g.position.set(H.x, -0.1, H.z); g.rotation.y = H.face; }

function camera(dt, big) { const { time } = S; let back, high, lx = S.x, ly, lz = S.z, yaw = S.yaw, k = S.fresh ? 1 : min(1, dt * 7);
  if (S.mode === 'titre') { yaw = 0.35 + PI + 0.35 + sin(time * 0.17) * 0.3; const d = upright ? 5.6 : 5; eye.set(S.x - sin(yaw) * -d * -1, S.y + 1.15, S.z + cos(yaw) * d); const a = 0.45 + sin(time * 0.17) * 0.3; eye.set(S.x + sin(a) * d, S.y + 1.0, S.z + cos(a) * d); const side = upright ? 0 : 1.9; look.set(S.x - cos(a) * side, S.y + (upright ? 0.5 : 1.45), S.z + sin(a) * side); cam.position.copy(eye); cam.lookAt(look); return light_(big); }
  if (S.scale > TINY + 0.01 || S.mode === 'recit') { const s = S.scale, q = smooth(TINY, HUGE, s); back = s * (upright ? 3.5 : 2.7) + (1 - q) * 3.2; high = s * mix(1.5, 1.15, q) + (1 - q) * 0.9; ly = S.y + s * mix(1.05, upright ? 0.55 : 0.75, q); yaw = 0; k = 1; if (S.mode === 'fin') yaw = sin(S.t * 0.25) * 0.4; }
  else if (S.mode === 'grand') { back = 6.4; high = 2.4; ly = S.y + 1.7; yaw = 0; }
  else if (S.mode === 'vol' || S.mode === 'cle') { back = upright ? 14 : 11.5; high = 4.6 - S.vy * 0.12 + (S.mode === 'vol' ? 9 * (1 - smooth(0.6, 3.2, S.t)) : 0); ly = S.y + (upright ? 1.5 : 2.6); lx -= sin(yaw) * 6; lz -= cos(yaw) * 6; if (S.mode === 'cle') { back = 13; yaw += PI * 0.0; } }
  else { const tall = S.stage === 4 ? 1 : 0; S.wide = mix(S.wide ?? 0, tall, min(1, dt * 1.5)); back = (upright ? 8.4 : 7.2) + S.wide * 5; high = 2.9 + S.wide * 0.6 + S.tilt; ly = S.y + 1.9 + S.wide * (upright ? 3.2 : 2.6) - S.tilt * 0.3; lx -= sin(yaw) * 3; lz -= cos(yaw) * 3; }
  tmp.set(S.x + sin(yaw) * back, S.y + high, S.z + cos(yaw) * back); tmp.y = max(tmp.y, ground(tmp.x, tmp.z) + 0.8); if (S.mode === 'jeu') for (const [x, z, q, h] of SHELTERS) if (hypot(tmp.x - x, tmp.z - z) < q + 1.2) tmp.y = min(tmp.y, h * 0.62); if (S.mode === 'vol' || S.mode === 'cle') { const d = hypot(tmp.x - STUMP.x, tmp.z - STUMP.z), R = STUMP.r + 4; if (d < R && tmp.y < 44) { tmp.x = STUMP.x + ((tmp.x - STUMP.x) / d) * R; tmp.z = STUMP.z + ((tmp.z - STUMP.z) / d) * R; } } eye.lerp(tmp, k); look.lerp(tmp.set(lx, ly, lz), S.fresh ? 1 : min(1, dt * 9)); S.fresh = false; cam.position.copy(eye); if (S.shake > 0 && !calm) { const q = S.shake * 0.28; cam.position.x += sin(time * 71) * q; cam.position.y += sin(time * 83) * q; } cam.lookAt(look); light_(big); }
function light_(big) { const e = max(S.mode === 'vol' || S.mode === 'cle' ? 46 : 27, S.scale * 2.4), c = light.shadow.camera; if (abs(c.right - e) > 0.5) { Object.assign(c, { left: -e, right: e, top: e, bottom: -e, near: 1, far: e * 6 }); c.updateProjectionMatrix(); } const step = (e * 2) / (mobile ? 1024 : 2048) * 6, x = Math.round((S.x - sin(S.yaw) * e * 0.35 * (1 - big)) / step) * step, z = Math.round((S.z - cos(S.yaw) * e * 0.35 * (1 - big)) / step) * step; light.target.position.set(x, S.scale * 0.5, z); light.position.copy(light.target.position).addScaledVector(SUN, e * 3); const up = S.mode === 'vol' || S.mode === 'cle' ? 1 : 0; S.high = mix(S.high ?? 0, up, 0.03); hemi.intensity = mix(1.9, 2.7, big); scene.fog.near = mix(mix(34, 90, S.high), 500, big); scene.fog.far = mix(mix(260, 620, S.high), 2000, big); }

function collect() { if (S.mode !== 'jeu' && S.mode !== 'vol') return; const r = S.mode === 'vol' ? 3.6 : 1.5; for (const o of LIGHTS) if (!o.done && hypot(o.x - S.x, o.z - S.z) < r && abs(o.y - S.y - 1.1) < (S.mode === 'vol' ? 4 : 1.7)) { o.done = true; combo = S.time - comboAt < 1.6 ? combo + 1 : 0; comboAt = S.time; chime(combo); count(1); burst(o, 5, '#ffe08a', 3, 0.5, 0.8); }
  if (S.mode === 'jeu') DROPS.forEach(([x, z, r2], i) => { const m = garden.drops[i]; if (m.visible && hypot(x - S.x, z - S.z) < r2 + 0.55 && S.y - ground(x, z) < r2 * 1.7) { m.visible = false; S.drops++; audio.play('mini_drop'); burst(m.position, 34, '#c8f0ff', 6, 0.9, 1.1, 2.5); count(2); bonus('Plouf ! +2'); if (S.air) S.vy = 11; } }); }

function draw(dt, big) { const { time } = S; let n = 0; const tiny = S.mode === 'jeu' || S.mode === 'vol';
  if (tiny) for (const o of LIGHTS) { if (o.done || n >= grains.n || (o.fly && S.stage < 5) || hypot(o.x - S.x, o.z - S.z) > 90) continue; grains.P.setXYZ(n++, o.x, o.y + sin(time * 2.3 + o.x + o.z) * 0.16, o.z); } grains.p.geometry.setDrawRange(0, n); grains.P.needsUpdate = true; grains.m.size = mix(grains.m.size, S.mode === 'vol' ? 2.6 : 1.4, 0.05);
  n = 0; for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; o.t += dt; if (o.t > o.life) { live.splice(i, 1); continue; } o.vy -= dt * 3; o.vx *= 1 - dt * 0.8; o.vz *= 1 - dt * 0.8; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const k = (1 - o.t / o.life) * min(1.4, o.size) * 0.7; sparks.P.setXYZ(n, o.x, o.y, o.z); sparks.C.setXYZ(n++, o.c.r * k, o.c.g * k, o.c.b * k); } sparks.p.geometry.setDrawRange(0, n); sparks.P.needsUpdate = sparks.C.needsUpdate = true; sparks.m.size = 0.6 * max(1, S.scale * 0.16);
  air.p.visible = big < 0.3; const W = 34, wrap = (v, c) => c + (((v - c) % W) + W * 1.5) % W - W / 2; air.seed.forEach(([a, b, c, d], i) => air.P.setXYZ(i, wrap(a * W + time * (0.3 + d) + sin(time * 0.5 + i) * 0.8, cam.position.x), 0.5 + ((b * 12 + time * 0.12 * d) % 12) + max(0, cam.position.y - 8), wrap(c * W + cos(time * 0.4 + i) * 0.8, cam.position.z))); air.P.needsUpdate = true;
  const t = tiny ? target() : null; marker.visible = !!t && !S.quiz; $('#but i').style.visibility = t ? 'visible' : 'hidden'; if (t) { marker.position.set(t[0], t[1] + ground(t[0], t[2]) + abs(sin(time * 3)) * 0.7, t[2]); marker.rotation.y = time * 2; marker.scale.setScalar(S.mode === 'vol' ? 2.6 : 1); $('#but i').style.transform = `rotate(${turn(atan2(-(t[0] - S.x), -(t[2] - S.z)) - S.yaw) * -57.3}deg)`; } }

const total = LIGHTS.length + DROPS.length * 2 + CLOCKS.length * 5 + 20;
function finish() { S.mode = 'fin'; S.t = 0;  box.dataset.etat = 'fin'; fanfare([587, 740, 880, 1175, 1480, 1760], 0.28); say('luciole', 'Ma clé ! Personne d’autre n’aurait pu aller la chercher. Merci !', 4200); const n = S.lights >= total * 0.6 ? 3 : S.lights >= total * 0.3 ? 2 : 1, record = S.lights > best; best = max(best, S.lights); $('#fin .etoiles').innerHTML = range(3).map((i) => `<i class="${i < n ? 'oui' : ''}" style="animation-delay:${0.4 + i * 0.35}s"></i>`).join(''); $('#fin .bilan').textContent = `${S.lights} grains de pollen, ${S.drops} goutte${S.drops > 1 ? 's' : ''} éclatée${S.drops > 1 ? 's' : ''} sur ${DROPS.length}, ${S.right} calcul${S.right > 1 ? 's' : ''} juste${S.right > 1 ? 's' : ''} sur 2${record ? '\nNouveau record !' : ''}`; onFinish?.({ lights: S.lights, right: S.right, stars: n }); later(() => S.mode === 'fin' && ($('#fin').classList.add('on'), $('#encore').focus({ preventScroll: true, focusVisible: !mobile })), 2600); }

// ------------------------------------------------------------------ commandes
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1], Space: [0, 0, 1], ShiftLeft: [0, 0, -1], ShiftRight: [0, 0, -1] }, held = new Set(), playing = () => box.dataset.etat === 'jeu';
const read = () => { keys.x = keys.y = keys.up = 0; for (const k of held) (keys.x += KEYS[k][0]), (keys.y += KEYS[k][1]), (keys.up += KEYS[k][2] ?? 0); };
on(window, 'keydown', (e) => { e.stopImmediatePropagation(); // le jeu, dessous, n'entend rien
  if (/Escape|KeyP/.test(e.code)) { if (!e.repeat) playing() ? pause() : leave(); return; }
  if (S.quiz && !paused && playing()) { const l = [...$('#question div').children], n = /^(?:Digit|Numpad)([123])$/.exec(e.code)?.[1], d = { ArrowLeft: 2, ArrowRight: 1 }[e.code]; if (n) l[n - 1].click(); if (d) l[(l.indexOf(root.activeElement) + d + (l.includes(root.activeElement) ? 0 : d === 2 ? 2 : 0)) % 3].focus(); if (n || d || e.repeat) e.preventDefault(); return; }
  if (!playing() || paused) { if (e.repeat) e.preventDefault(); return; }
  if (KEYS[e.code]) { held.add(e.code); read(); e.preventDefault(); } if (/Space|Enter/.test(e.code)) { e.preventDefault(); if (!e.repeat) doAct(); } }, true);
on(window, 'keyup', (e) => { held.delete(e.code); read(); }, true); on(window, 'blur', () => (held.clear(), read()));
{ const pad = $('#manette'), knob = $('#manette b'), zone = $('#toucher'); let id = null, cx = 0, cy = 0, eyeId = null, ex = 0, ey = 0; const move = (e) => { const r = pad.offsetWidth * 0.36, dx = e.clientX - cx, dy = e.clientY - cy, l = max(1, hypot(dx, dy) / r); stick.x = dx / r / l; stick.y = -dy / r / l; knob.style.transform = `translate(${stick.x * r}px,${-stick.y * r}px)`; };
  // à gauche, la manette vient sous le doigt ; à droite, le doigt tourne la vue
  on(zone, 'pointerdown', (e) => { if (!playing() || S.quiz) return; zone.setPointerCapture(e.pointerId); if (e.clientX > innerWidth * 0.6 || id != null) { if (eyeId == null) (eyeId = e.pointerId), (ex = e.clientX), (ey = e.clientY); return; } if (e.pointerType === 'mouse') { eyeId = e.pointerId; ex = e.clientX; ey = e.clientY; return; } id = e.pointerId; const w = pad.offsetWidth / 2; cx = clamp(e.clientX, w + 4, innerWidth - w - 4); cy = clamp(e.clientY, w + 4, innerHeight - w - 4); pad.style.left = `${cx - w}px`; pad.style.top = `${cy - w}px`; pad.style.bottom = 'auto'; pad.classList.add('on'); move(e); });
  on(zone, 'pointermove', (e) => { if (e.pointerId === id) move(e); if (e.pointerId === eyeId) { S.yaw -= (e.clientX - ex) * 0.006; S.tilt = clamp(S.tilt + (e.clientY - ey) * 0.012, -1.6, 3.5); ex = e.clientX; ey = e.clientY; } }); const up = (e) => { if (e.pointerId === eyeId) eyeId = null; if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); pad.style.left = pad.style.top = pad.style.bottom = ''; }; for (const n of ['pointerup', 'pointercancel']) on(zone, n, up); }
on($('#agir'), 'pointerdown', (e) => { e.preventDefault(); doAct(); }); on($('#agir'), 'click', (e) => { if (e.detail === 0 && !e.pointerType) doAct(); }); on($('#agir'), 'contextmenu', (e) => e.preventDefault()); for (const [q, v] of [['#monter', 1], ['#descendre', -1]]) { const b = $(q); on(b, 'pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); stick.up = v; }); for (const n of ['pointerup', 'pointercancel']) on(b, n, () => (stick.up = 0)); on(b, 'contextmenu', (e) => e.preventDefault()); }
const pause = (yes = !paused) => { if (yes && !playing()) return; paused = yes; box.classList.toggle('pause', yes); held.clear(); read(); stick.up = 0; if (yes) $('#reprendre').focus({ preventScroll: true, focusVisible: !mobile }); else root.activeElement?.blur(); }; $('#pause').onclick = () => pause(true); $('#reprendre').onclick = () => pause(false); on(document, 'visibilitychange', () => document.hidden && pause(true));
const start = () => { reset(); box.dataset.etat = 'jeu'; $('#fin').classList.remove('on'); root.activeElement?.blur(); goal('Aide Luciole à retrouver sa clé'); say('luciole', 'Ma clé est tombée dans le trou de la vieille souche, et ma main n’y passe pas. Bois ma potion : tu deviendras minuscule !', 0); };
$('#partir').onclick = start; $('#encore').onclick = start; for (const b of root.querySelectorAll('.finir')) b.onclick = () => leave();

// ------------------------------------------------------------------ départ
/** Le portrait d'une bête, photographiée une fois au chargement. */
function photo(a, y, z, d, side = 0.35) { const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.1, 50); s.add(new THREE.HemisphereLight('#ffffff', '#a0a070', 2.6)); const l = new THREE.DirectionalLight('#fff4d8', 2.6); l.position.set(2, 4, 5); s.add(l, a.group); c.position.set(d * side, y + d * 0.12, z + d); c.lookAt(0, y, z); gl.setPixelRatio(1); gl.setSize(168, 168, false); gl.setClearColor('#a8d47c', 1); gl.render(s, c); const u = $('canvas').toDataURL('image/png'); a.group.removeFromParent(); return u; }
function populate() { bottle = flask(); bottle.scale.setScalar(1.5); trophy = key(); scene.add(trophy); queen = ant(true); queen.update(0, 0, 0); FACES.reine = photo(queen, 1.75, 0.9, 5); cocci = ladybug(); cocci.update(0, 0, {}); FACES.cocci = photo(cocci, 1.4, 1.9, 6.2, 0.16); resize(); queen.group.position.set(ANTS.x - 5, 0, ANTS.z - 3); scene.add(queen.group, cocci.group); ants = range(8).map((i) => { const a = ant(); a.group.position.set(-14 + i * 2, 0, -48); scene.add(a.group); return a; }); poule = hen(); reach = poule.reach().ahead; scene.add(poule.group); flies = ['#f0903a', '#6a9af0', '#f4e06a'].map((c) => { const f = butterfly(c); f.group.scale.setScalar(0.6); scene.add(f.group); return f; }); cocci.group.position.set(BUG.x, ground(BUG.x, BUG.z), BUG.z); }
let last = 0, slow = 0, seen = 0, built = 0; const work = buildGarden({ mobile });
const loop = (now) => { if (off.signal.aborted) return; requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now;
  if (!garden) { const t = performance.now(); while (performance.now() - t < (api.hurry ? 200 : 26)) { const r = work.next(); built++; $('#avance i').style.width = `${min(100, built / 0.42)}%`; if (r.done) { garden = r.value; scene.add(garden.root); populate(); wear(sex === 'f' ? 'f' : 'm'); $('#partir').disabled = false; box.classList.add('pret'); $('#partir').focus({ preventScroll: true, focusVisible: !mobile }); break; } } return; }
  if (paused) return; const dt = min(0.05, raw); if (!api.stop) for (let i = 0; i < (api.rush || 1); i++) step(api.rush ? 1 / 30 : dt); gl.render(scene, cam);
  // l'image s'allège toute seule si le téléphone peine
  if (!api.rush && !document.hidden && raw < 0.4) { seen++; slow = mix(slow || raw, raw, 0.04); if (seen > 80 && slow > 1 / 38 && ratio > 0.8) { ratio = max(0.8, ratio * 0.82); if (ratio < 1.15 && slow > 1 / 26) light.castShadow = false; resize(); seen = 0; slow = 0; } } };
requestAnimationFrame(loop);
return Object.defineProperties(api, Object.getOwnPropertyDescriptors({ state: S, start, step, doAct, stage, LIGHTS, KEY, total, get act() { return act; }, get garden() { return garden; }, get speed() { return { ratio, slow }; } }));
}
