// JUSTE OU FAUX, pareil dans tous les jeux d'Apprendre. Juste : « Bravo ! » en grand et en vert, sur un panneau clair au contour vert, des confettis qui
// tombent une fois et le son des bonnes réponses du Quiz. Le panneau prend la place des boutons du jeu : le dessin ne change jamais de taille.
// Faux : le même panneau en orange, une croix, « Pas encore ! » ou « Regarde ! », sans confettis.
// Une petite étape réussie dans un jeu (« Bien ! Et maintenant… ») reste discrète : la fête est pour la fin.
const CONFETTIS = ['#ffc53a', '#ef3f5b', '#36b35a', '#4aa8ff', '#ffffff', '#ff8ad0']; // comme au Quiz (QuizScene.js)

/** @param {{ fond: () => HTMLElement, son?: (juste: boolean) => void }} o  fond : la page entière, où tombent les confettis */
export function fete({ fond, son = () => {} }) {
  const pluie = () => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const d = document.createElement('div'); d.className = 'confettis'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 61) % 97 + 1}%;background:${CONFETTIS[i % 6]};animation-delay:${((i * 13) % 40) / 100}s;--t:${(i * 37) % 360}deg"></i>`).join('');
    fond().querySelector('.confettis')?.remove(); fond().append(d); setTimeout(() => d.remove(), 2200);
  };
  const joli = (t) => t.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  /** Le panneau, le même pour les deux : vert et coché quand c'est juste, orange et barré quand c'est faux. */
  const panneau = (juste, zone, { sous = '', role = '', texte = '', boutons = '', ecoute = '', titre, marques = '' }) => {
    zone.classList.remove('ample', 'serre', 'gagne', 'oups');
    const haute = zone.offsetHeight;
    zone.style.minHeight = `${haute}px`;
    zone.classList.add('verdict', juste ? 'gagne' : 'oups'); zone.setAttribute('role', 'status');
    zone.innerHTML = `<div class="haut">${signe(juste)}<div><b class="bravo">${joli(titre)}</b>${sous ? `<h2>${joli(sous)}</h2>` : ''}${role ? `<span class="role">${role}</span>` : ''}</div>${ecoute}</div>${marques ? `<div class="marques">${marques}</div>` : ''}${texte ? `<div class="dit-tout">${joli(texte)}</div>` : ''}${boutons ? `<div class="rangee">${boutons}</div>` : ''}`;
    zone.classList.toggle('ample', haute > 250);
    zone.classList.toggle('serre', zone.offsetHeight > haute + 1 || zone.scrollHeight > zone.clientHeight + 1); // trop plein : tout se resserre, le dessin ne bouge pas
    zone.scrollTop = 0; son(juste); if (juste) pluie();
  };
  return {
    /**
     * Gagné : `zone` devient le panneau « Bravo ! ». Les boutons se branchent ensuite, comme d'habitude.
     * @param {HTMLElement} zone  ce que le panneau remplace (consigne, réponses) ; elle garde au moins sa hauteur
     * @param {{ sous?: string, role?: string, texte?: string, boutons?: string, ecoute?: string, titre?: string }} o  sous : ce qui est trouvé, en plus petit sous « Bravo ! »
     */
    gagne: (zone, o) => panneau(true, zone, { titre: 'Bravo !', ...o }),
    /** Faux : le même panneau, en orange, sans confettis. `marques` : la réponse de l'enfant et la bonne (voir `marques`). */
    perdu: (zone, o) => panneau(false, zone, { titre: 'Pas encore !', ...o }),
    /** Faux, et les réponses restent à toucher : le même signal en petit, à la place du message. Le message suivant l'efface. */
    encore(zone, texte, titre = 'Pas encore !') {
      const haute = zone.offsetHeight;
      zone.innerHTML = `<span class="oups encart" role="status">${signe(false)}<span><b class="titre">${joli(titre)}</b>${joli(texte)}</span></span>`;
      if (zone.offsetHeight > haute + 1) zone.firstChild.classList.add('mince'); // le dessin ne bouge pas
      son(false);
    },
  };
}
const signe = (juste) => `<svg class="${juste ? 'coche' : 'coche croix'}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="${juste ? '#1d7f40' : '#c9500f'}"/><path d="${juste ? 'M13 25l8 8 15-17' : 'M16 16l16 16M32 16L16 32'}" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/** La réponse touchée, puis la bonne. */
export const marques = (donnee, bonne) => `<span>✗ ${donnee}</span><span class="bonne">✓ ${bonne}</span>`;
/** La zone ne fête plus rien : question suivante. */
export const finFete = (zone) => { zone.classList.remove('verdict', 'gagne', 'oups', 'ample', 'serre'); zone.removeAttribute('role'); zone.style.minHeight = ''; };

export const STYLES_BRAVO = `.verdict{--v:#1d7f40;--tour:#2fa35a}.oups{--v:#b8430f;--tour:#e07a2c}
.verdict{background:var(--papier)!important;box-shadow:inset 0 0 0 3px var(--tour)!important;border-radius:16px;padding:10px 14px!important;display:flex!important;flex-direction:column;gap:6px;justify-content:safe center;overflow-y:auto}
.verdict .haut{display:flex;gap:12px;align-items:center;flex:none}.verdict .haut>div{flex:1}.verdict .coche{flex:none;width:52px;height:52px;animation:coche .4s cubic-bezier(.3,1.6,.5,1) backwards}@keyframes coche{from{transform:scale(.3)}}
.verdict .bravo{display:block;font:600 42px/1.02 'Iris Fredoka',sans-serif;color:var(--v)!important}
.verdict h2{font-size:19px!important;line-height:1.15;text-align:left}.verdict .role{font-size:15px}
.verdict .dit-tout{font-size:17px;line-height:1.3;text-wrap:pretty}
.verdict .rangee{margin:0!important;padding:2px 0 5px!important;gap:9px;background:none!important;justify-content:flex-start;flex:none}.verdict .rangee .or{flex:1 1 auto;background:var(--or)!important;box-shadow:0 4px 0 #c98f10!important}.verdict .rangee button{color:var(--encre);background:#e9f0fc;min-height:46px!important;font-size:17px!important}
.verdict.ample{gap:12px}.verdict.ample .bravo{font-size:52px}.verdict.ample .coche{width:64px;height:64px}.verdict.ample h2{font-size:22px!important}.verdict.ample .dit-tout{font-size:19px}
.verdict.serre{gap:4px}.verdict.serre .bravo{font-size:31px}.verdict.serre .coche{width:40px;height:40px}.verdict.serre h2{font-size:17px!important}.verdict.serre .dit-tout{font-size:16px;line-height:1.24}.verdict.serre .rangee{flex-wrap:nowrap}.verdict.serre .rangee button{padding:4px 9px;font-size:15.5px!important;min-height:42px!important}
.mj .verdict.serre{display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-content:center}.mj .verdict.serre .dit-tout{grid-row:2;grid-column:1/-1}.mj .verdict.serre .marques{grid-row:2;grid-column:1/-1}.mj .verdict.serre .marques+.dit-tout{grid-row:3}.mj .verdict.serre .marques span{padding:3px 10px;font-size:16px}.mj .verdict.serre .haut{gap:10px}.mj .verdict.serre .bravo{font-size:clamp(30px,10.8vw,42px)}.mj .verdict.serre .coche{width:44px;height:44px}
.jeu>.verdict,.cote>.verdict{flex:1}
.mj .b.verdict>*{flex:none}.mj .b.verdict .dit-tout{font-size:16px}
.mj .oups.serre{column-gap:10px}.mj .oups.serre .bravo{font-size:clamp(26px,9vw,36px)}
.note>.message{flex:none}.encart.mince{padding:4px 10px;font-size:15px;line-height:1.17}.encart.mince .titre{font-size:19px;line-height:1.05}.encart.mince .croix{width:30px;height:30px}
.confettis{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:20}.confettis i{position:absolute;top:-14px;width:12px;height:7px;border-radius:1px;animation:tombe 1.7s cubic-bezier(.3,.1,.7,.9) both}@keyframes tombe{from{transform:translateY(0) rotate(var(--t))}75%{opacity:1}to{transform:translateY(92vh) rotate(calc(var(--t) + 540deg));opacity:0}}
#fond{position:relative}
.paires{list-style:none;margin:0;padding:0;display:grid;gap:8px;font-size:18px;font-weight:800}.paires small{display:block;font:600 14px/1.2 'Iris Nunito',sans-serif}
.dec .questions.verdict,.choix.verdict{flex-wrap:nowrap}.bilan.verdict{align-items:center;padding:22px!important}.bilan.verdict h2{font-size:27px!important;text-align:center}
.marques{display:flex;flex-wrap:wrap;gap:8px}.marques span{border-radius:11px;padding:5px 11px;font-weight:800;font-size:17px;background:#ffd0cb}.marques .bonne{background:#bfe9c5}
.encart{display:flex;gap:10px;align-items:center;flex:1;box-sizing:border-box;width:100%;text-align:left;background:var(--papier);box-shadow:inset 0 0 0 3px var(--tour);border-radius:14px;padding:7px 11px;font:600 16px/1.22 'Iris Nunito',sans-serif;color:var(--encre)}.encart .croix{flex:none;width:36px;height:36px;animation:coche .4s cubic-bezier(.3,1.6,.5,1) backwards}.encart .titre{display:block;font:600 23px/1.1 'Iris Fredoka',sans-serif;color:var(--v)}
.verdict .rangee{width:100%;max-width:440px}
@media(orientation:landscape) and (min-width:600px){.paires{grid-template-columns:1fr 1fr}}
@media(max-height:640px){.verdict{padding:8px 12px!important;gap:4px}.verdict .bravo{font-size:34px}.verdict .coche{width:42px;height:42px}.verdict h2{font-size:17px!important}.verdict .dit-tout{font-size:15.5px;line-height:1.25}.mj .b.verdict .dit-tout{font-size:15px}}
@media(max-height:480px){.verdict .bravo,.verdict.ample .bravo{font-size:28px}.verdict .coche,.verdict.ample .coche{width:36px;height:36px}}
`;
