// LA VICTOIRE, la même dans tous les jeux d'Apprendre : « Bravo ! » en grand sur un panneau vert, le dessin entouré de vert, des confettis qui
// tombent une fois et le son des bonnes réponses du Quiz. Le panneau prend la place des boutons du jeu : le dessin ne change jamais de taille.
// Une petite étape réussie dans un jeu (« Bien ! Et maintenant… ») reste discrète : la fête est pour la fin.
const CONFETTIS = ['#ffc53a', '#ef3f5b', '#36b35a', '#4aa8ff', '#ffffff', '#ff8ad0']; // comme au Quiz (QuizScene.js)

/** @param {{ fond: () => HTMLElement, son?: () => void }} o  fond : la page entière, où tombent les confettis */
export function fete({ fond, son = () => {} }) {
  const pluie = () => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const d = document.createElement('div'); d.className = 'confettis'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 61) % 97 + 1}%;background:${CONFETTIS[i % 6]};animation-delay:${((i * 13) % 40) / 100}s;--t:${(i * 37) % 360}deg"></i>`).join('');
    fond().querySelector('.confettis')?.remove(); fond().append(d); setTimeout(() => d.remove(), 2200);
  };
  /**
   * Gagné : `zone` devient le panneau vert. Les boutons se branchent ensuite, comme d'habitude.
   * @param {HTMLElement} zone  ce que le panneau remplace (consigne, réponses) ; elle garde au moins sa hauteur
   * @param {{ sous?: string, role?: string, texte?: string, boutons?: string, ecoute?: string, titre?: string }} o  sous : ce qui est trouvé, en plus petit sous « Bravo ! »
   */
  return (zone, { sous = '', role = '', texte = '', boutons = '', ecoute = '', titre = 'Bravo\u00a0!' }) => {
    const haute = zone.offsetHeight, joli = (t) => t.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
    zone.style.minHeight = `${haute}px`;
    zone.classList.add('gagne'); zone.setAttribute('role', 'status');
    zone.innerHTML = `<div class="haut"><svg class="coche" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#fff"/><path d="M13 25l8 8 15-17" fill="none" stroke="#1d7f40" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/></svg><div><b class="bravo">${titre}</b>${sous ? `<h2>${joli(sous)}</h2>` : ''}${role ? `<span class="role">${role}</span>` : ''}</div>${ecoute}</div>${texte ? `<div class="dit-tout">${joli(texte)}</div>` : ''}${boutons ? `<div class="rangee">${boutons}</div>` : ''}`;
    zone.classList.toggle('ample', haute > 250);
    zone.classList.toggle('serre', zone.offsetHeight > haute + 1 || zone.scrollHeight > zone.clientHeight + 1); // trop plein : tout se resserre, le dessin ne bouge pas
    zone.scrollTop = 0; son(); pluie();
  };
}
/** La zone ne fête plus rien : question suivante. */
export const finFete = (zone) => { zone.classList.remove('gagne', 'ample', 'serre'); zone.removeAttribute('role'); zone.style.minHeight = ''; };

