// DESSINS DES MATHS du mode Apprendre (maths.js) : pizza, chocolat, droite, horloge, journée, pièces et billets.
const EUROPE = 'M16.9 6.9L16.3 8.7L17.2 9.7L18 10.6L19.4 10.8L20.4 11.4L20.9 -13.5L21.5 -14.5L20.4 -14.5L20.3 -13.4L20.5 -12.2L19.3 -12.5L17.9 -11.6L16.8 -10.9L16.4 -9.8L14.9 -10.6L14.8 -12L13.5 -12.9L14.9 -12.6L17 -12.1L18.3 -12.4L18.6 -13.7L17 -14.4L15.5 -15.2L14.2 -15.3L13.2 -16L11.5 -16.9L10.2 -16.5L9 -16.1L7.6 -16.4L6.1 -15.9L5 -15.5L4 -14.6L2.9 -13.8L1.9 -12.5L1.3 -11.4L-0.2 -9.9L-1.1 -9.1L-2.7 -8.3L-3 -6.7L-2.9 -5.2L-1.8 -4L0.4 -5.4L1.2 -3.4L1.7 -1.4L2.9 -2.2L4 -3.4L4.1 -4.6L5.4 -5.8L4.4 -6.6L4.5 -8.3L5.2 -9.2L6.5 -9.9L7 -11.4L8.5 -11.8L9.2 -10.9L7.9 -9.9L6.7 -8.8L6.9 -7.6L7.5 -6.4L9.4 -6.3L10.7 -6.5L10.2 -5.5L8.1 -5.2L8.6 -3.9L7 -3.6L6.6 -2.1L6 -0.9L4 -0.6L2.5 0L0.8 0.1L-0.2 -0.8L0.1 -1.9L0.2 -3L-1.1 -2.6L-0.8 -1.4L-0.7 0.2L-1.7 0.7L-3.2 1.2L-3.7 2.2L-5 3.3L-5.9 4.3L-7.1 4.3L-6.8 5.4L-8.8 5.5L-7.9 6.3L-7.1 7.5L-6.9 10.4L-8.2 10.5L-9.4 10.4L-10.6 10.2L-11.5 11L-11.3 12.1L-11.7 15.3L-11.3 16.6L-9.9 17L-9.4 18L-7.3 17.3L-6.5 16.4L-5.9 15.2L-5.4 12.9L-4.1 12.1L-4 10.8L-2.3 10.9L-1.1 10.1L0 10L0.4 11.1L1.6 12.5L2.5 13.2L3.4 14L3.7 16.1L4.3 15L4.1 13.5L3.6 12.1L2.4 11.3L1.4 9.8L1.4 8.6L2.4 9.2L3.5 10.3L4.6 11.1L5.6 12.1L5.6 13.7L6.5 15L6.7 16.1L7.9 17.2L7.9 16L7.8 14.7L8.7 13.1L10 12.6L10.6 11.6L11.2 10.3L11.3 9.2L12.1 8.1L13.2 7.3L14.2 7.9L14 9.4L15.4 8.9L14.9 7.8L16.9 6.9zM-7.6 2.4L-9.2 3.8L-8 3.4L-6.9 3.3L-5.2 2.2L-5.6 1L-6.1 -0.1L-7 -1.6L-7.1 -3.5L-7.9 -4.6L-9.1 -4.5L-9.5 -3.4L-9.4 -2.1L-9.1 -0.9L-7.8 0.1L-8.5 1.5L-8 2.6zM-15.3 -12.2L-17.6 -12.1L-18.7 -11.3L-19.4 -12.4L-20.4 -11.8L-19.2 -10.5L-18.1 -9.6L-16.7 -9.7L-14.7 -10.5L-14.2 -11.5L-14.9 -12.3zM4.1 -25.9L2.8 -25.8L1.3 -25.7L1.9 -24.2L3.4 -24.2L2.6 -23.2L4 -22.6L5 -24L6.7 -24.7L5.5 -25.2L4.6 -25.9zM-10.3 -1.1L-11.2 -0.2L-12 0.6L-12.1 2.3L-10.5 1.9L-9.6 1.1L-9.7 -0.1L-9.7 -1.2zM6.5 -26.2L5.3 -25.7L6.5 -25.4L7.7 -25.4L9.4 -25.4L10.1 -26.2L8.6 -26.4L7.5 -26.4z';
const pol = (r, a) => [r * Math.sin(a), -r * Math.cos(a)].map((v) => +v.toFixed(2)); // 0 = midi, sens des aiguilles
const TAU = Math.PI * 2;
/** Une pizza en n parts égales. « pris » : les parts servies, qui s'écartent des autres. */
export function pizza(n, pris = [], { jouer = false, large = 116 } = {}) {
  const part = (i) => {
    const a = (i * TAU) / n, b = ((i + 1) * TAU) / n, m = (a + b) / 2, oui = pris.includes(i), g = b - a, [dx, dy] = oui ? pol(9, m) : [0, 0];
    const arc = (r) => { const [x1, y1] = pol(r, a), [x2, y2] = pol(r, b); return `M0 0L${x1} ${y1}A${r} ${r} 0 ${g > Math.PI ? 1 : 0} 1 ${x2} ${y2}z`; };
    const r0 = Math.min(1, n / 2), pose = [[.3, 72], [.72, 60], [.5, 42]].map(([k, r]) => pol(r, a + g * k)), t = n > 8 ? .62 : n > 4 ? .82 : 1;
    const champi = ([x, y]) => `<g transform="translate(${x} ${y}) scale(${t})"><path d="M-9 1a9 8 0 0 1 18 0c0 3-5 2.5-5.5 2.500V9h-7V3.500C-4 3.5-9 4-9 1z" fill="#fff3df" stroke="#b58a5c" stroke-width="1.5"/></g>`;
    const olive = ([x, y]) => `<circle cx="${x}" cy="${y}" r="${5.5 * t}" fill="#4b3558"/><circle cx="${x}" cy="${y}" r="${2.2 * t}" fill="#ffd66e"/>`;
    const plus = n <= 3 ? [[.18, 50], [.86, 78], [.5, 78]].map(([k, r]) => pol(r, a + g * k)) : [];
    return `<g class="part" data-i="${i}" ${jouer ? `tabindex="0" role="button" aria-label="Part ${i + 1}" aria-pressed="${oui}"` : ''} style="transform:translate(${dx}px,${dy}px)"><path d="${arc(100)}" fill="${oui ? '#c8792c' : '#d9a05a'}" stroke="#fffdf6" stroke-width="2.5" stroke-linejoin="round"/><path d="${arc(88)}" fill="${oui ? '#ffc53d' : '#ffe6a8'}" stroke="#fffdf6" stroke-width="2.5" stroke-linejoin="round"/><g opacity="${oui ? 1 : .55}">${champi(pose[0])}${champi(pose[1])}${olive(pose[2])}${plus.map((p, j) => (j % 2 ? champi(p) : olive(p))).join('')}</g></g>`;
  };
  return `<svg viewBox="${-large} ${-large} ${2 * large} ${2 * large}" role="img" aria-label="Pizza coupée en ${n} parts"><circle r="113" fill="#e7edf7"/><circle r="107" fill="#f7f9fd"/>${[...Array(n)].map((_, i) => part(i)).join('')}</svg>`;
}
/** Une tablette de chocolat en d parts, dont n pleines. Emballée, on ne voit pas les parts. */
export function tablette(n, d, emballee) {
  const L = 300 / d, c = [...Array(d)].map((_, i) => `<path d="M${i * L + 1.5} 1.500h${L - 3}v47h${3 - L}z" fill="${i < n ? '#6b3f22' : '#fff'}" stroke="${i < n ? '#4a2a14' : '#b9a68c'}" stroke-width="2" ${i < n ? '' : 'stroke-dasharray="5 4"'}/>${i < n ? `<path d="M${i * L + 7} 7h${L - 14}v36h${14 - L}z" fill="#7d4c2b"/>` : ''}`).join('');
  return `<svg viewBox="0 0 300 50">${emballee ? '<path d="M1.5 1.500h297v47h-297z" fill="#2f66c2" stroke="#1b4a96" stroke-width="2"/><path d="M14 1.500v47M286 1.500v47" stroke="#7fa6e6" stroke-width="5"/><text x="150" y="26" font-size="25" style="fill:#fff">?</text>' : c}</svg>`;
}
/** La droite de 0 à u, graduée en d parts par unité. « la » : où est le lièvre. « sauts » : les bonds de la réponse. */
export function droite(u, grad, la, sauts) {
  const N = u * grad, x = (i) => 22 + (i * 316) / N;
  return `<svg viewBox="0 0 360 170" class="droite"><path d="M22 110H338" stroke="#22304f" stroke-width="5" stroke-linecap="round"/>
${[...Array(N + 1)].map((_, i) => { const e = i % grad === 0; return `<path d="M${x(i).toFixed(1)} ${e ? 94 : 100}v${e ? 32 : 20}" stroke="#22304f" stroke-width="${e ? 5 : 3}" stroke-linecap="round"/>${e ? `<text x="${x(i).toFixed(1)}" y="146" font-size="24">${i / grad}</text>` : ''}`; }).join('')}
${sauts ? [...Array(sauts.n)].map((_, i) => { const a = x(i * sauts.pas), b = x((i + 1) * sauts.pas), h = Math.min(46, 18 + (b - a) * .4); return `<path d="M${a.toFixed(1)} 90Q${((a + b) / 2).toFixed(1)} ${90 - h * 1.3} ${b.toFixed(1)} 90" fill="none" stroke="#3a8a4a" stroke-width="4" stroke-linecap="round"/>`; }).join('') + `<circle cx="${x(sauts.n * sauts.pas).toFixed(1)}" cy="110" r="9" fill="#55a863" stroke="#fff" stroke-width="3"/>` : ''}
${la == null ? '' : `<text transform="translate(${x(la).toFixed(1)} ${sauts ? 30 : 72}) scale(-1 1)" font-size="38" ${sauts ? 'opacity="0"' : ''}>🐇</text>`}
<path d="M0 20H360V170H0z" fill="transparent" class="zone"/></svg>`;
}

