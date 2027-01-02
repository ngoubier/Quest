import { roundRect, drawHeart, drawPic, wrapText } from '../../engine/index.js';
import { formatText } from '../script/text.js';

// Bandeau d'informations, en pastilles posées sur le monde : cœurs, objectif de la quête, compteurs, Sac, Menu.
// Sert aussi de boutons : renvoie leurs zones { quests, bag, menu } ; `more` : hauteur prise sous le bandeau.
//   height     hauteur réservée en haut de l'écran
//   counters   compteurs affichés : le premier toujours, les autres seulement s'il y en a
//   tall       téléphone tenu droit : deux lignes, l'objectif sur la seconde
//   tool       montre l'outil équipé (clavier : au doigt, il est déjà sur son bouton)
// Icônes : game.pictures (icons/...), sinon la planche 'icons' (8x8).

const INK = 'rgba(43,23,87,.78)';
const PICS = { coin: 'coin', hint: 'bulb', bag: 'bag', quest: 'scroll', menu: 'gear' };

export function drawHud(r, adv, { height = 16, counters = ['coin', 'key'], tall = false, tool = false } = {}) {
  const game = adv.game;
  const s = game.style;
  const { icons, objects } = game.themes.current.sprites;
  const st = adv.state;
  const h = tall ? 17 : height - 2; // hauteur d'une pastille
  const y = tall ? 4 : 1.5;
  const m = tall ? 4 : 3; // marge et espace entre pastilles
  const fs = h * 0.58;
  const icon = (name, x, top, size) => {
    if (!drawPic(r, game.pictures?.get(`icons/${PICS[name] ?? name}`), x, top, size) && icons.names.has(name)) icons.draw(r, name, x, top, { scale: size / 8 });
  };
  const text = (t, x, top, o = {}) => r.text(t, x, top, { color: '#ffffff', size: fs, font: s.font, bold: true, baseline: 'middle', ...o });

  // Rond du menu, tout à droite.
  const round = (x, top, size, name) => {
    roundRect(r, x, top + 1.2, size, size, size / 2, 'rgba(20,8,50,.45)');
    roundRect(r, x, top, size, size, size / 2, '#ffffff');
    roundRect(r, x + 1, top + 1, size - 2, size - 2, size / 2, '#e9e0fb');
    icon(name, x + size * 0.11, top + size * 0.11, size * 0.78);
    return { x: x - 3, y: top - 3, w: size + 6, h: size + 6 };
  };
  let right = r.width - m - h;
  const menu = round(right, y, h, 'menu');
  let bag = null;
  const full = adv.bagItems().length >= adv.bagCapacity();
  if (!tall) {
    right -= h + m;
    bag = round(right, y, h, 'bag');
  }

  // Compteurs, et cœurs (2 points de vie par cœur). Téléphone couché, beaucoup de cœurs : ils passent sur deux rangs, à une taille
  // lisible, et les compteurs se serrent s'il le faut. Rien ne se chevauche.
  const hearts = Math.ceil(st.maxHp / 2);
  const shown = counters.filter((id, k) => k === 0 || st.count(id) > 0);
  const is = h * 0.72;
  const widths = shown.map((id) => is + 1.5 + Math.ceil(r.measure(String(st.count(id)), fs, s.font, true)));
  const numbers = widths.reduce((a, b) => a + b, 0);
  const wide = Math.min(right - numbers - (shown.length - 1) * 5 - 9 - m * 3 - 10, r.width * 0.36);
  const two = !tall && hearts > 5 && hearts * h * 0.7 > wide;
  const cols = two ? Math.ceil(hearts / 2) : hearts;
  const tight = right - m * 3 - (cols * h * 0.43 + 8) - numbers - 9; // ce qui reste pour les espaces entre compteurs
  const gap = two && shown.length > 1 ? Math.max(2, Math.min(5, tight / (shown.length - 1))) : 5;
  const cw = numbers + (shown.length - 1) * gap + 9;
  right -= m + cw;
  roundRect(r, right, y, cw, h, h / 2, INK);
  let x = right + 4;
  shown.forEach((id, k) => {
    icon(id, x, y + (h - is) / 2, is);
    text(String(st.count(id)), x + is + 1.5, y + h / 2 + 0.5);
    x += widths[k] + gap;
  });

  const room = Math.max(two ? 20 : 40, tall ? right - m * 2 - 10 : Math.min(right - m * 2 - 10, r.width * 0.36));
  const step = two ? Math.min(h * 0.46, room / cols) : Math.min(h * 0.7, room / hearts);
  const size = two ? step * 0.98 : Math.min(h * 0.62, step * 1.06);
  const hw = cols * step + (two ? 8 : 9);
  roundRect(r, m, y, hw, h, two ? h * 0.36 : h / 2, INK);
  for (let i = 0; i < hearts; i++) {
    const row = two && i >= cols ? 1 : 0;
    const top = two ? y + h / 2 + (row ? 0.2 : -0.2 - size) : y + (h - size) / 2;
    drawHeart(r, m + (two ? 4 : 5) + (i - row * cols) * step, top, size, Math.max(0, Math.min(1, (st.hp - i * 2) / 2)));
  }
  let left = m * 2 + hw;

  // Outil équipé.
  if (tool && adv.equipped) {
    roundRect(r, left, y, h * 1.5, h, h / 2, INK);
    const k = Math.min(1, (h - 1) / 16);
    objects.draw(r, adv.itemIcon(adv.equipped), left + (h * 1.5 - 16 * k) / 2, y + (h - 16 * k) / 2, { scale: k });
    if (adv.itemDef(adv.equipped).showCount && st.count(adv.equipped)) text(String(st.count(adv.equipped)), left + h * 1.5 - 2, y + h - 3, { size: 6, align: 'right' });
    left += h * 1.5 + m;
  }

  // Objectif de la quête en cours : toute la seconde ligne (téléphone), ou la place qui reste.
  let quests;
  const goal = currentGoal(adv);
  if (tall) {
    const by = y + h + 4;
    bag = round(r.width - m - h, by, h, 'bag');
    quests = { x: m, y: by, w: r.width - m * 3 - h, h };
  } else quests = { x: left, y, w: right - m - left, h };
  // Plus de place à côté des cœurs : le parchemin passe dessous, sauf pendant un combat de boss ou sous l'eau (leurs barres sont là).
  if (!tall && quests.w < h + 4 && !adv.bossHere && adv.air == null) quests = { x: m, y: y + h + 3, w: r.width * 0.6, h };
  const label = goal ?? adv.cfg.noGoal ?? adv.hereAdvice ?? 'Mes quêtes';
  const qs = tall ? 8 : 7;
  const free = quests.w - h - 6;
  const need = Math.ceil(r.measure(label, qs, s.font, true));
  if (!tall && free < 40) quests.w = Math.min(quests.w, h + 4); // plus de place : seulement le parchemin
  else if (need < free) quests.w = h + need + 8;
  if (quests.w >= h) {
    const { x: qx, y: qy, w: qw } = quests;
    roundRect(r, qx, qy + 1.2, qw, h, h / 2, 'rgba(20,8,50,.4)');
    roundRect(r, qx, qy, qw, h, h / 2, '#fff7e4');
    icon('quest', qx + 2.5, qy + h * 0.13, h * 0.74);
    if (qw > h + 20) {
      const o = { color: '#35206b', font: s.font, bold: true };
      const lines = need < free ? [label] : wrapText(label, free, (t) => r.measure(t, 6.5, s.font, true)).slice(0, 2);
      if (lines.length === 1 || h < 15) r.fitText(label, qx + h + 1, qy + h / 2 + 0.5, free, { ...o, size: qs, minSize: 5.5, baseline: 'middle' });
      else lines.forEach((l, i) => r.fitText(l, qx + h + 1, qy + 1.7 + i * 6.8, free, { ...o, size: 6.5 }));
    }
  }
  if (full) {
    // sac plein : un point rouge
    roundRect(r, bag.x + bag.w - 9, bag.y + 2, 6, 6, 3, '#ffffff');
    roundRect(r, bag.x + bag.w - 8.2, bag.y + 2.8, 4.4, 4.4, 2.2, '#ef3f5b');
  }
  return { quests: { x: quests.x - 1, y: quests.y - 2, w: quests.w + 2, h: h + 4 }, bag, menu, more: !tall && quests.y > y ? h : 0 };
}

