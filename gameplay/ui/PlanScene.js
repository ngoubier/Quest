import { decorSprites } from '../decor.js';
import { Scene, Renderer, createCanvas, drawPanel, wrapText, isTall, drawNight } from '../../engine/index.js';
import { check } from '../script/conditions.js';
import { drawMarker, npcMarker } from '../objects/objects.js';

// PLAN DU MONDE où se trouve le héros : la carte extérieure en miniature, avec les personnages utiles
// (quêtes, questions, magasins), les portes et le héros. Consultable partout, même dans une maison :
// le héros est alors dessiné devant la porte. N'importe quel bouton le referme.
//
// Carte avec `planHide: [{ area: [x0, y0, x1, y1], until: condition }]` : zone cachée tant que la
// condition est fausse (labyrinthe sans son plan, tempête de sable).

const RANK = { '!': 4, '?': 3, shop: 2, quiz: 1 };
const LEGEND = [['!', 'Quête à prendre', 'Quête'], ['?', 'Quête en cours', 'En cours'], ['quiz', 'Questions, jeux', 'Questions'], ['shop', 'Magasin'], ['door', 'Porte'], ['exit', 'Sortie']]; // [repère, nom, nom court]

/** Zones de la carte encore cachées sur le plan. */
export const hiddenAreas = (def, state) => (def.planHide ?? []).filter((z) => !check(z.until, state)).map((z) => z.area);

/** Repères du plan : [{ tx, ty, kind }] ; kind = '!', '?', 'quiz', 'shop', 'door' ou 'exit'. */
export function planMarks(maps, mapId, state) {
  const def = maps[mapId];
  const hidden = hiddenAreas(def, state);
  const kindOf = (o) => (o.type === 'npc' && check(o.showWhen, state) ? npcMarker(o, state) : null);
  const best = (kinds) => kinds.filter(Boolean).sort((a, b) => RANK[b] - RANK[a])[0];
  const marks = [];
  def.rows.forEach((row, ty) => [...row].forEach((ch, tx) => {
    const o = def.objects?.[ch];
    if (!o || hidden.some(([x0, y0, x1, y1]) => tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1)) return;
    // Une porte porte le repère de la personne la plus utile qui se trouve derrière.
    const kind = o.type === 'warp' ? (o.worldMap ? 'exit' : o.requires && !check(o.requires, state) ? 'door' : best(Object.values(maps[o.to]?.objects ?? {}).map(kindOf)) ?? 'door') : kindOf(o);
    if (kind) marks.push({ tx, ty, kind });
  }));
  return marks.sort((a, b) => (RANK[a.kind] ?? 0) - (RANK[b.kind] ?? 0)); // les quêtes par-dessus
}

/** Où mène un objet : une porte (`to`), ou quelqu'un qui emmène le héros sur son dos (`carries`). */
const ways = (o) => (o?.type === 'warp' && o.to ? [o.to] : o?.carries ? [o.carries] : []);

/** Case de la carte `outside` par où l'on va vers `mapId` (en passant par d'autres cartes au besoin), ou null. */
export function doorTo(maps, outside, mapId) {
  const def = maps[outside];
  const queue = [];
  def.rows.forEach((row, ty) => [...row].forEach((ch, tx) => {
    const o = def.objects?.[ch];
    for (const to of ways(o)) queue.push({ to, tx, ty });
  }));
  const seen = new Set([outside]);
  for (const step of queue) {
    if (step.to === mapId) return { tx: step.tx, ty: step.ty };
    if (seen.has(step.to)) continue;
    seen.add(step.to);
    for (const o of Object.values(maps[step.to]?.objects ?? {})) for (const to of ways(o)) queue.push({ ...step, to });
  }
  return null;
}

export class PlanScene extends Scene {
  /** @param {string} mapId carte extérieure à montrer */
  constructor(adv, mapId) {
    super();
    this.closable = 'screen';
    this.transparent = true;
    this.adv = adv;
    this.mapId = mapId;
    this.t = 0;
  }

  enter() {
    const { adv, mapId } = this;
    const maps = adv.cfg.maps;
    this.outside = adv.mapId === mapId;
    const built = this.outside ? adv.world : adv.buildTilemap(mapId);
    this.tilemap = built.tilemap;
    this.decor = decorSprites((built.decor ?? []).filter((o) => o.solid), this.game.pictures, built.tilemap.tileSize);
    this.marks = planMarks(maps, mapId, adv.state);
    this.hidden = hiddenAreas(maps[mapId], adv.state);
    const ts = this.tilemap.tileSize;
    this.hero = this.outside ? { tx: adv.hero.cx / ts, ty: adv.hero.cy / ts } : doorTo(maps, mapId, adv.mapId);
    if (this.hero && !this.outside) this.hero = { tx: this.hero.tx + 0.5, ty: this.hero.ty + 1.5 };
    const region = maps[mapId].region;
    this.goals = adv.quests.journal().filter((q) => q.status === 'active' && q.goal && adv.quests.def(q.id).region === region);
  }

  update(dt) {
    this.t += dt;
    const i = this.input;
    if (this.t > 0.2 && (i.validated() || i.cancelled() || i.pressed('start') || i.taps.length)) {
      i.consume('action');
      i.consume('start');
      this.close();
    }
    i.consumeTaps();
  }

