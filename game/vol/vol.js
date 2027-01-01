// LE GRAND VOL : on dirige Azurine au-dessus de Sylvelune. Une vue 3D à part, posée sur le jeu (VolScene.js l'ouvre et la ferme).
// Le paysage : monde.js. La dragonne : dragon.js. Où sont les choses : parcours.js. Les calculs : calculs.js. L'écran : ecran.js.
import * as THREE from '../vue3d/three.js';
import { hash } from '../vue3d/realiste/atelier.js';
import { glowDots } from '../vue3d/etincelles.js';
import { MODELS, buildModel } from '../vue3d/models.js';
import '../vue3d/iles.js';
import { actor, dragon } from './dragon.js';
import { END, buildWorld, midX, midY, mix, range, smooth, yawAt } from './monde.js';
import { CLOUDS as ALL_CLOUDS, GAIN, LIGHTS as ALL_LIGHTS, NOTES, RACE, REACH, RINGS as ALL_RINGS, STORM, SUMS, racePath, starsFor } from './parcours.js';
import { questionsFor } from './calculs.js';
import { nice } from '../typo.js';

const { sin, cos, PI, max, min, abs, floor, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v));

/**
 * @param {ShadowRoot} root  l'écran (ecran.js)
 * @param {object} o
 * @param {object} o.audio  le son du jeu : volumes et musique du joueur
 * @param {'f'|'m'} o.sex   héroïne ou héros
 * @param {number} o.age    pour les calculs
 * @param {number} o.best   record de lumières
 * @param {{dragonne:string,braisille:string}} o.portraits
 * @param {(r:object)=>void} o.onFinish  à l'arrivée, à chaque vol
 * @param {()=>void} o.leave  revenir au jeu
 */
export function fly(root, { audio, sex, age = 8, best = 0, portraits, onFinish, leave }) {
const box = root.querySelector('.vol'), $ = (q) => root.querySelector(q), off = new AbortController(), on = (el, name, f, capture = false) => el.addEventListener(name, f, { signal: off.signal, capture });
const api = { rush: 0, steer: null, close() { off.abort(); clearTimeout(say.t); gl.dispose(); gl.forceContextLoss(); } }; // rush, steer : pour les essais (tours par image, pilote)
const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const [RINGS, LIGHTS, CLOUDS] = [ALL_RINGS, ALL_LIGHTS, ALL_CLOUDS].map((l) => l.map((o) => ({ ...o })));
let paused = false;

// ------------------------------------------------------------------ l'image
const gl = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true, powerPreference: 'high-performance' }); gl.toneMapping = 7; gl.toneMappingExposure = 1.06; gl.shadowMap.enabled = true; gl.shadowMap.type = 1;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.3, 470); scene.fog = new THREE.Fog('#ffffff', 120, 400);
const hemi = new THREE.HemisphereLight('#fff', '#888', 1.8), light = new THREE.DirectionalLight('#fff', 3); light.castShadow = true; light.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); Object.assign(light.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); light.shadow.bias = -0.0008; light.shadow.normalBias = 0.05; scene.add(hemi, light, light.target);
let ratio = min(devicePixelRatio || 1, mobile ? 1.75 : 2), portrait = false;
const resize = () => { const w = innerWidth, h = innerHeight; portrait = h > w; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = portrait ? 76 : 60; cam.updateProjectionMatrix(); }; on(window, 'resize', resize); resize();

const SCALE = [587, 659, 740, 880, 988, 1175, 1319, 1480]; let combo = 0, comboAt = 0;
const chime = (step) => audio.play({ type: 'harp', vol: 0.2, notes: [[SCALE[step % 8], 0.16]] }), fanfare = (l, vol = 0.24) => audio.play({ type: 'bell', vol, notes: l.map((f) => [f, 0.11]) });

const QUIZ = SUMS.map((s) => ({ s })), TOLD = [];

