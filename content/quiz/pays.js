// QUESTIONS SUR LES PAYS, continent par continent : les drapeaux et les capitales de content/apprendre/pays.js.
// Dans le mode Quiz seulement (l'aventure garde ses propres questions). Les mauvaises réponses viennent toujours du même continent.
import { CAPITALE_DISCUTEE, REGIONS, SOSIES, du } from '../apprendre/pays.js';
import { QUESTIONS_FR } from './bank-fr.js';
import { QUESTIONS_PLUS } from './bank-plus.js';
import { QUESTIONS_IMAGES } from './images.js';

const AGES = [[7, 8], [8, 9], [9, 10], [10, 10]]; // d'après le niveau du pays ; les plus rares ne sont jamais demandés
const nu = (s) => s.replace(/^(la |le |les |l’)/, '');
const deja = new Set(QUESTIONS_IMAGES.filter((q) => q.image.flag).map((q) => q.answer)); // en Europe, ces drapeaux ont déjà leur question
const villes = new Set([...QUESTIONS_FR, ...QUESTIONS_PLUS].filter((q) => /^geo-capitale-/.test(q.id)).map((q) => q.answer)); // et ces capitales
const maj = (s) => s[0].toUpperCase() + s.slice(1);

/** Trois autres pays du continent, de niveau voisin, toujours les mêmes ; `champ` : 1, le nom ; 3, la capitale. */
function autres(liste, i, champ) {
  const [id, p] = liste[i], sosies = champ === 1 ? SOSIES.filter((s) => s.includes(id)).flat() : [];
  return liste.map(([k, q], j) => [Math.abs(q[0] - p[0]) * 10 + ((j * 7 + i * 5) % 11), k, q])
    .filter(([, k, q]) => k !== id && !sosies.includes(k) && q[0] < 5 && !(champ === 3 && (CAPITALE_DISCUTEE.includes(k) || nu(q[1]) === q[3])))
    .sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[2][champ]);
}

export const QUESTIONS_PAYS = Object.entries(REGIONS).flatMap(([region, r]) => {
  const liste = Object.entries(r.pays).filter(([id]) => region !== 'asie' || !['TUR', 'RUS'].includes(id)); // déjà en Europe
  return liste.flatMap(([id, p], i) => {
    const ages = AGES[p[0]], base = { subject: 'geographie', ages, type: 'choice', region }, out = [];
    if (!ages) return out;
    if (region !== 'europe' || !deja.has(p[1])) out.push({ ...base, id: `pays-drapeau-${id}`, image: { flag: p[1] }, prompt: 'À quel pays est ce drapeau ?', answer: p[1], choices: [p[1], ...autres(liste, i, 1)], explain: `C’est le drapeau ${du(p[1])}.${nu(p[1]) === p[3] || CAPITALE_DISCUTEE.includes(id) ? '' : ` Sa capitale est ${p[3]}.`}` });
    if (!CAPITALE_DISCUTEE.includes(id) && (region !== 'europe' || !villes.has(p[3])) && nu(p[1]) !== p[3]) out.push({ ...base, id: `pays-capitale-${id}`, prompt: `Quelle est la capitale ${du(p[1])} ?`, answer: p[3], choices: [p[3], ...autres(liste, i, 3)], explain: `${maj(p[3])} est la capitale ${du(p[1])}.` });
    return out;
  });
});

/** Le mode « pays » : un thème par continent. */
export const MODE_PAYS = { label: 'Les pays', dans: 'geographie', questions: QUESTIONS_PAYS, topics: Object.entries(REGIONS).map(([id, r]) => ({ id, label: maj(r.nom), test: (q) => q.region === id })) };
