// AZURINE — la grande dragonne et son écaille : elle emmène le héros à la tour de Malombre (étape 5), et l'en ramène.
// À part de sylve-tour.js, parce que les îles volantes (sylve-iles.js) s'en servent aussi.
import { check, runActions } from '../../gameplay/index.js';
import { AFTER_TOWER, flightChoice, offerFlight, takeOff } from './sylve-vol.js';

export const fly = (to, at, facing = 'up') => ({ travel: { to, at, facing } });
const TOWER = [7, 50];
const toTower = [{ setFlag: 'sy_tower' }, { sound: 'lift' }, fly('sylve_malombre', TOWER)];
export const later = (label = 'Pas maintenant') => ({ label, do: [] });
/** La quête commence quand on y pense, d'où que l'on soit : Azurine, la reine, ou l'écaille. */
export const start = { if: { quest: 'tour', status: 'none' }, then: [{ startQuest: 'tour' }] };
export const READY = [{ quest: 'iles', status: 'done' }, { quest: 'tour', status: 'none' }];

/** L'écaille, soufflée dehors à Sylvelune : Azurine arrive et demande où aller. Objet du sac (`use`, et `keep` : elle ne s'use pas). */
export function blowScale(adv, bag) {
  const { region, travel, worldExit } = adv.mapDef;
  if (region !== 'sylve') return 'Tu souffles... Azurine est trop loin pour t’entendre. Essaie à Sylvelune.';
  if (!travel && !worldExit) return 'Azurine est bien trop grosse pour venir ici. Souffle dehors, sous le ciel !';
  bag?.close();
  runActions(
    [
      { sound: 'lift' },
      { say: 'Tu souffles sur l’écaille. Elle devient toute chaude... Un grand vent tiède, et Azurine se pose devant toi !' },
      start,
      { ask: 'Azurine te tend son aile. Où veux-tu aller ?', choices: [...(check(AFTER_TOWER, adv.state) ? [flightChoice] : []), { label: 'À la tour de Malombre', do: toTower }, { label: 'Chez elle, aux îles', do: [{ sound: 'lift' }, fly('sylve_iles', [23, 14])] }, later('Rester ici')] },
    ],
    adv.actionContext({ speaker: 'Azurine, la grande dragonne', portrait: 'dragonne' }),
  );
  return false;
}

/** Ce qu'Azurine répond au sort Écho, une fois ses petits retrouvés (ajouté à ses règles : sylve-iles.js). */
export const AZURINE_TOUR = [
  {
    when: READY,
    do: [
      { say: ['Malombre est là-haut, dans sa tour, si près de la lune qu’il pourrait la toucher.', 'Tu as quatre sorts, maintenant. Il a construit quatre étages. Je crois que c’est un bon compte.'] },
      start,
      { ask: 'Aucun pont n’y mène, mais moi, j’ai des ailes ! On y va ?', choices: [{ label: 'Monter sur son dos', do: toTower }, { label: 'Pas maintenant', do: [{ say: 'Souffle sur l’écaille quand tu voudras. Je viendrai !' }] }] },
    ],
  },
  { when: { quest: 'tour', status: 'active' }, do: [{ ask: 'La tour t’attend. On y va ?', choices: [{ label: 'Monter sur son dos', do: toTower }, later()] }] },
  {
    when: [AFTER_TOWER, { quest: 'vol', status: 'none' }],
    do: [
      { say: ['Tu montes toujours derrière moi, et tu fermes les yeux. Si, si, je l’ai vu !', 'Et si, cette fois, c’était toi qui me dirigeais ?'] },
      { ask: 'Azurine s’allonge et te tend son aile. On fait un grand vol ?', choices: [{ label: 'Oh oui !', do: takeOff }, { label: 'Pas maintenant', do: [offerFlight, { say: 'Souffle sur mon écaille quand tu voudras. Je serai là !' }] }] },
    ],
  },
  { when: AFTER_TOWER, do: [{ say: ['Depuis que Malombre a rallumé la Grande Lanterne, mes petits n’ont plus peur du noir.', 'Enfin, presque. Pépin dort encore avec la queue sur les yeux.'] }, { ask: 'On va faire un tour là-haut ?', choices: [flightChoice, later()] }] },
];