// ------------------------------------------------------------------ anneaux, étoiles, étincelles
const fx = new THREE.Group(); scene.add(fx);
const GOLDS = { or: ['#ffcf4a', '#ffb52e'], ciel: ['#8af0ff', '#5ac8ff'], vrai: ['#ffcf4a', '#ffb52e'] };
const ringGeo = new THREE.TorusGeometry(2.7, 0.17, 12, 56), beadGeo = new THREE.SphereGeometry(0.3, 12, 9);
const haloMat = (c) => new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, tint: { value: new THREE.Color(c) }, power: { value: 1 } }, transparent: true, depthWrite: false, blending: 2, side: THREE.DoubleSide, vertexShader: 'varying vec2 vP; void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'uniform float time,power;uniform vec3 tint;varying vec2 vP;void main(){float r=length(vP),a=atan(vP.y,vP.x);float e=exp(-(r-2.7)*(r-2.7)*5.67)*0.75;float w=smoothstep(2.7,1.2,r)*(0.07+0.07*sin(a*3.0+r*3.5-time*2.2));gl_FragColor=vec4(tint*(e+max(0.0,w)*step(r,2.7))*power,1.0);}' });
const haloGeo = new THREE.PlaneGeometry(8.4, 8.4);
const buildRing = (kind) => { const g = new THREE.Group(), [a, b] = GOLDS[kind], m = new THREE.MeshStandardMaterial({ color: a, emissive: b, emissiveIntensity: 0.75, roughness: 0.3, metalness: 0.15 }), h = haloMat(b); g.add(new THREE.Mesh(ringGeo, m)); const beads = new THREE.InstancedMesh(beadGeo, m, 6), M = new THREE.Matrix4(); for (const i of range(6)) beads.setMatrixAt(i, M.makeTranslation(cos((i / 6) * PI * 2) * 2.7, sin((i / 6) * PI * 2) * 2.7, 0)); g.add(beads); const p = new THREE.Mesh(haloGeo, h); p.renderOrder = 6; g.add(p); g.userData = { halo: h, mat: m }; return g; };
/** Un nombre écrit au milieu d'un anneau. */
const label = (text) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; let size = 170; do { x.font = `600 ${size}px 'Iris Fredoka', sans-serif`; size -= 6; } while (x.measureText(text).width > 212); x.strokeStyle = '#2b1757'; x.lineWidth = 26; x.strokeText(text, 128, 136); x.fillStyle = '#fff'; x.fillText(text, 128, 136); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 4.3), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); m.renderOrder = 8; return m; };

// lumières à ramasser, étincelles : deux nuages de points
const dots = (n, size, map) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), C = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', P); g.setAttribute('color', C); const m = glowDots(size); if (map) (m.map = map), (m.blending = 1); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; fx.add(p); return { p, P, C, n }; };
const starMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); const g = x.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, 'rgba(255,220,120,.85)'); g.addColorStop(0.45, 'rgba(255,190,70,.3)'); g.addColorStop(1, 'rgba(255,180,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); x.beginPath(); for (const i of range(10)) { const r = i % 2 ? 11 : 24, a = (i / 10) * PI * 2 - PI / 2; x.lineTo(48 + cos(a) * r, 48 + sin(a) * r); } x.closePath(); x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = '#ffb52e'; x.stroke(); x.fillStyle = '#fff3b8'; x.fill(); return new THREE.CanvasTexture(c); })();
const stars = dots(70, 1.9, starMap), sparks = dots(420, 0.75), live = []; for (let i = 0; i < stars.n * 3; i++) stars.C.array[i] = 1;
const burst = (at, n, color, speed = 7, life = 0.8, size = 1) => { const c = new THREE.Color(color); for (const i of range(n)) { if (live.length >= sparks.n) live.shift(); const a = Math.random() * PI * 2, b = Math.acos(Math.random() * 2 - 1), v = speed * (0.4 + Math.random() * 0.6); live.push({ x: at.x, y: at.y, z: at.z, vx: sin(b) * cos(a) * v, vy: cos(b) * v, vz: sin(b) * sin(a) * v, t: 0, life: life * (0.6 + Math.random() * 0.6), c, size }); } };

const posOf = (o, out) => { const y = yawAt(o.s); return out.set(midX(o.s) + cos(y) * o.u, midY(o.s) + o.v, -o.s - sin(y) * o.u); };
let world, azur, racers = [], shot = null, bolt;
const state = { mode: 'titre', s: 40, u: 0, v: 0, du: 0, dv: 0, speed: 0, time: 0, lights: 0, rings: 0, right: 0, boost: 0, hurt: 0, joy: 0, quiz: null, storm: false, orbit: 0 };
const key = { x: 0, y: 0 }, stick = { x: 0, y: 0 }, tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), aim = new THREE.Vector3(), eye = new THREE.Vector3(0, 30, 40), look = new THREE.Vector3(0, 25, 0), P = new THREE.Vector3();