/**
 * Combat de boss : son portrait, son nom et sa vie en grand, sous le bandeau. La vie perdue s'efface doucement ;
 * le cadre devient doré quand son bouclier est tombé. Renvoie la hauteur prise (0 : pas de boss).
 */
export function drawBossBar(r, adv, { height = 16 } = {}) {
  const boss = adv.bossHere;
  if (!boss || boss.hiding) return ((adv.bossBar = null), 0);
  const s = adv.game.style;
  const bar = adv.bossBar?.boss === boss ? adv.bossBar : (adv.bossBar = { boss, hp: boss.hp, t: adv.game.time });
  const dt = Math.max(0, Math.min(0.1, adv.game.time - bar.t));
  bar.t = adv.game.time;
  bar.hp = bar.hp > boss.hp ? Math.max(boss.hp, bar.hp - dt * 2.5) : boss.hp;
  const w = Math.min(r.width - 20, 172);
  const h = 21;
  const x = Math.round((r.width - w) / 2);
  const y = height + 3;
  const open = !boss.shield;
  roundRect(r, x - 1, y - 1, w + 2, h + 2, 9, open ? '#ffc53a' : 'rgba(255,255,255,.25)');
  roundRect(r, x, y, w, h, 8, '#3a1a4a');
  const face = drawPic(r, adv.game.pictures?.get(`portraits/${boss.portrait}`), x + 1.5, y + 1.5, h - 3);
  const bx = x + (face ? h + 1 : 6);
  const bw = x + w - 6 - bx;
  r.fitText(boss.displayName, bx, y + 2, bw, { color: '#ffffff', size: 8, font: s.titleFont ?? s.font, bold: true });
  const by = y + 12.5;
  const life = (hp, color) => roundRect(r, bx, by, (bw * Math.max(0, hp)) / boss.maxHp, 5.5, 2.75, color);
  life(boss.maxHp, 'rgba(0,0,0,.5)');
  if (bar.hp > boss.hp) life(bar.hp, '#ffffff');
  life(boss.hp, open ? '#ffb02e' : '#ef3f5b');
  for (let i = 1; i < boss.maxHp; i++) r.rect(bx + (bw * i) / boss.maxHp - 0.4, by, 0.8, 5.5, 'rgba(58,26,74,.8)');
  return h + 4;
}

