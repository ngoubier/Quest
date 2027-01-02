import { MomentScene } from './MomentScene.js';
import { currentGoal } from './Hud.js';
import { meansOf } from '../restart.js';
import { Chest } from '../objects/objects.js';

// Les écrans de victoire, à partir de ce qui vient d'arriver dans la partie. Réglage du jeu :
//   moments: { treasures: ['bow', …], stones: ['givre', …] }   objets qui ont leur grande image (moments/<objet>), pierres du royaume
// Sans ce réglage, un simple message s'affiche, comme avant.

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const nextGoal = (adv) => {
  const g = currentGoal(adv);
  return g ? `Et maintenant : ${g.charAt(0).toLowerCase()}${g.slice(1)}` : '';
};

/** Cet objet mérite-t-il son grand écran ? Oui la première fois qu'on l'a (les cœurs de vie : à chaque fois). */
export function isTreasure(adv, item, n = 1) {
  if (!adv.cfg.moments?.treasures?.includes(item)) return false;
  return !!adv.itemDef(item).instant || adv.state.count(item) <= n;
}

export function treasureMoment(adv, item, onDone = null) {
  const def = adv.itemDef(item);
  const stones = adv.cfg.moments.stones ?? [];
  const stone = stones.find((k) => item === `stone_${k}`);
  const base = { pic: `moments/${item}`, icon: adv.itemIcon(item), name: cap(adv.itemName(item)), onDone };
  if (stone) {
    const got = stones.filter((k) => k === stone || meansOf(adv.state).count(`stone_${k}`) > 0);
    const left = stones.length - got.length;
    const text = left ? `Tu as ${got.length} pierre${got.length > 1 ? 's' : ''} sur ${stones.length} !` : `Tu as les ${stones.length} pierres !`;
    return new MomentScene(adv, { ...base, title: 'Pierre magique !', tone: 'stone', stones: got, allStones: stones, text, sound: 'moment_stone' });
  }
  return new MomentScene(adv, { ...base, title: 'Trésor trouvé !', tone: 'gold', text: item === 'heart_container' && adv.sameHeart ? 'Tu avais déjà ce cœur : ta vie est remplie !' : (def.description ?? ''), next: def.quest && !def.tool ? nextGoal(adv) : '', sound: 'moment_treasure' });
}

export function bossMoment(adv, { sprite, text }) {
  // Son coffre vient d'apparaître ? On le dit ; sinon, l'objectif suivant.
  const cam = adv.world.camera.view;
  const chest = adv.world.query(cam, (e) => e instanceof Chest && e.canTalk())[0];
  return new MomentScene(adv, {
    title: 'Victoire !', tone: 'boss', pic: `moments/b_${sprite}`, duo: 'beaten', name: text,
    next: chest ? 'Un coffre t’attend : va l’ouvrir !' : nextGoal(adv), sound: 'moment_boss',
  });
}

export const questMoment = (adv, { title, reward }) =>
  new MomentScene(adv, { title: 'Quête réussie !', tone: 'quest', pic: 'icons/star', icon: 'quest', name: title, text: reward, next: nextGoal(adv), sound: 'moment_quest' });
