// Pancartes des toits et étiquettes de près (game/data/pancartes.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../game/data/index.js';
import { NEAR_SIGNS, ROOF_SIGNS } from '../game/data/pancartes.js';
import { ICONS, NearSigns, signSprites } from '../game/art/pancartes.js';
import { LETTRES } from '../game/vue3d/lettres.js';
import { hang, simpleSigns } from '../game/vue3d/pancartes.js';
import { shop } from '../game/vue3d/realiste/atelier.js';
import { L } from '../game/vue3d/realiste/matieres.js';
import { Group } from '../game/vue3d/three.js';

const all = (table) => Object.entries(table).flatMap(([id, list]) => list.map((s) => [id, s]));
const cells = (id, ok) => MAPS[id].rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ok(MAPS[id].objects?.[ch] ?? {}) ? [[x, y]] : [])));

test('Pancartes : chaque nom a son dessin, ses lettres en relief, et son lieu', () => {
  for (const [id, s] of [...all(ROOF_SIGNS), ...all(NEAR_SIGNS)]) assert.ok(MAPS[id] && ICONS[s.icon], `${id} ${s.name}`);
  for (const [, s] of all(ROOF_SIGNS)) for (const ch of s.name) assert.ok(LETTRES[ch], `${s.name} : ${ch} (tools/build-lettres.py)`);
});

test('Pancartes : tous les marchands sont signalés, sur leur boutique ou à côté d’eux', () => {
  for (const [id, map] of Object.entries(MAPS)) {
    for (const [x, y] of cells(id, (o) => o.type === 'npc' && o.role === 'shop')) {
      const near = (NEAR_SIGNS[id] ?? []).some((s) => Math.hypot(s.near[0] - x - 0.5, s.near[1] - y - 1) < 1);
      const doors = Object.keys(MAPS).flatMap((out) => cells(out, (o) => o.type === 'warp' && o.to === id).map(([a, b]) => [out, a, b]));
      const roof = doors.some(([out, a, b]) => (ROOF_SIGNS[out] ?? []).some((s) => s.z === b + 1 && Math.abs(s.x - a - 0.5) < 2.5));
      assert.ok(near || roof, `${map.name} : ${x},${y}`);
    }
  }
});

test('Pancartes : la bonne porte est dessous, et le relief tient dans la largeur du toit', () => {
  const doors = { Mairie: 'aurore_mairie', Bibliothèque: 'aurore_biblio', Beffroi: 'aurore_egouts', Auberge: 'aurore_auberge', Boulangerie: 'aurore_boulangerie', Bazar: 'aurore_bazar' };
  for (const s of ROOF_SIGNS.aurore) {
    const [[x, y]] = cells('aurore', (o) => o.to === doors[s.name]);
    assert.ok(s.z === y + 1 && Math.abs(s.x - x - 0.5) < 2, s.name);
  }
  for (const id of Object.keys(ROOF_SIGNS)) {
    const root = new Group();
    for (const _ of hang(id, root, null, shop, L));
    for (const meshes of [root.children, simpleSigns(id)]) {
      assert.equal(meshes.length, ROOF_SIGNS[id].length);
      meshes.forEach((m, i) => {
        m.geometry.computeBoundingBox();
        const { min, max } = m.geometry.boundingBox;
        assert.ok(max.x - min.x < ROOF_SIGNS[id][i].w + 0.5, `${id} ${ROOF_SIGNS[id][i].name} ${max.x - min.x}`);
        assert.ok([min.x, min.y, min.z, max.x, max.y, max.z].every(Number.isFinite));
      });
    }
  }
  assert.equal(simpleSigns('cave').length, 0);
  assert.equal(signSprites('aurore', { font: 'x' }, 16).length, 6);
  assert.equal(signSprites('cave', { font: 'x' }, 16).length, 0);
});

test('Étiquettes : seulement de près, sans clignoter au bord, oubliées en changeant de lieu', () => {
  const signs = new NearSigns();
  const [x, z, far] = NEAR_SIGNS.temps[0].near;
  let t = 0;
  const at = (d, n = 10, id = 'temps') => { let out; for (let i = 0; i < n; i++) out = signs.step(id, { cx: (x - d) * 16, y: z * 16 - 10, h: 10 }, 16, (t += 0.05)); return out; };
  assert.equal(at(far + 3).length, 0);
  assert.equal(at(1)[0][1], 1);
  assert.equal(at(far + 0.2)[0][1], 1);
  assert.equal(at(far + 1).length, 0);
  assert.equal(at(far + 0.2).length, 0);
  at(1);
  assert.equal(at(1, 1, 'cave').length, 0);
  assert.ok(at(1, 1)[0][1] < 1);
});
