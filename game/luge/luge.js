// LA GRANDE DESCENTE : une course de luge du sommet du Mont Givré jusqu'au village, contre trois manchots.
// La piste et ce qu'il y a dessus : piste.js. Le paysage : montagne.js. L'écran : ecran.js.
import * as THREE from '../vue3d/three.js';
import { Kit } from '../vue3d/kit.js';
import { MODELS, buildModel, humanAnim } from '../vue3d/models.js';
import '../vue3d/models2.js';
import { actor, skinMat } from '../vol/dragon.js';
import { buildMountain, hourAt, make } from './montagne.js';
import { BALLS, BOOSTS, BUMPS, END, FLAKES, GAIN, NOTES, RAMPS, REACH, SNOWBALLS, TUNNEL, ground, midX, mix, range, smooth, starsFor, surface, yawAt } from './piste.js';
import { nice } from '../typo.js';

const { sin, cos, PI, max, min, abs, floor, hypot, random } = Math, clamp = (v, a, b) => max(a, min(b, v));
const GRAVITY = 22, HOP = 8.4, TOP = 46;
const RANKS = ['1<sup>er</sup>', '2<sup>e</sup>', '3<sup>e</sup>', '4<sup>e</sup>'];

/** @param {ShadowRoot} root  l'écran ; les options sont celles du grand vol (game/vol/vol.js). */
export function ride(root, { audio, sex, best = 0, portraits, onFinish, leave }) {
const box = root.querySelector('.vol'), $ = (q) => root.querySelector(q), off = new AbortController(), on = (el, name, f, capture = false) => el.addEventListener(name, f, { signal: off.signal, capture });
const api = { rush: 0, steer: null, close() { off.abort(); clearTimeout(say.t); gl.dispose(); gl.forceContextLoss(); } }; // rush, steer : pour les essais
const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const flakes = FLAKES.map((o) => ({ ...o })), boosts = BOOSTS.map((o) => ({ ...o })), bumps = BUMPS.map((o) => ({ ...o })), balls = SNOWBALLS.map((o) => ({ ...o }));
let paused = false, world;

// ------------------------------------------------------------------ l'image
const gl = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true, powerPreference: 'high-performance' }); gl.toneMapping = 7; gl.toneMappingExposure = 1; gl.shadowMap.enabled = true; gl.shadowMap.type = 1;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.3, 470); scene.fog = new THREE.Fog('#ffffff', 70, 320);
const hemi = new THREE.HemisphereLight('#fff', '#888', 1.5), light = new THREE.DirectionalLight('#fff', 3); light.castShadow = true; light.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); Object.assign(light.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 }); light.shadow.bias = -0.0006; light.shadow.normalBias = 0.08; scene.add(hemi, light, light.target);
let ratio = min(devicePixelRatio || 1, mobile ? 1.75 : 2), portrait = false;
const resize = () => { const w = innerWidth, h = innerHeight; portrait = h > w; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = portrait ? 74 : 60; cam.updateProjectionMatrix(); }; on(window, 'resize', resize); resize();

const SCALE = [587, 659, 740, 880, 988, 1175, 1319, 1480]; let combo = 0, comboAt = 0;
const chime = (k) => audio.play({ type: 'harp', vol: 0.2, notes: [[SCALE[k % 8], 0.16]] }), fanfare = (l, vol = 0.24) => audio.play({ type: 'bell', vol, notes: l.map((f) => [f, 0.11]) });
const fx = new THREE.Group(); scene.add(fx);

