// Suite des modèles : la forêt, Bourg-Lanterne, le labyrinthe, le désert, les Marées et le Volcan Noir.
// Même écriture que models.js : [construction, animation, options]. Les habitants sont tous dans models.js.
import { RoundedBoxGeometry, TorusGeometry } from './three.js';
import { tint } from './kit.js';
import { MODELS, TWO, batLike, beast, beastAnim, canine, crown, ears, flap, humanAnim, limbs, orbit, spin, squash, still, stomp, wings } from './models.js';

const { sin, cos, PI, abs, max } = Math;

function slither(k, { col, belly, stripe, n = 8, y = 0.1, r = 0.115, gap = 0.125, eye = '#ffde3a', fin }) {
  for (let i = 0; i < n; i++) {
    const q = i / (n - 1); const rr = r * (1 - q * q * 0.6); const z = 0.25 - i * gap;
    const p = k.part(`s${i}`, 0, y, z).ball(i % 2 && stripe ? stripe : col, 0, y, z, rr, rr, gap * 0.95).ball(belly, 0, y - rr * 0.25, z, rr * 0.8, rr * 0.8, gap * 0.9);
    if (fin) p.ball(fin, 0, y + rr, z, 0.015, 0.05, 0.075);
  }
  const hy = y + (fin ? 0.02 : 0.22);
  const h = k.part('head', 0, hy, 0.3);
  if (!fin) h.tube(col, [[0, y, 0.22], [0, y + 0.13, 0.34], [0, hy, 0.38]], 0.1, 0.09);
  h.ball(col, 0, hy + 0.03, 0.42, 0.135, 0.11, 0.17).ball(belly, 0, hy - 0.01, 0.46, 0.105, 0.07, 0.14).eyes(hy + 0.08, 0.5, 0.075, 0.042, { white: eye });
  if (!fin) h.box('#ff4a5a', 0, hy + 0.005, 0.64, 0.025, 0.012, 0.13);
}
const slitherAnim = (j, s) => { for (let i = 0; j[`s${i}`]; i++) j[`s${i}`].position.x = sin(s.t * 5 - i * 0.6) * 0.011 * (i + 2); j.head.rotation.y = sin(s.t * 5 + 1) * 0.12; };
const owl = (k) => {
  const b = k.part('body', 0, 0.1, 0);
  b.ball('#8a5a2a', 0, 0.46, 0, 0.34, 0.4, 0.3).ball('#e0bc80', 0, 0.38, 0.12, 0.22, 0.26, 0.21).ball('#8a5a2a', 0, 0.86, 0, 0.33, 0.26, 0.28);
  for (const [x, y] of [[-0.1, 0.42], [0.1, 0.42], [0, 0.34], [-0.11, 0.26], [0.11, 0.26]]) b.ball('#a87a40', x, y, 0.33 - abs(x) * 0.25, 0.03, 0.022, 0.02);
  ears(b, '#6a4220', 0.22, 1.1, 0, 0.08, 0.22);
  for (const s of TWO) b.ball('#f4dca8', s * 0.135, 0.88, 0.2, 0.15, 0.15, 0.09);
  b.eyes(0.89, 0.275, 0.135, 0.095, { white: '#ffe066', look: 0.6 }).cyl('#f08a1a', 0, 0.8, 0.32, 0.045, 0.004, 0.12, [-0.5, 0, 0]);
  for (const s of TWO) { const n = s < 0 ? 'L' : 'R'; k.part(`arm${n}`, s * 0.31, 0.66, 0).ball('#6a4220', s * 0.35, 0.45, -0.02, 0.07, 0.27, 0.17, [0, 0, s * 0.12]); k.part(`leg${n}`, s * 0.13, 0.1, 0).ball('#f08a1a', s * 0.13, 0.04, 0.13, 0.08, 0.04, 0.11); }
};
const cloak = (b, col, dark, h, r, z = 1) => { b.lathe(col, [[0.001, 0.04], [r, 0.03], [r * 1.02, 0.08], [r * 0.8, h * 0.45], [r * 0.52, h * 0.85], [0.001, h]], 0, 1, z); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2 + 0.35; b.tube(dark, [[sin(a) * r * 1.0, 0.06, cos(a) * r * z], [sin(a) * r * 0.79, h * 0.45, cos(a) * r * 0.79 * z], [sin(a) * r * 0.52, h * 0.84, cos(a) * r * 0.52 * z]], 0.035, 0.012); } };
function flame(k, r) { k.part('body', 0, 0.5, 0).ball('#ff5a1a', 0, 0.5, 0, r, r, r, undefined, true).cyl('#ff7a1a', 0, 0.5 + r * 1.15, 0, 0.004, r * 0.8, r * 1.5, undefined, true).ball('#ffd860', 0, 0.48, r * 0.5, r * 0.65, r * 0.65, r * 0.65, undefined, true); }
function tentacle(k, n, x, y, z, count, r, step, col, sucker) { for (let i = 0; i < count; i++) { const q = 1 - (i / count) * 0.72; const p = k.part(`${n}${i}`, x, y + i * step, z, i ? `${n}${i - 1}` : null); p.ball(col, x, y + i * step + step * 0.5, z, r * q, step * 0.85, r * q); for (const s of TWO) p.ball(sucker, x + s * r * q * 0.4, y + (i + 0.5) * step, z + r * q * 0.86, 0.045 * q, 0.045 * q, 0.025); } }

const crystal = (k, col) => k.part('body', 0, 0, 0).cyl('#6a6478', 0, 0.09, 0, 0.27, 0.34, 0.18).cyl(col, 0, 0.45, 0, 0.21, 0.09, 0.42).cyl(tint(col, 0.35), 0, 0.82, 0, 0.004, 0.21, 0.32);