// ------------------------------------------------------------------ horloge
/** Le cadran. La petite aiguille bleue avance entre deux heures, comme une vraie. */
export function horloge(t, { minutes = false, mobile = false, r = 116 } = {}) {
  let h = '', c12 = '';
  for (let i = 0; i < 60; i++) { const [a, b] = pol(97, (i * TAU) / 60), [c, d] = pol(i % 5 ? 92 : 86, (i * TAU) / 60); h += `<path d="M${a} ${b}L${c} ${d}" stroke="#22304f" stroke-width="${i % 5 ? 1.5 : 4}" stroke-linecap="round"/>`; }
  for (let i = 1; i <= 12; i++) { const [x, y] = pol(71, (i * TAU) / 12); c12 += `<text x="${x}" y="${y + 1}" font-size="22" class="ch">${i}</text>`; if (minutes) { const [u, v] = pol(112, (i * TAU) / 12); h += `<text x="${u}" y="${v + .5}" font-size="12.5" style="fill:#fff">${i === 12 ? 0 : i * 5}</text>`; } }
  const R = minutes ? 123 : 110;
  return `<svg viewBox="${-R} ${-R} ${2 * R} ${2 * R}" class="${mobile ? 'cadran' : ''}" role="img" aria-label="Horloge"><circle r="${minutes ? 121 : 107}" fill="#2a5ba6"/><circle r="101" fill="#fff"/>${h}
<g class="ph" transform="rotate(${(t / 2) % 360})"><path d="M0 12V-44" stroke="#1b4a96" stroke-width="11" stroke-linecap="round"/><path d="M-10-40L0-58L10-40z" fill="#1b4a96"/></g>
<g class="gm" transform="rotate(${(t % 60) * 6})"><path d="M0 16V-78" stroke="#e08a00" stroke-width="6.5" stroke-linecap="round"/><path d="M-7-74L0-91L7-74z" fill="#e08a00"/></g>${c12}<circle r="8.5" fill="#22304f"/></svg>`;
}
const mixe = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const CIELS = [[0, '#0c1a3d', '#1d3263'], [5.5, '#14264f', '#37508a'], [7, '#6f9bd6', '#ffc58a'], [9, '#58aee8', '#cfeafa'], [17, '#58aee8', '#d8eefa'], [19.5, '#6a86c9', '#ffb377'], [21, '#1b2f61', '#5b5a92'], [22.5, '#0c1a3d', '#1d3263'], [24, '#0c1a3d', '#1d3263']];
/** Le ciel et la maison à la minute t (0 à 1439). */
export function ciel(t) {
  const h = t / 60, i = CIELS.findIndex((c, j) => j && h <= c[0]), [A, B] = [CIELS[i - 1], CIELS[i]], k = (h - A[0]) / (B[0] - A[0]), nuit = h < 7 ? Math.min(1, (7 - h) / 1.5) : h > 19.5 ? Math.min(1, (h - 19.5) / 1.5) : 0;
  const astre = (p) => [30 + p * 300, 120 - Math.sin(p * Math.PI) * 92], jour = (h - 6.5) / 14, lune = ((h + 24 - 20.5) % 24) / 10, allume = (h >= 6.75 && h < 8) || (h >= 18.75 && h < 21);
  const s = jour > 0 && jour < 1 ? astre(jour) : null, l = lune < 1 ? astre(lune) : null, ombre = (c) => mixe(c, '#101d42', nuit * .6);
  return `<svg viewBox="0 0 360 170" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="gc" x2="0" y2="1"><stop stop-color="${mixe(A[1], B[1], k)}"/><stop offset="1" stop-color="${mixe(A[2], B[2], k)}"/></linearGradient></defs><path d="M0 0h360v170H0z" fill="url(#gc)"/>
<g fill="#fff" opacity="${nuit}">${[[40, 30], [92, 58], [130, 22], [188, 46], [236, 18], [282, 52], [330, 26], [160, 78], [62, 84]].map(([x, y], j) => `<circle cx="${x}" cy="${y}" r="${1.3 + (j % 3) * .5}"/>`).join('')}</g>
${s ? `<circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="25" fill="#fff3b0" opacity=".45"/><circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="17" fill="#ffd23f"/>` : ''}${l ? `<path transform="translate(${l[0].toFixed(1)} ${l[1].toFixed(1)})" d="M5-15A15 15 0 1 0 15 6A12 12 0 0 1 5-15z" fill="#fff6d2"/>` : ''}
<path d="M0 128Q70 96 150 122T360 108V170H0z" fill="${ombre('#8cc069')}"/><path d="M0 148Q110 124 220 142T360 134V170H0z" fill="${ombre('#6aa84f')}"/>
<path d="M248 92h62v50h-62z" fill="${ombre('#f6e7c8')}"/><path d="M240 94L279 62L318 94z" fill="${ombre('#b5653a')}"/><path d="M272 116h15v26h-15z" fill="${ombre('#7a4f2a')}"/>${[254, 292].map((x) => `<path d="M${x} 102h13v13h-13z" fill="${allume ? '#ffd76a' : ombre('#a9cdea')}" stroke="${ombre('#7a4f2a')}" stroke-width="2"/>`).join('')}</svg>`;
}