// ------------------------------------------------------------------ poudre de neige : des points mats, qui rapetissent
const PUFF = 420, puffG = new THREE.BufferGeometry(), puffP = new THREE.BufferAttribute(new Float32Array(PUFF * 3), 3), puffC = new THREE.BufferAttribute(new Float32Array(PUFF * 4), 4), puffS = new THREE.BufferAttribute(new Float32Array(PUFF), 1); puffG.setAttribute('position', puffP); puffG.setAttribute('tint', puffC); puffG.setAttribute('wide', puffS);
const high = { value: 800 }, puffs = new THREE.Points(puffG, new THREE.ShaderMaterial({ uniforms: { high }, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 tint;attribute float wide;uniform float high;varying vec4 vT;void main(){vT=tint;vec4 p=modelViewMatrix*vec4(position,1.0);vT.a*=smoothstep(2.2,6.5,-p.z)*0.85;gl_PointSize=wide*high/max(0.5,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec4 vT;void main(){float r=length(gl_PointCoord-0.5);gl_FragColor=vec4(vT.rgb,vT.a*smoothstep(0.5,0.2,r));\n#include <colorspace_fragment>\n}' })); puffs.frustumCulled = false; puffs.renderOrder = 7; fx.add(puffs);
const live = [], tone = new THREE.Color();
const puff = (at, n, { color = '#ffffff', speed = 5, up = 3, life = 0.7, size = 0.5, vx = 0, vz = 0 } = {}) => { const c = new THREE.Color(color); for (let i = 0; i < n; i++) { if (live.length >= PUFF - 1) live.shift(); const a = random() * PI * 2, v = speed * (0.3 + random() * 0.7); live.push({ x: at.x + (random() - 0.5) * 0.4, y: at.y + random() * 0.2, z: at.z + (random() - 0.5) * 0.4, vx: cos(a) * v + vx, vy: up * (0.3 + random()), vz: sin(a) * v + vz, t: 0, life: life * (0.6 + random() * 0.6), c, size: size * (0.6 + random() * 0.8) }); } };
// la neige qui tombe, autour de la caméra
const fall = (() => { const n = mobile ? 320 : 600, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(range(n * 3).map(() => random() * 40), 3)); const U = { time: { value: 0 }, eye: { value: new THREE.Vector3() }, high }; const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'uniform float time,high;uniform vec3 eye;varying float vA;void main(){vec3 p=position+vec3(sin(time*0.6+position.y)*0.8,-time*2.2,cos(time*0.5+position.x)*0.8);p=mod(p-eye,40.0)-20.0;vec4 q=viewMatrix*vec4(p+eye,1.0);vA=smoothstep(20.0,12.0,length(p))*smoothstep(2.0,5.0,-q.z);gl_PointSize=0.11*high/max(0.5,-q.z);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float vA;void main(){gl_FragColor=vec4(1.0,1.0,1.0,vA*0.85*smoothstep(0.5,0.15,length(gl_PointCoord-0.5)));}' })); p.frustumCulled = false; p.renderOrder = 8; p.visible = !calm; fx.add(p); return U; })();

// ------------------------------------------------------------------ ce que l'on ramasse
const coin = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.fillStyle = '#1f7fe0'; x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 54, 0, 7); x.fill(); x.stroke(); x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; for (const k of range(6)) { x.save(); x.rotate((k * PI) / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -38); x.moveTo(-13, -31); x.lineTo(0, -20); x.lineTo(13, -31); x.stroke(); x.restore(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const coinG = new THREE.BufferGeometry(), coinP = new THREE.BufferAttribute(new Float32Array(90 * 3), 3); coinG.setAttribute('position', coinP); const coins = new THREE.Points(coinG, new THREE.PointsMaterial({ map: coin, size: 1.25, transparent: true, alphaTest: 0.4, fog: false })); coins.frustumCulled = false; fx.add(coins);
const flakeY = (o) => o.y ??= ground(midX(o.s) + o.u, o.s) + 0.95 + (o.air ? o.up : 0);
// les flèches qui lancent : posées sur la neige
const arrowMat = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.lineJoin = 'round'; for (const k of range(3)) { const y = 30 + k * 76; x.beginPath(); x.moveTo(12, y + 52); x.lineTo(64, y); x.lineTo(116, y + 52); x.lineWidth = 34; x.strokeStyle = '#ffffff'; x.stroke(); x.lineWidth = 22; x.strokeStyle = '#ff7a1a'; x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }); })();
for (const b of boosts) { const P = [], T = [], I = []; for (const i of range(9)) for (const j of range(5)) { const s = b.s - 3 + i * 0.75, u = b.u - 1.5 + j * 0.75; P.push(midX(s) + u, surface(u, s) + 0.09, -s); T.push(j / 4, i / 8); if (i < 8 && j < 4) { const k = i * 5 + j; I.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); b.node = new THREE.Mesh(g, arrowMat); b.node.renderOrder = 2; fx.add(b.node); }

// ------------------------------------------------------------------ obstacles, boules de neige, Yéti
const std = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
const rock = make((p) => p.ball('#6d7690', 0, 0.4, 0, 1.15, 0.85, 0.95).ball('#7d88a4', 0.6, 0.3, 0.35, 0.7, 0.6, 0.65).ball('#5f6882', -0.65, 0.25, 0.2, 0.65, 0.55, 0.7).ball('#f4f9ff', -0.05, 1.02, -0.02, 0.9, 0.32, 0.75).ball('#f4f9ff', 0.62, 0.78, 0.33, 0.5, 0.2, 0.45)).solid;
const spike = make((p) => { for (const i of range(6)) { const a = i * 1.05, t = 0.3 + (i % 3) * 0.12; p.cyl(['#58c4f0', '#8adcff', '#3fa2e4'][i % 3], sin(a) * 0.45, 0.75 + (i % 2) * 0.3, cos(a) * 0.45, 0.02, 0.34, 1.7 + (i % 2) * 0.6, [cos(a) * t, 0, -sin(a) * t]); } }).solid;
const place = (o, node, up = 0) => { const x = midX(o.s) + o.u; node.position.set(x, ground(x, o.s) + up, -o.s); node.rotation.y = yawAt(o.s); };
for (const o of bumps) { if (o.kind === 'snowman') { const a = actor(buildModel('snowman')); o.node = new THREE.Group(); a.group.scale.setScalar(1.25); o.node.add(a.group); } else { o.node = new THREE.Mesh(o.kind === 'rock' ? rock : spike, std); o.node.castShadow = true; } place(o, o.node, -0.05); fx.add(o.node); }
const ballG = (() => { const g = new THREE.IcosahedronGeometry(1, 5), P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1 + 0.05 * (sin(v.x * 5 + v.y * 3) + sin(v.z * 6 - v.y * 4)); P.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); return g; })(), ballM = new THREE.MeshStandardMaterial({ color: '#dfeafc', roughness: 0.95, emissive: '#8ab0f0', emissiveIntensity: 0.12 });
for (const o of balls) { const g = new THREE.Group(), m = new THREE.Mesh(ballG, ballM); m.castShadow = true; m.scale.setScalar(o.r); for (const i of range(7)) { const d = new THREE.Mesh(ballG, std.clone()); d.material.vertexColors = false; d.material.color.set('#9fb8e4'); const a = i * 2.4, y = 1 - (i / 6) * 2, r = Math.sqrt(1 - y * y); d.position.set(cos(a) * r, y, sin(a) * r).multiplyScalar(0.97); d.scale.setScalar(0.2); m.add(d); } g.add(m); o.node = g; o.s = o.at; fx.add(g); }
const yeti = (() => { const a = actor(buildModel('yeti')), g = new THREE.Group(); a.group.scale.setScalar(2.1); g.add(a.group); const o = { s: BALLS[0] - 3, u: 9.6 }; place(o, g, 0.1); g.rotation.y += -0.7; fx.add(g); return { g, j: a.j }; })();