Object.assign(MODELS, {
  bat: [(k) => batLike(k, { fur: '#3a2450', wing: '#5a3a7a', bone: '#2a1838', eye: '#ff4a4a', inner: '#7a4a8a' }), flap(15)],
  firebat: [(k) => batLike(k, { fur: '#5a1a10', wing: '#e8501a', bone: '#8a2410', eye: '#ffde3a', inner: '#ff8a1a', flame: true }), flap(14)],
  vulture: [(k) => {
    const b = k.part('body', 0, 0.85, 0);
    b.ball('#3e302e', 0, 0.85, -0.05, 0.19, 0.18, 0.28).ball('#f4ece0', 0, 0.96, 0.17, 0.15, 0.1, 0.12).ball('#f0a0a0', 0, 1.09, 0.25, 0.12, 0.13, 0.12).cyl('#f4c030', 0, 1.04, 0.41, 0.005, 0.05, 0.17, [PI / 2 + 0.4, 0, 0]);
    b.eyes(1.12, 0.355, 0.05, 0.026, { white: null }).ball('#2a201e', 0, 0.84, -0.38, 0.13, 0.03, 0.16);
    for (const s of TWO) b.tube('#f4c030', [[s * 0.07, 0.72, 0], [s * 0.07, 0.6, 0.03]], 0.02);
    wings(k, '#4a3a38', '#2a201e', { y: 0.9, w: 0.62, d: 0.3, feather: true });
  }, flap(6, 0.5)],
  wasp: [(k) => {
    const b = k.part('body', 0, 0.8, 0);
    b.ball('#2a2626', 0, 0.86, 0.3, 0.16, 0.15, 0.14).ball('#e8b820', 0, 0.84, 0.1, 0.15, 0.15, 0.14);
    for (let i = 0; i < 5; i++) b.ball(i % 2 ? '#f4c428' : '#2a2626', 0, 0.79 - i * 0.025, -0.05 - i * 0.075, 0.19 - i * i * 0.007, 0.19 - i * i * 0.007, 0.07);
    b.cyl('#1a1a1a', 0, 0.66, -0.47, 0.03, 0.002, 0.16, [1.2, 0, 0]);
    for (const s of TWO) { b.ball('#ff4a4a', s * 0.1, 0.9, 0.37, 0.075, 0.085, 0.07).ball('#ffffff', s * 0.09, 0.93, 0.435, 0.02, 0.02, 0.02, undefined, true).tube('#2a2626', [[s * 0.05, 0.98, 0.34], [s * 0.1, 1.1, 0.42], [s * 0.13, 1.1, 0.5]], 0.012); const p = k.part(s < 0 ? 'wL' : 'wR', s * 0.08, 0.97, 0.05); p.ball('#d8f0ff', s * 0.3, 1.02, 0.02, 0.23, 0.015, 0.1, [0, s * 0.3, 0]).ball('#c0e4f8', s * 0.24, 0.99, -0.14, 0.17, 0.012, 0.075, [0, -s * 0.3, 0]); }
  }, flap(40, 0.4)],
  lavawolf: [(k) => { canine(k, { fur: '#3e2c2a', belly: '#e8541a', leg: '#2a1e1e', muzzle: '#4a3432', ear: '#2a1e1e', inner: '#ff7a1a', eye: '#ffc83a', tail: '#ff9a2a', lava: true }); const b = k.parts[0]; for (const [x, z, a] of [[0.13, 0.12, 0.5], [-0.12, -0.02, -0.4], [0.1, -0.16, -0.5], [-0.09, 0.2, 0.6]]) b.box('#ff7a1a', x, 0.565 - abs(x) * 0.3, z, 0.05, 0.05, 0.17, [0, a, 0], 0.4, true); }, beastAnim],
  rat: [(k) => {
    const { h } = beast(k, { fur: '#8a8684', belly: '#b8b2ae', leg: '#e0a0a0', y: 0.23, r: 0.17, len: 0.27, lr: 0.03, head: [0, 0.31, 0.3], hr: 0.14 });
    h.cyl('#9a9694', 0, 0.28, 0.45, 0.025, 0.1, 0.2, [PI / 2, 0, 0]).ball('#f08a9a', 0, 0.28, 0.56, 0.035).eyes(0.36, 0.41, 0.07, 0.03, { white: null });
    for (const s of TWO) h.ball('#8a8684', s * 0.12, 0.44, 0.24, 0.085, 0.085, 0.03).ball('#f0b0b0', s * 0.12, 0.44, 0.258, 0.06, 0.06, 0.025);
    k.part('tail', 0, 0.2, -0.24).tube('#e0a0a0', [[0, 0.2, -0.22], [0.06, 0.1, -0.42], [-0.04, 0.08, -0.6], [0.04, 0.14, -0.72]], 0.03, 0.01);
  }, beastAnim],
  boar: [(k) => {
    const { b, h } = beast(k, { fur: '#75533f', belly: '#8a6a58', leg: '#3a2a20', y: 0.4, r: 0.27, len: 0.36, lr: 0.06, head: [0, 0.44, 0.4], hr: 0.21, neck: false });
    h.cyl('#8a6654', 0, 0.38, 0.6, 0.105, 0.14, 0.16, [PI / 2, 0, 0]).cyl('#f0a0a0', 0, 0.38, 0.69, 0.11, 0.11, 0.05, [PI / 2, 0, 0]).eyes(0.52, 0.565, 0.1, 0.034, { white: null }).brows('#3a2420', 0.585, 0.56, 0.1, 0.1, 0.35);
    for (const s of TWO) h.ball('#5a3420', s * 0.04, 0.38, 0.715, 0.022).tube('#fff6e0', [[s * 0.12, 0.32, 0.6], [s * 0.18, 0.35, 0.67], [s * 0.17, 0.46, 0.68]], 0.032, 0.008);
    ears(h, '#4a3428', 0.16, 0.65, 0.34, 0.07, 0.16);
    for (let i = 0; i < 7; i++) b.cyl('#33221a', 0, 0.69 - abs(i - 3) * 0.02, 0.27 - i * 0.1, 0.004, 0.045, 0.17, [-0.35, 0, 0]);
  }, beastAnim],
  squirrel: [(k) => {
    const b = k.part('body', 0, 0.1, 0);
    b.ball('#c8642a', 0, 0.36, 0, 0.21, 0.28, 0.2).ball('#f4d8a8', 0, 0.35, 0.07, 0.15, 0.22, 0.155).ball('#d0702f', 0, 0.76, 0.06, 0.21, 0.19, 0.2).ball('#f4d8a8', 0, 0.7, 0.2, 0.12, 0.08, 0.08).ball('#3a1a0a', 0, 0.74, 0.275, 0.03);
    b.eyes(0.8, 0.235, 0.095, 0.04, { white: null }); ears(b, '#b0541e', 0.13, 0.97, 0.04, 0.065, 0.19, '#f0b0a0');
    b.ball('#c08a3a', 0, 0.44, 0.29, 0.09, 0.1, 0.09).ball('#6a4a20', 0, 0.52, 0.29, 0.1, 0.05, 0.1);
    for (const s of TWO) b.tube('#c8642a', [[s * 0.17, 0.52, 0.06], [s * 0.18, 0.44, 0.2], [s * 0.08, 0.44, 0.28]], 0.045).ball('#b0541e', s * 0.14, 0.06, 0.1, 0.09, 0.06, 0.16);
    k.part('tail', 0, 0.2, -0.16).tube('#d8783a', [[0, 0.16, -0.15], [0, 0.42, -0.4], [0, 0.82, -0.4], [0, 1.08, -0.24], [0, 1.02, -0.1]], 0.1, 0.12);
  }, (j, s) => { j.body.position.y = j.body.userData.rest.y + abs(sin(s.walk)) * 0.1 * s.move; j.tail.rotation.x = sin(s.t * 4) * 0.08; }],
  shroom: [(k) => {
    const b = k.part('body', 0, 0, 0);
    b.lathe('#fff4dc', [[0.001, 0.02], [0.25, 0.02], [0.28, 0.1], [0.23, 0.32], [0.22, 0.5], [0.001, 0.52]]);
    b.lathe('#8a3ac8', [[0.2, 0.46], [0.46, 0.43], [0.5, 0.5], [0.44, 0.68], [0.28, 0.85], [0.001, 0.92]]).lathe('#d8b8ec', [[0.2, 0.48], [0.47, 0.44]]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.55; b.ball('#ffe04a', sin(a) * 0.41, 0.66, cos(a) * 0.41, 0.09, 0.075, 0.09); }
    b.ball('#ffe04a', 0, 0.9, 0.02, 0.12, 0.05, 0.12).eyes(0.56, 0.475, 0.13, 0.06, {});
  }, squash(7, 0.08)],
  thief: [(k) => {
    const N = '#33374a';
    k.part('body', 0, 0.3, 0).lathe(N, [[0.001, 0.22], [0.26, 0.23], [0.24, 0.42], [0.21, 0.58], [0.001, 0.72]], 0, 1, 0.85).ring('#8a5a2a', 0, 0.42, 0, 0.235, 0.028, [PI / 2, 0, 0]).ball('#d8a848', 0.2, 0.42, -0.24, 0.19, 0.22, 0.17).ring('#8a5a2a', 0.2, 0.62, -0.24, 0.06, 0.025, [PI / 2, 0, 0]);
    k.part('head', 0, 0.7, 0).ball('#e8b88a', 0, 0.94, 0, 0.27, 0.25, 0.25).ball('#262a3a', 0, 1.01, -0.03, 0.29, 0.25, 0.27).box('#15171f', 0, 0.95, 0.2, 0.46, 0.12, 0.14, undefined, 0.45).eyes(0.955, 0.27, 0.095, 0.042).ball('#262a3a', 0, 0.76, 0.03, 0.22, 0.1, 0.21).ball('#262a3a', 0.24, 0.98, -0.22, 0.12, 0.045, 0.06, [0, 0.6, -0.4]);
    limbs(k, { skin: '#262a3a', sleeve: N, legs: '#262a3a', boot: '#15171f' });
  }, humanAnim],
  skeleton: [(k) => {
    const B = '#f0ead8';
    const b = k.part('body', 0, 0.3, 0).cyl(B, 0, 0.47, 0, 0.035, 0.04, 0.4).ball(B, 0, 0.31, 0, 0.15, 0.06, 0.1);
    for (const [y, r] of [[0.64, 0.17], [0.55, 0.17], [0.46, 0.14]]) b.ring(B, 0, y, 0.02, r, 0.028, [PI / 2, 0, 0]);
    k.part('head', 0, 0.72, 0).ball(B, 0, 0.99, 0, 0.26, 0.245, 0.25).box(B, 0, 0.8, 0.09, 0.26, 0.12, 0.2, undefined, 0.35).ball('#1a1414', -0.1, 0.96, 0.21, 0.075, 0.08, 0.06).ball('#1a1414', 0.1, 0.96, 0.21, 0.075, 0.08, 0.06).ball('#1a1414', 0, 0.87, 0.245, 0.025, 0.035, 0.02)
      .ball('#ff6a2a', -0.1, 0.96, 0.262, 0.028, 0.028, 0.02, undefined, true).ball('#ff6a2a', 0.1, 0.96, 0.262, 0.028, 0.028, 0.02, undefined, true).box('#1a1414', 0, 0.79, 0.19, 0.2, 0.018, 0.02);
    limbs(k, { skin: B, sleeve: B, legs: B, boot: B, ax: 0.22, r: 0.04, foot: 0.075 });
    k.parts.find((p) => p.name === 'armR').box('#d8e0ec', 0.31, 0.36, 0.45, 0.06, 0.03, 0.55).box('#8a5a2a', 0.31, 0.36, 0.17, 0.18, 0.045, 0.045);
  }, humanAnim],
  mummy: [(k) => {
    const C = '#ece2c4'; const D = '#c4b68e';
    const b = k.part('body', 0, 0.3, 0).lathe(C, [[0.001, 0.2], [0.23, 0.2], [0.26, 0.4], [0.27, 0.62], [0.001, 0.78]], 0, 1, 0.8);
    for (const [y, r, a] of [[0.3, 0.235, 0.12], [0.42, 0.255, -0.1], [0.55, 0.262, 0.12], [0.66, 0.23, -0.12]]) b.put(new TorusGeometry(r, 0.02, 6, 20), D, [0, y, 0], [1, 0.82, 1], [PI / 2, a, 0]);
    const h = k.part('head', 0, 0.74, 0).ball(C, 0, 0.99, 0, 0.27, 0.27, 0.25).ball('#1f1712', 0, 0.99, 0.12, 0.22, 0.06, 0.145);
    for (const [y, r, a] of [[0.86, 0.245, 0.1], [1.09, 0.255, -0.12], [1.17, 0.19, 0.15]]) h.put(new TorusGeometry(r, 0.022, 6, 20), D, [0, y, 0], [1, 0.94, 1], [PI / 2, a, 0]);
    for (const s of TWO) h.ball('#ff3a2a', s * 0.095, 0.99, 0.262, 0.036, 0.036, 0.02, undefined, true);
    limbs(k, { skin: C, sleeve: C, legs: D, boot: C, r: 0.085 });
    b.box(C, 0.3, 0.24, -0.14, 0.07, 0.3, 0.02, [0.3, 0, 0.3]);
  }, (j, s) => { humanAnim(j, s); j.armL.rotation.x = -1.35 + sin(s.t * 2) * 0.1; j.armR.rotation.x = -1.35 - sin(s.t * 2) * 0.1; }],
  armor: [(k) => {
    const G = '#a8acc0'; const D = '#6a6e84';
    k.part('body', 0, 0.3, 0).lathe(G, [[0.001, 0.26], [0.24, 0.26], [0.3, 0.46], [0.31, 0.66], [0.2, 0.8], [0.001, 0.82]], 0, 1, 0.82).lathe(D, [[0.25, 0.26], [0.285, 0.22], [0.27, 0.34]], 0, 1, 0.85).box(tint(G, 0.25), 0, 0.6, 0.235, 0.04, 0.34, 0.05);
    k.part('head', 0, 0.8, 0).ball(G, 0, 1.03, 0, 0.23, 0.26, 0.23).box('#14141c', 0, 1.05, 0.15, 0.34, 0.075, 0.16, undefined, 0.3).cyl(D, 0, 0.84, 0, 0.21, 0.25, 0.07).ball('#ff3a2a', -0.08, 1.05, 0.232, 0.035, 0.03, 0.02, undefined, true).ball('#ff3a2a', 0.08, 1.05, 0.232, 0.035, 0.03, 0.02, undefined, true).tube('#e8303a', [[0, 1.27, 0.05], [0, 1.42, -0.12], [0, 1.28, -0.32]], 0.06, 0.03);
    limbs(k, { skin: D, sleeve: G, legs: D, boot: G, ax: 0.32, ay: 0.7, r: 0.09, foot: 0.115 });
    for (const s of TWO) k.parts.find((p) => p.name === (s < 0 ? 'armL' : 'armR')).ball(tint(G, 0.15), s * 0.34, 0.74, 0, 0.16, 0.12, 0.15);
    k.parts.find((p) => p.name === 'armL').cyl('#6a4a2a', -0.42, 0.65, 0.12, 0.025, 0.025, 1.3).cyl('#e0e6f0', -0.42, 1.39, 0.12, 0.003, 0.06, 0.2);
  }, humanAnim],
  golem: [(k) => {
    const G = '#5c5058'; const D = '#3e343c';
    const b = k.part('body', 0, 0.35, 0).put(new RoundedBoxGeometry(0.72, 0.62, 0.5, 2, 0.14), G, [0, 0.62, 0]).box(G, 0, 1.08, 0.05, 0.5, 0.36, 0.42, undefined, 0.28).box(D, 0, 1.2, 0.2, 0.46, 0.09, 0.2);
    for (const s of TWO) b.box('#ffa02a', s * 0.11, 1.1, 0.262, 0.1, 0.07, 0.04, undefined, 0.3, true).box('#ff6a1a', s * 0.13, 0.6, 0.25, 0.045, 0.24, 0.03, [0, 0, s * 0.4], 0.3, true);
    b.ball('#ff7a1a', 0, 0.62, 0.235, 0.1, 0.12, 0.04, undefined, true).box('#ff6a1a', 0, 0.97, 0.262, 0.18, 0.045, 0.03, undefined, 0.3, true);
    for (const s of TWO) { const n = s < 0 ? 'L' : 'R'; k.part(`arm${n}`, s * 0.42, 0.85, 0).ball(D, s * 0.46, 0.82, 0, 0.17).box(G, s * 0.5, 0.5, 0.04, 0.25, 0.42, 0.28, undefined, 0.3).box(D, s * 0.5, 0.27, 0.06, 0.28, 0.2, 0.3, undefined, 0.3); k.part(`leg${n}`, s * 0.2, 0.35, 0).box(D, s * 0.2, 0.18, 0.02, 0.26, 0.36, 0.32, undefined, 0.25); }
  }, stomp, { size: 0.95 }],
  imp: [(k) => {
    const b = k.part('body', 0, 0.12, 0).ball('#d8352a', 0, 0.5, 0, 0.33, 0.37, 0.3).ball('#f0705a', 0, 0.4, 0.09, 0.22, 0.22, 0.225).eyes(0.6, 0.27, 0.125, 0.085, { white: '#ffde3a' }).brows('#6a1410', 0.71, 0.27, 0.125, 0.13, 0.4);
    b.ball('#4a0a0a', 0, 0.38, 0.29, 0.12, 0.05, 0.04); for (const x of [-0.06, 0, 0.06]) b.cyl('#ffffff', x, 0.405, 0.325, 0.018, 0.002, 0.045);
    for (const s of TWO) b.tube('#5a1a14', [[s * 0.18, 0.8, 0], [s * 0.29, 0.95, 0], [s * 0.27, 1.12, 0.03]], 0.06, 0.01);
    b.tube('#a8201a', [[0, 0.3, -0.27], [0.14, 0.3, -0.48], [0.3, 0.5, -0.5]], 0.035, 0.025).cyl('#5a1a14', 0.33, 0.59, -0.5, 0.004, 0.085, 0.16, [0, 0, -0.35]);
    for (const s of TWO) { const n = s < 0 ? 'L' : 'R'; k.part(`arm${n}`, s * 0.3, 0.55, 0).tube('#c02a20', [[s * 0.3, 0.55, 0], [s * 0.42, 0.42, 0.08]], 0.05, 0.065); k.part(`leg${n}`, s * 0.14, 0.18, 0).ball('#5a1a14', s * 0.14, 0.07, 0.05, 0.1, 0.075, 0.14); }
  }, stomp],
  ghost: [(k) => {
    const b = k.part('body', 0, 0.2, 0).lathe('#e4ecff', [[0.3, 0.28], [0.36, 0.26], [0.35, 0.5], [0.32, 0.78], [0.2, 1.0], [0.001, 1.07]]);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; b.ball('#d4e0fc', sin(a) * 0.29, 0.27, cos(a) * 0.29, 0.105, 0.13, 0.105); }
    b.ball('#262c50', -0.115, 0.76, 0.29, 0.065, 0.1, 0.04).ball('#262c50', 0.115, 0.76, 0.29, 0.065, 0.1, 0.04).ball('#262c50', 0, 0.59, 0.335, 0.04, 0.055, 0.03);
    for (const s of TWO) b.ball('#ffb4cc', s * 0.2, 0.63, 0.285, 0.05, 0.03, 0.03).ball('#e4ecff', s * 0.37, 0.56, 0.08, 0.11, 0.07, 0.08, [0, 0, s * 0.5]);
  }, (j, s) => { j.body.position.y = j.body.userData.rest.y + sin(s.t * 2.4) * 0.08; j.body.rotation.z = sin(s.t * 1.7) * 0.08; }, { ghost: true }],
  snake: [(k) => slither(k, { col: '#4fae3a', belly: '#d8e88a', stripe: '#3a8a2a' }), slitherAnim],
  eel: [(k) => slither(k, { col: '#2f9a78', belly: '#8ae0b0', stripe: '#268468', y: 0.5, r: 0.13, fin: '#ffd35a' }), slitherAnim],
  scorpion: [(k) => {
    const C = '#5e423a'; const D = '#38261f';
    const b = k.part('body', 0, 0.2, 0).ball(C, 0, 0.23, 0.02, 0.24, 0.14, 0.27).ball(tint(C, 0.1), 0, 0.27, 0.16, 0.2, 0.11, 0.17).ball(C, 0, 0.24, -0.2, 0.18, 0.12, 0.17).eyes(0.31, 0.3, 0.07, 0.036, { white: '#ff5a3a', glow: true });
    for (const s of TWO) { for (let i = 0; i < 4; i++) { const z = 0.17 - i * 0.12; b.tube(D, [[s * 0.18, 0.22, z], [s * 0.35, 0.29, z + (1.5 - i) * 0.04], [s * 0.44, 0.02, z + (1.5 - i) * 0.09]], 0.03, 0.015); } const p = k.part(s < 0 ? 'cL' : 'cR', s * 0.17, 0.24, 0.24); p.tube(C, [[s * 0.17, 0.24, 0.24], [s * 0.36, 0.26, 0.36], [s * 0.32, 0.27, 0.5]], 0.045, 0.05).ball(D, s * 0.32, 0.28, 0.58, 0.105, 0.08, 0.12).cyl(D, s * 0.37, 0.28, 0.73, 0.005, 0.045, 0.16, [PI / 2, 0, 0]).cyl(D, s * 0.26, 0.28, 0.72, 0.005, 0.035, 0.13, [PI / 2, 0, 0]); }
    const t = k.part('tail', 0, 0.26, -0.3);
    for (const [y, z, r] of [[0.32, -0.36, 0.1], [0.48, -0.46, 0.095], [0.66, -0.48, 0.088], [0.83, -0.42, 0.08], [0.95, -0.3, 0.075]]) t.ball(C, 0, y, z, r); t.ball('#e8303a', 0, 0.96, -0.17, 0.085).cyl('#ff7a6a', 0, 0.88, -0.07, 0.03, 0.002, 0.15, [-0.9, 0, 0]);
  }, (j, s) => { j.tail.rotation.x = sin(s.t * 3) * 0.12; j.cL.rotation.y = sin(s.t * 4) * 0.15; j.cR.rotation.y = -sin(s.t * 4) * 0.15; j.body.position.x = sin(s.walk * 2) * 0.012 * s.move; }],
  crab: [(k) => {
    const C = '#f0582a'; const D = '#c43c16';
    const b = k.part('body', 0, 0.2, 0).ball(C, 0, 0.35, 0, 0.36, 0.22, 0.27).ball('#ffb08a', 0, 0.28, 0.06, 0.28, 0.16, 0.225).ball('#8a2410', 0, 0.31, 0.275, 0.08, 0.018, 0.02);
    for (const s of TWO) { b.cyl(C, s * 0.12, 0.6, 0.12, 0.03, 0.035, 0.2).ball('#ffffff', s * 0.12, 0.74, 0.13, 0.085).ball('#1a1a22', s * 0.11, 0.745, 0.2, 0.04, 0.05, 0.03); for (let i = 0; i < 3; i++) { const z = 0.1 - i * 0.13; b.tube(D, [[s * 0.28, 0.28, z], [s * 0.45, 0.3, z], [s * 0.52, 0.02, z + 0.02 - i * 0.03]], 0.035, 0.018); } k.part(s < 0 ? 'cL' : 'cR', s * 0.3, 0.38, 0.1).tube(C, [[s * 0.3, 0.38, 0.1], [s * 0.46, 0.44, 0.2], [s * 0.47, 0.6, 0.26]], 0.05, 0.05).ball(C, s * 0.47, 0.7, 0.28, 0.12, 0.12, 0.09).cyl(C, s * 0.53, 0.84, 0.28, 0.01, 0.06, 0.18, [0, 0, s * 0.25]).cyl(D, s * 0.41, 0.83, 0.28, 0.01, 0.045, 0.15, [0, 0, -s * 0.2]); }
  }, (j, s) => { j.cL.rotation.z = sin(s.t * 5) * 0.18; j.cR.rotation.z = -sin(s.t * 5) * 0.18; j.body.rotation.z = sin(s.walk * 1.5) * 0.08 * s.move; }],
  jelly: [(k) => {
    const b = k.part('body', 0, 0.75, 0).lathe('#f08ad8', [[0.12, 0.68], [0.33, 0.64], [0.38, 0.72], [0.34, 0.92], [0.2, 1.08], [0.001, 1.13]]).ball('#ffd0f4', -0.13, 1.0, 0.2, 0.09, 0.045, 0.05, [0.6, 0, 0.5]).eyes(0.8, 0.355, 0.11, 0.038, { white: null }).ball('#a83a8a', 0, 0.73, 0.38, 0.045, 0.014, 0.015);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; const [x, z] = [sin(a) * 0.21, cos(a) * 0.21]; k.part(`t${i}`, x, 0.68, z).tube(i % 2 ? '#e8a0e0' : '#ffc0ee', [[x, 0.68, z], [x + 0.05, 0.5, z], [x - 0.04, 0.34, z], [x + 0.02, 0.2, z]], 0.035, 0.014); } b.ball('#c860b0', 0, 0.68, 0, 0.3, 0.05, 0.3);
  }, (j, s) => { const a = sin(s.t * 3.5); j.body.scale.set(1 + a * 0.07, 1 - a * 0.08, 1 + a * 0.07); for (let i = 0; i < 6; i++) j[`t${i}`].rotation.set(sin(s.t * 3 + i) * 0.25, 0, cos(s.t * 3 + i) * 0.2); }],
  lantern: [(k) => {
    const N = '#3a4088';
    const b = k.part('body', 0, 0.6, 0).ball(N, 0, 0.6, 0, 0.27, 0.27, 0.33).ball('#5a64b8', 0, 0.52, 0.04, 0.22, 0.2, 0.3).ball('#14142a', 0, 0.5, 0.26, 0.17, 0.06, 0.09).eyes(0.7, 0.255, 0.13, 0.08);
    for (let i = -2; i <= 2; i++) b.cyl('#ffffff', i * 0.06, 0.545, 0.345 - abs(i) * 0.02, 0.018, 0.002, 0.07);
    for (const s of TWO) b.ball('#5a64b8', s * 0.3, 0.52, -0.02, 0.12, 0.02, 0.08, [0, 0, -s * 0.4]);
    b.ball('#5a64b8', 0, 0.88, -0.1, 0.02, 0.11, 0.15);
    k.part('tail', 0, 0.6, -0.3).ball('#5a64b8', 0, 0.7, -0.44, 0.03, 0.13, 0.12, [0.6, 0, 0]).ball('#5a64b8', 0, 0.5, -0.44, 0.03, 0.13, 0.12, [-0.6, 0, 0]);
    k.part('lamp', 0, 0.85, 0.05).tube(N, [[0, 0.84, 0.05], [0, 1.1, 0.12], [0, 1.12, 0.32]], 0.022, 0.014).ball('#fff08a', 0, 1.06, 0.36, 0.085, 0.085, 0.085, undefined, true);
  }, (j, s) => { j.tail.rotation.y = sin(s.t * 6) * 0.5; j.lamp.rotation.x = sin(s.t * 2.5) * 0.1; j.body.position.y = j.body.userData.rest.y + sin(s.t * 2) * 0.03; }],
  tentacle: [(k) => { tentacle(k, 'q', 0, 0, 0, 6, 0.19, 0.25, '#9a3a9a', '#f0b0e8'); k.part('hole', 0, 0, 0).ring('#5a1a5a', 0, 0.02, 0, 0.23, 0.05, [PI / 2, 0, 0]); }, (j, s) => { for (let i = 0; i < 6; i++) { j[`q${i}`].rotation.x = -0.02 + sin(s.t * 2 - i * 0.6) * 0.09; j[`q${i}`].rotation.z = cos(s.t * 1.6 - i * 0.6) * 0.17; } }],
  owl: [owl, (j, s) => { stomp(j, s); j.armL.rotation.z = -(sin(s.t * 1.2) ** 8) * 0.6; j.armR.rotation.z = -j.armL.rotation.z; }],
  cat: [(k) => {
    const { b, h } = beast(k, { fur: '#ee9632', belly: '#ffffff', leg: '#e08824', paw: '#ffffff', y: 0.3, r: 0.155, len: 0.25, lr: 0.042, head: [0, 0.56, 0.27], hr: 0.2 });
    h.ball('#ffffff', 0, 0.5, 0.42, 0.095, 0.065, 0.06).ball('#f07a94', 0, 0.535, 0.48, 0.026, 0.02, 0.018).eyes(0.6, 0.435, 0.085, 0.046, { white: '#5ac84a' }); ears(h, '#ee9632', 0.12, 0.77, 0.25, 0.075, 0.16, '#ffb0b8');
    for (const s of TWO) for (const y of [0.49, 0.52]) h.cyl('#ffffff', s * 0.17, y, 0.42, 0.005, 0.005, 0.17, [0, s * 0.3, PI / 2 + (y - 0.5) * 4 * s]);
    for (const z of [-0.14, -0.02, 0.1]) b.ball('#c86a14', 0, 0.36, z, 0.14, 0.1, 0.025);
    k.part('tail', 0, 0.36, -0.24).tube('#ee9632', [[0, 0.36, -0.23], [0, 0.5, -0.4], [0.05, 0.76, -0.38], [0, 0.88, -0.32]], 0.045, 0.035);
  }, (j, s) => { beastAnim(j, s); j.tail.rotation.set(0, 0, sin(s.t * 2) * 0.25); }],
  gnome: [(k) => {
    const b = k.part('body', 0, 0.2, 0).lathe('#3a6ac8', [[0.001, 0.13], [0.27, 0.14], [0.27, 0.3], [0.2, 0.48], [0.001, 0.52]], 0, 1, 0.9).ring('#4a2a14', 0, 0.27, 0, 0.26, 0.03, [PI / 2, 0, 0]);
    k.part('head', 0, 0.5, 0).ball('#f2c49b', 0, 0.66, 0, 0.24, 0.21, 0.22).ball('#f4a890', 0, 0.63, 0.23, 0.055, 0.05, 0.05).eyes(0.7, 0.2, 0.09, 0.034, { white: null }).ball('#f8f8f8', 0, 0.5, 0.13, 0.21, 0.14, 0.13).ball('#f8f8f8', 0, 0.35, 0.18, 0.13, 0.17, 0.08).lathe('#e83a3a', [[0.001, 0.76], [0.29, 0.75], [0.28, 0.82], [0.17, 1.02], [0.08, 1.25], [0.001, 1.36]]).ring('#c02a2a', 0, 0.77, 0, 0.275, 0.035, [PI / 2, 0, 0]);
    limbs(k, { skin: '#f2c49b', sleeve: '#3a6ac8', legs: '#5a3a1c', boot: '#4a2a14', ax: 0.23, ay: 0.43, r: 0.065 });
  }, humanAnim],
  mermaid: [(k) => {
    const T = '#34c4a4'; const H = '#f0692c';
    k.part('body', 0, 0.3, 0).tube(T, [[0, 0.42, 0], [0, 0.2, 0.06], [0.16, 0.13, 0.12], [0.4, 0.13, 0.04]], 0.21, 0.09).lathe('#f2c49b', [[0.16, 0.38], [0.15, 0.48], [0.18, 0.62], [0.09, 0.72]], 0, 1, 0.75).ball('#ff6a8a', -0.085, 0.58, 0.115, 0.075, 0.065, 0.05).ball('#ff6a8a', 0.085, 0.58, 0.115, 0.075, 0.065, 0.05);
    k.part('fin', 0.42, 0.13, 0.03).ball('#7aecd0', 0.53, 0.22, 0.09, 0.15, 0.03, 0.09, [0.3, 0.5, 0.7]).ball('#7aecd0', 0.53, 0.2, -0.1, 0.15, 0.03, 0.09, [-0.3, -0.5, 0.7]);
    k.part('head', 0, 0.7, 0).ball('#f2c49b', 0, 0.95, 0, 0.28, 0.26, 0.26).eyes(0.955, 0.25, 0.1, 0.05, { white: null, pupil: '#1f5a80' }).ball('#d8505a', 0, 0.85, 0.24, 0.045, 0.018, 0.02).ball(H, 0, 1.0, -0.06, 0.31, 0.29, 0.28).ball(H, 0, 0.7, -0.16, 0.28, 0.35, 0.13).ball(H, -0.25, 0.75, 0.03, 0.08, 0.27, 0.1).ball(H, 0.25, 0.75, 0.03, 0.08, 0.27, 0.1).ball(H, -0.1, 1.12, 0.16, 0.14, 0.07, 0.08, [0.5, 0, 0.3]).ball(H, 0.12, 1.11, 0.15, 0.13, 0.07, 0.08, [0.5, 0, -0.35]).ball('#ffd35a', 0.22, 1.13, 0.12, 0.065, 0.065, 0.035);
    for (const s of TWO) k.part(s < 0 ? 'armL' : 'armR', s * 0.17, 0.64, 0).tube('#f2c49b', [[s * 0.18, 0.64, 0], [s * 0.27, 0.5, 0.05], [s * 0.2, 0.37, 0.15]], 0.045, 0.045);
  }, (j, s) => { j.fin.rotation.z = sin(s.t * 2.5) * 0.35; j.head.rotation.z = sin(s.t * 1.3) * 0.05; j.armR.rotation.z = max(0, sin(s.t * 0.8)) * 0.3; }],
  diver: [(k) => {
    const U = '#2f7a8c'; const B = '#dca644'; const D = '#9a6a20';
    k.part('body', 0, 0.3, 0).lathe(U, [[0.001, 0.22], [0.25, 0.23], [0.26, 0.42], [0.22, 0.6], [0.001, 0.72]], 0, 1, 0.85).ring('#5a3a1c', 0, 0.38, 0, 0.245, 0.032, [PI / 2, 0, 0]).box('#d0d0da', 0, 0.38, 0.22, 0.1, 0.09, 0.05).cyl('#d4d8e4', 0, 0.5, -0.29, 0.115, 0.115, 0.36).ball('#d4d8e4', 0, 0.68, -0.29, 0.115, 0.08, 0.115).cyl('#8a8a9a', 0, 0.77, -0.29, 0.03, 0.03, 0.08).tube('#4a4a5a', [[0, 0.78, -0.29], [0.2, 0.86, -0.24], [0.27, 0.92, -0.05]], 0.025);
    k.part('head', 0, 0.7, 0).ball(B, 0, 0.97, 0, 0.325, 0.31, 0.31).cyl(D, 0, 0.72, 0, 0.2, 0.24, 0.07).ball('#f2c49b', 0, 0.96, 0.14, 0.2, 0.2, 0.185).eyes(0.975, 0.315, 0.075, 0.036, { white: null }).ball('#c86a5a', 0, 0.89, 0.317, 0.03, 0.012, 0.012).ring(D, 0, 0.96, 0.25, 0.205, 0.042).ball('#ffffff', -0.11, 1.07, 0.29, 0.035, 0.02, 0.02, [0, 0, 0.7], true);
    limbs(k, { skin: '#e8b020', sleeve: U, legs: U, boot: '#ffd23a', foot: 0.12 });
    for (const s of TWO) k.parts.find((p) => p.name === (s < 0 ? 'legL' : 'legR')).ball('#ffd23a', s * 0.13, 0.05, 0.2, 0.12, 0.035, 0.15);
    k.part('back', 0, 0.5, -0.2);
    k.part('swing', 0, 0.5, 0).tube(U, [[0.2, 0.6, 0.02], [0.12, 0.54, 0.24]], 0.075).ball('#e8b020', 0.07, 0.52, 0.35, 0.075).box('#c8a040', 0.05, 0.52, 0.45, 0.24, 0.06, 0.05).box('#dfe8f4', 0.05, 0.52, 0.83, 0.09, 0.035, 0.72, undefined, 0.3);
  }, humanAnim],
  alia: [(k) => {
    const W = '#ffffff'; const RB = ['#ff5a6a', '#ff9a3a', '#ffe04a', '#5ad86a', '#4a9af0', '#a86af0'];
    const { b, h } = beast(k, { fur: W, belly: '#efeaff', leg: '#f4f0ff', paw: '#c8b8ec', y: 0.55, r: 0.21, len: 0.36, lr: 0.05, head: [0, 1.0, 0.44], hr: 0.17 });
    h.ball('#fff0f4', 0, 0.92, 0.6, 0.105, 0.1, 0.13).eyes(1.03, 0.575, 0.105, 0.045, { white: null, pupil: '#3a2a6a' }).cyl('#ffd35a', 0, 1.3, 0.5, 0.004, 0.05, 0.32, [0.3, 0, 0]); ears(h, W, 0.11, 1.17, 0.36, 0.05, 0.15, '#ffc0d0');
    for (const s of TWO) h.ball('#c890a8', s * 0.04, 0.92, 0.725, 0.014);
    RB.forEach((c, i) => { const q = i / 5; (i < 3 ? h : b).ball(c, 0, 1.17 - q * 0.42, 0.33 - q * 0.17, 0.075, 0.105, 0.1); });
    const t = k.part('tail', 0, 0.62, -0.34); RB.forEach((c, i) => { const x = (i - 2.5) * 0.035; t.tube(c, [[x * 0.4, 0.62, -0.33], [x, 0.62, -0.5], [x * 1.6, 0.38, -0.6], [x * 2, 0.18, -0.56]], 0.035, 0.018); });
  }, beastAnim],
  ronce: [(k) => {
    const T = '#5a3a34'; const D = '#3a2422';
    const b = k.part('body', 0, 0, 0).lathe(T, [[0.001, 0.0], [0.62, 0.02], [0.48, 0.25], [0.43, 0.8], [0.46, 1.35], [0.55, 1.65], [0.001, 1.75]]);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2 + 0.35; b.tube(i % 2 ? D : '#6e4a42', [[sin(a) * 0.47, 1.5, cos(a) * 0.47], [sin(a) * 0.43, 0.8, cos(a) * 0.43], [sin(a) * 0.5, 0.2, cos(a) * 0.5], [sin(a) * 0.95, 0.04, cos(a) * 0.85]], 0.06, 0.05); }
    b.eyes(1.22, 0.43, 0.2, 0.135, { white: '#ffc83a', pupil: '#c8202a', glow: true }).brows('#1f1210', 1.42, 0.47, 0.2, 0.3, 0.4).ball('#1a0c0a', 0, 0.86, 0.42, 0.24, 0.09, 0.06);
    for (const x of [-0.13, 0, 0.13]) b.cyl('#efe6d4', x, 0.91, 0.475, 0.03, 0.003, 0.1); b.ball('#d84ae8', 0, 0.52, 0.42, 0.11, 0.13, 0.07, undefined, true);
    const c = k.part('head', 0, 1.6, 0); [[0, 2.05, 0, 0.5], [-0.42, 1.92, 0.05, 0.38], [0.42, 1.95, 0, 0.38], [0.1, 1.9, 0.33, 0.33], [-0.18, 1.95, -0.32, 0.38], [0.22, 2.2, -0.12, 0.33]].forEach(([x, y, z, r], i) => c.ball(i % 2 ? '#4a2a50' : '#35203c', x, y, z, r, r * 0.75, r)); [[-0.3, 2.13, 0.34], [0.2, 2.25, 0.34], [0.55, 2.08, 0.28], [-0.05, 1.98, 0.62], [-0.62, 2.0, 0.27]].forEach((p) => c.ball('#e86af0', ...p, 0.05, 0.05, 0.05, undefined, true));
    for (const s of TWO) k.part(s < 0 ? 'armL' : 'armR', s * 0.42, 1.4, 0).tube(D, [[s * 0.4, 1.35, 0], [s * 0.8, 1.45, 0.12], [s * 1.02, 1.8, 0.18]], 0.12, 0.05).tube(D, [[s * 0.8, 1.45, 0.12], [s * 1.12, 1.45, 0.28]], 0.06, 0.02).tube(D, [[s * 0.95, 1.65, 0.16], [s * 1.22, 1.78, 0.2]], 0.045, 0.015);
  }, (j, s) => { j.head.rotation.z = sin(s.t * 1.6) * 0.05; j.armL.rotation.z = sin(s.t * 2) * 0.18; j.armR.rotation.z = sin(s.t * 2 + 1) * 0.18; j.body.rotation.z = sin(s.t * 1.6) * 0.02; }],
  masque: [(k) => {
    const C = '#332a48'; const b = k.part('body', 0, 0, 0); cloak(b, C, '#1f1830', 1.5, 0.78, 0.85); b.ball('#ffd23f', 0, 0.78, 0.52, 0.11, 0.13, 0.06, undefined, true).ring('#8a6a3a', 0, 0.78, 0, 0.53, 0.03, [PI / 2, 0, 0]);
    k.part('head', 0, 1.35, 0).ball(C, 0, 1.75, -0.04, 0.47, 0.47, 0.42).ring('#4a3e68', 0, 1.7, 0.18, 0.36, 0.06, [-0.1, 0, 0]).ball('#f8f4e6', 0, 1.7, 0.14, 0.31, 0.36, 0.28).ball('#17131f', -0.115, 1.78, 0.395, 0.075, 0.045, 0.04, [0, 0, -0.25]).ball('#17131f', 0.115, 1.78, 0.395, 0.075, 0.045, 0.04, [0, 0, 0.25]).ball('#ff4a4a', -0.115, 1.78, 0.432, 0.028, 0.028, 0.02, undefined, true).ball('#ff4a4a', 0.115, 1.78, 0.432, 0.028, 0.028, 0.02, undefined, true).tube('#17131f', [[-0.16, 1.62, 0.375], [-0.08, 1.55, 0.4], [0, 1.53, 0.41], [0.08, 1.55, 0.4], [0.16, 1.62, 0.375]], 0.018).cyl(C, 0, 2.2, -0.15, 0.01, 0.2, 0.4, [-0.5, 0, 0]);
    for (const s of TWO) k.part(s < 0 ? 'armL' : 'armR', s * 0.4, 1.2, 0).tube(C, [[s * 0.4, 1.2, 0], [s * 0.72, 0.95, 0.2], [s * 0.8, 0.85, 0.42]], 0.15, 0.15).ball('#e8b88a', s * 0.8, 0.86, 0.55, 0.1).box('#8a5a2a', s * 0.8, 0.94, 0.58, 0.05, 0.12, 0.05).box('#dfe6f2', s * 0.8, 1.17, 0.6, 0.08, 0.36, 0.03, undefined, 0.3);
  }, (j, s) => { stomp(j, s); j.head.rotation.z = sin(s.t * 1.8) * 0.08; }],
  minotaure: [(k) => {
    const B = '#c08a40'; const D = '#7a4a1a'; const L = '#e8b868';
    const b = k.part('body', 0, 0.6, 0).ball(B, 0, 1.12, 0, 0.62, 0.45, 0.4).ball(L, -0.22, 1.2, 0.27, 0.25, 0.19, 0.16).ball(L, 0.22, 1.2, 0.27, 0.25, 0.19, 0.16).ball(B, 0, 0.78, 0, 0.42, 0.32, 0.33).lathe(D, [[0.4, 0.45], [0.45, 0.5], [0.43, 0.68], [0.38, 0.7]], 0, 1, 0.8).ring('#e8c040', 0, 0.7, 0, 0.4, 0.04, [PI / 2, 0, 0]);
    k.part('head', 0, 1.4, 0.1).ball(B, 0, 1.72, 0.12, 0.38, 0.34, 0.34).ball(D, 0, 1.56, 0.42, 0.25, 0.19, 0.2).ball('#2a1608', -0.09, 1.6, 0.6, 0.04).ball('#2a1608', 0.09, 1.6, 0.6, 0.04).ring('#ffcf3a', 0, 1.47, 0.62, 0.09, 0.022).eyes(1.8, 0.4, 0.16, 0.07, { white: '#ff5a2a', pupil: '#5a0a00', glow: true }).brows(D, 1.9, 0.41, 0.16, 0.2, 0.4).ball('#c07aff', 0, 1.97, 0.36, 0.08, 0.09, 0.05, undefined, true)
      .tube('#fff4d8', [[-0.3, 1.88, 0.05], [-0.68, 1.92, 0.08], [-0.78, 2.25, 0.16]], 0.12, 0.015).tube('#fff4d8', [[0.3, 1.88, 0.05], [0.68, 1.92, 0.08], [0.78, 2.25, 0.16]], 0.12, 0.015).ball(D, -0.42, 1.72, 0.02, 0.14, 0.06, 0.09, [0, 0, 0.3]).ball(D, 0.42, 1.72, 0.02, 0.14, 0.06, 0.09, [0, 0, -0.3]);
    for (const s of TWO) { const n = s < 0 ? 'L' : 'R'; k.part(`arm${n}`, s * 0.58, 1.3, 0).ball(L, s * 0.62, 1.28, 0, 0.23).tube(B, [[s * 0.64, 1.25, 0], [s * 0.86, 0.95, 0.08], [s * 0.84, 0.7, 0.24]], 0.17, 0.16).ring('#e8c040', s * 0.845, 0.75, 0.2, 0.17, 0.035, [PI / 2 - 0.5, 0, 0]).ball(D, s * 0.84, 0.58, 0.3, 0.2, 0.19, 0.2); k.part(`leg${n}`, s * 0.24, 0.6, 0).cyl(D, s * 0.25, 0.4, 0, 0.2, 0.15, 0.45).cyl('#332010', s * 0.25, 0.1, 0.05, 0.16, 0.21, 0.2); }
  }, stomp],
  worm: [(k) => {
    for (let i = 0; i < 6; i++) { const r = 0.5 - abs(i - 1) * 0.015; const p = k.part(`w${i}`, 0, 0.05 + i * 0.3, 0, i ? `w${i - 1}` : null).ball(i % 2 ? '#dc8a68' : '#eea67e', 0, 0.12 + i * 0.3, 0, r, 0.23, r); if (i === 5) p.ball('#eea67e', 0, 1.82, 0.05, 0.62, 0.42, 0.55).ring('#c86a4a', 0, 1.88, 0.37, 0.34, 0.1, [-0.35, 0, 0]).ball('#3a0808', 0, 1.9, 0.44, 0.33, 0.32, 0.14, [-0.35, 0, 0]); }
    const h = k.parts[5]; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; h.cyl('#ffffff', sin(a) * 0.27, 1.88 + cos(a) * 0.255, 0.56 - cos(a) * 0.09, 0.055, 0.004, 0.16, [0.2, 0, PI - a + PI]); }
    for (const s of TWO) h.ball('#ffde3a', s * 0.47, 2.08, 0.3, 0.11, 0.11, 0.09).ball('#1a1a22', s * 0.49, 2.09, 0.375, 0.05, 0.07, 0.035); h.ball('#ff9a2f', 0, 2.27, 0.15, 0.11, 0.09, 0.11, undefined, true);
    k.part('hole', 0, 0, 0).ring('#c89a48', 0, 0.03, 0, 0.72, 0.17, [PI / 2, 0, 0]).cyl('#6a4a20', 0, 0.03, 0, 0.68, 0.68, 0.05);
  }, (j, s) => { for (let i = 1; i < 6; i++) { j[`w${i}`].rotation.x = 0.06 * sin(s.t * 1.8 - i * 0.5); j[`w${i}`].rotation.z = 0.08 * cos(s.t * 1.4 - i * 0.6); } }],
  worm_under: [(k) => k.part('body', 0, 0, 0).ball('#dcb468', 0, 0, 0, 0.85, 0.5, 0.7).ball('#e8c880', -0.1, 0.12, 0.05, 0.6, 0.45, 0.5).ball('#c89a48', 0, 0, 0, 1.0, 0.16, 0.85), squash(9, 0.05)],
  kraken: [(k) => {
    const V = '#a442a4'; const b = k.part('body', 0, 0.8, 0).ball(V, 0, 1.45, -0.05, 0.72, 0.72, 0.64).ball(V, 0, 0.95, 0.02, 0.6, 0.42, 0.55).ball('#d88ad8', -0.25, 1.9, 0.27, 0.2, 0.12, 0.12, [0.7, 0, 0.5]);
    b.eyes(1.28, 0.52, 0.27, 0.17, { white: '#ffe066', look: 0.5 }).brows('#5a1a5a', 1.49, 0.54, 0.27, 0.38, 0.3).cyl('#2a1616', 0, 0.92, 0.6, 0.1, 0.01, 0.2, [-0.4, 0, 0]).ball('#3f8bff', 0, 2.15, 0.08, 0.12, 0.1, 0.12, undefined, true);
    for (const p of [[-0.45, 1.75, 0.3], [0.5, 1.65, 0.28], [0.3, 1.95, 0.28], [-0.55, 1.05, 0.3], [0.56, 1.05, 0.28]]) b.ball('#e8a8e8', ...p, 0.07, 0.07, 0.05);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.39; const [x, z] = [sin(a), cos(a)]; k.part(`t${i}`, x * 0.42, 0.75, z * 0.4).tube(i % 2 ? '#8e348e' : V, [[x * 0.4, 0.8, z * 0.38], [x * 0.72, 0.42, z * 0.68], [x * 0.95, 0.12, z * 0.9], [x * 1.2, 0.12, z * 1.1], [x * 1.3, 0.28, z * 1.18]], 0.17, 0.04); for (const q of [0.95, 1.12]) k.parts[k.parts.length - 1].ball('#f0b0e8', x * q, 0.21, z * q * 0.94, 0.05, 0.035, 0.05); }
  }, (j, s) => { j.body.position.y = j.body.userData.rest.y + sin(s.t * 2) * 0.05; for (let i = 0; i < 8; i++) j[`t${i}`].rotation.set(sin(s.t * 2.4 + i * 1.7) * 0.12, sin(s.t * 1.8 + i * 1.3) * 0.2, 0); }],
  morgor: [(k) => {
    const C = '#3a1230'; const b = k.part('body', 0, 0, 0); cloak(b, C, '#240a1c', 1.65, 0.85, 0.85); b.box('#6a3286', 0, 0.72, 0.575, 0.34, 1.3, 0.1, [-0.3, 0, 0], 0.4); for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; b.ball('#ff9a2a', sin(a) * 0.87, 0.07, cos(a) * 0.74, 0.045, 0.045, 0.045, undefined, true); }
    for (const s of TWO) b.ball('#4a4a5e', s * 0.45, 1.38, 0, 0.25, 0.17, 0.25).cyl('#6a6a80', s * 0.58, 1.55, 0, 0.005, 0.07, 0.26, [0, 0, -s * 0.5]);
    const h = k.part('head', 0, 1.5, 0).ball(C, 0, 1.86, -0.04, 0.4, 0.42, 0.38).ball('#0c060e', 0, 1.82, 0.13, 0.29, 0.31, 0.255).ring('#5a2048', 0, 1.83, 0.19, 0.3, 0.05); for (const s of TWO) h.ball('#ff2a2a', s * 0.11, 1.86, 0.375, 0.065, 0.04, 0.03, [0, 0, s * 0.35], true); crown(h, 2.1, 0.32, '#ff8a1a', true, '#ffe08a');
    k.part('armL', -0.45, 1.3, 0).tube(C, [[-0.45, 1.3, 0], [-0.76, 1.02, 0.18], [-0.68, 0.95, 0.45]], 0.16, 0.15).ball('#4a4a5e', -0.67, 0.95, 0.58, 0.11);
    k.part('armR', 0.45, 1.3, 0).tube(C, [[0.45, 1.3, 0], [0.78, 1.08, 0.18], [0.82, 1.05, 0.4]], 0.16, 0.15).ball('#4a4a5e', 0.82, 1.05, 0.53, 0.11).cyl('#4a3020', 0.82, 1.1, 0.55, 0.04, 0.04, 2.1).ball('#ff5a1a', 0.82, 2.25, 0.55, 0.17, 0.19, 0.17, undefined, true).ball('#ffd060', 0.82, 2.27, 0.62, 0.11, 0.13, 0.12, undefined, true).cyl('#ff8a1a', 0.82, 2.5, 0.55, 0.004, 0.11, 0.26, undefined, true);
  }, (j, s) => { j.head.rotation.z = sin(s.t * 1.3) * 0.04; j.armR.rotation.x = sin(s.t * 1.8) * 0.07; j.armL.rotation.x = -0.15 + sin(s.t * 2.2) * 0.2; j.body.rotation.y = sin(s.t) * 0.05; }],
  rock: [(k) => k.part('body', 0, 0.45, 0).box('#8a6a54', 0, 0.45, 0, 0.32, 0.3, 0.3, [0.3, 0.4, 0]), still],
  ink: [(k) => k.part('body', 0, 0.45, 0).ball('#2a2238', 0, 0.45, 0, 0.21), still],
  fireball: [(k) => flame(k, 0.27), still],
  acorn: [(k) => k.part('body', 0, 0.45, 0).ball('#c08a3a', 0, 0.42, 0, 0.12, 0.14, 0.12).ball('#6a4a20', 0, 0.52, 0, 0.14, 0.07, 0.14), still],
  ronce_shield: [(k) => { const b = k.part('orbit', 0, 0, 0); for (const [y, t] of [[0.75, 0.1], [1.25, -0.12]]) { b.ring('#6a2f6e', 0, y, 0, 0.95, 0.06, [PI / 2 + t, 0, 0]); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; b.cyl('#efe6d4', sin(a) * 1.03, y - cos(a) * 0.95 * sin(t), cos(a) * 1.03, 0.004, 0.045, 0.17, [PI / 2 * cos(a), 0, -PI / 2 * sin(a)]); } } }, spin(0.6)],
  masque_shield: [orbit(8, 1.0, 1.0, (b, x, y, z, i) => b.ball('#b0a4d0', x, y, z, 0.28 + (i % 3) * 0.07)), spin(0.8), { glass: true }],
  minotaure_shield: [orbit(8, 0.95, 1.15, (b, x, y, z) => b.ball('#fff0b4', x, y, z, 0.035, 0.15, 0.035, undefined, true).ball('#fff0b4', x, y, z, 0.13, 0.03, 0.03, undefined, true)), spin(1.2)],
  worm_shield: [orbit(9, 0.95, 1.1, (b, x, y, z, i, a) => b.box('#d0a050', x, y, z, 0.38, 0.3, 0.15, [0, a, i * 0.7], 0.35)), spin(1)],
  kraken_shield: [orbit(9, 1.1, 1.2, (b, x, y, z, i) => b.ball('#c8f0ff', x, y, z, 0.17 + (i % 3) * 0.07)), spin(0.7), { glass: true }],
  morgor_shield: [orbit(18, 1.1, 1.1, (b, x, y, z, i) => b.ball(i % 2 ? '#1f0d2a' : '#7a2f94', x, 1.1 + z * 0.35, z, 0.12)), spin(1.4)],
  morgor_shield2: [orbit(18, 1.1, 1.1, (b, x, y, z, i) => b.ball(i % 2 ? '#ff5a1a' : '#ffc04a', x, 1.1 + z * 0.35, z, 0.12, 0.12, 0.12, undefined, true)), spin(1.8)],
});