// ------------------------------------------------------------------ pièces et billets
/** Diamètre en mm, famille de couleur. Les pièces gardent entre elles leurs vraies proportions. */
export const PIECES = { 1: [16.25, 'c'], 2: [18.75, 'c'], 5: [21.25, 'c'], 10: [19.75, 'o'], 20: [22.25, 'o'], 50: [24.25, 'o'], 100: [23.25, 'b'], 200: [25.75, 'b'] };
export const BILLETS = { 500: [120, 62, '#aeb6b9', '#6b7579', '#dfe3e4'], 1000: [127, 67, '#dd8d86', '#a5443f', '#f5d6d2'], 2000: [133, 72, '#86abd9', '#2f5f9e', '#d5e3f4'], 5000: [140, 77, '#eeae6c', '#b5651d', '#fbe3c8'] };
const TEINTES = { c: ['#cf8257', '#8a4726', '#e3a680'], o: ['#e6bb4b', '#94690f', '#f4d987'], a: ['#d3d8dd', '#747d87', '#eef1f4'] };
const etoile = (x, y, r, c) => `<path fill="${c}" d="M${[...Array(10)].map((_, i) => { const [a, b] = pol(i % 2 ? r * .42 : r, (i * TAU) / 10); return `${(x + a).toFixed(1)} ${(y + b).toFixed(1)}`; }).join('L')}z"/>`;
function bord(v) { // 20 c : sept encoches ; 10 c et 50 c : bord festonné ; les autres : rondes
  const p = []; for (let i = 0; i < 210; i++) { const a = (i * TAU) / 210; let r = 49; if (v === 20) { const e = Math.abs(((i + 15) % 30) - 15); if (e < 3) r -= 3.2 - e; } else if (v === 10 || v === 50) r -= i % 5 === 0 ? 1.8 : 0; p.push(pol(r, a).join(' ')); } return `M${p.join('L')}z`;
}
export function piece(v) {
  const [, f] = PIECES[v], bi = f === 'b', ext = TEINTES[bi ? (v === 100 ? 'o' : 'a') : f], int = TEINTES[bi ? (v === 100 ? 'a' : 'o') : f], n = v >= 100 ? v / 100 : v, cent = v < 100, enc = int[1];
  const etoiles = [...Array(6)].map((_, i) => { const x = bi ? 2 + i * 7 : 0 + i * 7.2, r = bi ? 42.5 : 41, y = Math.sqrt(r * r - x * x); return [x, y]; });
  return `<svg viewBox="-50 -50 100 100"><path d="${bord(v)}" fill="${ext[0]}" stroke="${ext[1]}" stroke-width="2"/>${bi ? `<circle r="35.5" fill="${int[0]}" stroke="${ext[1]}" stroke-width="1.5"/>` : `<circle r="45" fill="none" stroke="${ext[2]}" stroke-width="1.5"/>`}
<g stroke="${enc}" stroke-width=".9" opacity=".45">${etoiles.map(([x, y]) => `<path d="M${x} ${-y + 4}V${y - 4}"/>`).join('')}</g>
${f === 'c' ? `<circle cx="17" cy="-9" r="18" fill="${int[2]}" stroke="${enc}" stroke-width="1.2"/><path transform="translate(17 -9) scale(.62)" d="${EUROPE}" fill="${enc}" opacity=".7"/>` : `<path transform="translate(${bi ? 15 : 19} ${bi ? 0 : -3}) scale(${bi ? .95 : .98})" d="${EUROPE}" fill="${int[2]}" stroke="${enc}" stroke-width=".8"/>`}
${etoiles.map(([x, y]) => etoile(x, -y, 3.2, ext[1]) + etoile(x, y, 3.2, ext[1])).join('')}
<g style="--e:${int[2]}"><text x="${n > 9 ? -18 : -17}" y="${cent ? -8 : 2}" font-size="${n > 9 ? 39 : 52}" textLength="${n > 9 ? 42 : ''}" style="font-family:'Iris Fredoka';font-weight:600;fill:#2b2114;paint-order:stroke;stroke:${int[2]};stroke-width:3px">${n}</text>
${cent ? `<text x="-2" y="20" font-size="12.5" style="fill:#2b2114;paint-order:stroke;stroke:${int[0]};stroke-width:3px">EURO CENT</text>` : `<text x="15" y="3" font-size="13" style="fill:#2b2114;paint-order:stroke;stroke:${int[2]};stroke-width:3px">EURO</text>`}</g></svg>`.replace(' textLength=""', '');
}
export function billet(v) {
  const [L, H, c, f, p] = BILLETS[v], n = v / 100, gx = L * .56, b = H * .84;
  const arche = (x, w, h) => v === 500 ? `<path d="M${x} ${b}V${b - h}h${w}V${b}" /><path d="M${x - 2} ${b - h}h${w + 4}"/>` : v === 2000 ? `<path d="M${x} ${b}V${b - h * .6}Q${x} ${b - h * .9} ${x + w / 2} ${b - h * 1.050}Q${x + w} ${b - h * .9} ${x + w} ${b - h * .6}V${b}"/>` : `<path d="M${x} ${b}V${b - h * .6}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${b - h * .6}V${b}"/>`;
  return `<svg viewBox="0 0 ${L} ${H}"><path d="M1 1H${L - 1}V${H - 1}H1z" fill="${p}" stroke="${f}" stroke-width="2"/><path d="M${L * .34} 2H${L * .86}V${H - 2}H${L * .34}z" fill="${c}" opacity=".75"/><g fill="none" stroke="${f}" stroke-width="2.2">${[0, 1, 2].map((i) => arche(gx - 12 + i * 4, 32 - i * 8, H * .62 - i * 7)).join('')}</g>
${[...Array(12)].map((_, i) => { const [x, y] = pol(H * .17, (i * TAU) / 12); return etoile(L * .24 + x, H * .32 + y, 2.3, '#f0c02e'); }).join('')}
<text x="${L * .17}" y="${H * .76}" font-size="${H * .42}" style="font-family:'Iris Fredoka';font-weight:600;fill:${f}">${n}</text><text x="${L * .9}" y="${H * .2}" font-size="${H * .24}" style="font-family:'Iris Fredoka';font-weight:600;fill:${f}">${n}</text><text x="${L * .24}" y="${H * .32}" font-size="${H * .1}" style="fill:${f}">EURO</text></svg>`;
}
export const argent = (v) => (PIECES[v] ? piece(v) : billet(v));
export const largeur = (v) => (PIECES[v] ? PIECES[v][0] * 2.05 : BILLETS[v][0] * .62);