// ------------------------------------------------------------------ la luge, le héros, les trois manchots
const sled = new THREE.Group(), me = actor(buildModel(sex === 'f' ? 'heroine' : 'player'));
{ const k = new Kit(), p = k.part('a'); for (const s of [-1, 1]) { p.tube('#8a5a34', [[s * 0.48, 0.34, -1.5], [s * 0.48, 0.1, -1.25], [s * 0.48, 0.05, -0.8], [s * 0.48, 0.05, 1.05]], 0.06); for (const z of [-0.7, 0.05, 0.8]) p.cyl('#8a5a34', s * 0.48, 0.18, z, 0.045, 0.045, 0.28); } for (const i of range(5)) p.box(i % 2 ? '#d83a50' : '#ee5266', -0.44 + i * 0.22, 0.36, 0, 0.2, 0.08, 2.15, undefined, 0.3); for (const z of [-0.75, 0.75]) p.box('#ffcf4a', 0, 0.41, z, 1.12, 0.05, 0.14); p.tube('#f6e0a8', [[-0.48, 0.34, -1.5], [-0.2, 0.62, -1.1], [0, 0.74, -0.78], [0.2, 0.62, -1.1], [0.48, 0.34, -1.5]], 0.025); const m = new THREE.Mesh(k.done()[0].solid, skinMat()); m.castShadow = true; m.receiveShadow = true; sled.add(m, me.group); scene.add(sled); }
const pose = (t, turn, lift, joy) => { const { j } = me; humanAnim(j, { t, walk: 0, move: 0, arms: 0, attack: null, glide: 0, side: 0 }); me.group.rotation.set(0.12 + lift * 0.1, PI, 0); me.group.position.set(turn * 0.1, 0.12, 0.35); j.legL?.rotation.set(-1.42, 0, -0.14); j.legR?.rotation.set(-1.42, 0, 0.14); const a = mix(-0.95, -2.7, max(lift, joy)); j.armL?.rotation.set(a, 0, -0.3 * max(lift, joy)); j.armR?.rotation.set(a, 0, 0.3 * max(lift, joy)); if (j.head) j.head.rotation.set(0.05, turn * -0.35, 0); if (j.back) j.back.visible = false; if (j.swing) j.swing.visible = false; };
const rivals = ['pingo', 'penguin', 'penguin'].map((name, i) => { const a = actor(buildModel(name)), g = new THREE.Group(), lie = new THREE.Group(); a.group.scale.setScalar(name === 'pingo' ? 1.45 : 1.25); lie.add(a.group); g.add(lie); scene.add(g); return { name, a, g, lie, i }; });

const fresh = () => ({ s: 0, u: 0, du: 0, y: surface(0, 0), vy: 0, speed: 0, air: 0, flying: false, boost: 0, hurt: 0 });
const state = { ...fresh(), mode: 'titre', time: 0, lights: 0, joy: 0, orbit: 0, rank: 3, jumps: 0 };
const key = { x: 0 }, stick = { x: 0 }, tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), eye = new THREE.Vector3(0, 30, 40), look = new THREE.Vector3(), P = new THREE.Vector3();
const at = (o, out) => out.set(midX(o.s) + o.u, o.y, -o.s);

