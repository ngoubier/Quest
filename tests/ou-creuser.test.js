// « Creuse ici » : la même croix tracée au sol pour tout ce qu'on déterre à la pelle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Buried, Drum } from '../gameplay/index.js';
import { MAPS } from '../game/data/index.js';

/** Un objet posé dans un petit monde : images dessinées et messages. */
function place(make, items = {}) {
  const flags = {}, drawn = [], said = [];
  const state = { flag: (k) => !!flags[k], setFlag: (k, v = true) => (flags[k] = v), count: (k) => items[k] ?? 0 };
  const adv = { state, toast: (t) => said.push(t) };
  const game = { time: 1, audio: { play() {} }, themes: { current: { sprites: { objects: { draw: (_, n) => drawn.push(n) } } } } };
  const o = make();
  o.world = { adv, state, game, scene: adv, add() {}, entities: [] };
  for (const [k, v] of Object.entries({ adv, state })) if (o[k] !== v) Object.defineProperty(o, k, { value: v });
  o.added();
  return { o, said, look: () => ((drawn.length = 0), o.t !== undefined && (o.t = 1), o.draw({}), drawn.at(-1)) };
}
const buried = (props = {}) => () => new Buried({ x: 0, y: 0, uid: 'b', props: { item: 'coin', ...props } });
const drum = () => new Drum({ x: 0, y: 0, uid: 'd', props: { flag: 'boum', buried: true } });

test('Où creuser : croix toujours visible sur un trésor et un tambour enterrés, puis plus de croix', () => {
  const b = place(buried());
  assert.equal(b.look(), 'hide_mound_sand');
  b.o.onDig();
  assert.ok(b.o.dead);
  const d = place(drum);
  assert.equal(d.look(), 'hide_mound_sand');
  assert.ok(d.o.z < 0 && !d.o.shadow, 'à plat sous les pieds');
  d.o.onDig();
  d.o.update(0.1);
  assert.equal(d.look(), 'drum');
  assert.ok(d.o.z === 0 && d.o.shadow > 0, 'debout, devant ou derrière le héros');
});

test('Où creuser : sans la pelle, l’épée sur la croix dit quel outil il faut', () => {
  for (const make of [buried(), drum]) {
    const a = place(make);
    a.o.onSwordHit();
    a.o.onSwordHit();
    assert.deepEqual(a.said, ['Quelque chose est enterré ici. Il faudrait une pelle !']);
    const c = place(make, { shovel: 1 });
    c.o.onSwordHit();
    assert.deepEqual(c.said, []);
  }
});

test('Où creuser : les tas de cendre du volcan gardent leur secret, le reste est marqué', () => {
  assert.equal(place(buried({ plain: true })).look(), undefined);
  for (const [id, m] of Object.entries(MAPS)) for (const o of Object.values(m.objects ?? {})) if (o.type === 'buried') assert.equal(!!o.plain, o.tile.startsWith('ash'), id);
});