export const STYLES_BRAVO = `.gagne{background:#1d7f40!important;color:#fff;box-shadow:0 4px 0 #125429!important;border-radius:16px;padding:10px 14px!important;display:flex!important;flex-direction:column;gap:6px;justify-content:safe center;overflow-y:auto}
.gagne .haut{display:flex;gap:12px;align-items:center;flex:none}.gagne .haut>div{flex:1}.gagne .coche{flex:none;width:52px;height:52px;animation:coche .4s cubic-bezier(.3,1.6,.5,1) backwards}@keyframes coche{from{transform:scale(.3)}}
.gagne .bravo{display:block;font:600 42px/1.02 'Iris Fredoka',sans-serif;color:#fff!important}
.gagne h2,.gagne .role,.gagne p b,.gagne .dit-tout b{color:#fff!important}.gagne h2{font-size:19px!important;line-height:1.15;text-align:left}.gagne .role{color:#dff5e4!important;font-size:15px}
.gagne .dit-tout{font-size:17px;line-height:1.3;text-wrap:pretty}.gagne .sais{color:var(--encre)}.gagne .sais b{color:#6b4300!important}
.gagne .rangee{margin:0!important;padding:2px 0 5px!important;gap:9px;background:#1d7f40!important;justify-content:flex-start;flex:none}.gagne .rangee .or{flex:1 1 auto;background:var(--or)!important}.gagne .rangee button{color:var(--encre);background:var(--papier);box-shadow:0 4px 0 #125429!important;min-height:46px!important;font-size:17px!important}
.gagne.ample{gap:12px}.gagne.ample .bravo{font-size:52px}.gagne.ample .coche{width:64px;height:64px}.gagne.ample h2{font-size:22px!important}.gagne.ample .dit-tout{font-size:19px}
.gagne.serre{gap:4px}.gagne.serre .bravo{font-size:31px}.gagne.serre .coche{width:40px;height:40px}.gagne.serre h2{font-size:17px!important}.gagne.serre .dit-tout{font-size:16px;line-height:1.24}.gagne.serre .rangee{flex-wrap:nowrap}.gagne.serre .rangee button{padding:4px 9px;font-size:15.5px!important;min-height:42px!important}
.mj .gagne.serre{display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-content:center}.mj .gagne.serre .dit-tout{grid-row:2;grid-column:1/-1}.mj .gagne.serre .haut{gap:10px}.mj .gagne.serre .bravo{font-size:clamp(30px,10.8vw,42px)}.mj .gagne.serre .coche{width:44px;height:44px}
.jeu>.gagne,.cote>.gagne{flex:1}
/* le dessin est entouré de vert */
.duo:has(.gagne)>.scene::after,.duo:has(.gagne)>.gare::after{content:"";position:absolute;inset:0;border:7px solid #2fa35a;border-radius:inherit;pointer-events:none;z-index:4}.gare{position:relative}
.mj:has(.gagne){box-shadow:inset 0 0 0 7px #2fa35a;background:#e4f6e8}.mj:has(.gagne) .q{color:#1d7f40}.mj .b.gagne>*{flex:none}.mj .b.gagne .dit-tout{font-size:16px}
.mj:has(.gagne) .tour{fill:#1d7f40}
.confettis{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:20}.confettis i{position:absolute;top:-14px;width:12px;height:7px;border-radius:1px;animation:tombe 1.7s cubic-bezier(.3,.1,.7,.9) both}@keyframes tombe{from{transform:translateY(0) rotate(var(--t))}75%{opacity:1}to{transform:translateY(92vh) rotate(calc(var(--t) + 540deg));opacity:0}}
#fond{position:relative}
.paires{list-style:none;margin:0;padding:0;display:grid;gap:8px;font-size:18px;font-weight:800}.paires small{display:block;font:600 14px/1.2 'Iris Nunito',sans-serif}
.dec .questions.gagne,.choix.gagne{flex-wrap:nowrap}.bilan.gagne{align-items:center;padding:22px!important}.bilan.gagne h2{font-size:27px!important;text-align:center}
.rate{color:#b04a12!important;font:600 21px/1.15 'Iris Fredoka',sans-serif;display:block}
.gagne .rangee{width:100%;max-width:440px}
@media(orientation:landscape) and (min-width:600px){.paires{grid-template-columns:1fr 1fr}}
@media(max-height:640px){.gagne{padding:8px 12px!important;gap:4px}.gagne .bravo{font-size:34px}.gagne .coche{width:42px;height:42px}.gagne h2{font-size:17px!important}.gagne .dit-tout{font-size:15.5px;line-height:1.25}.mj .b.gagne .dit-tout{font-size:15px}}
@media(max-height:480px){.gagne .bravo,.gagne.ample .bravo{font-size:28px}.gagne .coche,.gagne.ample .coche{width:36px;height:36px}}
`;