/**
 * Sous l'eau : l'air qui reste, sous le bandeau (et sous la vie du boss). Bulle, barre claire et secondes sur fond sombre ;
 * orange sous 60 s, rouge avec un cadre blanc sous 20 s. Renvoie la hauteur prise (0 : on est à l'air libre).
 */
export function drawAirBar(r, adv, { height = 16, tall = false } = {}, under = 0) {
  if (adv.air == null) return 0;
  const s = adv.game.style;
  const h = under ? 13 : tall ? 17 : 14; // plus fine sous la vie d'un boss, pour ne pas le cacher
  const w = Math.min(r.width - 8, tall ? 150 : 130);
  const x = Math.round((r.width - w) / 2);
  const y = height + 3 + under;
  const low = adv.air <= 20;
  roundRect(r, x - 1.2, y - 1.2, w + 2.4, h + 2.4, h / 2 + 1.2, low ? '#ffffff' : 'rgba(255,255,255,.55)');
  roundRect(r, x, y, w, h, h / 2, low ? '#a3122e' : '#2b1757');
  const c = r.ctx;
  const b = h * 0.34; // la bulle
  const [bx, by] = [x + h * 0.55, y + h / 2];
  for (const [dx, dy, rad, color] of [[0, 0, b, '#8fe3ff'], [0, 0, b * 0.72, '#d8f6ff'], [-b * 0.3, -b * 0.35, b * 0.26, '#ffffff']]) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(bx + dx, by + dy, rad, 0, Math.PI * 2);
    c.fill();
  }
  const text = (t, tx, align) => r.text(t, tx, by + 0.5, { color: '#ffffff', size: h * 0.56, font: s.font, bold: true, baseline: 'middle', align });
  text('Air', x + h * 1.05, 'left');
  text(`${Math.ceil(adv.air)} s`, x + w - h * 0.45, 'right');
  const left = x + h * 1.05 + r.measure('Air', h * 0.56, s.font, true) + 4;
  const room = x + w - h * 0.45 - r.measure('180 s', h * 0.56, s.font, true) - 4 - left;
  const bh = h * 0.42;
  roundRect(r, left, by - bh / 2, room, bh, bh / 2, 'rgba(0,0,0,.45)');
  const k = Math.max(0, Math.min(1, adv.air / adv.airMax));
  if (k > 0) roundRect(r, left, by - bh / 2, Math.max(bh, room * k), bh, bh / 2, low ? '#ffd24a' : adv.air <= 60 ? '#ffa53a' : '#7fe6ff');
  return h + 6;
}

/** Objectif de la quête la plus importante du monde où l'on est (principale d'abord), ou null. */
export function currentGoal(adv) {
  const q = adv.questsHere.find((j) => j.goal);
  return q ? formatText(q.goal, { state: adv.state, word: (k, p) => adv.game.themes.word(k, p) }) : null;
}
