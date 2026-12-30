// SUR LE DOS DE PERLINE : ce que la balade ajoute au niveau du dauphin. Le héros est assis sur elle, un trident à la main ;
// le trident vise tout seul ce qui est devant, casse le corail, repousse les méduses et éclaire la grotte. Trois clés, un coffre.
// La nage, le décor, les calculs et le grand saut sont ceux de dauphin.js, qui appelle ce fichier.
import * as THREE from '../vue3d/three.js';
import { glowDots } from '../vue3d/etincelles.js';
import { ROOMS, ceilAt, floorAt, mix, range, smooth } from './lac.js';

const { sin, cos, PI, max, min, hypot, atan2 } = Math, wrap = (a) => atan2(sin(a), cos(a));
/** Le corail à casser : trois dans le lagon, un dans la grotte, avec la troisième clé dedans. */
const REEFS = [{ x: 0, y: -4.5, z: 15 }, { x: -12, y: -5.5, z: -6 }, { x: 8, y: -6, z: -31 }, { x: 17, z: -249, last: true }];
/** Les méduses qui gardent le coquillage de la deuxième clé (le troisième de dauphin.js). */
export const GUARDS = [[-10.5, -134, 0.4], [-1.5, -134.5, 2.2], [-6, -145, 3.8]], GUARDED = 2;
export const RIDE = { back: '#d86aa0', side: '#f6b0cc', star: true, scale: 1.3 };
const RANGE = 34, CONE = 0.62, SEAT = [0, 0.2, 0.05];