const say = (who, text, time = 4000) => { $('#bulle img').src = portraits[who]; $('#bulle p').textContent = nice(text); $('#bulle').classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => $('#bulle').classList.remove('on'), time); };
const count = (n) => { state.lights = max(0, state.lights + n); $('#flocons b').textContent = state.lights; const e = $('#flocons'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
const bonus = (text, bad) => { root.querySelectorAll('.bonus').forEach((o) => o.remove()); const e = document.createElement('div'); e.className = `bonus${bad ? ' non' : ''}`; e.textContent = nice(text); $('#jeu').append(e); setTimeout(() => e.remove(), 1500); };
const TOLD = [], dotsOf = [...root.querySelectorAll('#trajet i')];

const reset = () => { for (const o of [...flakes, ...boosts, ...bumps, ...balls]) { o.done = false; if (o.node) o.node.visible = true; } TOLD.length = live.length = 0; Object.assign(state, fresh(), { lights: 0, joy: 0, orbit: 0, jumps: 0, rank: 3, mode: 'vol', fresh: true, t0: state.time }); rivals.forEach((r, i) => Object.assign(r, fresh(), { s: [9, 5, 2][i], u: [-4.2, 4, -1.9][i], home: 0 })); combo = 0; $('#flocons b').textContent = 0; };
const jump = () => { const S = state; if (S.mode !== 'vol' || paused || S.flying) return; S.vy = max(S.vy, 0) + HOP; S.y += 0.05; S.flying = true; audio.play('fly_swoosh'); };

/** Glisse, décolle, retombe : pareil pour la luge et pour les manchots. Renvoie le temps de vol à l'atterrissage. */
function slide(o, dt) {
  o.s += o.speed * dt; const h = surface(o.u, o.s); let landed = 0;
  if (!o.flying) { const vy = (h - o.y) / dt, free = o.y + (o.vy - GRAVITY * dt) * dt; if (free > h + 0.1 && o.vy > -TOP) { o.flying = true; o.air = 0; } else { o.y = h; o.vy = clamp(vy, -20, 14); } }
  if (o.flying) { o.vy -= GRAVITY * dt; o.y += o.vy * dt; o.air += dt; if (o.y <= h) { o.y = h; o.flying = false; landed = o.air; o.air = 0; o.vy = -2; } }
  return landed;
}
const slopeAt = (s) => (surface(0, s) - ground(midX(s + 3), s + 3)) / 3;

// ------------------------------------------------------------------ une image
function step(dt) {
  const S = state; S.time += dt; const { time } = S;
  if (S.mode === 'titre') S.orbit += dt * 0.14;
  if (S.mode === 'vol') {
    const goal = (18.5 + clamp(slopeAt(S.s), -0.1, 0.5) * 24) * (S.boost > 0 ? 1.38 : 1) * (S.hurt > 0 ? 0.5 : 1); S.speed += (goal - S.speed) * min(1, dt * (S.hurt > 0 ? 4 : S.boost > 0 ? 3 : 1)); S.boost = max(0, S.boost - dt); S.hurt = max(0, S.hurt - dt); S.joy = max(0, S.joy - dt);
    let ix = clamp(key.x + stick.x, -1, 1); if (api.steer) ix = api.steer(); const bend = midX(S.s + 8) - 2 * midX(S.s) + midX(S.s - 8);
    S.du += (ix * 12.5 - S.du) * min(1, dt * (S.flying ? 2 : 4.6)) - (bend / 64) * S.speed * S.speed * 0.2 * dt; S.u = clamp(S.u + S.du * dt, -REACH, REACH); if (abs(S.u) >= REACH) S.du *= 0.4;
    const was = S.s, landed = slide(S, dt); at(S, P);
    if (landed > 0.35) { puff(P, 34, { speed: 7, up: 4, life: 0.7, size: 0.5, vz: -S.speed * 0.6 }); audio.play('step_snow'); audio.play('fly_bump'); if (landed > 0.85) { S.jumps++; S.boost = max(S.boost, 0.7); bonus(landed > 1.35 ? 'Quel saut !' : 'Beau saut !'); fanfare([880, 1175], 0.14); } }
    gather(was, S.s);
    if (!S.flying && S.speed > 6 && random() < dt * 60) puff(tmp.set(P.x + (random() - 0.5) * 0.8, P.y, P.z + 1.2), 1 + floor(abs(S.du) / 4), { speed: 1.4, up: 1.6 + abs(S.du) * 0.22, life: 0.5, size: 0.34, vx: S.du * 0.35, vz: -S.speed * 0.45 });
    for (const [i, [s, who, text]] of NOTES.entries()) if (S.s > s && !TOLD[i]) { TOLD[i] = true; say(who, text); if (who === 'yeti') audio.play('boss_leap'); }
    audio.music.play('givre', { tempo: 1.18 });
    const rank = rivals.filter((r) => r.s > S.s).length; if (rank !== S.rank) { if (rank < S.rank && S.s > 60) fanfare([988, 1319], 0.1); S.rank = rank; $('#rang').innerHTML = RANKS[rank].replace('er', sex === 'f' ? 're' : 'er'); }
    dotsOf.forEach((d, i) => (d.style.left = `${clamp((rivals[i]?.s ?? S.s) / END, 0, 1) * 100}%`));
    if (S.s >= END) finish();
  }
  if (S.mode === 'fin') { S.orbit += dt; S.joy = 1; S.speed = max(0, S.speed - dt * 15); S.u += (0 - S.u) * min(1, dt); slide(S, dt); if (S.orbit < 9 && random() < dt * 1.5) { puff(tmp.set(midX(END + 20) + (random() - 0.5) * 34, P.y + 11 + random() * 9, -END - 25 - random() * 16), 34, { color: ['#ffd35a', '#ff7ab8', '#7ae0ff', '#a8ffa0'][floor(random() * 4)], speed: 9, up: 4, life: 1.3, size: 0.8 }); audio.play('fly_spark'); } }
  if (S.mode !== 'titre') race(dt);
  at(S, P);

  // ---------------------------------------------------------------- la luge suit la neige
  const yaw = S.mode === 'titre' ? 0 : yawAt(S.s), turn = clamp(S.du / 12.5, -1, 1), e = 1.1, nose = S.flying ? Math.atan2(S.vy, max(8, S.speed)) * 0.7 : Math.atan2(surface(S.u, S.s + e) - surface(S.u, S.s - e), 2 * e), tilt = S.flying ? 0 : Math.atan2(surface(min(REACH, S.u) + 0.6, S.s) - surface(S.u - 0.6, S.s), 1.2);
  S.nose = mix(S.nose ?? nose, nose, min(1, dt * 11)); S.tilt = mix(S.tilt ?? 0, tilt, min(1, dt * 9)); const shake = S.hurt > 0 && !calm ? sin(S.hurt * 26) * 0.14 * S.hurt : 0;
  sled.position.copy(P); sled.rotation.set(S.nose, yaw - turn * 0.38 + shake + (S.mode === 'fin' ? smooth(0.9, 2.3, S.orbit) * (PI + 0.35) : 0), S.tilt - turn * 0.2, 'YXZ'); pose(time, turn, S.flying ? smooth(0.1, 0.4, S.air) : 0, S.mode === 'fin' ? 0.5 + 0.5 * sin(time * 6) : 0);
  for (const r of rivals) { if (S.mode === 'titre') { Object.assign(r, { s: [-1.5, -3, 1.2][r.i], u: [-2.6, 2.6, 3.9][r.i] }); r.y = surface(r.u, r.s); } at(r, r.g.position); r.g.visible = S.mode !== 'vol' || r.s > S.s - 3.2; const still = S.mode === 'titre' || (S.mode === 'fin' && r.speed < 2) || (S.mode === 'vol' && S.time - S.t0 < 0.25), lie = (r.lying = mix(r.lying ?? 0, still ? 0 : 1, min(1, dt * 6))); const n = r.flying ? r.vy * 0.03 : Math.atan2(surface(r.u, r.s + 1) - surface(r.u, r.s - 1), 2); r.g.rotation.set(n * lie, yawAt(r.s) + (r.turned = mix(r.turned ?? 0, still && S.mode === 'fin' ? PI : 0, min(1, dt * 4))), (r.du ?? 0) * -0.04, 'YXZ'); r.lie.rotation.set(lie * -PI * 0.46, PI * 1, 0, 'XYZ'); r.lie.position.y = lie * 0.62; MODELS[r.name][1](r.a.j, { t: time * 1.7 + r.i, walk: still ? 0 : time * 9, move: still ? 0 : 0.6 }); }
  MODELS.yeti[1]?.(yeti.j, { t: time * 2, walk: time * 5, move: abs(S.s - BALLS[0]) < 90 ? 1 : 0 });
  for (const o of balls) { const was = o.u ?? 0; o.u = 5.6 * sin(time * 1.15 * o.k + o.o); const x = midX(o.s) + o.u; o.node.position.set(x, ground(x, o.s) + o.r * 0.92, -o.s); o.node.children[0].rotation.z -= (o.u - was) / o.r; o.node.visible = !o.done && o.s > S.s - 25 && o.s < S.s + 230; }

  // ---------------------------------------------------------------- la caméra
  if (S.mode === 'titre') { const a = 0.55 + sin(S.orbit) * 0.5, d = portrait ? 8.6 : 7.4; cam.position.set(P.x + sin(a) * d, P.y + 2.1, P.z - cos(a) * d); cam.lookAt(P.x + (portrait ? 0 : cos(a) * 2.6), P.y + (portrait ? -0.9 : 0.9), P.z + (portrait ? 0 : sin(a) * 2.6)); }
  else { const fin = S.mode === 'fin', back = (portrait ? 8.4 : 7.2) + smooth(0, 0.5, S.boost) * 1.4, ry = fin ? yaw + smooth(0, 4, S.orbit) * 0.5 : yaw, d = fin ? mix(back, portrait ? 12 : 9.5, smooth(0, 4, S.orbit)) : back; const cx = fin ? P.x : midX(S.s) + S.u * 0.8; tmp.set(cx + sin(ry) * d, 0, P.z + cos(ry) * d); const floorY = ground(tmp.x, -tmp.z); tmp.y = max(P.y + (portrait ? 3.7 : 3.0) + (S.flying ? 0.6 : 0), floorY + 1.6); if (fin) tmp2.set(P.x, P.y + (portrait ? -0.7 : 0.4), P.z); else { const s = S.s + 15; tmp2.set(midX(s) + S.u * 0.55, mix(ground(midX(s), s), P.y, 0.25) + (portrait ? 0.6 : 1.5), -s); } const k = S.fresh ? 1 : min(1, dt * (fin ? 2.5 : 9)); S.fresh = false; eye.lerp(tmp, k); eye.z = fin ? eye.z : tmp.z; look.lerp(tmp2, k); cam.position.copy(eye); cam.fov += ((portrait ? 74 : 60) + (calm || fin ? 0 : smooth(0, 0.5, S.boost) * 11) - cam.fov) * min(1, dt * 4); cam.updateProjectionMatrix(); cam.lookAt(look); if (!fin && !calm) cam.rotateZ(-turn * 0.04); }

  const hour = (S.hour = hourAt(S.mode === 'titre' ? 150 : S.s, S.hour ?? {})), cave = smooth(TUNNEL[0] - 6, TUNNEL[0] + 16, S.s) * (1 - smooth(TUNNEL[1] - 14, TUNNEL[1] + 4, S.s)); world.frame(S.s, cam, hour); world.U.time.value = time;
  scene.fog.color.copy(hour.low).lerp(tone.set('#ffffff'), 0.12 * (1 - hour.stars)); hemi.color.copy(hour.sky); hemi.groundColor.copy(hour.soil); hemi.intensity = hour.fill * (1 - cave * 0.15); light.color.copy(hour.sun); light.intensity = hour.power * (1 - cave * 0.55);
  light.target.position.copy(P).add(tmp.set(0, 0, -9)); light.position.copy(light.target.position).add(tmp.set(-19, 24, -26)); // le soleil est devant, sur la gauche : la neige brille
  draw(dt);
}

/** Les manchots : chacun son allure. Ils attendent un peu un joueur loin derrière, et ne le sèment jamais pour de bon. */
function race(dt) { const S = state; for (const r of rivals) {
  const end = r.s > END + [16, 11, 21][r.i], gap = S.s - r.s, pace = [25, 23.8, 22.5][r.i] + sin(S.time * 0.5 + r.i * 2) * 1.6 + clamp(slopeAt(r.s) - 0.25, -0.2, 0.2) * 22, goal = end ? 0 : S.mode === 'fin' ? max(8, r.speed) : pace * (S.time - S.t0 < 1.2 ? 0.6 : 1) + clamp(gap * 0.04, -1.5, 1.9);
  r.speed += (goal - r.speed) * min(1, dt * (end ? 3 : 1.4)); let want = [-3, 3.2, 0][r.i] + 2.6 * sin(r.s / [23, 27, 19][r.i] + r.i); for (const o of bumps) if (!o.done && o.s > r.s && o.s < r.s + 16 && abs(o.u - r.u) < 2.2) want = o.u + (r.u > o.u ? 3 : -3); if (S.mode === 'fin') want = [-3.4, 3.4, -5.6][r.i];
  r.du += (clamp((want - r.u) * 2, -9, 9) - r.du) * min(1, dt * 4); if (abs(gap) < 1.7 && abs(r.u - S.u) < 1.2 && abs(r.y - S.y) < 1.2 && S.mode === 'vol') { const d = r.u > S.u ? 1 : -1; r.du = d * 8; S.du -= d * 5; if (S.time - (S.pushed ?? 0) > 0.8) { S.pushed = S.time; audio.play('fly_bump'); } } r.u = clamp(r.u + r.du * dt, -REACH, REACH); slide(r, dt); if (!r.flying && r.speed > 8 && abs(gap) < 70 && random() < dt * 16) puff(at(r, tmp), 1, { speed: 1.2, up: 2, life: 0.5, size: 0.45, vz: -r.speed * 0.4 }); } }

function gather(a, b) { const S = state, x = midX(b) + S.u;
  for (const o of flakes) { if (o.s < a - 3) continue; if (o.s > b + 3) break; if (!o.done && abs(o.s - b) < 1.5 && abs(o.u - S.u) < 1.75 && abs(flakeY(o) - S.y - 0.9) < 2) { o.done = true; combo = S.time - comboAt < 1.4 ? combo + 1 : 0; comboAt = S.time; chime(combo); count(GAIN.flake); puff(tmp.set(x, flakeY(o), -o.s), 4, { color: '#8ad0ff', speed: 3, up: 2, life: 0.4, size: 0.35, vz: -S.speed * 0.8 }); } }
  for (const o of boosts) if (!o.done && abs(o.s - b) < 3 && abs(o.u - S.u) < 2.1 && S.y - surface(S.u, b) < 0.5) { o.done = true; S.boost = 1.5; S.joy = 1; audio.play('fly_swoosh'); fanfare([740, 988, 1319], 0.14); bonus('Turbo !'); }
  const hit = (text, o) => { S.hurt = 1; S.boost = 0; S.du += (S.u >= o.u ? 1 : -1) * 7; count(GAIN.bump); audio.play('fly_bump'); bonus(text, true); };
  for (const o of bumps) if (!o.done && !S.hurt && abs(o.s - b) < 1.4 && abs(o.u - S.u) < 1.35 && S.y - ground(x, b) < (o.kind === 'rock' ? 1.15 : 1.5)) { at({ ...o, y: S.y + 0.8 }, tmp); puff(tmp, 46, { color: o.kind === 'ice' ? '#a8e6ff' : '#ffffff', speed: 7, up: 5, life: 0.9, size: 0.6, vz: -S.speed * 0.4 }); if (o.kind !== 'rock') { o.done = true; o.node.visible = false; } hit(o.kind === 'snowman' ? 'Pouf, le bonhomme ! −3' : 'Aïe ! −3', o); }
  for (const o of balls) if (!o.done && !S.hurt && hypot(o.s - b, o.u - S.u, o.node.position.y - S.y - 0.7) < o.r + 0.75) { o.done = true; puff(o.node.position, 70, { speed: 9, up: 5, life: 1, size: 0.75, vz: -S.speed * 0.4 }); hit('Splaf ! −3', o); }
}

function draw(dt) { const S = state; high.value = (gl.domElement.height * 0.5) / Math.tan((cam.fov * PI) / 360); fall.time.value = S.time; fall.eye.value.copy(cam.position);
  let n = 0; if (S.mode !== 'titre') for (const o of flakes) { if (o.done || o.s < S.s - 4) continue; if (o.s > S.s + 130 || n >= 90) break; coinP.setXYZ(n++, midX(o.s) + o.u, flakeY(o) + sin(S.time * 3 + o.s) * 0.08, -o.s); } coinG.setDrawRange(0, n); coinP.needsUpdate = true;
  for (const o of bumps) if (!o.done) o.node.visible = o.s > S.s - 12 && o.s < S.s + 200; for (const o of boosts) o.node.visible = o.s > S.s - 12 && o.s < S.s + 180; arrowMat.opacity = 0.82 + 0.18 * sin(S.time * 5); yeti.g.visible = abs(S.s - BALLS[0]) < 170;
  const shade = 1 - (S.hour?.stars ?? 0) * 0.3; n = 0; for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; o.t += dt; if (o.t > o.life) { live.splice(i, 1); continue; } o.vy -= dt * 9; o.vx *= 1 - dt * 1.5; o.vz *= 1 - dt * 1.5; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const k = 1 - o.t / o.life; puffP.setXYZ(n, o.x, o.y, o.z); puffC.setXYZW(n, o.c.r * shade, o.c.g * shade, o.c.b * shade, min(1, k * 1.6)); puffS.setX(n++, o.size * (0.5 + 0.5 * k)); } puffG.setDrawRange(0, n); puffP.needsUpdate = puffC.needsUpdate = puffS.needsUpdate = true;
}

function finish() { const S = state, rank = S.rank, won = GAIN.rank[rank]; if (won) count(won); const n = starsFor(S.lights); S.mode = 'fin'; S.orbit = 0; box.dataset.etat = 'fin'; fanfare([587, 740, 880, 1175, 1480, 1760], 0.28); const first = sex === 'f' ? 'Première' : 'Premier';
  $('#fin h2').textContent = [`${first} au village !`, 'Deuxième, bravo !', 'Troisième, bien joué !', 'Quelle descente !'][rank]; const record = S.lights > best; best = max(best, S.lights);
  $('#fin .etoiles').innerHTML = range(3).map((i) => `<i class="${i < n ? 'oui' : ''}" style="animation-delay:${0.4 + i * 0.35}s"></i>`).join(''); $('#fin .bilan').textContent = nice(`${S.lights} flocon${S.lights > 1 ? 's' : ''}${won ? `, dont ${won} pour ta place` : ''}\n${rank ? 'Pingo et ses cousins veulent une revanche !' : 'Pingo mangera ses tartines sans confiture.'}${record ? '\nNouveau record !' : ''}`); onFinish?.({ lights: S.lights, stars: n, rank: rank + 1 });
  setTimeout(() => S.mode === 'fin' && !off.signal.aborted && ($('#fin').classList.add('on'), $('#encore').focus({ preventScroll: true, focusVisible: !mobile })), 2400); }

// ------------------------------------------------------------------ commandes
const KEYS = { ArrowLeft: -1, ArrowRight: 1, KeyA: -1, KeyQ: -1, KeyD: 1 }, held = new Set(), keys = () => { key.x = 0; for (const k of held) key.x += KEYS[k]; };
on(window, 'keydown', (e) => { e.stopImmediatePropagation(); if (KEYS[e.code]) { held.add(e.code); keys(); e.preventDefault(); } if ((e.code === 'Space' || e.code === 'ArrowUp') && state.mode === 'vol' && !paused) { e.preventDefault(); if (!e.repeat) jump(); } if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) state.mode === 'vol' ? pause() : leave(); }, true);
on(window, 'keyup', (e) => { held.delete(e.code); keys(); }, true); on(window, 'blur', () => (held.clear(), keys()));
{ const pad = $('#manette'), knob = $('#manette b'); let id = null, cx = 0, cy = 0; const move = (e) => { const r = pad.offsetWidth * 0.36; stick.x = clamp((e.clientX - cx) / r, -1, 1); knob.style.transform = `translate(${stick.x * r}px,0)`; };
  on($('#toucher'), 'pointerdown', (e) => { if (state.mode !== 'vol' || id != null) return; id = e.pointerId; e.target.setPointerCapture(id); const w = pad.offsetWidth / 2; cx = clamp(e.clientX, w + 4, innerWidth - w - 4); cy = clamp(e.clientY, w + 4, innerHeight - w - 4); pad.style.left = `${cx - w}px`; pad.style.top = `${cy - w}px`; pad.style.bottom = 'auto'; pad.classList.add('on'); move(e); });
  on($('#toucher'), 'pointermove', (e) => e.pointerId === id && move(e)); const up = (e) => { if (e.pointerId !== id) return; id = null; stick.x = 0; knob.style.transform = ''; pad.classList.remove('on'); pad.style.left = pad.style.top = pad.style.bottom = ''; }; for (const n of ['pointerup', 'pointercancel']) on($('#toucher'), n, up); }
