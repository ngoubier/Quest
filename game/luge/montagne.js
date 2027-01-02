// LE PAYSAGE de la grande descente : neige damée, sapins, tunnel de glace, village d'igloos. Tout est calculé, rien n'est chargé.
import * as THREE from '../vue3d/three.js';
import { Kit } from '../vue3d/kit.js';
import { fbm, hash } from '../vue3d/realiste/atelier.js';
import { glowDots } from '../vue3d/etincelles.js';
import { END, RAMPS, TUNNEL, ground, midX, midY, mix, range, smooth, yawAt } from './piste.js';

const { sin, cos, PI, max, min, abs, floor, hypot } = Math;
const NOISE = 'float vh(vec2 p){p=fract(p*vec2(0.1031,0.1131));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}\n';

/** L'heure tourne pendant la descente : grand soleil, or du soir, puis les étoiles au village. */
const HOURS = [
  [-60, { top: '#2f7ce0', low: '#cfe8ff', sun: '#fff0d4', power: 3.1, sky: '#a8c8ff', soil: '#c4d6f4', fill: 1.35, stars: 0 }],
  [480, { top: '#3a78d8', low: '#ffe6c4', sun: '#ffe0b0', power: 3.1, sky: '#a4c0fa', soil: '#c0cdec', fill: 1.3, stars: 0 }],
  [900, { top: '#4a5cc4', low: '#ffb486', sun: '#ffb27c', power: 3.0, sky: '#98a8f0', soil: '#a8a4d4', fill: 1.3, stars: 0.05 }],
  [1250, { top: '#2c2f86', low: '#e884a0', sun: '#ff9c94', power: 2.3, sky: '#8890ec', soil: '#8480c0', fill: 1.35, stars: 0.5 }],
  [END, { top: '#141a54', low: '#6a5ab4', sun: '#b0bcff', power: 1.7, sky: '#7c88ec', soil: '#6468b0', fill: 1.5, stars: 1 }],
].map(([s, h]) => [s, Object.fromEntries(Object.entries(h).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v]))]);
export function hourAt(s, out) { let i = 1; while (i < HOURS.length - 1 && s > HOURS[i][0]) i++; const [a, A] = HOURS[i - 1], [b, B] = HOURS[i], k = smooth(a, b, s); for (const n in A) if (A[n].isColor) (out[n] ??= new THREE.Color()).copy(A[n]).lerp(B[n], k); else out[n] = mix(A[n], B[n], k); return out; }

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), W = new THREE.Vector3(), C = new THREE.Color();
/** Beaucoup d'exemplaires d'une forme : [x, y, z, taille, tour, couleur?, hauteur?]. */
export const many = (geo, mat, list, cast = false) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, s, turn = 0, color, h = 1], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, turn, 0)), W.set(s, s * h, s))); if (color) m.setColorAt(i, C.set(color)); }); m.computeBoundingSphere(); m.castShadow = cast; return m; };
export const make = (f) => { const k = new Kit(), p = k.part('a'); f(p); return k.done()[0]; };
const dye = (g, f) => { g.deleteAttribute('uv'); const P = g.attributes.position, a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) (f(C, P.getX(i), P.getY(i), P.getZ(i)), C.toArray(a, i * 3)); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

/** Un sapin chargé de neige : des jupes de branches sombres, un épais manteau blanc sur chacune. */
function pine(seed) {
  const list = [dye(new THREE.CylinderGeometry(0.1, 0.17, 1.1, 6).translate(0, 0.5, 0), (c) => c.set('#5c4230'))];
  for (const i of range(5)) {
    const r = 1.35 - i * 0.25, y = 0.95 + i * 0.72, n = 11, wob = (a) => 1 + sin(a * n * 0.5 + seed + i) * 0.1 + sin(a * 3 + seed * 2 + i) * 0.07;
    const skirt = (r1, h, dy, drop, color) => { const g = new THREE.ConeGeometry(r1, h, 22, 1, true); const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const x = P.getX(k), z = P.getZ(k), a = Math.atan2(x, z), q = hypot(x, z) / r1; P.setXYZ(k, x * wob(a), P.getY(k) - q * q * drop * (0.7 + 0.6 * sin(a * n * 0.5 + seed + i) ** 2), z * wob(a)); } g.translate(0, y + dy, 0); return dye(g, color); };
    list.push(skirt(r, 1.25, 0.28, 0.2, (c, x, yy) => c.set('#1f4a44').lerp(new THREE.Color('#3c7a62'), smooth(y - 0.6, y + 0.7, yy))));
    list.push(skirt(r * 0.86, 1.12, 0.42, 0.14, (c, x, yy, z) => c.set('#c4d8f6').lerp(new THREE.Color('#ffffff'), smooth(-0.6, 0.5, -x - z * 0.4 + (yy - y) * 0.8))));
  }
  const g = THREE.mergeGeometries(list); g.computeVertexNormals(); return g;
}