// ------------------------------------------------------------------ l'écran du jeu
const say = (who, text, time = 4200) => { $('#bulle img').src = portraits[who]; $('#bulle p').textContent = nice(text); $('#bulle').classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => $('#bulle').classList.remove('on'), time); };
const count = (n) => { state.lights = max(0, state.lights + n); $('#lumieres b').textContent = state.lights; const e = $('#lumieres'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
const bonus = (text, bad) => { root.querySelectorAll('.bonus').forEach((o) => o.remove()); const e = document.createElement('div'); e.className = `bonus${bad ? ' non' : ''}`; e.textContent = nice(text); $('#jeu').append(e); setTimeout(() => e.remove(), 1500); };

const reset = () => { for (const l of [RINGS, LIGHTS, CLOUDS]) for (const o of l) { o.done = false; o.node?.removeFromParent(); o.node = null; } const list = questionsFor(age, QUIZ.length); QUIZ.forEach((q, i) => { q.nodes?.forEach((n) => n.removeFromParent()); Object.assign(q, list[i], { done: false, nodes: null, open: false }); }); TOLD.length = 0; live.length = 0; shot = null; bolt.visible = false; Object.assign(state, { s: -30, u: 0, v: 0, du: 0, dv: 0, speed: 0, lights: 0, rings: 0, right: 0, boost: 0, hurt: 0, joy: 0, quiz: null, storm: false, orbit: 0, t0: state.time, mode: 'vol' }); combo = 0; $('#lumieres b').textContent = 0; $('#question').classList.remove('on'); $('#souffle').classList.remove('on'); };
const breathe = () => { if (state.mode !== 'vol' || shot || !state.storm) return; audio.play('fly_breath'); const t = CLOUDS.filter((c) => !c.done && c.s > state.s + 6 && c.s < state.s + 75).map((c) => [c, hypot(c.u - state.u, c.v - state.v) + (c.s - state.s) * 0.09]).sort((a, b) => a[1] - b[1])[0]; shot = { t: t && t[1] < 9.5 ? t[0] : null, s: state.s + 4, u: state.u, v: state.v + 0.8, age: 0 }; };

// ------------------------------------------------------------------ une image
function step(dt) {
  const S = state; S.time += dt; const { time } = S;
  if (S.mode === 'titre') { S.orbit += dt * 0.16; S.s = 40 + sin(time * 0.2) * 4; }
  if (S.mode === 'vol') {
    const q = QUIZ.find((o) => !o.done && o.s > S.s && o.s - S.s < 105); if (q && !q.open) { q.open = true; S.quiz = q; $('#question').textContent = q.text; $('#question').classList.add('on'); fanfare([880, 1175], 0.16); }
    const goal = (q ? mix(8.5, 15, smooth(100, 0, q.s - S.s)) : 17.5) * (1 + smooth(0, 0.6, S.boost) * 0.75) * (S.hurt > 0 ? 0.62 : 1); S.speed += (goal - S.speed) * min(1, dt * 1.7); S.boost = max(0, S.boost - dt); S.hurt = max(0, S.hurt - dt); S.joy = max(0, S.joy - dt);
    let ix = clamp(key.x + stick.x, -1, 1), iy = clamp(key.y + stick.y, -1, 1); if (api.steer) [ix, iy] = api.steer();
    S.du += (ix * 12.5 - S.du) * min(1, dt * 4.2); S.dv += (iy * 9.5 - S.dv) * min(1, dt * 4.2);
    // un petit coup de pouce vers le centre de l'anneau tout proche
    const near = RINGS.find((r) => !r.done && r.s > S.s && r.s - S.s < 13); if (near && hypot(near.u - S.u, near.v - S.v) < 5) { S.du += (near.u - S.u) * dt * 7; S.dv += (near.v - S.v) * dt * 7; }
    S.u = clamp(S.u + S.du * dt, -REACH.u, REACH.u); S.v = clamp(S.v + S.dv * dt, REACH.low, REACH.high); if (abs(S.u) >= REACH.u) S.du = 0; if (S.v <= REACH.low || S.v >= REACH.high) S.dv = 0;
    const was = S.s; S.s += S.speed * dt; gather(was, S.s);
    for (const [i, [s, who, text]] of NOTES.entries()) if (S.s > s && !TOLD[i]) { TOLD[i] = true; say(who, text); if (who === 'dragonne' && i % 3 === 0) audio.play('fly_roar'); }
    const storm = S.s > STORM[0] && S.s < STORM[1]; if (storm !== S.storm) { S.storm = storm; $('#souffle').classList.toggle('on', storm); if (storm) audio.play('fly_thunder'); }
    audio.music.play(storm ? 'sylve_malombre' : 'sylve_iles');
    $('#trajet img').style.left = `${clamp(S.s / END, 0, 1) * 100}%`; if (S.s >= END) finish();
  }
  if (S.mode === 'fin') { S.orbit += dt * 0.3; S.joy = 1; if (Math.random() < dt * 1.6) { tmp.copy(world.tower.position); burst(tmp.set(tmp.x + (Math.random() - 0.5) * 34, world.tower.userData.top + 9 + Math.random() * 12, tmp.z + (Math.random() - 0.5) * 34), 34, ['#ffd35a', '#ff8ad8', '#8ae8ff', '#b8ffa0'][floor(Math.random() * 4)], 11, 1.5, 1.6); audio.play('fly_spark'); } }

  // ---------------------------------------------------------------- Azurine
  let yaw = yawAt(S.s), turn = clamp(S.du / 12.5, -1, 1), climb = clamp(S.dv / 9.5, -1, 1); const course = (yawAt(S.s + 14) - yaw) * 2.2;
  if (S.mode === 'fin') { const a = S.orbit + PI / 2 - 0.4, r = 15, T = world.tower.position; P.set(T.x + sin(a) * r, world.tower.userData.top + 5 + sin(time * 0.7), T.z + cos(a) * r); P.lerp(S.leave, 1 - smooth(0, 1.1, S.orbit)); yaw = a - PI / 2; turn = -0.55 * smooth(0.2, 1, S.orbit); climb = 0; } else posOf(S, P);
  const slope = S.mode === 'vol' ? (midY(S.s + 4) - midY(S.s - 4)) / 8 : 0, pitch = climb * 0.3 + slope * 0.8, spinning = S.hurt > 0 && !calm ? sin(S.hurt * 22) * 0.12 * S.hurt : 0;
  azur.root.position.copy(P); azur.root.scale.setScalar(0.74); S.yaw = S.yaw == null ? yaw : S.yaw + Math.atan2(sin(yaw - S.yaw), cos(yaw - S.yaw)) * min(1, dt * 5); azur.root.rotation.set(pitch, S.yaw - turn * 0.3, -turn * 0.62 + course + spinning, 'YXZ');
  const glide = S.mode === 'titre' ? 0.35 : clamp(0.42 + pitch * 1.6 + (S.boost > 0 ? 0.5 : 0) + (sin(time * 0.6) > 0.55 ? 0.35 : 0), 0.08, 1); S.beat = mix(S.beat ?? 0.5, glide, min(1, dt * 2)); if (azur.update(time, dt, { turn, climb, beat: S.beat, fast: smooth(0, 0.6, S.boost), joy: S.joy }) && S.mode !== 'titre' && S.beat > 0.3) audio.play('fly_flap');

  // ---------------------------------------------------------------- la caméra
  if (S.mode === 'titre') { const d = portrait ? 11.5 : 8.6; eye.set(P.x + sin(S.orbit + 2.5) * d, P.y + 1.5 + sin(time * 0.3), P.z + cos(S.orbit + 2.5) * d); { const q = portrait ? 0 : -3.1, a = S.orbit + 2.5; look.set(P.x + cos(a) * q, P.y - (portrait ? 2.6 : 0.4), P.z - sin(a) * q); } cam.position.copy(eye); }
  else if (S.mode === 'fin') { const T = world.tower.position; const a = 0.35 + S.orbit * 0.3, d = portrait ? 52 : 38; aim.set(T.x, world.tower.userData.top + (portrait ? -11 : -2), T.z).lerp(P, 0.12); tmp.set(T.x + sin(a) * d, world.tower.userData.top + 9, T.z + cos(a) * d); eye.lerp(tmp, min(1, dt * 1.1)); look.lerp(aim, min(1, dt * 2)); cam.position.copy(eye); }
  else { const back = (portrait ? 12.4 : 9.6) + smooth(0, 0.6, S.boost) * 1.6, ry = yaw + course * 0.5, cx = S.u * 0.86, cv = S.v * 0.84; posOf({ s: S.s, u: cx, v: cv }, tmp); tmp.x += sin(ry) * back; tmp.z += cos(ry) * back; tmp.y += (portrait ? 3.6 : 2.9) - slope * back * 0.7; posOf({ s: S.s + 16, u: mix(cx, S.u, 0.4), v: mix(cv, S.v, 0.5) + (portrait ? 0.2 : 1.7) }, tmp2); const k = S.fresh ? 1 : min(1, dt * 7); S.fresh = false; eye.lerp(tmp, k); look.lerp(tmp2, k); cam.position.copy(eye); cam.fov += ((portrait ? 76 : 60) + (calm ? 0 : smooth(0, 0.6, S.boost) * 9) - cam.fov) * min(1, dt * 4); cam.updateProjectionMatrix(); }
  cam.lookAt(look); if (S.mode === 'vol') cam.rotateZ(-turn * 0.055 + course * 0.35);

  world.update(S.mode === 'fin' ? END + 60 : S.s, time, cam.position, scene, { hemi, light });
  if (S.storm && !calm) { const f = sin(time * 0.9) * sin(time * 2.3 + 1); if (f > 0.93) hemi.intensity *= 1 + (f - 0.93) * 9; if (Math.random() < dt * 0.13) audio.play('fly_thunder'); }
  light.target.position.copy(P); light.position.copy(P).add(tmp.set(-9, 15, 3)); light.shadow.camera.updateProjectionMatrix();
  draw(dt);
}

/** Ce que l'on ramasse, heurte ou choisit entre deux images. */
function gather(a, b) { const S = state, passed = (o) => !o.done && o.s >= a && o.s < b;
  for (const o of LIGHTS) if (!o.done && abs(o.s - b) < 1.6 && hypot(o.u - S.u, o.v - S.v) < 2.5) { o.done = true; combo = S.time - comboAt < 1.6 ? combo + 1 : 0; comboAt = S.time; chime(combo); count(GAIN.light); burst(posOf(o, tmp), 5, '#ffe08a', 4, 0.5, 0.8); }
  for (const r of RINGS) if (passed(r)) { r.done = true; if (hypot(r.u - S.u, r.v - S.v) < (r.kind === 'ciel' ? 7.5 : 3.1)) { r.won = S.time; S.rings++; const big = r.kind === 'ciel'; count(big ? GAIN.gate : GAIN.ring); burst(posOf(r, tmp), big ? 60 : 24, big ? '#8af0ff' : '#ffcf4a', big ? 14 : 9); fanfare(big ? [587, 740, 880, 1175] : [880, 1175], big ? 0.26 : 0.16); if (big) (S.boost = 2.6), (S.joy = 1.3), bonus('Porte franchie ! +10'), audio.play('fly_swoosh'); } }
  for (const c of CLOUDS) if (!c.done && abs(c.s - b) < 2.4 && hypot(c.u - S.u, c.v - S.v) < c.r + 0.75) { c.done = true; c.gone = S.time; S.hurt = 0.9; S.dv -= 3; S.du += (S.u > c.u ? 1 : -1) * 9; count(GAIN.bump); burst(posOf(c, tmp), 26, '#8f94c8', 8, 0.9, 1.4); audio.play('fly_bump'); bonus('Aïe, ça chatouille ! −3', true); }
  for (const q of QUIZ) if (passed(q)) { q.done = true; S.quiz = null; const i = [0, 1, 2].sort((x, y) => abs(q.at[x][0] - S.u) - abs(q.at[y][0] - S.u))[0], ok = q.choices[i] === q.answer; q.won = S.time; q.pick = i; q.ok = ok; $('#question').textContent = `${q.full}`; $('#question').classList.add(ok ? 'oui' : 'non'); setTimeout(() => $('#question').classList.remove('on', 'oui', 'non'), ok ? 1700 : 3200); posOf({ s: q.s, u: q.at[i][0], v: q.at[i][1] }, tmp); if (ok) { S.right++; S.boost = 2.4; S.joy = 1.4; count(GAIN.sum); burst(tmp, 60, '#ffe08a', 13); fanfare([784, 988, 1175, 1568]); audio.play('fly_swoosh'); bonus('Bravo ! +10'); } else { burst(tmp, 24, '#b4a8e8', 8); audio.play('fly_wrong'); bonus('Presque ! Regarde la réponse', true); } }
}

const cloudParts = [[0, 0, 0, 1], [0.8, -0.1, 0.1, 0.62], [-0.78, 0, -0.1, 0.66], [0.25, 0.55, 0.1, 0.6], [-0.3, -0.5, 0.2, 0.55]];
const dark = new THREE.MeshStandardMaterial({ color: '#54546e', roughness: 1, emissive: '#7a6ab8', emissiveIntensity: 0.25 });
function draw(dt) { const S = state, { time } = S, far = 260;
  for (const r of RINGS) { const on = r.s > S.s - 9 && r.s < S.s + far && S.mode !== 'titre'; if (!on) { if (r.node) (r.node.removeFromParent(), (r.node = null)); continue; } if (!r.node) { r.node = buildRing(r.kind); r.node.position.copy(posOf(r, tmp)); r.node.rotation.set(0, yawAt(r.s), 0); fx.add(r.node); }
    const k = r.won && r.done ? (time - r.won) * 2.2 : 0; r.node.children[1].rotation.z = time * 0.6; r.node.userData.halo.uniforms.time.value = time; r.node.scale.setScalar((r.kind === 'ciel' ? 1.35 : 1) * (1 + k * 0.8)); r.node.visible = k < 1; r.node.userData.halo.uniforms.power.value = 1 - k; if (r.done && !r.won) r.node.visible = r.s > S.s - 3; }
  for (const q of QUIZ) { const on = q.text && q.s > S.s - 12 && q.s < S.s + 150 && S.mode === 'vol'; if (!on) { if (q.nodes) (q.nodes.forEach((n) => n.removeFromParent()), (q.nodes = null)); continue; } if (!q.nodes) q.nodes = q.choices.map((c, i) => { const n = buildRing('vrai'); n.add(label(String(c))); posOf({ s: q.s, u: q.at[i][0], v: q.at[i][1] }, n.position); n.rotation.y = yawAt(q.s); fx.add(n); return n; });
    q.nodes.forEach((n, i) => { const aimed = !q.done && abs(q.at[i][0] - S.u) < 3.4, k = q.done && q.pick === i ? (time - q.won) * 2 : 0; n.children[1].rotation.z = time * 0.6; n.userData.halo.uniforms.time.value = time; const g = 1.12 * (aimed && q.s - S.s < 60 ? 1.12 + sin(time * 7) * 0.03 : 1) * (1 + k * 0.7); n.scale.setScalar(mix(n.scale.x, g, min(1, dt * 9))); n.visible = k < 1; n.userData.halo.uniforms.power.value = max(0, (aimed ? 1.5 : 0.8) - k); }); }
  for (const c of CLOUDS) { const on = c.s > S.s - 10 && c.s < S.s + 200 && S.mode === 'vol', k = c.gone && c.done ? (time - c.gone) * 2 : 0; if (!on || k >= 1) { if (c.node) (c.node.removeFromParent(), (c.node = null)); continue; } if (!c.node) { c.node = new THREE.Group(); for (const [x, y, z, r] of cloudParts) { const m = new THREE.Mesh(world.puffs[(c.s | 0) % 3], dark); m.position.set(x * c.r * 0.8, y * c.r * 0.72, z * c.r); m.scale.setScalar(r * c.r * 0.68); m.rotation.y = x * 9 + c.s; c.node.add(m); } fx.add(c.node); } posOf(c, c.node.position); c.node.position.y += sin(time * 1.3 + c.s) * 0.35; c.node.scale.setScalar(1 + k * 0.5); c.node.children.forEach((m, i) => m.scale.setScalar(cloudParts[i][3] * c.r * 0.68 * (1 - k) + 0.001)); }
  dark.emissiveIntensity = 0.08 + 0.5 * max(0, sin(time * 2.6)) ** 6;
  // le souffle d'étoiles
  if (shot) { shot.age += dt; shot.s += (S.speed + 62) * dt; const t = shot.t; if (t && !t.done) { const k = min(1, dt * 8); shot.u += (t.u - shot.u) * k; shot.v += (t.v - shot.v) * k; if (shot.s >= t.s - 1.5) { t.done = true; t.gone = time; burst(posOf(t, tmp), 44, '#bfe8ff', 11, 1, 1.4); audio.play('fly_poof'); fanfare([988, 1319], 0.16); count(GAIN.puff); bonus('Pouf ! +3'); shot = null; } } if (shot) { posOf(shot, tmp); burst(tmp, 3, '#9fe6ff', 2.4, 0.5, 1.5); bolt.position.copy(tmp); bolt.visible = true; if (shot.age > 1.1) shot = null; } if (!shot) bolt.visible = false; }
  // les étoiles à attraper
  let n = 0; if (S.mode !== 'titre') for (const o of LIGHTS) { if (o.done || o.s < S.s - 4 || o.s > S.s + 170 || n >= stars.n) continue; posOf(o, tmp); stars.P.setXYZ(n++, tmp.x, tmp.y + sin(time * 2.5 + o.s) * 0.16, tmp.z); } stars.p.geometry.setDrawRange(0, n); stars.P.needsUpdate = true;
  n = 0; for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; o.t += dt; if (o.t > o.life) { live.splice(i, 1); continue; } o.vy -= dt * 2.5; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const k = (1 - o.t / o.life) * o.size * 0.5; sparks.P.setXYZ(n, o.x, o.y, o.z); sparks.C.setXYZ(n++, o.c.r * k, o.c.g * k, o.c.b * k); } sparks.p.geometry.setDrawRange(0, n); sparks.P.needsUpdate = sparks.C.needsUpdate = true;
  // la course avec les trois petits, puis la fête
  racers.forEach((r, i) => { const race = S.mode === 'vol' && S.s > RACE[0] && S.s < RACE[1], party = S.mode === 'fin'; r.g.visible = race || party; if (party) { const a = S.orbit * 1.5 + i * 2.1, T = world.tower.position, R = 11; r.g.position.set(T.x + sin(a) * R, world.tower.userData.top + 8 + sin(time * 1.4 + i) * 1.6, T.z + cos(a) * R); r.g.rotation.set(0, a + PI / 2, -0.3, 'YXZ'); } else if (race) { const ds = 21 + i * 7 + sin(time * 0.5 + i) * 3 + smooth(1475, 1440, S.s) * 60 - smooth(1890, 1935, S.s) * -90, s = S.s + ds, f = racePath(i); posOf({ s, u: f(s)[0], v: f(s)[1] }, r.g.position); r.g.rotation.set(-0.25, yawAt(s) + PI, clamp((f(s + 2)[0] - f(s - 2)[0]) * 0.25, -0.6, 0.6), 'YXZ'); if (Math.random() < dt * 12) burst(r.g.position, 1, ['#ff9a6a', '#7af0d8', '#c8a0ff'][i], 1, 0.9, 1.2); } if (r.g.visible) MODELS[r.name][1](r.j, { t: time * 2.1 + i, walk: 0, move: 0 }); });
}

function finish() { const S = state, n = starsFor(S.lights); S.mode = 'fin'; S.orbit = 0; S.leave = P.clone(); box.dataset.etat = 'fin'; fanfare([587, 740, 880, 1175, 1480, 1760], 0.28); audio.play('fly_roar'); const record = S.lights > best; best = max(best, S.lights); $('#fin .etoiles').innerHTML = range(3).map((i) => `<i class="${i < n ? 'oui' : ''}" style="animation-delay:${0.5 + i * 0.35}s"></i>`).join(''); $('#fin .bilan').textContent = `${S.lights} lumières, ${S.rings} anneaux sur ${RINGS.length}\n${S.right} calcul${S.right > 1 ? 's' : ''} juste${S.right > 1 ? 's' : ''} sur ${QUIZ.length}${record ? '\nNouveau record !' : ''}`; onFinish?.({ lights: S.lights, rings: S.rings, right: S.right, stars: n }); setTimeout(() => S.mode === 'fin' && ($('#fin').classList.add('on'), $('#encore').focus({ preventScroll: true, focusVisible: !mobile })), 2600); }

// ------------------------------------------------------------------ commandes
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] }, held = new Set();
const keys = () => { key.x = key.y = 0; for (const k of held) (key.x += KEYS[k][0]), (key.y += KEYS[k][1]); };
on(window, 'keydown', (e) => { e.stopImmediatePropagation(); if (KEYS[e.code]) { held.add(e.code); keys(); e.preventDefault(); } if (e.code === 'Space' && state.mode === 'vol' && !paused) { e.preventDefault(); if (!e.repeat) breathe(); } if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) state.mode === 'vol' ? pause() : leave(); }, true); // le jeu, dessous, n'entend rien
on(window, 'keyup', (e) => { held.delete(e.code); keys(); }, true); on(window, 'blur', () => (held.clear(), keys()));
{ const pad = $('#manette'), knob = $('#manette b'); let id = null, cx = 0, cy = 0; const move = (e) => { const r = pad.offsetWidth * 0.36, dx = e.clientX - cx, dy = e.clientY - cy, l = max(1, hypot(dx, dy) / r); stick.x = dx / r / l; stick.y = -dy / r / l; knob.style.transform = `translate(${stick.x * r}px,${-stick.y * r}px)`; };
  // le doigt se pose où il veut : la manette vient sous lui
  on($('#toucher'), 'pointerdown', (e) => { if (state.mode !== 'vol' || id != null) return; id = e.pointerId; e.target.setPointerCapture(id); const w = pad.offsetWidth / 2; cx = clamp(e.clientX, w + 4, innerWidth - w - 4); cy = clamp(e.clientY, w + 4, innerHeight - w - 4); pad.style.left = `${cx - w}px`; pad.style.top = `${cy - w}px`; pad.style.bottom = 'auto'; pad.classList.add('on'); move(e); });
  on($('#toucher'), 'pointermove', (e) => e.pointerId === id && move(e)); const up = (e) => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); pad.style.left = pad.style.top = pad.style.bottom = ''; }; for (const n of ['pointerup', 'pointercancel']) on($('#toucher'), n, up); }
