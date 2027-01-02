// La vue 3D : même jeu, mêmes règles ; seul le dessin du monde change. Le jeu (bandeau, menus, dialogues)
// reste dessiné en 2D sur son canvas, transparent là où l'on voit le monde ; la 3D est sur un canvas dessous.
import * as THREE from './three.js';
import { Renderer } from '../../engine/index.js';
import { ambienceFor } from '../ambience.js';
import { PITCH, buildDecor, isInside, skyOf } from './decor.js';
import { REAL, lit, lookOf, setFocus, setLight } from './light.js';
import { Mirror, flow, setWater } from './water.js';
import { setRim } from './kit.js';
import { STEPS, OUTSIDE, PLACES } from './realiste/choix.js';
import { SparkCloud } from './etincelles.js';
import { Lines } from './corde.js';
import { actors, listen, place, sweep, warm } from './actors.js';

const TS = 16;
const FOV = 20; // ouverture de la caméra (degrés) pour la partie visible

// Petites images 2D posées dans la 3D : éclats, traces au sol. (Prénoms et repères : voir _labels.)
const CELL = 128;
const PX = 64; // pixels de jeu par case de planche
const COLS = 8;
const ROWS = 3;
const CELLS = COLS * ROWS;
// ce qui vole dans l'air de chaque lieu ; n = quantité, vx et vy = vitesse (cases par seconde)
const AIR = {
  snow: { color: '#ffffff', size: 0.09, n: 1, vx: 0.3, vy: -1 },
  leaf: { color: '#d8c050', size: 0.1, n: 0.3, vx: 0.4, vy: -0.6 },
  ash: { color: '#a89890', size: 0.07, n: 0.6, vx: 0.2, vy: -0.4 },
  ember: { color: '#ff9040', size: 0.08, n: 0.3, vx: 0.1, vy: 0.6 },
  sand: { color: '#ffe8b0', size: 0.06, n: 0.6, vx: 2.4, vy: -0.05 },
};
const HEAD = 20; // hauteur (pixels de jeu) où l'on accroche repères et prénoms
const STEP = 5; // ms par image (au moins) données à la construction du décor réaliste
const HIDDEN = 30; // ms par image quand l'écran de chargement cache le jeu
const SEEN = 3; // images dessinées en entier derrière cet écran avant de montrer le niveau
const SEND = 400_000; // octets envoyés à la carte graphique par image, avant de montrer ce décor
const STRETCH = 0.86 / Math.cos(PITCH);

const WAIT = 'wait'; // la suite à l'image d'après

/** Renderer qui sait si on a vraiment dessiné quelque chose (sinon, pas de case de planche à envoyer). */
class Sheet extends Renderer {
  get ctx() { this.touched = true; return this.raw; }
  set ctx(c) { this.raw = c; }
}

function quads(material, normal) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CELLS * 12), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(CELLS * 12).map((_, i) => normal[i % 3]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(CELLS * 8), 2));
  g.setIndex(Array.from({ length: CELLS }, (_, i) => [i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3]).flat());
  const m = new THREE.Mesh(g, material);
  m.frustumCulled = false;
  m.count = 0;
  return m;
}

/** Ce qui fabrique le décor réaliste de chaque lieu de `PLACES` (realiste/choix.js). */
const KEPT = 3; // intérieurs gardés en mémoire, en plus de celui où l'on est
export const VILLAGES = { overworld: () => import('./realiste/prebois.js'), givre: () => import('./realiste/givre.js'), seve: () => import('./realiste/seve.js'), sylve: () => import('./realiste/sylve.js'), sylve_marais: () => import('./realiste/sylve.js'), sylve_mare: () => import('./realiste/sylve.js'), sylve_plage: () => import('./realiste/plage.js'), sylve_iles: () => import('./realiste/sylve.js'), sylve_nid: () => import('./realiste/sylve.js'), sylve_malombre: () => import('./realiste/tour.js'), sylve_cime: () => import('./realiste/tour.js'), aurore_nuit: () => import('./realiste/aurore.js'), temps_ponts: () => import('./realiste/temps.js'), aurore: () => import('./realiste/aurore.js'), temps: () => import('./realiste/temps.js'), soleil: () => import('./realiste/soleil.js'), marees: () => import('./realiste/marees.js'), volcan: () => import('./realiste/volcan.js'), volcan_chateau: () => import('./realiste/chateau.js'), cave: () => import('./realiste/grotte.js'), givre_temple: () => import('./realiste/temple-glace.js'), soleil_temple: () => import('./realiste/temple-soleil.js'), seve_chene: () => import('./realiste/chene.js'), aurore_egouts: () => import('./realiste/egouts.js'), temps_arene: () => import('./realiste/temps.js'), soleil_dune: () => import('./realiste/soleil.js'), marees_fond: () => import('./realiste/abysses.js'), marees_kraken: () => import('./realiste/abysses.js') };
for (const id of PLACES) VILLAGES[id] ??= id.startsWith('seve_') && id !== 'seve_shop' ? VILLAGES.seve : () => import('./realiste/maison.js'); // les bois et la clairière ; les maisons et les boutiques