/** Statue du désert : elle tourne vraiment, et sa flèche dorée montre où elle regarde. */
const statue = (a) => [(k) => {
  const base = k.part('base', 0, 0, 0);
  base.cyl('#8a6a42', 0, 0.07, 0, 0.42, 0.46, 0.14);
  const b = k.part('body', 0, 0, 0);
  b.cyl('#c89a5e', 0, 0.5, 0, 0.27, 0.36, 0.76).ball('#d8ac6e', 0, 0.95, 0, 0.29, 0.27, 0.28);
  b.box('#e0b87c', 0, 0.98, 0.27, 0.09, 0.16, 0.1);
  for (const x of [-0.12, 0.12]) b.ball('#3a2a1c', x, 1.03, 0.25, 0.045);
  b.box('#ff9a20', 0, 1.27, -0.02, 0.15, 0.09, 0.5, undefined, 0.25, true).box('#ff9a20', 0, 1.27, 0.22, 0.28, 0.09, 0.28, [0, Math.PI / 4, 0], 0.1, true);
}, (j) => { j.body.rotation.y = a; }, { fixed: true }];
// Objets qui méritent un vrai volume. `fixed` : ils ne se tournent pas vers le héros.
Object.assign(MODELS, {
  geyser_jet: [(k) => { const b = k.part('body', 0, 0, 0); for (const [y, r] of [[0.1, 0.3], [0.5, 0.2], [0.95, 0.17], [1.4, 0.22], [1.75, 0.15]]) b.ball(y > 1 ? '#ffc04a' : '#ff6a1a', 0, y, 0, r, 0.32, r, undefined, true); for (let i = 0; i < 5; i++) b.ball('#ffde7a', sin(i * 1.26) * 0.3, 1.3 + (i % 2) * 0.25, cos(i * 1.26) * 0.3, 0.07, 0.07, 0.07, undefined, true); }, (j, s) => { j.body.scale.y = 0.95 + sin(s.t * 14) * 0.07; }, { fixed: true }],
  spikes_up: [(k) => { const b = k.part('body', 0, 0, 0); for (const x of [-0.3, 0, 0.3]) for (const z of [-0.3, 0, 0.3]) b.cyl('#7a8098', x, 0.24, z, 0.004, 0.1, 0.48); }, still, { fixed: true }],
  crystal_red: [(k) => crystal(k, '#e8404a'), still, { fixed: true }],
  statue_down: statue(0), statue_right: statue(Math.PI / 2), statue_up: statue(Math.PI), statue_left: statue(-Math.PI / 2),
  crystal_blue: [(k) => crystal(k, '#3a8ae8'), still, { fixed: true }],
});
