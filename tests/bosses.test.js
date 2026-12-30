// Boss : chacun a sa façon de se battre ; ses coups s'annoncent, et on peut les esquiver.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState, Boss, Hero } from '../gameplay/index.js';
import { BOSS_MOVES } from '../gameplay/actors/bossMoves.js';
import { MAPS } from '../game/data/index.js';

const boxes = Object.values(MAPS).flatMap((m) => Object.values(m.objects ?? {})).filter((o) => o.type === 'boss');

test('Boss : onze combats différents', () => {
  assert.equal(boxes.length, 11);
  const styles = boxes.map((b) => JSON.stringify([b.moves ?? b.phases?.map((p) => p.moves ?? 'pluie') ?? b.meltWith]));
  assert.equal(new Set(styles).size, 11, styles.join(' '));
  for (const b of boxes) for (const id of [...(b.moves ?? []), ...(b.phases ?? []).flatMap((p) => p.moves ?? [])]) assert.ok(BOSS_MOVES[id], id);
});

/** Salle vide de 256 x 176, sans images : assez pour faire vivre un boss et le héros. */
function room() {
  const state = new GameState();
  const w = {
    entities: [], time: 0,
    camera: { view: { x: 0, y: 0, w: 256, h: 176 }, shake() {} },
    game: { time: 0, audio: { play() {} }, events: { emit() {} }, input: { axis: () => ({ x: 0, y: 0 }), pressed: () => false, consume() {} } },
    tilemap: { tileSize: 16, width: 16, height: 11, propAt: () => null, isSolidTile: (x, y) => x < 1 || y < 1 || x > 14 || y > 9, rectHitsSolid: (x, y, a, b) => x < 16 || y < 16 || x + a > 240 || y + b > 160 },
    add(e) { e.world = w; e.dead = false; w.entities.push(e); e.added(w); return e; },
    query: (r, f) => w.entities.filter((e) => !e.dead && e.x < r.x + r.w && e.x + e.w > r.x && e.y < r.y + r.h && e.y + e.h > r.y && (!f || f(e))),
    moveEntity(e, dx, dy) { const hitX = w.tilemap.rectHitsSolid(e.x + dx, e.y, e.w, e.h); if (!hitX) e.x += dx; const hitY = w.tilemap.rectHitsSolid(e.x, e.y + dy, e.w, e.h); if (!hitY) e.y += dy; return { hitX, hitY }; },
  };
  w.adv = { state, toasts: [], toast(t) { this.toasts.push(t); }, power: () => false, gameOver() {}, format: (t) => t, say() {} };
  w.adv.hero = w.add(new Hero(60, 120));
  w.step = (sec, each) => {
    for (let i = 0; i < sec * 60; i++) {
      w.time += 1 / 60;
      w.game.time += 1 / 60;
      for (const e of [...w.entities]) if (!e.dead && e !== w.adv.hero) e.update(1 / 60);
      w.entities = w.entities.filter((e) => !e.dead);
      each?.();
    }
  };
  return w;
}

test('Bond du Roi Gluant : intouchable en l’air ; il blesse si on reste, pas si on s’écarte', () => {
  for (const dodge of [false, true]) {
    const w = room();
    const h = w.adv.hero;
    const b = w.add(new Boss({ x: 180, y: 40, moves: ['leap'] }));
    let flew = false;
    w.step(3.4, () => {
      if (b.air) {
        flew = true;
        b.onSwordHit(h);
        assert.equal(b.asking, false);
        if (dodge && h.x < 140) h.x += 72 / 60;
      }
    });
    assert.ok(flew && !b.air);
    assert.equal(w.adv.state.hp < w.adv.state.maxHp, !dodge, dodge ? 'esquivé' : 'touché');
  }
});

test('Ronces, blocs, tourbillon, faux chefs : annoncés, puis terminés', () => {
  const w = room();
  const h = w.adv.hero;
  const b = w.add(new Boss({ x: 120, y: 60, still: true, moves: ['roots'], shots: 'thorn' }));
  w.step(2.2);
  assert.equal(w.adv.state.hp, w.adv.state.maxHp, 'la première ronce n’est qu’annoncée');
  w.step(2);
  assert.ok(w.adv.state.hp < w.adv.state.maxHp, 'resté sur place : piqué');
  b.kill();

  const k = room();
  const kb = k.add(new Boss({ x: 180, y: 110, still: true, moves: ['whirl', 'sweep'], shots: 'ink', guardedBy: 'libre' }));
  const x0 = k.adv.hero.x;
  k.step(3);
  assert.equal(k.adv.hero.x, x0, 'tentacules debout : pas de tourbillon');
  k.adv.state.setFlag('libre');
  k.step(12);
  assert.ok(k.adv.hero.x > x0 + 20, 'aspiré vers lui');
  kb.kill();

  const m = room();
  const mb = m.add(new Boss({ x: 120, y: 60, moves: ['decoys'], shots: 'knife' }));
  m.step(2.2);
  const fakes = () => m.entities.filter((e) => e.has('decoy'));
  assert.equal(fakes().length, 2);
  fakes()[0].onSwordHit();
  assert.equal(mb.asking, false, 'un faux ne pose pas de question');
  mb.shield = false;
  mb.kill();
  m.step(0.1);
  assert.equal(fakes().length, 0);
});

test('Bouclier baissé : le boss n’attaque plus, c’est au joueur de frapper', () => {
  const w = room();
  const b = w.add(new Boss({ x: 120, y: 60, still: true, moves: ['ring'], shots: 'rock' }));
  w.step(1);
  Object.assign(b, { shield: false, openTime: 6, move_: null });
  const shots = () => w.entities.filter((e) => e.has('projectile')).length;
  w.step(4);
  assert.equal(shots(), 0);
  w.step(4.5);
  assert.ok(b.shield);
});

test('Un boss ne quitte jamais sa salle, même par une grille ouverte', () => {
  const w = room();
  Object.assign(w.camera, { mode: 'rooms', roomOf: (x, y) => ({ x: Math.floor(x / 256), y: Math.floor(y / 176) }), roomRect: (r) => ({ x: r.x * 256, y: r.y * 176, w: 256, h: 176 }) });
  const b = w.add(new Boss({ x: 100, y: 60 }));
  w.step(0.1);
  Object.assign(b, { x: 120, y: -40 }); // passé par la porte du haut
  w.step(0.1);
  assert.ok(b.y >= 16 && b.y + b.h <= 160 && b.x >= 16 && b.x + b.w <= 240, `${b.x}, ${b.y}`);
});