export class View3D {
  constructor(game, { mobile = false, realism = null } = {}) {
    this.game = game;
    this.realism = realism; // décor réaliste (realiste/) : voir _realist
    this.village = null;
    this.kept = []; // ses derniers intérieurs visités
    this.outside = null; // le monde du dehors, mis de côté le temps d'une visite dans sa grotte ou son château
    this.real = false;
    this.mobile = mobile;
    const canvas = (this.canvas = document.createElement('canvas'));
    canvas.style.cssText = 'position:absolute;z-index:0;display:block;visibility:hidden';
    // Échoue (exception) si l'appareil n'a pas WebGL : l'appelant reste alors en 2D.
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.gl.shadowMap.enabled = true;
    // Finesse : baisse toute seule si l'appareil peine (voir _pace). Premier cran : lumière simple, image aussi nette.
    // Dernier cran : sans ombres portées.
    this.levels = mobile ? [1.5, 1.5, 1.2, 0.9, 0.9] : [2, 2, 1.4, 1, 1];
    this.level = 0;
    this.holder = game.canvas.parentElement;
    this.holder.style.position = 'relative';
    Object.assign(game.canvas.style, { position: 'relative', zIndex: 1 });
    this.holder.insertBefore(canvas, game.canvas);

    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 1, 120);
    this.hemi = new THREE.HemisphereLight();
    const sun = (this.sun = new THREE.DirectionalLight());
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(mobile ? 1024 : 1536);
    const half = mobile ? 12 : 16;
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 60 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 3.4; // bord des ombres flou, comme dehors
    this.scene.add(this.hemi, sun, sun.target, actors);

    // lieux sombres : la lanterne du héros et les deux torches de la salle
    this.lamp = new THREE.PointLight('#ffe0a8', 9, 8, 1.3);
    this.torches = [0, 1].map(() => new THREE.PointLight('#ffb060', 0, 7, 1.6));
    this.scene.add(this.lamp, ...this.torches);