on($('#sauter'), 'pointerdown', (e) => { e.preventDefault(); jump(); });
const pause = (yes = !paused) => { if (state.mode !== 'vol') return; paused = yes; box.classList.toggle('pause', yes); held.clear(); keys(); if (yes) $('#reprendre').focus({ preventScroll: true, focusVisible: !mobile }); }; $('#pause').onclick = () => pause(true); $('#reprendre').onclick = () => pause(false); on(document, 'visibilitychange', () => document.hidden && pause(true));
const start = () => { reset(); box.dataset.etat = 'vol'; $('#fin').classList.remove('on'); root.activeElement?.blur(); };
$('#partir').onclick = start; $('#encore').onclick = start; for (const b of root.querySelectorAll('.finir')) b.onclick = () => leave();

// ------------------------------------------------------------------ départ
let last = 0, slow = 0, seen = 0, built = 0; const work = buildMountain({ mobile });
const loop = (now) => { if (off.signal.aborted) return; requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now;
  if (!world) { const t = performance.now(); while (performance.now() - t < (api.hurry ? 200 : 26)) { const r = work.next(); built++; $('#avance i').style.width = `${min(100, built / 1.67)}%`; if (r.done) { world = r.value; scene.add(world.root); $('#partir').disabled = false; box.classList.add('pret'); $('#partir').focus({ preventScroll: true, focusVisible: !mobile }); break; } } return; }
  if (paused) return; const dt = clamp(raw, 0.001, 0.05); if (api.rush) for (let i = 0; i < api.rush; i++) step(1 / 40); else for (let i = 0, n = dt > 0.025 ? 2 : 1; i < n; i++) step(dt / n); gl.render(scene, cam);
  if (!api.rush && !document.hidden && raw < 0.4) { seen++; slow = mix(slow || raw, raw, 0.04); if (seen > 90 && slow > 1 / 38 && ratio > 0.85) { ratio = max(0.85, ratio * 0.82); if (ratio < 1.2) light.castShadow = !(slow > 1 / 26); resize(); seen = 0; slow = 0; } } };
audio.music.play('givre'); requestAnimationFrame(loop);
Object.assign(api, { state, start, step, jump, rivals, ready: () => !!world, lists: { flakes, bumps, balls, boosts }, render: () => gl.render(scene, cam), info: gl.info });
return api;
}