  /** La carte en miniature, dessinée une seule fois par taille d'écran. */
  _picture(cell, scale) {
    const px = cell * scale;
    if (this._pic?.px === px) return this._pic.canvas;
    const tm = this.tilemap;
    const canvas = createCanvas(tm.width * px, tm.height * px);
    if (!canvas) return null;
    const r = new Renderer(canvas, tm.pixelWidth, tm.pixelHeight);
    r.scale = px / tm.tileSize;
    r.begin();
    const view = { x: 0, y: 0, w: tm.pixelWidth - 1, h: tm.pixelHeight - 1 };
    const fine = !!this.adv.fx;
    tm.draw(r, view, 0, { blend: fine });
    for (const o of this.decor) o.draw(r);
    tm.draw(r, view, 0, { above: true });
    this._pic = { px, canvas };
    return canvas;
  }

  draw(r) {
    const s = this.game.style;
    const { adv, tilemap: tm } = this;
    const tall = isTall(r);
    drawNight(r);
    const top = 18;
    const foot = tall ? 60 : 18;
    const cell = Math.max(2, Math.floor(Math.min((r.width - 12) / tm.width, (r.height - top - foot) / tm.height)));
    const w = tm.width * cell;
    const h = tm.height * cell;
    const x0 = Math.round((r.width - w) / 2);
    const y0 = top;
    r.fitText(adv.cfg.maps[this.mapId].name, r.width / 2, 4, r.width - 12, { color: s.onDark.accent, size: 9, font: s.font, bold: true, align: 'center' });
    r.rect(x0 - 2, y0 - 2, w + 4, h + 4, s.border);
    const pic = this._picture(cell, r.scale || 1);
    if (pic) r.image(pic, 0, 0, pic.width, pic.height, x0, y0, w, h);
    for (const [ax, ay, bx, by] of this.hidden) {
      const zw = (Math.min(bx, tm.width - 1) - ax + 1) * cell;
      const zh = (Math.min(by, tm.height - 1) - ay + 1) * cell;
      r.rect(x0 + ax * cell, y0 + ay * cell, zw, zh, '#1c1826');
      r.text('?', x0 + ax * cell + zw / 2, y0 + ay * cell + zh / 2 - 8, { color: s.onDark.dim, size: 16, font: s.font, bold: true, align: 'center' });
    }
    if (this.hero) {
      const hx = x0 + this.hero.tx * cell;
      const hy = y0 + this.hero.ty * cell;
      r.rect(hx - 6, hy + 2, 12, 2, '#3ac46a');
      this.game.themes.current.sprites.chars.draw(r, this.adv?.hero?.frameName?.('player_down_0') ?? 'player_down_0', Math.round(hx - 8), Math.round(hy - 13));
    }
    for (const m of this.marks) {
      const cx = x0 + (m.tx + 0.5) * cell;
      const cy = y0 + (m.ty + 0.5) * cell;
      if (m.kind === 'door' || m.kind === 'exit') {
        r.rect(cx - 3, cy - 3, 6, 6, '#141414');
        r.rect(cx - 2, cy - 2, 4, 4, m.kind === 'door' ? '#f0a050' : '#ffffff');
      } else drawMarker(r, cx, Math.round(cy - 8), m.kind);
    }
    this._drawFoot(r, y0 + h + 6, tall);
  }

  /** Sous le plan : la légende, et ce qu'il y a à faire ici s'il reste de la place. */
  _drawFoot(r, y, tall) {
    const s = this.game.style;
    const cols = tall ? 2 : LEGEND.length;
    const colW = (r.width - 12) / cols;
    LEGEND.forEach(([kind, label, short = label], k) => {
      const lx = 6 + (k % cols) * colW;
      const ly = y + Math.floor(k / cols) * 13;
      if (kind === 'door' || kind === 'exit') {
        r.rect(lx + 2, ly + 1, 6, 6, '#141414');
        r.rect(lx + 3, ly + 2, 4, 4, kind === 'door' ? '#f0a050' : '#ffffff');
      } else drawMarker(r, lx + 5, ly, kind);
      r.fitText(tall ? label : short, lx + 13, ly + 1, colW - 14, { color: s.onDark.text, size: tall ? 7 : 6, font: s.font });
    });
    if (!tall) return;
    let ty = y + 46;
    const room = r.height - 8 - ty;
    if (room < 34) return;
    drawPanel(r, 4, ty - 2, r.width - 8, room + 6, s);
    ty += 5;
    const here = this.outside ? '' : ` (tu es dans : ${this.adv.mapDef.name})`;
    r.fitText(`À FAIRE ICI${here}`, 12, ty, r.width - 24, { color: s.accent, size: 8, font: s.font, bold: true });
    ty += 12;
    const lines = this.goals.length ? this.goals.map((q) => `→ ${this.adv.format(q.goal)}`) : ['Aucune quête en cours ici. Les « ! » en donnent.'];
    for (const text of lines) {
      const ls = wrapText(text, r.width - 26, (t) => r.measure(t, 7, s.font));
      if (ty + ls.length * 9 > r.height - 8) break;
      for (const l of ls) (r.text(l, 12, ty, { color: s.text, size: 7, font: s.font }), (ty += 9));
      ty += 2;
    }
  }
}