on($('#souffle'), 'pointerdown', (e) => { e.preventDefault(); breathe(); });
const pause = (yes = !paused) => { if (state.mode !== 'vol') return; paused = yes; box.classList.toggle('pause', yes); held.clear(); keys(); if (yes) $('#reprendre').focus({ preventScroll: true, focusVisible: !mobile }); }; $('#pause').onclick = () => pause(true); $('#reprendre').onclick = () => pause(false); on(document, 'visibilitychange', () => document.hidden && pause(true));
const start = () => { reset(); state.fresh = true; box.dataset.etat = 'vol'; $('#fin').classList.remove('on'); root.activeElement?.blur(); };
$('#partir').onclick = start; $('#encore').onclick = start; for (const b of root.querySelectorAll('.finir')) b.onclick = () => leave();

// ------------------------------------------------------------------ départ
bolt = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshBasicMaterial({ color: '#e4faff' })); bolt.visible = false; fx.add(bolt);
for (const name of ['braisille', 'rafale', 'pepin']) { const a = actor(buildModel(name)), g = new THREE.Group(); a.group.scale.setScalar(1.7); g.add(a.group); g.visible = false; scene.add(g); racers.push({ name, g, j: a.j }); }
let last = 0, slow = 0, seen = 0, built = 0; const work = buildWorld({ mobile });
const loop = (now) => { if (off.signal.aborted) return; requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now;
  if (!world) { const t = performance.now(); while (performance.now() - t < (api.hurry ? 200 : 26)) { const r = work.next(); built++; $('#avance i').style.width = `${min(100, built / 5.2)}%`; if (r.done) { world = r.value; scene.add(world.root); azur = dragon(sex === 'f' ? 'heroine' : 'player'); scene.add(azur.root); $('#partir').disabled = false; box.classList.add('pret'); $('#partir').focus({ preventScroll: true, focusVisible: !mobile }); break; } } return; }
  if (paused) return; const dt = min(0.05, raw); for (let i = 0; i < (api.rush || 1); i++) step(api.rush ? 1 / 30 : dt); gl.render(scene, cam);
  // l'image s'allège toute seule si le téléphone peine
  if (!api.rush && !document.hidden && raw < 0.4) { seen++; slow = mix(slow || raw, raw, 0.04); if (seen > 90 && slow > 1 / 38 && ratio > 0.85) { ratio = max(0.85, ratio * 0.82); if (ratio < 1.2) light.castShadow = !(slow > 1 / 26); resize(); seen = 0; slow = 0; } } };
$('#trajet img').src = portraits.dragonne; requestAnimationFrame(loop);
Object.assign(api, { state, start, step, breathe, QUIZ, get world() { return world; }, get speed() { return { ratio, slow }; } });
return api;
}