/** Construit tout, petit à petit : chaque `yield` rend la main à l'écran. */
export function* buildMountain({ mobile }) {
  const root = new THREE.Group(), U = { time: { value: 0 }, top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, stars: { value: 0 }, dir: { value: new THREE.Vector3(-0.5, 0.42, -0.75).normalize() } };
  const chunks = [], LEN = 60;

  // ---------------------------------------------------------------- la neige
  const snow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  snow.onBeforeCompile = (s) => {
    s.uniforms.uSun = U.sun;
    s.vertexShader = `attribute float side;varying float vU;varying vec3 vAt;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=side;vAt=position;')}`;
    s.fragmentShader = `uniform vec3 uSun;varying float vU;varying vec3 vAt;\n${NOISE}${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float far=length(vViewPosition);float groomed=1.0-smoothstep(5.6,6.8,abs(vU));
      float lines=0.5+0.5*sin(vU*14.0);diffuseColor.rgb*=1.0-groomed*(0.11*lines)*(1.0-smoothstep(16.0,60.0,far));
      diffuseColor.rgb*=0.93+0.1*vn(vAt.xz*0.7)+0.05*vn(vAt.xz*3.1);`).replace('#include <opaque_fragment>', `
      { vec2 c=floor(vAt.xz*26.0);float g=vh(c);vec3 v=normalize(vViewPosition);float tw=step(0.992,g)*pow(0.5+0.5*sin(g*900.0+dot(v,vec3(40.0,30.0,50.0))),8.0);outgoingLight+=uSun*tw*0.9*(1.0-smoothstep(8.0,34.0,far)); }
      #include <opaque_fragment>`)}`;
  };
  const cols = mobile ? 52 : 76, rows = mobile ? 30 : 44, first = -2, last = Math.ceil((END + 260) / LEN), e = 0.5;
  const WHITE = new THREE.Color('#f6faff'), BLUE = new THREE.Color('#bcd4f8'), ICE = new THREE.Color('#9cd0f6'), ROCK = new THREE.Color('#767c96');
  for (let q = first; q < last; q++) {
    const s0 = q * LEN, P = [], N = [], K = [], S = [], I = [];
    for (let j = 0; j <= rows; j++) {
      const s = s0 + (j / rows) * LEN, xm = midX(s);
      for (let i = 0; i <= cols; i++) {
        const t = (i / cols) * 2 - 1, u = Math.sign(t) * (abs(t) * 17 + abs(t) ** 3.2 * 110), x = xm + u, h = ground(x, s);
        const dx = (ground(x + e, s) - h) / e, ds = (ground(x, s + e) - h) / e, l = hypot(dx, 1, ds);
        P.push(x, h, -s); N.push(-dx / l, 1 / l, ds / l); S.push(u);
        C.copy(WHITE).lerp(BLUE, smooth(0.1, 0.6, hypot(dx, ds)) * 0.5 + smooth(5.4, 6.4, abs(u)) * (1 - smooth(6.4, 8.4, abs(u))) * 0.22);
        const inT = smooth(TUNNEL[0] - 8, TUNNEL[0], s) * (1 - smooth(TUNNEL[1], TUNNEL[1] + 8, s));
        C.lerp(ICE, inT * 0.75).lerp(ROCK, smooth(1.1, 1.6, hypot(dx, ds)) * 0.6);
        K.push(C.r, C.g, C.b);
        if (i < cols && j < rows) { const k = j * (cols + 1) + i; I.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1); }
      }
      if (j % 9 === 8) yield;
    }
    const g = new THREE.BufferGeometry();
    for (const [n, a, d] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ['side', S, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, d));
    g.setIndex(I);
    const grp = new THREE.Group(), m = new THREE.Mesh(g, snow); m.receiveShadow = true; grp.add(m); root.add(grp); chunks.push([s0, s0 + LEN, grp]); yield;
  }
  const chunkOf = (s) => chunks[max(0, min(chunks.length - 1, floor(s / LEN) - first))][2];

  const std = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), shine = new THREE.MeshBasicMaterial({ vertexColors: true });
  const both = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const ice = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.9, emissive: '#2a86d8', emissiveIntensity: 0.28 });

  // ---------------------------------------------------------------- les sapins
  const shapes = [pine(1), pine(4.3)]; yield;
  const per = mobile ? 42 : 74;
  for (const [i, [s0, , grp]] of chunks.entries()) {
    const lists = [[], []];
    for (const k of range(per)) {
      const s = s0 + hash(i, k, 21) * LEN, side = hash(i, k, 22) * 2 - 1, u = Math.sign(side) * (11.5 + abs(side) ** 1.7 * 78), x = midX(s) + u;
      if ((s > END - 90 && abs(u) < 42) || fbm(x / 26, s / 26, 23) < -0.22) continue;
      lists[k % 2].push([x, ground(x, s) - 0.25, -s, 1.05 + hash(k, i, 25) * 1.15, k * 2.4, undefined, 0.9 + hash(k, i, 26) * 0.35]);
    }
    lists.forEach((l, k) => l.length && grp.add(many(shapes[k], both, l, true))); yield;
  }

  // ---------------------------------------------------------------- les tremplins : une langue de neige, des planches rayées, deux fanions
  for (const [end, c, w, h, l] of RAMPS) {
    const P = [], K = [], I = [], n = 14, a = new THREE.Color('#f2f8ff'), b = new THREE.Color('#e8485c'), edge = new THREE.Color('#9cb8e4');
    const top = (t, x) => { const s = end - l + t * l; return [midX(s) + x, ground(midX(s) + x, s) + h * t * t + 0.05, -s]; };
    for (const i of range(n + 1)) { const t = i / n; for (const x of [-w, w]) { P.push(...top(t, c + x)); C.copy(i % 4 < 2 && t > 0.35 ? b : a); K.push(C.r, C.g, C.b); } if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
    const flat = g.toNonIndexed(); flat.computeVertexNormals(); const lid = new THREE.Mesh(flat, both); lid.receiveShadow = true;
    const SP = [], SK = []; const wall = (p, q) => { const d = (v) => [v[0], v[1] - h - 0.8, v[2]]; for (const v of [p, q, d(p), q, d(q), d(p)]) { SP.push(...v); SK.push(edge.r, edge.g, edge.b); } };
    for (const i of range(n)) for (const x of [-w, w]) wall(top(i / n, c + x), top((i + 1) / n, c + x)); wall(top(1, c - w), top(1, c + w));
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(SK, 3)); sg.computeVertexNormals();
    const sides = new THREE.Mesh(sg, both); sides.castShadow = true;
    const flags = make((p) => { for (const x of [-w - 0.5, w + 0.5]) p.cyl('#7a4a28', x, 1.5, 0, 0.06, 0.07, 3).box('#ffcf4a', x + 0.52, 2.6, 0, 1, 0.62, 0.05); }).solid, f = new THREE.Mesh(flags, std), [x, y, z] = top(0.5, c); f.position.set(x, y - h * 0.25, z); f.rotation.y = yawAt(end); f.castShadow = true;
    chunkOf(end - 1).add(lid, sides, f); yield;
  }

  // ---------------------------------------------------------------- le tunnel : des arches de glace, des cristaux qui luisent
  const arch = make((p) => { for (const i of range(17)) { const a = (i / 16) * PI, r = 9.4, k = 1 + 0.3 * hash(i, 3, 7); p.box(i % 2 ? '#9fdcff' : '#c4ecff', cos(a) * r, sin(a) * 7.2 - 0.4, 0, 2.3 * k, 1.5 * k, 3.1, [0, 0, a + PI / 2], 0.12); } for (const i of range(5)) { const a = 0.6 + i * 0.49; p.cyl('#e4f8ff', cos(a) * 8.1, sin(a) * 5.9 - 0.9, 0.4, 0.2, 0.01, 1.3 + hash(i, 5, 8)); } }).solid;
  const arches = []; for (let s = TUNNEL[0]; s < TUNNEL[1]; s += 5.6) arches.push([midX(s), midY(s), -s, 1, yawAt(s) + (hash(s, 1) - 0.5) * 0.12]);
  root.add(many(arch, ice, arches));
  const crystal = make((p) => { for (const i of range(6)) { const a = i * 1.05, t = 0.35 + 0.1 * (i % 3); p.cyl(i % 2 ? '#7cf0ff' : '#a8c8ff', sin(a) * 0.35, 0.6 + (i % 3) * 0.25, cos(a) * 0.35, 0.01, 0.2, 1.3 + (i % 3) * 0.5, [cos(a) * t, 0, -sin(a) * t], true); } }).glow;
  const pts = [], gems = []; for (let s = TUNNEL[0] + 4; s < TUNNEL[1]; s += 9) for (const d of [-1, 1]) { const x = midX(s) + d * 7.9, y = ground(x, s); gems.push([x, y - 0.1, -s, 0.9 + hash(s, d, 4) * 0.7, s]); pts.push(x, y + 1, -s); }
  root.add(many(crystal, shine, gems));
  const halo = (list, size, colors) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(range(list.length / 3).flatMap((i) => colors[i % colors.length]), 3)); const p = new THREE.Points(g, glowDots(size)); p.renderOrder = 4; p.frustumCulled = false; root.add(p); return p; };
  halo(pts, 5, [[0.16, 0.5, 0.62], [0.24, 0.32, 0.6]]); yield;

  // ---------------------------------------------------------------- le village : igloos, sapin de lumières, arrivée
  const igloo = make((p) => { const c = ['#f4f9ff', '#dfeafa', '#e9f2fd']; for (const r of range(5)) { const y = 0.3 + r * 0.5, rad = Math.sqrt(max(0.1, 6.6 - (y + 0.05) ** 2)), n = 16 - r * 3; for (const i of range(n)) { const a = ((i + (r % 2) / 2) / n) * PI * 2; if (r < 3 && cos(a) > 0.93) continue; p.box(c[(i + r) % 3], sin(a) * rad, y, cos(a) * rad, (2 * PI * rad) / n - 0.05, 0.47, 0.5, [-Math.asin(min(1, y / 2.6)) * 0.85, a, 0, 'YXZ'], 0.3); } } p.ball('#eaf3ff', 0, 2.25, 0, 1.2, 0.5, 1.2); for (const s of [-1, 1]) p.box('#dce9fa', s * 0.85, 0.7, 2.75, 0.5, 1.4, 1.3, undefined, 0.3); p.box('#f4f9ff', 0, 1.55, 2.75, 2.2, 0.45, 1.35, undefined, 0.4); p.box('#ffb84a', 0, 0.68, 2.5, 1.25, 1.35, 0.1, undefined, 0.1, true).ball('#ffe09a', 0, 1.95, 3.5, 0.2, 0.2, 0.2, undefined, true); });
  const homes = []; for (const [ds, u, k] of [[-34, -17, 1.1], [-16, 18, 1.25], [6, -19, 1.35], [22, 19, 1.1], [40, -15, 1.2], [46, 13, 1.4], [62, -3, 1.3]]) { const s = END + ds, x = midX(s) + u; homes.push([x, ground(x, s) - 0.1, -s, k, ds > 55 ? 0.1 : u < 0 ? 1.1 : -1.1]); }
  root.add(many(igloo.solid, std, homes, true), many(igloo.glow, shine, homes));
  const warm = homes.flatMap(([x, y, z, k, t]) => [x + sin(t) * 3.4 * k, y + 1.1 * k, z + cos(t) * 3.4 * k]);
  const gate = make((p) => { for (const x of [-8.6, 8.6]) { p.cyl('#e8485c', x, 3, 0, 0.28, 0.34, 6.4); for (const i of range(5)) p.cyl('#ffffff', x, 0.9 + i * 1.15, 0, 0.3, 0.33, 0.5); p.ball('#ffcf4a', x, 6.5, 0, 0.5); } for (const i of range(20)) for (const j of range(3)) p.box((i + j) % 2 ? '#22284e' : '#ffffff', -7.6 + i * 0.8, 4.7 + j * 0.5, 0, 0.8, 0.5, 0.16, undefined, 0.02); }).solid;
  const g = new THREE.Mesh(gate, std); g.position.set(midX(END), midY(END), -END); g.castShadow = true; root.add(g);
  const tree = new THREE.Mesh(shapes[0], both); { const s = END + 30, x = midX(s) + 7; tree.position.set(x, ground(x, s) - 0.3, -s); tree.scale.setScalar(2.9); tree.castShadow = true; root.add(tree); const l = []; for (const i of range(44)) { const t = i / 44, r = (1 - t) * 3.9 + 0.2, a = i * 1.05; l.push(x + sin(a) * r, tree.position.y + 2.2 + t * 11.5, -s + cos(a) * r); } halo(l, 1.5, [[1, 0.8, 0.35], [1, 0.35, 0.4], [0.4, 0.85, 1], [0.55, 1, 0.5]]); halo([x, tree.position.y + 14.6, -s], 6, [[1, 0.85, 0.4]]); }
  halo(warm, 8, [[0.75, 0.42, 0.14]]); yield;

  // ---------------------------------------------------------------- le ciel, les étoiles, les sommets au loin
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform float time,stars;uniform vec3 top,low,sun,dir;varying vec3 vD;\n${NOISE}void main(){vec3 d=normalize(vD);float y=max(0.0,d.y);vec3 c=mix(low,top,pow(smoothstep(0.0,0.62,y),0.75));float g=max(0.0,dot(d,dir));c+=sun*(pow(g,420.0)*2.2+pow(g,26.0)*0.3+pow(g,5.0)*0.1)*(1.0-stars*0.9);
    vec2 p=d.xz/(y+0.25);float n=vn(p*3.0+vec2(time*0.01,0.0))*0.6+vn(p*7.0)*0.3;c=mix(c,mix(low,vec3(1.0),0.45),smoothstep(0.5,0.82,n)*0.4*smoothstep(0.02,0.2,y)*(1.0-stars*0.7));
    vec2 q=vec2(atan(d.x,-d.z)*90.0,d.y*110.0);vec2 cell=floor(q);float h=vh(cell);float s=step(0.975,h)*smoothstep(0.42,0.0,length(fract(q)-0.5))*(0.6+0.4*sin(time*2.0+h*90.0));c+=s*stars*smoothstep(0.08,0.3,y)*1.1;
    float a=vn(vec2(d.x*4.0+time*0.05,time*0.06))*0.5+0.35;float band=smoothstep(a-0.16,a,y)*smoothstep(a+0.34,a,y)*(0.6+0.4*vn(vec2(d.x*34.0,time*0.3)));c+=mix(vec3(0.1,0.95,0.6),vec3(0.55,0.35,1.0),smoothstep(a,a+0.3,y))*band*0.5*smoothstep(0.45,1.0,stars);
    gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); sky.frustumCulled = false; sky.renderOrder = -3; root.add(sky);
  const ranges = range(2).map((r) => { const P = [], K = [], n = 190, A = [new THREE.Color('#9db6e6'), new THREE.Color('#7d98d4')][r], B = new THREE.Color('#ffffff'), top = []; const dist = r ? 250 : 330;
    for (const i of range(n + 1)) { const a = (i / n) * PI * 2, c = i % n; top.push([sin(a) * dist, (r ? 24 : 52) + (r ? 42 : 74) * (abs(sin(c * 0.37 + r * 2)) ** 0.7 * 0.6 + 0.55 * abs(sin(c * 0.91 + r)) ** 1.5) * (0.6 + 0.4 * hash(c, r, 9)), cos(a) * dist]); }
    for (const i of range(n)) { const [p, q] = [top[i], top[i + 1]], cut = (v, k) => [v[0], v[1] * k, v[2]], lit = hash(i, r, 12) > 0.5 || p[1] < q[1]; const quad = (k0, k1, c0, c1) => { for (const [v, c] of [[cut(p, k0), c0], [cut(q, k0), c0], [cut(p, k1), c1], [cut(q, k0), c0], [cut(q, k1), c1], [cut(p, k1), c1]]) { P.push(...v); K.push(c.r, c.g, c.b); } }; const hi = B.clone().lerp(A, lit ? 0.12 : 0.5), mid = A.clone().lerp(B, lit ? 0.3 : 0.05); quad(-1.2, 0.58, A.clone().lerp(B, 0.5), A.clone().lerp(B, 0.2)); quad(0.58, 1, mid.lerp(A.clone().lerp(B, 0.2), 0.45), hi); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    const m = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = -2 + r * 0.5; m.material.depthWrite = false; root.add(m); return m; });

  return { root, U, sky, ranges, mats: { std, shine, both, ice }, shapes, halo,
    /** À chaque image : ce qui est loin n'est pas dessiné ; le ciel suit la caméra. */
    frame(s, cam, hour) { for (const [a, b, g3] of chunks) g3.visible = b > s - 45 && a < s + 330; sky.position.copy(cam.position); U.top.value.copy(hour.top); U.low.value.copy(hour.low); U.sun.value.copy(hour.sun); U.stars.value = hour.stars; ranges.forEach((m, r) => { m.position.set(cam.position.x, cam.position.y - 46 + r * 6, cam.position.z); m.material.color.copy(hour.low).lerp(C.set('#ffffff'), 0.25).multiplyScalar(mix(0.96, 0.55, hour.stars)); }); } };
}
