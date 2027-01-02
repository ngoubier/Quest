// LE PASSEPORT DU MODE APPRENDRE : un tampon par thème exploré, et une surprise par jour.
// Une découverte est une clé `préfixe:…` de etat.vu. Pour un nouveau thème : une ligne dans TAMPONS, rien d'autre.
// Un tampon n'apparaît que si sa page existe. Sauvé avec les progrès : etat.tampon = { préfixe: date }, etat.jours = { '2027-1-2': n° de surprise }.
import { SURPRISES } from '../../content/apprendre/decouvrir.js';

const trait = (d, e = 4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round"/>`, plein = (d) => `<path d="${d}" fill="currentColor"/>`;
/** préfixe : [nom sur le tampon, découvertes à faire, page, couleur, dessin]. Ni rouge ni vert : ils sont gardés pour les réponses. */
export const TAMPONS = {
  f: ['La frise', 15, 'frise', '#6a4a9a', trait('M44 38h32M44 80h32M48 38c0 14 24 28 24 42M72 38c0 14-24 28-24 42') + plein('M52 78c2-7 14-7 16 0z')],
  c: ['Les cartes', 25, 'cartes', '#1b5a9a', '<circle cx="60" cy="59" r="23" fill="none" stroke="currentColor" stroke-width="4"/>' + trait('M37 59h46M60 36c-14 12-14 34 0 46M60 36c14 12 14 34 0 46', 3)],
  m: ['Les mots', 10, 'mots', '#a04a12', trait('M38 42h44v28H62L50 81V70H38z') + trait('M47 52h26M47 60h17', 3)],
  fiche: ['Les fiches', 3, 'fiches', '#5a5240', trait('M60 45c-6-5-15-6-23-5v33c8-1 17 0 23 5 6-5 15-6 23-5V40c-8-1-17 0-23 5zM60 45v33')],
  corps: ['Le corps humain', 12, 'corps', '#7a2f8f', trait('M60 36v44M60 44c-16-4-20 4-20 10M60 54c-18-3-22 5-21 12M60 64c-15-2-19 5-17 11M60 44c16-4 20 4 20 10M60 54c18-3 22 5 21 12M60 64c15-2 19 5 17 11')],
  espace: ['L’espace', 10, 'espace', '#1b4a96', '<circle cx="60" cy="59" r="15" fill="currentColor"/><ellipse cx="60" cy="59" rx="29" ry="8" fill="none" stroke="currentColor" stroke-width="4" transform="rotate(-20 60 59)"/>'],
  animaux: ['Les animaux', 15, 'animaux', '#8a4a12', '<g fill="currentColor"><ellipse cx="60" cy="69" rx="14" ry="11.5"/><ellipse cx="41" cy="57" rx="6" ry="8.5" transform="rotate(-25 41 57)"/><ellipse cx="53" cy="45" rx="6" ry="9"/><ellipse cx="67" cy="45" rx="6" ry="9"/><ellipse cx="79" cy="57" rx="6" ry="8.5" transform="rotate(25 79 57)"/></g>'],
  rue: ['La rue', 14, 'rue', '#0f6b78', trait('M36 80V54l14-13 14 13v26zM64 80V44h20v36M46 80V66h8v14M71 53h6M71 63h6')],
  fraction: ['Les fractions', 8, 'fractions', '#a04a12', '<circle cx="60" cy="59" r="22" fill="none" stroke="currentColor" stroke-width="4"/>' + trait('M60 37v22l19 11') + plein('M60 59V37a22 22 0 0 1 19 33z')],
  heure: ['L’heure', 8, 'heure', '#6a4a9a', '<circle cx="60" cy="59" r="22" fill="none" stroke="currentColor" stroke-width="4"/>' + trait('M60 45v14l10 6')],
  marche: ['Le marché', 8, 'marche', '#0f6b78', trait('M38 54h44l-5 25H43zM46 54l9-16M74 54l-9-16') + trait('M53 62v9M60 62v9M67 62v9', 3)],
  conj: ['Les verbes', 8, 'mots:verbes', '#1b5a9a', '<circle cx="50" cy="59" r="14" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="74" cy="59" r="10" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="50" cy="59" r="4" fill="currentColor"/><circle cx="74" cy="59" r="3" fill="currentColor"/>'],
  train: ['Les phrases', 10, 'mots:train', '#7a2f8f', trait('M36 70V54h22v16zM64 70V42h18v28zM64 50h-6M58 62h6') + '<circle cx="43" cy="75" r="5" fill="currentColor"/><circle cx="55" cy="75" r="5" fill="currentColor"/><circle cx="73" cy="75" r="5" fill="currentColor"/>'],
  maison: ['La maison', 20, 'mots:maison', '#8a4a12', trait('M36 60l24-20 24 20M43 56v24h34V56') + plein('M55 80V65h10v15z')],
};
const jourDit = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Le dessin d'un tampon ; sans date, il n'est pas encore gagné. */
export const sceau = (t, date) => {
  const [nom, , , co, d] = TAMPONS[t], r = [-9, 7, -5, 10][Object.keys(TAMPONS).indexOf(t) % 4];
  return `<svg viewBox="0 0 120 120" style="color:${co}" aria-hidden="true"><defs><path id="arc-${t}" d="M19 60a41 41 0 1 1 82 0"/><path id="bas-${t}" d="M13.5 60a46.5 46.5 0 0 0 93 0"/></defs><g transform="rotate(${r} 60 60)"><circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="60" cy="60" r="33.5" fill="none" stroke="currentColor" stroke-width="2"/>${d}<text font-size="12.5" style="fill:currentColor;dominant-baseline:auto"><textPath href="#arc-${t}" startOffset="50%">${nom.toUpperCase()}</textPath></text><text font-size="11.5" style="fill:currentColor;dominant-baseline:auto"><textPath href="#bas-${t}" startOffset="50%">${date ? jourDit(date) : '· · ·'}</textPath></text></g></svg>`;
};

/** @param {{ racine: ShadowRoot, vue: HTMLElement, nom: string, etat: object, garde: () => void, va: (page: string) => void, existe: (page: string) => boolean }} o */
export function passeport({ racine, vue, nom, etat, garde, va, existe }) {
  const $ = (s) => racine.querySelector(s);
  const themes = () => Object.keys(TAMPONS).filter((t) => existe(TAMPONS[t][2]));
  const reste = (t) => TAMPONS[t][1] - Object.keys(etat.vu).filter((k) => k.startsWith(t + ':')).length;
  const jour = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const numero = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % SURPRISES.length; };
  const ouverte = () => etat.jours[jour()] !== undefined;
  let minuteur = 0;
  function annonce(t) {
    const d = document.createElement('div');
    d.className = 'annonce'; d.setAttribute('role', 'dialog');
    d.innerHTML = `<h2>Un tampon de plus&nbsp;!</h2><div class="papier">${sceau(t, etat.tampon[t])}</div><p>Il est dans ton passeport.</p><div class="rangee"><button id="a-ok" class="or">Continuer</button><button id="a-pa">Mon passeport</button></div>`;
    vue.append(d); $('#a-ok').focus(); $('#a-ok').onclick = () => d.remove(); $('#a-pa').onclick = () => va('passeport');
  }
  return {
    /** Après une découverte : le tampon de son thème, s'il vient d'être gagné. */
    verifie(id) {
      const t = id.split(':')[0];
      if (!TAMPONS[t] || etat.tampon[t] || reste(t) > 0) return;
      etat.tampon[t] = Date.now(); clearTimeout(minuteur); minuteur = setTimeout(() => annonce(t), 900);
    },
    quitte: () => clearTimeout(minuteur),
    bilan: () => { const n = themes().filter((t) => etat.tampon[t] || reste(t) <= 0).length; return ouverte() ? `${n} tampon${n > 1 ? 's' : ''} sur ${themes().length}` : 'Une surprise t’attend&nbsp;!'; },
    page() {
      for (const t of themes()) if (!etat.tampon[t] && reste(t) <= 0) { etat.tampon[t] = Date.now(); garde(); } // gagné avant l'arrivée du passeport
      const o = ouverte(), s = SURPRISES[etat.jours[jour()]], eus = [...new Set(Object.values(etat.jours))].filter((i) => SURPRISES[i]);
      vue.innerHTML = `<div class="defile">${o && s ? `<div class="cadeau"><span>${s[0]}</span><div><b>La surprise du jour</b><p>${s[1]}</p><button data-va="${s[2]}" class="or" style="margin-top:8px">Aller voir</button></div></div>` : '<button class="cadeau ferme" id="ouvre"><span>🎁</span><div><b>La surprise du jour</b><p>Touche pour l’ouvrir&nbsp;!</p></div></button>'}
<div class="passeport"><h2>Le passeport de ${esc(nom)}</h2><div class="tampons">${themes().map((t) => { const g = etat.tampon[t], r = reste(t); return `<button data-va="${TAMPONS[t][2]}" class="${g ? '' : 'vide'}" aria-label="${TAMPONS[t][0]}">${sceau(t, g)}<small>${g ? 'Gagné' : `Encore ${r}`}</small></button>`; }).join('')}</div>
<p class="regle">Un tampon se gagne en faisant des découvertes dans son thème.</p>
${eus.length ? `<h2 class="eus">Mes surprises</h2><div class="petits">${eus.map((i) => `<button data-s="${i}" aria-label="Revoir cette surprise">${SURPRISES[i][0]}</button>`).join('')}</div><p class="message" id="relit"></p>` : ''}</div></div>`;
      if ($('#ouvre')) $('#ouvre').onclick = () => { etat.jours[jour()] = numero(); garde(); this.page(); };
      vue.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => ($('#relit').textContent = SURPRISES[b.dataset.s][1])));
    },
  };
}
