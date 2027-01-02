import { Effect } from './Effect.js';

/** Casse une tuile « coupable » (buisson, pot, algue), de près ou de loin. Renvoie true si elle a cassé. */
export function cutTile(world, tx, ty) {
  const tm = world.tilemap;
  const ts = tm.tileSize;
  if (!tm.propAt(tx, ty, 'cuttable')) return false;
  tm.set('ground', tx, ty, tm.propAt(tx, ty, 'cutTo') || 'floor');
  world.add(new Effect(tx * ts + 8, ty * ts + 8));
  world.game.audio.play('cut');
  world.adv?.onTileCut?.(tx, ty);
  return true;
}