/** @param {object} k ce que dauphin.js prête : état, sons, effets, dauphins */
export function tridentRide(k) {
  const { friend, S, P, fx, lake, clams, jelly, audio, burst, fizz, count, bonus, goal, say, fanfare, stage, later, press, teach, hushTeach, ping, U } = k;
  const { make, mats, dye } = lake, V = new THREE.Vector3(), F = new THREE.Vector3(), W = new THREE.Vector3(), mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };

  // ---------------------------------------------------------------- le trident, dans la main droite
  const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25, emissive: '#ffb52e', emissiveIntensity: 0.16 });
  const fork = make((p) => { p.cyl('#e0a83a', 0, 0.1, 0, 0.032, 0.036, 1.9).ball('#e0a83a', 0, -0.88, 0, 0.06).tube('#ffd35a', [[-0.27, 1.62, 0], [-0.26, 1.24, 0], [-0.1, 1.08, 0], [0, 1.04, 0], [0.1, 1.08, 0], [0.26, 1.24, 0], [0.27, 1.62, 0]], 0.036, 0.036).cyl('#ffd35a', 0, 1.4, 0, 0.034, 0.036, 0.72); for (const [x, y] of [[-0.27, 1.6], [0, 1.74], [0.27, 1.6]]) p.cyl('#fff0b0', x, y + 0.1, 0, 0.002, 0.075, 0.24).ball('#ffd35a', x, y - 0.03, 0, 0.055); p.ball('#e0a83a', 0, 1.0, 0, 0.075); }).solid;
  const trident = new THREE.Group(), gem = new THREE.Points(new THREE.BufferGeometry(), Object.assign(glowDots(0.9), {})); gem.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.25, 0], 3)); gem.geometry.setAttribute('color', new THREE.Float32BufferAttribute([0.35, 0.95, 1], 3)); gem.renderOrder = 6; trident.add(mesh(fork, gold), gem);
  // ---------------------------------------------------------------- le héros : assis à cheval, une bulle d'air autour de la tête
  let hero = null; const air = new THREE.Mesh(new THREE.SphereGeometry(0.46, 26, 18), k.bubbleMat); air.renderOrder = 8;
  const wear = (body) => { hero = body; hero.j.back.visible = hero.j.swing.visible = false; hero.j.armR.add(trident); trident.position.set(0.17, -0.2, 0.17); hero.group.add(air); air.position.set(0, 0.98, 0.02); };
  /** En selle : le héros suit le dos de Perline. */
  const mount = (me) => { me.root.add(hero.group); hero.group.visible = true; hero.group.scale.setScalar(1.3); hero.group.position.set(...SEAT); hero.group.rotation.set(0, PI, 0, 'YXZ'); };
  const sit = (t, sitting = 1) => { const j = hero.j, a = smooth(0, 0.55, S.thrust ?? 0), lean = S.air ? 0.1 : -S.pitch * 0.35; j.legL.rotation.set(-0.75 * sitting, 0, -0.95 * sitting); j.legR.rotation.set(-0.75 * sitting, 0, 0.95 * sitting); hero.group.rotation.x = -(0.1 * sitting + lean * 0.3); j.head.rotation.set(lean * 0.5, S.turn * -0.4, 0);
    j.armL.rotation.set(S.air ? -2.5 : -0.75 + sin(t * 2) * 0.05, 0, S.air ? 0.35 : 0.1); j.armR.rotation.set(mix(-0.35 + sin(t * 1.7) * 0.05, -1.45, a), 0, mix(S.air ? -0.5 : -0.12, 0.55, a)); trident.rotation.set(mix(0.5, 2.85, a), 0, 0); trident.position.set(0.17 + a * 0.12, -0.2, 0.17 + a * 0.3); // tendu sur le côté : on voit les pointes de derrière
    if (j.cape) j.cape.rotation.x = 0.55 + sin(t * 4) * 0.12; air.visible = S.y < -0.9; };

  // ---------------------------------------------------------------- corail, clés, coffre, mire, éclair
  const reefGeo = dye(make((p) => { for (const i of range(11)) { const a = i * 2.4, b = Math.acos(1 - (2 * (i + 0.5)) / 11), d = [sin(b) * cos(a), cos(b), sin(b) * sin(a)], q = (r, w = 0) => [d[0] * r + sin(i) * w, d[1] * r + w, d[2] * r + cos(i) * w]; p.tube('#ffffff', [q(0.1), q(0.75), q(1.35, 0.18)], 0.3, 0.13).tube('#ffffff', [q(0.8), q(1.2, -0.3)], 0.16, 0.08).ball('#ffffff', ...q(1.38, 0.18), 0.17); } }).solid, (o, x, y, z) => o.set('#e8344e').lerp(new THREE.Color('#ffb08a'), smooth(0.7, 1.55, hypot(x, y, z))));
  const keyGeo = make((p) => p.ring('#ffd35a', 0, 0.62, 0, 0.3, 0.085, [0, 0, 0]).cyl('#ffd35a', 0, -0.1, 0, 0.075, 0.085, 1.0).box('#ffd35a', 0.17, -0.5, 0, 0.3, 0.11, 0.11).box('#ffd35a', 0.14, -0.28, 0, 0.22, 0.11, 0.11).ball('#8af0ff', 0, 0.62, 0, 0.13)).solid;
  const halo = (size, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const p = new THREE.Points(g, glowDots(size)); p.renderOrder = 5; return p; };
  const reefs = REEFS.map((o) => { const g = new THREE.Group(), y = o.y ?? floorAt(o.x, o.z) + 3.4; g.add(mesh(reefGeo, mats.hard), halo(7, [0.6, 0.16, 0.2])); if (o.last) { const c = mesh(keyGeo, gold); c.scale.setScalar(0.8); g.children[0].material = mats.shine; g.add(c); } g.position.set(o.x, y, o.z); g.rotation.set(0.2, o.x, 0); fx.add(g); return { kind: 'reef', o, g, p: g.position, size: 1.9 }; });
  const key = new THREE.Group(); key.add(mesh(keyGeo, gold), halo(5, [0.8, 0.6, 0.25])); key.visible = false; fx.add(key);
  const chest = new THREE.Group(), lid = new THREE.Group(), box = (p) => { p.box('#8a4a6a', 0, 0.5, 0, 2.3, 1.0, 1.5, undefined, 0.08); for (const x of [-0.95, 0, 0.95]) p.box('#ffd35a', x, 0.5, 0, 0.2, 1.06, 1.58, undefined, 0.05); for (const y of [0.06, 0.96]) p.box('#ffd35a', 0, y, 0, 2.4, 0.13, 1.6, undefined, 0.05); };
  chest.add(mesh(make(box).solid, gold), lid); lid.position.set(0, 1.04, -0.75); lid.add(mesh(make((p) => { p.box('#a05a80', 0, 0.22, 0.75, 2.3, 0.42, 1.5, undefined, 0.2); for (const x of [-0.95, 0, 0.95]) p.box('#ffd35a', x, 0.23, 0.75, 0.2, 0.48, 1.58, undefined, 0.12); p.box('#ffd35a', 0, 0.06, 1.53, 0.5, 0.5, 0.12, undefined, 0.1); for (const x of [-0.13, 0, 0.13]) p.ball('#2a1c40', x, 0.02, 1.6, 0.045, 0.07, 0.03); }).solid, gold));
  const loot = mesh(make((p) => { for (const i of range(26)) p.ball(i % 6 === 0 ? ['#8af0ff', '#ff8ac8', '#b8ffa0'][i % 3] : '#ffd35a', (Math.random() - 0.5) * 1.8, 0.95 + Math.random() * 0.28, (Math.random() - 0.5) * 1.0, 0.17, 0.1, 0.17); }).solid, gold), shine = halo(9, [0.95, 0.75, 0.3]); shine.position.y = 1.5; shine.visible = false; chest.add(loot, shine); chest.scale.setScalar(1.6); const CHEST = { x: 0, z: ROOMS[3].z + 15 }; chest.position.set(CHEST.x, floorAt(CHEST.x, CHEST.z) - 0.1, CHEST.z); fx.add(chest);
  const ringGeo = new THREE.TorusGeometry(0.94, 0.055, 6, 44), aimMat = new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }), aim = new THREE.Group(); aim.add(new THREE.Mesh(ringGeo, aimMat)); for (const i of range(4)) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.36), aimMat); m.position.set(sin(i * PI / 2) * 1.02, cos(i * PI / 2) * 1.02, 0); m.rotation.z = -i * PI / 2; aim.add(m); } aim.traverse((m) => (m.renderOrder = 12)); aim.visible = false; fx.add(aim);
  const bolt = halo(3.2, [0.4, 0.95, 1]); bolt.visible = false; fx.add(bolt); let shot = null;

  // ---------------------------------------------------------------- viser, lancer, toucher
  const JEL = jelly.map((j, i) => ({ kind: 'jelly', j, p: j.g.position, size: 1.5, guard: i >= jelly.length - GUARDS.length })), SHELL = clams.map((c, i) => ({ kind: 'clam', c, i, p: c.g.position, size: 1.6 }));
  const guards = () => JEL.filter((o) => o.guard && !o.gone);
  const list = () => [...reefs.filter((r) => !r.broken && (S.stage === 1 ? !r.o.last : S.stage === 5 && r.o.last)), ...JEL.filter((o) => !o.gone), ...(S.stage === 3 ? SHELL.filter((o) => o.i !== GUARDED && !o.c.awake) : []), ...(S.quiz ? k.numbers().filter((n) => !n.pop).map((n) => ({ kind: 'number', n, p: n.g.position, size: 2 })) : [])];
  const clear = (p) => { for (let i = 1; i < 6; i++) { V.copy(P).lerp(p, i / 6); V.y += 0.6 * (1 - i / 6); if (floorAt(V.x, V.z) > V.y || (V.y < 0 && ceilAt(V.x, V.z) < V.y)) return false; } return true; };
  const same = (a, b) => a && b && (a === b || (a.kind === 'number' && a.n === b.n));
  /** Ce que le trident vise : le plus en face, et pas derrière un rocher. */
  const look = () => { let best = null, note = 9; for (const o of list()) { const dx = o.p.x - S.x, dy = o.p.y - S.y, dz = o.p.z - S.z, d = hypot(dx, dy, dz); if (d > RANGE || d < 1) continue; const a = hypot(wrap(atan2(-dx, -dz) - S.yaw), (atan2(dy, hypot(dx, dz)) - S.pitch) * 0.45); if (a > CONE + max(0, 6 - d) * 0.12) continue; const n = a + d * 0.011 + (o.kind === 'clam' ? 0.12 : 0) - (same(o, S.aim) ? 0.1 : 0) - (o.kind === 'number' ? 0.15 : 0); if (n < note && clear(o.p)) (best = o), (note = n); } return best; };
  /** Où est une pointe du trident, dans le monde (0 : celle du milieu). */
  const tip = (side = 0) => trident.localToWorld(V.set(side * 0.27, side ? 1.75 : 1.92, 0));
  const fire = () => { const t = S.time; if (S.mode !== 'jeu' || S.final) return; if (shot || t - S.shotAt < 0.32) { S.again = t; return; } S.again = 0; S.shotAt = t; S.thrust = 1; const c = cos(S.pitch); shot = { to: S.aim, t: 0, wait: 2, d: [-sin(S.yaw) * c, sin(S.pitch), -cos(S.yaw) * c] }; audio.play('fly_spark'); audio.play({ type: 'harp', vol: 0.2, notes: [[988, 0.04], [1480, 0.05], [1976, 0.08]] });
    if (S.stage >= 5 && S.stage <= 7 && S.y < 0 && t - S.echoAt > 0.9) { S.echoAt = t; U.echo.value.set(S.x, S.y, S.z, 0.5); U.trail.value = 1; ping(); } };
  const release = (at, next) => { key.visible = true; key.position.copy(at); S.key = { t: 0, from: at.clone(), next }; audio.play('lac_magic'); };
  const hit = (o) => {
    if (o.kind === 'reef') { o.broken = true; burst(o.p, 46, '#ff7a7a', 9, 0.9); burst(o.p, 20, '#ffe0b0', 6); fizz(o.p, 20, 1.3); audio.play('lac_gate'); hushTeach(); if (o.o.last) { count(5); bonus('Crac ! +5'); release(o.p, 6); return; } count(5); bonus('Crac ! +5'); const n = reefs.filter((r) => r.broken).length; goal(`Casse le corail rouge : ${n} sur 3`); if (n === 1) say('perline', 'Bravo ! Encore deux. Avance, et vise.', 3200); if (n === 3) release(o.p, 2); }
    else if (o.kind === 'jelly') { o.gone = 0.01; if (!o.paid) { o.paid = true; count(2); bonus('Pouf ! +2'); } burst(o.p, 24, '#d8b0ff', 6); fizz(o.p, 10, 0.9); fanfare([1175, 1568], 0.18); if (o.guard && S.stage === 3) { const n = 3 - guards().length; goal(`Repousse les méduses : ${n} sur 3`); if (!guards().length) { const c = clams[GUARDED]; c.awake = true; c.o.got = true; later(() => S.mode === 'jeu' && S.stage === 3 && !S.key && release(V.copy(c.g.position).add(W.set(0, 1.8, 0)), 4), 900); } } }
    else if (o.kind === 'clam') { o.c.awake = true; burst(o.p, 24, '#fff0c0', 6); fanfare([1175, 1568, 1976], 0.2); }
    else if (o.kind === 'number') k.answer(o.n);
  };

  const STAGES = {
    1: () => { goal('Casse le corail rouge : 0 sur 3'); teach(`Tiens-toi bien ! Du corail rouge bloque la première clé. Avance vers lui, puis ${press} !`); },
    2: () => { goal(`Suis ${friend} dans les algues`); say('perline', `La première clé ! La deuxième est dans la forêt d’algues. ${friend} nous montre le chemin.`, 6000); },
    3: () => { goal('Repousse les méduses : 0 sur 3'); say('plouf', 'La clé est dans ce coquillage, là-bas ! Ton trident repousse les méduses, sans leur faire mal.', 6500); },
    4: () => { goal('Ouvre la grille de corail'); say('perline', 'Deux clés ! Et voici une grille. Vise la bulle qui porte la bonne réponse.', 6000); k.setQuiz(0); },
    5: () => { goal('Trouve la clé dans la grotte'); say('perline', `Il fait noir ? Lance ton trident : il éclaire tout ! Cherche le corail qui brille.`, 7000); },
    6: () => { goal('Sors de la grotte'); fanfare([784, 988, 1175, 1568, 1760], 0.26); say('perline', 'Les trois clés ! Encore une grille, et nous serons au palais.', 5200); k.setQuiz(1); },
    7: () => { goal('Va vers la lumière'); say('plouf', 'C’est ouvert ! Je vois le palais, là-bas !', 4600); },
    8: () => { goal('Ouvre le coffre du palais'); say('perline', 'Voici le palais englouti des elfes. Approche du coffre : tes clés vont l’ouvrir.', 6500); },
  };
  const events = (dt) => { const st = S.stage, t = S.time;
    S.aim = look(); S.thrust = max(0, (S.thrust ?? 0) - dt * 2.4);
    if (st === 1 && !S.tuto && S.t - S.hint > 13) { S.hint = S.t; say('perline', `Regarde ${friend} : il attend près du corail rouge.`, 3800); }
    if (st === 2 && S.z < -84) stage(3);
    if (st === 3 && !S.key && S.t - S.hint > 15) { S.hint = S.t; say('plouf', 'Les méduses qui gardent la clé sont au bout des algues, à gauche !', 3800); }
    if (st === 5 && !S.key && S.t - S.hint > 12) { S.hint = S.t; if (t - S.echoAt > 6) say('perline', 'Lance ton trident, il éclaire la grotte ! La clé est au fond, à droite.', 4200); }
    for (const c of clams) if (st === 3 && c.awake && !c.o.got && hypot(c.o.x - S.x, c.o.y + 2.2 - S.y, c.o.z - S.z) < 3.4) { c.o.got = true; count(5); burst(V.set(c.o.x, c.o.y + 2.2, c.o.z), 50, '#fff0c0', 9); fanfare([988, 1319, 1568, 1976]); bonus('Une perle ! +5'); }
    if (st === 8 && !S.opening && hypot(CHEST.x - S.x, CHEST.z - S.z) < 6.5) { S.opening = 0.01; audio.play('lac_magic'); }
    if (S.opening && !S.opened) { S.opening += dt; if (S.opening > 1.1) { S.opened = true; count(20); bonus('Le trésor ! +20'); V.copy(chest.position); V.y += 2.4; burst(V, 110, '#ffd35a', 12, 1.4, 1.5); burst(V, 40, '#8af0ff', 9, 1.2); fanfare([587, 740, 880, 1175, 1480, 1760], 0.28); goal('Entre dans la colonne de bulles'); say('perline', 'Le trésor des elfes est à toi ! Viens, les bulles vont nous porter jusqu’à la lune !', 6500); } }
  };
  const step = (dt) => { const t = S.time;
    if (S.key) { const q = S.key; q.t += dt; key.rotation.y = t * 3; if (q.t < 0.9) key.position.y = q.from.y + smooth(0, 0.9, q.t) * 1.6; else { const f = min(1, (q.t - 0.9) * 1.7); V.set(S.x, S.y + 1.6, S.z); key.position.lerp(V, f * f); if (Math.random() < 0.6) burst(key.position, 1, '#ffe08a', 1, 0.5); if (f >= 1) { key.visible = false; S.key = null; S.keys++; count(10); bonus(`Une clé ! ${S.keys} sur 3`); fanfare([988, 1319, 1568, 1976]); burst(V, 40, '#ffd35a', 8); if (S.mode === 'jeu') stage(q.next); } } }
    // le bras se tend d'abord ; puis l'éclair part des trois pointes
    if (shot?.wait) { if (!--shot.wait) { trident.updateWorldMatrix(true, false); for (const q of [-1, 1, 0]) burst(tip(q), 7, '#bff8ff', 2.6, 0.35, 1, 0); bolt.position.copy(V); bolt.visible = true; } }
    else if (shot) { const o = shot, from = F.copy(bolt.position); o.t += dt; if (o.to && !o.to.broken && !o.to.gone && !(o.to.n?.pop)) { V.copy(o.to.p).sub(bolt.position); const d = V.length(), go = 52 * dt; if (d < go + 1.1) { shot = null; bolt.visible = false; hit(o.to); } else bolt.position.addScaledVector(V, go / d); } else { bolt.position.x += o.d[0] * 44 * dt; bolt.position.y = min(bolt.position.y + o.d[1] * 44 * dt, S.air ? 9 : -0.3); bolt.position.z += o.d[2] * 44 * dt; const p = bolt.position; if (o.t > 0.75 || floorAt(p.x, p.z) > p.y || (p.y < 0 && ceilAt(p.x, p.z) < p.y)) { burst(p, 16, '#8af0ff', 5, 0.5); shot = null; bolt.visible = false; } } if (shot) { W.copy(bolt.position).sub(from); for (const i of range(6)) burst(V.copy(from).addScaledVector(W, i / 6), 1, '#8af0ff', 0.5, 0.32, 1.3, 0); } if (shot && o.t > 1.6) (shot = null), (bolt.visible = false); }
    if (S.again && !shot) { if (t - S.again > 0.8) S.again = 0; else fire(); } // un appui pendant l'éclair n'est pas perdu
    for (const o of JEL) if (o.gone) { o.gone += dt; const u = o.gone; o.j.lift = smooth(0, 1.6, u) * 9; o.j.m.visible = o.j.g.children[1].visible = u < 1.7; if (!o.guard && u > 9) { o.gone = 0; o.j.lift = 0; o.j.m.visible = o.j.g.children[1].visible = true; } }
    for (const r of reefs) { r.g.visible = !r.broken && S.mode !== 'titre' && (r.o.last ? S.stage >= 5 : true); r.g.rotation.y += dt * 0.35; r.g.children[1].scale.setScalar(1); if (r.g.children[2]) r.g.children[2].rotation.y = t; }
    lid.rotation.x = -smooth(0.2, 1.3, S.opening ?? 0) * 1.75; loot.visible = shine.visible = (S.opening ?? 0) > 0.3; chest.visible = S.mode !== 'titre';
    const a = S.mode === 'jeu' && !S.final && !S.air ? S.aim : null; aim.visible = !!a; if (a) { aim.position.copy(a.p); aim.quaternion.copy(k.cam.quaternion); const s = a.size * (1.12 + sin(t * 6) * 0.05); aim.scale.setScalar(s); aimMat.color.set(a.kind === 'number' ? '#ffffff' : '#fff0a0'); }
  };
  const reset = () => { for (const r of reefs) r.broken = false; for (const o of JEL) { o.gone = 0; o.paid = false; o.j.lift = 0; o.j.m.visible = o.j.g.children[1].visible = true; } Object.assign(S, { key: null, keys: 0, opening: 0, opened: false, aim: null, thrust: 0, shotAt: -9, again: 0 }); key.visible = bolt.visible = false; shot = null; };
  /** Pour le pilote des essais. */
  const target = () => { const st = S.stage, at = (p, y = 0) => ({ x: p.x, y: p.y + y, z: p.z }), near = (l) => l.sort((a, b) => a.p.distanceTo(P) - b.p.distanceTo(P))[0]; if (st === 1) { const r = near(reefs.filter((q) => !q.broken && !q.o.last)); return r && at(r.p); } if (st === 3) { const g = near(guards()); return g ? at(g.p) : null; } if (st === 5) return at(reefs[3].p); if (st === 8 && !S.opened) return { x: CHEST.x, y: chest.position.y + 4, z: CHEST.z }; };
  return { wear, mount, sit, fire, events, step, reset, target, STAGES, SEAT };
}
