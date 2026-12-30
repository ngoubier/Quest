// L'Arène : tout y est, et rien ne touche à la partie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARENA_MAP, BOSSES, BURIED, MONSTERS, POWERS, TOOLS } from '../game/data/arene.js';
import { ArenaScene, arenaConfig } from '../game/arene.js';
import { ITEMS, LEGEND, MAPS } from '../game/data/index.js';
import { THEME } from '../game/themes.js';
import { GameState, check, standardFactory } from '../gameplay/index.js';

const config = () => arenaConfig({ items: ITEMS, legend: LEGEND, maps: MAPS, menuItems: () => [{ label: 'a' }, { label: 'b', adventure: true }], music: () => ['boss'] });

test('Arène : tous les outils et tous les objets à pouvoir du jeu y sont', () => {
  const ids = (key) => Object.keys(ITEMS).filter((id) => ITEMS[id][key]).sort();
  // les baguettes ne sont pas des armes, sauf celles qui servent contre un boss ; le bâton des étoiles les réunit, il n'apporterait rien de plus
  assert.deepEqual(Object.keys(TOOLS).sort(), ids('tool').filter((id) => /^spell_(lift|echo|grow)$/.test(id) || !/^spell_|^silver_flute$|^star_staff$/.test(id)));
  assert.deepEqual(Object.keys(POWERS).sort(), [...ids('power'), 'iris_armor'].sort());
  const { startItems } = config();
  for (const id of [...Object.keys(TOOLS), ...Object.keys(POWERS)]) assert.equal(startItems[id], 1, id);
});

test('Arène : tous les monstres et les 11 boss, sans ce qui les lie à l’aventure', () => {
  const kinds = new Set(Object.values(MAPS).flatMap((m) => Object.values(m.objects ?? {})).filter((o) => o.type === 'enemy' && !o.ofBoss).map((o) => o.kind));
  kinds.add('goldblob'); // le monstre doré n'est posé sur aucune carte
  assert.deepEqual(new Set(MONSTERS.map((m) => m.kind)), kinds);
  for (const m of MONSTERS) assert.notEqual(m.name, m.kind, `${m.kind} : nom français`);
  assert.equal(BOSSES.length, 11);
  for (const b of BOSSES) {
    assert.ok(b.tip, b.sprite);
    for (const k of ['flag', 'intro', 'hiddenUntil', 'guardedBy']) assert.ok(!(k in b.def), `${b.sprite} ${k}`);
  }
});

test('Arène : la carte est carrée, ses tuiles et ses objets existent, elle reste hors de l’aventure', () => {
  const w = ARENA_MAP.rows[0].length;
  const legend = { ...LEGEND, ...ARENA_MAP.legend };
  const factory = standardFactory();
  for (const row of ARENA_MAP.rows) {
    assert.equal(row.length, w, row);
    for (const c of row) {
      const o = ARENA_MAP.objects[c];
      if (o) assert.ok(factory.has(o.type), o.type);
      const tile = o ? o.tile : legend[c].tile ?? legend[c];
      assert.ok(THEME.tiles[tile], `${c} : ${tile}`);
    }
  }
  for (const { at: [x, y] } of BURIED) assert.equal(ARENA_MAP.rows[y][x], '.', `trésor ${x},${y} sous le sable`);
  assert.ok(!Object.values(MAPS).includes(ARENA_MAP));
});

test('Arène : rien n’est sauvegardé, le héros se relève, les bombes ne manquent jamais', () => {
  const saved = [];
  const adv = new ArenaScene(config());
  adv.saves = { save: (...a) => saved.push(a), has: () => true };
  adv.state = new GameState({ maxHp: 12 });
  adv.game = { audio: { play() {} } };
  adv.hero = {};
  adv.toast = () => {};
  adv.autosave();
  adv.saveGame();
  assert.deepEqual(saved, []);
  assert.deepEqual(adv.saveItems(), []);
  assert.deepEqual(adv.cfg.menuItems(adv).map((i) => i.label), ['a']);
  adv.state.damage(99);
  adv.gameOver();
  assert.equal(adv.state.hp, 12);
  const hero = { placeBomb: () => adv.state.take('bomb', 1) };
  for (let k = 0; k < 5; k++) assert.equal(adv.cfg.items.bomb.tool(adv, hero), true);
  assert.ok(!ITEMS.bomb.tool.toString().includes('give'), 'la bombe de l’aventure ne change pas');
  assert.equal(check({ item: 'bomb' }, adv.state), true, 'elle reste en main');
});