    const sheet = document.createElement('canvas');
    this.sr = new Sheet(sheet, COLS * PX, ROWS * PX);
    this.sr.resize(CELL / PX);
    this.sr.noGround = true;
    const map = (this.sheetTex = new THREE.CanvasTexture(sheet));
    map.colorSpace = THREE.SRGBColorSpace;
    map.generateMipmaps = false;
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.LinearFilter;
    this.stand = quads(lit(new THREE.MeshLambertMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide })), [0, 0.75, 0.66]); // debout dans le décor
    this.lying = quads(lit(new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.02, depthWrite: false })), [0, 1, 0]); // à plat au sol
    this.scene.add(this.stand, this.lying);
    this.sparks = new SparkCloud(this.scene);
    this.lines = new Lines(this.scene);
    this.labels = []; // personnages qui ont aussi un dessin 2D (repère, prénom, points de vie)
    this.pt = new THREE.Vector3();
    this.target = new THREE.Vector3();

    this.mirror = new Mirror(this.gl);
    this.look = { x: 0, z: 0 };
    this.decor = null;
    this.last = 0;
    this.slow = { t: 0, n: 0, at: 0 };
    this.cold = true; // modèles à préparer (warm)
    this._early().catch(() => {}); // une erreur reviendra dans draw, qui sait la dire
  }

  /** Pendant l'accueil : modèles et matières prêts d'avance, pour ne pas les préparer dans les premières secondes d'un niveau. */
  async _early() {
    if (this.realism?.on) this._matter().catch(() => {}); // un échec sera dit par _found
    while (this.cold) {
      await new Promise((ok) => requestAnimationFrame(ok));
      if (!this.decor) this.cold = warm(); // le jeu a commencé : draw s'en charge
      else return;
    }
  }

  show(on) {
    const v = on ? 'visible' : 'hidden';
    if (this.canvas.style.visibility !== v) this.canvas.style.visibility = v;
    if (!on) this.slow.at = 0;
  }

  // ---------------------------------------------------------------- décor
  _build(adv) {
    if (this.decor) { this.scene.remove(this.decor.root); this.decor.dispose(); }
    const world = adv.world;
    const data = world.tilemap.layers[0].data;
    const changedMap = this.tm !== world.tilemap;
    const look = lookOf(adv.mapId, adv.mapDef, isInside(adv.mapId));
    this.decor = buildDecor(world, { mobile: this.mobile, shine: look.glow > 0, ripples: look.ripples });
    this.scene.add(this.decor.root);
    this.tm = world.tilemap;
    this.stamp = data.slice();
    if (changedMap) { this.snap = true; sweep(null); }
    if (changedMap) this._snow((ambienceFor(adv.mapId, adv.mapDef)?.particles ?? [])[0]);
    const amb = ambienceFor(adv.mapId, adv.mapDef) ?? {};
    this.plain = look;
    this.mapId = adv.mapId;
    this.style = (this.real && REAL[adv.mapId]) || this.plain;
    this.dim = this.style.lamp > 0;
    this._light();
    setRim(this.style.rim);
    this.lamp.visible = this.dim;
    this.lamp.intensity = this.style.lamp;
    if (amb.heroLightColor) this.lamp.color.set(amb.heroLightColor);
    for (const t of this.torches) t.visible = this.dim;
    const sky = new THREE.Color(skyOf(adv));
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(sky, 38, 62);
  }

  /** Règle soleil, ciel, brume et couleurs du lieu ; plus simples dès que l'appareil a peiné. */
  _light() {
    const { reliefMap: texture, glowMap: shine, size, glows, beams } = this.decor;
    setLight(this.style, this, { texture, shine, size, glows, beams, simple: this.level > 0 });
    setWater(this.decor.water, { dim: this.dim, simple: this.level > 0 });
  }

  /** La carte a-t-elle changé (buisson coupé, pont réparé) ? */
  _watchTiles(adv) {
    const tm = adv.world.tilemap;
    if (this.tm !== tm) return this._build(adv);
    const data = tm.layers[0].data;
    for (let i = 0; i < data.length; i++) {
      if (data[i] === this.stamp[i]) continue;
      if (!this.decor.cut(i % tm.width, Math.floor(i / tm.width))) return this._build(adv);
      this.stamp[i] = data[i];
    }
  }

  // ---------------------------------------------------------------- décor réaliste (à l'essai : Prébois, Mont Givré, Forêt des Murmures, Bourg-Lanterne, Labyrinthe, Désert)
  /**
   * Fabrique le décor réaliste par petits morceaux, derrière l'écran de chargement (game/chargement.js), puis le montre.
   * Si l'attente est trop longue, on joue dans le décor simple et il arrive ensuite. Il est gardé quand on entre dans une maison ou un intérieur (`OUTSIDE`), refait quand on change de monde. S'il échoue ou ralentit le jeu, le décor simple revient.
   */
  _realist(adv) {
    const R = this.realism;
    const want = !!R?.wants(adv.mapId);
    if (!want) {
      this._swap(false);
      if (R && !R.on) this._raze();
      return;
    }
    if (this.failed) return;
    if (this.village && this.village.mapId !== adv.mapId) this._move(adv.mapId);
    let v = (this.village ??= this._found(adv));
    try {
      this._advance(v);
      if (this.next) this._advance(this.next);
    } catch (err) {
      console.warn('Décor réaliste indisponible :', err);
      this._raze();
      this.failed = true; // on ne réessaie pas avant la prochaine ouverture du jeu
      return;
    }
    if (!v.ready) return;
    const { tilemap } = adv.world;
    if (this.next?.ready) { // le lieu avait changé : le nouveau décor remplace l'ancien, sans repasser par le décor simple
      const { next } = this;
      this.next = null;
      this._raze();
      v = this.village = next;
      v.seen = SEEN;
    }
    if (!this.next && !v.made.sync(tilemap.layers[0].data)) {
      if (v.tm !== tilemap) return void this._raze(); // on vient d'arriver : tout se refait derrière l'écran de chargement
      this.next = this._found(adv); // en pleine partie (pont réparé) : l'ancien reste affiché en attendant
    }
    v.tm = tilemap;
    const fresh = !this.real;
    this._swap(true); // à chaque image : le décor simple peut avoir été refait
    if (fresh) R.start(v.light);
    else {
      const verdict = R.watch();
      if (verdict === 'lighten' && !v.light) { v.light = true; v.made.lighten(); }
      if (verdict === 'off') { this._swap(false); this._raze(); adv.toast('Le jeu ralentissait : le décor réaliste est coupé. Il reste dans les réglages.'); }
    }
  }

  /**
   * On change de lieu. Restent en mémoire un seul monde et ses derniers intérieurs (`KEPT`) : on ressort, et on repasse d'une salle à l'autre
   * (le bois qui tourne en rond), sans attendre. Tout s'en va quand on change de monde.
   */
  _move(mapId) {
    const { village, outside } = this;
    const world = OUTSIDE[mapId];
    const whole = village.ready && !this.next;
    this._swap(false);
    if (whole && world === village.mapId) this.outside = village; // on entre
    else if (whole && outside && (mapId === outside.mapId || world === outside.mapId)) { // on ressort, ou d'un intérieur à l'autre
      this.kept.push(village);
      if (this.kept.length > KEPT) this._drop(this.kept.shift());
      if (mapId === outside.mapId) { this.village = outside; this.outside = null; return; }
    } else return void this._raze();
    const i = this.kept.findIndex((v) => v.mapId === mapId);
    this.village = i < 0 ? null : this.kept.splice(i, 1)[0];
  }

  _drop(v) {
    if (v?.made) { this.scene.remove(v.made.root); v.made.dispose(); }
  }

  /** Avance la fabrication, sans prendre plus que sa part de l'image. */
  _advance(v) {
    if (v.error) throw v.error;
    if (!v.work) return;
    const t = performance.now();
    const budget = this.hidden ? HIDDEN : Math.max(STEP, Math.min(12 * STEP, (t - (v.at ?? t)) / 5)); // appareil lent : une part égale de chaque image, sinon le décor n'arriverait jamais
    v.at = t;
    while (v.work && performance.now() - t < budget) {
      const { done, value } = v.work.next();
      v.steps++;
      if (value === WAIT) break;
      if (!done) continue;
      if (v.made) {
        v.work = null;
        v.ready = true;
        if (this.realism.lean) { v.light = true; v.made.lighten(); }
      } else {
        v.made = value;
        v.made.root.renderOrder = -2; // comme le décor simple : d'abord le décor, puis les silhouettes de ceux qu'il cache, puis les personnages
        v.work = this._warm(v);
      }
    }
  }

  /** Avancement du chargement de ce lieu, de 0 à 1 ; null quand il est prêt à être montré (ou s'il ne viendra pas). */
  progress({ mapId }) {
    if (this.failed) return null;
    const v = [this.village, this.outside, ...this.kept].find((o) => o?.mapId === mapId);
    if (!v) return 0;
    if (v.ready) return v.seen >= SEEN ? null : 1;
    return v.made ? 0.75 + 0.25 * v.sent : 0.75 * Math.min(1, v.steps / (STEPS[mapId] ?? 1000));
  }

  /** Charge les matières, puis prépare la construction. */
  _found(adv) {
    const v = { mapId: adv.mapId, tm: adv.world.tilemap, steps: 0, sent: 0, seen: 0 };
    Promise.all([VILLAGES[adv.mapId](), this._matter()])
      .then(([m]) => (v.work = m.buildVillage(this, adv, { mobile: this.mobile })), (err) => (v.error = err));
    return v;
  }

  /** Les matières du décor réaliste, chargées une fois pour tous les lieux. */
  _matter() {
    return import('./realiste/matieres.js').then((m) => m.loadMatter(this.gl));
  }

  /**
   * Prépare la carte graphique avant de montrer le décor : un programme à la fois, puis les formes par petits paquets,
   * dessinées dans un seul point de l'image (l'image normale l'efface aussitôt). Tout envoyer d'un coup figerait le jeu.
   */
  *_warm(v) {
    const { gl, cam, scene } = this;
    const meshes = [];
    v.made.root.traverse((o) => o.isMesh && meshes.push(o));
    const all = meshes.slice();
    const kinds = new Map(meshes.map((m) => [`${m.material.uuid}${!!m.isInstancedMesh}`, m]));
    let n = 0;
    for (const m of kinds.values()) {
      let ok = false;
      gl.compileAsync(m, cam, scene).then(() => (ok = true), (err) => (v.error = err));
      do yield WAIT; while (!ok);
      v.sent = (0.4 * ++n) / kinds.size;
    }
    const sent = new Set();
    const weigh = (a) => (!a || sent.has(a) ? 0 : (sent.add(a), a.array.byteLength));
    while (meshes.length) {
      const some = [];
      for (let n = 0; meshes.length && n < SEND && some.length < 12;) {
        const m = meshes.pop();
        some.push(m);
        for (const a of [m.geometry.index, ...Object.values(m.geometry.attributes), m.instanceMatrix, m.instanceColor]) n += weigh(a);
      }
      this._send(v.made, all, some);
      v.sent = 1 - (0.6 * meshes.length) / all.length;
      yield WAIT;
    }
  }

  /** Dessine ces formes seules, dans un point, ombres comprises : leurs données restent dans la carte graphique. */
  _send({ root, frame }, all, some) {
    const { gl, scene, cam } = this;
    const others = scene.children.filter((o) => o.visible && !o.isLight);
    for (const o of others) o.visible = false;
    for (const m of all) m.visible = false;
    for (const m of some) (m.visible = true), (m.frustumCulled = false);
    scene.add(root);
    frame(this.game.time, this.look, 19, this.style.from);
    gl.setViewport(0, 0, 1, 1);
    gl.render(scene, cam);
    gl.setViewport(0, 0, this.size.w, this.size.h);
    scene.remove(root);
    for (const m of some) m.frustumCulled = true;
    for (const o of [...others, ...all]) o.visible = true;
  }

  _raze() {
    this._swap(false);
    for (const v of [this.village, this.next, this.outside, ...this.kept]) this._drop(v);
    this.village = this.next = this.outside = null;
    this.kept = [];
  }

  /** Montre le décor réaliste, ou le décor simple. */
  _swap(on) {
    if (on) { if (!this.village.made.root.parent) this.scene.add(this.village.made.root); this.village.made.root.visible = true; }
    this.decor.root.visible = !on;
    if (this.real === on) return;
    this.real = on;
    if (!on && this.village?.made) this.village.made.root.visible = false;
    this.style = (on && REAL[this.mapId]) || this.plain;
    this._light();
    this.slow.at = this.slow.t = this.slow.n = 0;
  }

  // ---------------------------------------------------------------- personnages, objets, petites images
  _entities(world) {
    const { x: fx, z: fz } = this.look;
    const time = this.game.time;
    const dt = Math.min(0.1, Math.max(0, time - this.last));
    this.last = time;
    const { sr, stand, lying } = this;
    this.labels.length = 0;
    sr.raw.setTransform(1, 0, 0, 1, 0, 0);
    sr.raw.clearRect(0, 0, sr.canvas.width, sr.canvas.height);
    const near = (e) => Math.hypot(e.cx / TS - fx, e.cy / TS - fz);
    this.sparks.show(world.entities.filter((e) => e.sparks && !e.dead));
    const list = world.entities.filter((e) => e.visible && !e.dead && !e.sparks && Math.abs(e.cx / TS - fx) < 14 && Math.abs(e.cy / TS - fz) < 15).sort((a, b) => near(a) - near(b));
    for (const m of [stand, lying]) m.count = 0;
    // cible au sol d'un boss : posée à plat là où elle est, pas sur lui
    for (const e of [...list]) {
      const g = e.groundMark;
      if (g) list.push({ mark: true, z: -1, cx: g.x, y: g.y, h: 0, draw: (r) => e.drawGround(r) });
    }
    let cell = 0;
    for (const e of list) {
      const full = cell >= CELLS;
      const c = full ? COLS : cell % COLS; // planche pleine : dessin hors de la planche
      const r = full ? 0 : Math.floor(cell / COLS);
      const bottom = e.y + e.h;
      let isFlat = e.z < 0 && !e.solid;
      const x0 = Math.round(e.cx) - PX / 2;
      const y0 = Math.round(bottom) - PX + (isFlat ? PX / 2 : 4);
      sr.begin();
      const ctx = sr.raw;
      ctx.save();
      ctx.beginPath();
      ctx.rect(c * PX, r * PX, PX, PX);
      ctx.clip();
      ctx.translate(c * PX - x0, r * PX - y0);
      sr.touched = false;
      const solid = listen(() => e.draw(sr));
      ctx.restore();
      if (solid.lies) isFlat = true; // y0 ne change pas : la case est posée à plat là où elle a été dessinée
      if (!e.mark) place(e, solid, world, dt, time, this.decor.covered);
      if (!sr.touched) continue;
      if (solid.length && !isFlat) {
        this.labels.push(e); // redessiné net par-dessus la 3D : la case de planche est rendue
        ctx.clearRect(c * PX, r * PX, PX, PX);
        continue;
      }
      if (full) continue;
      cell++;
      const m = isFlat ? lying : stand;
      const P = m.geometry.attributes.position.array;
      const k = m.count++;
      const X0 = x0 / TS;
      const X1 = X0 + PX / TS;
      const Z = bottom / TS;
      const Y = 0.03 + (e.high ?? 0) / TS; // la trace de l'épée passe à hauteur de main
      if (m === lying) P.set([X0, Y, y0 / TS + 4, X1, Y, y0 / TS + 4, X1, Y, y0 / TS, X0, Y, y0 / TS], k * 12);
      else {
        const lo = (-4 / TS) * STRETCH;
        const hi = ((PX - 4) / TS) * STRETCH;
        P.set([X0, lo, Z, X1, lo, Z, X1, hi, Z, X0, hi, Z], k * 12);
      }
      const u0 = c / COLS;
      const v1 = 1 - r / ROWS;
      m.geometry.attributes.uv.array.set([u0, v1 - 1 / ROWS, u0 + 1 / COLS, v1 - 1 / ROWS, u0 + 1 / COLS, v1, u0, v1], k * 8);
    }
    for (const m of [stand, lying]) {
      m.visible = m.count > 0;
      m.geometry.setDrawRange(0, m.count * 6);
      m.geometry.attributes.position.needsUpdate = m.geometry.attributes.uv.needsUpdate = true;
    }
    if (cell) this.sheetTex.needsUpdate = true;
    sweep(world);
  }

  /**
   * Repères, prénoms, points de vie : dessinés sur le canvas du jeu, à la place exacte du personnage,
   * avec un nombre entier de pixels d'écran par pixel de jeu. Nets, et tous de la même taille.
   */
  _labels(r) {
    if (!this.labels.length) return;
    const { cam, pt } = this;
    const S = r.scale;
    const h = r.height;
    const size = h / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(this.target) * TS);
    const k = Math.max(1, Math.round(size * S));
    const c = r.ctx;
    r.noGround = true;
    c.save();
    c.beginPath();
    c.rect(0, 0, r.width, h);
    c.clip();
    for (const e of this.labels.sort((a, b) => a.y - b.y)) {
      const bottom = Math.round(e.y + e.h);
      // point de la tête, dans le plan de l'écran
      const v = (HEAD + 1.6) / TS;
      pt.set(e.cx / TS, v * Math.cos(PITCH), bottom / TS - v * Math.sin(PITCH)).project(cam);
      const x = Math.round(((pt.x + 1) / 2) * r.width * S);
      const y = Math.round(((1 - pt.y) / 2) * h * S);
      c.save();
      c.setTransform(k, 0, 0, k, x - Math.round(e.cx) * k, y - (bottom - HEAD) * k);
      listen(() => e.draw(r));
      c.restore();
    }
    c.restore();
    r.noGround = false;
  }

  // ---------------------------------------------------------------- une image
  /**
   * Place le canvas 3D exactement sous l'écran de jeu. Le bandeau et les boutons sont posés dessus :
   * l'image est décalée pour que le héros reste au milieu de la partie visible, à la même taille.
   */
  _layout({ top, bottom }) {
    const g = this.game;
    const rect = g.canvas.getBoundingClientRect();
    const hr = this.holder.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const ratio = Math.min(devicePixelRatio || 1, this.levels[this.level], this.real && this.village.light ? 1.2 : 9);
    const key = [w, h, ratio, rect.left - hr.left, rect.top - hr.top, top, bottom].join();
    if (key === this.key) return;
    this.key = key;
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(w, h);
    this.size = { w, h };
    const free = 1 - (top + bottom) / g.height; // part de la hauteur vraiment visible
    this.wide = w / (h * free) > 1;
    this.cam.aspect = w / h;
    this.cam.fov = (Math.atan(Math.tan((FOV * Math.PI) / 360) / free) * 360) / Math.PI;
    this.cam.setViewOffset(w, h, 0, (((bottom - top) / 2) * h) / g.height, w, h);
    this.cam.updateProjectionMatrix();
    this.canvas.style.left = `${rect.left - hr.left}px`;
    this.canvas.style.top = `${rect.top - hr.top}px`;
  }

  /** Moins de 40 images par seconde pendant 2 s : on baisse la finesse d'un cran. */
  _pace() {
    const now = performance.now();
    const s = this.slow;
    const d = s.at ? now - s.at : 0;
    s.at = now;
    if (d <= 0 || d > 250) return; // pause, changement d'onglet
    s.t += d;
    s.n++;
    if (s.t < 2000) return;
    if (s.t / s.n > 25 && this.level < this.levels.length - 1) {
      this.level++;
      if (this.decor) this._light();
      if (this.level === this.levels.length - 1) this.sun.castShadow = false;
    }
    s.t = s.n = 0;
  }

  /** Ce qui vole dans l'air, comme en 2D : neige, feuilles, cendres, braises, sable. */
  _snow(kind) {
    const look = AIR[kind];
    if (this.snow) { this.scene.remove(this.snow); this.snow.geometry.dispose(); this.snow.material.dispose(); this.snow = null; }
    if (!look) return;
    const n = Math.round((this.mobile ? 90 : 180) * look.n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.flakes = Float32Array.from({ length: n * 3 }, () => Math.random());
    this.air = look;
    this.snow = new THREE.Points(g, new THREE.PointsMaterial({ color: look.color, size: look.size, transparent: true, opacity: 0.85, depthWrite: false }));
    this.snow.frustumCulled = false;
    this.scene.add(this.snow);
  }

  _fall() {
    const a = this.snow.geometry.attributes.position;
    const f = this.flakes;
    const { vx, vy } = this.air;
    const t = this.game.time;
    const wrap = (v, m) => ((v % m) + m) % m;
    const { x, z } = this.look;
    for (let i = 0; i < a.count; i++) {
      const px = f[i * 3] * 26 + vx * t;
      a.setXYZ(i, x - 13 + wrap(px - x, 26), wrap(f[i * 3 + 1] * 7 + vy * t * (0.7 + (i % 5) * 0.12), 7), z - 12 + wrap(f[i * 3 + 2] * 22 - z, 22));
    }
    a.needsUpdate = true;
  }

  /** Lanterne du héros, et torches de sa salle qui tremblent un peu. */
  _lights(hero, x, y, w, h) {
    this.lamp.position.set(hero.cx / TS, 2.4, (hero.y + hero.h) / TS + 1.3);
    const far = (l) => Math.hypot(l.x - hero.cx / TS, l.z - hero.cy / TS);
    const near = this.decor.lights.filter((l) => (!l.prop || !this.style.glow) && l.x >= x && l.x < x + w && l.z >= y && l.z < y + h);
    if (near.length > 2) near.sort((a, b) => far(a) - far(b));
    this.torches.forEach((t, i) => {
      const l = near[i];
      t.intensity = l ? 7 * (0.94 + 0.06 * Math.sin(this.game.time * 9 + i * 2)) : 0;
      if (!l) return;
      t.position.set(l.x, l.y, l.z);
      t.color.set(l.color);
      t.distance = l.r * 1.7;
    });
  }

  /** Dessine le monde. `saturation` : 1 = couleurs normales (option « Royaume terni »). */
  draw(r, adv, saturation = 1) {
    this._watchTiles(adv);
    const waits = () => !!this.realism?.wants(adv.mapId) && this.late !== adv.world && this.progress(adv) !== null;
    this.hidden = waits(); // l'écran de chargement cache tout
    this._realist(adv);
    this._layout(adv.insets);
    if (!this.real && !this.hidden && !this.village?.work) this._pace(); // en réaliste, realiste/choix.js surveille la vitesse

    const { cam, look, tm, sun } = this;
    const wide = this.wide;
    const half = wide ? 7.5 : 4.6;
    const cl = (v, a, b) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)));
    const hero = adv.hero;
    // carte à salles : la caméra reste dans la salle du héros
    const c = adv.world.camera;
    const box = c.mode === 'rooms' ? c.roomRect() : { x: 0, y: 0, w: tm.width * TS, h: tm.height * TS };
    const [bx, by, bw, bh] = [box.x / TS, box.y / TS, box.w / TS, box.h / TS];
    const { x: ox = 0, y: oz = 0 } = c.lead ?? {}; // filature : l'image se décale vers celui qu'on suit
    const gx = cl((hero.cx + ox) / TS, bx + half - 0.5, bx + bw - half + 0.5);
    const gz = cl((hero.y + hero.h + oz) / TS, by + 4, by + bh - (wide ? 3 : 4.5));
    // même vitesse de suivi quel que soit le nombre d'images par seconde
    const k = this.snap ? 1 : 1 - Math.exp(-7.5 * Math.min(0.25, Math.max(0, this.game.time - this.last)));
    this.snap = false;
    look.x += (gx - look.x) * k;
    look.z += (gz - look.z) * k;
    const D = wide ? 25 : 32;
    const jx = (adv.world.camera.shakeX || 0) / TS;
    const jy = (adv.world.camera.shakeY || 0) / TS;
    cam.position.set(look.x + jx, D * Math.sin(PITCH) + jy, look.z + D * Math.cos(PITCH));
    cam.lookAt(this.target.set(look.x + jx, 0.4 + jy, look.z));
    cam.updateMatrixWorld();
    if (this.hidden && (!this.real || this.cold) && waits()) { // rien à dessiner : tout le temps va à la préparation
      const t = performance.now();
      while (this.cold && performance.now() - t < HIDDEN / 2) this.cold = warm();
      return;
    }
    if (this.real) this.village.seen++;
    const [sx, sy, sz] = this.style.from;
    sun.position.set(look.x + sx, sy, look.z + sz);
    if (this.real) this.village.made.frame(this.game.time, look, wide ? 10 : 19, this.style.from);
    setFocus(look.x, look.z, wide ? 10 : 19); // téléphone tenu droit : on voit plus loin
    sun.target.position.set(look.x, 0, look.z);
    if (this.snow) this._fall();
    if (this.dim) this._lights(hero, bx, by, bw, bh);
    flow(this.game.time);
    this._entities(adv.world);
    this.lines.show(adv.world);
    if (this.cold) this.cold = warm();
    const filter = saturation < 1 ? `saturate(${saturation.toFixed(2)})` : '';
    if (this.filter !== filter) this.canvas.style.filter = this.filter = filter;
    // reflets : seulement si de l'eau est à l'écran et si l'appareil suit (le décor réaliste a son propre étang) ; ses ombres resservent pour l'image principale
    const { water } = this.decor;
    const [ax, az] = wide ? [16, 11] : [9, 18];
    const mirror = !!water && !this.real && this.level === 0 && water.within(look.x - ax, look.z - az, look.x + ax, look.z + az);
    if (water) this.mirror.show(mirror);
    if (mirror) this.mirror.render(this.scene, cam, water);
    this.gl.shadowMap.autoUpdate = !mirror;
    this.gl.render(this.scene, cam);
    this.gl.shadowMap.autoUpdate = true;
    // fenêtre transparente dans le canvas du jeu
    r.ctx.clearRect(0, 0, r.width, r.height);
    this._labels(r);
    // obscurité, eau, tempête : centrées là où la 3D montre le héros
    const h = r.height;
    const size = h / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(this.target) * TS);
    adv.drawVeils?.(r, (x, y) => {
      const p = this.pt.set(x / TS, 0.5, y / TS).project(cam);
      return { x: ((p.x + 1) / 2) * r.width, y: ((1 - p.y) / 2) * h, k: size };
    });
  }
}
