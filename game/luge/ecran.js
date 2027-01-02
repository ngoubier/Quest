// L'ÉCRAN de la grande descente : celui du grand vol, en bleu nuit, avec le rang et la course en petit.
import { CSS, cover } from '../vol/ecran.js';

const MORE = `.vol{background:#12264f}#rang{font:600 24px 'Iris Fredoka',sans-serif;background:rgba(18,38,84,.82);border-radius:20px;padding:5px 15px;min-width:64px;text-align:center}#rang sup{font-size:.6em}
#jeu #sauter{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(26px,env(safe-area-inset-bottom));width:106px;height:106px;padding:0;border-radius:50%;background:#e8485c;touch-action:none;box-shadow:0 5px 0 rgba(8,18,46,.55),inset 0 3px 0 rgba(255,255,255,.35)}#sauter:active{transform:translateY(3px);filter:brightness(1.15)}
#trajet i{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:2px solid #fff;background:#5a78b4}#trajet i.toi{width:24px;height:24px;margin:-12px 0 0 -12px;background:#e8485c;z-index:2}
.flocon{width:30px;height:30px}.sol{display:block}#manette{width:124px;height:124px}
@media (max-width:420px){#haut{gap:7px}#trajet{margin:0 9px}#rang,#lumieres{font-size:21px;padding-left:9px;padding-right:11px}#rang{min-width:54px}}`;
const style = (CSS + MORE).replaceAll('43,23,87', '18,38,84').replaceAll('#2b1757', '#12264f').replaceAll('60,40,110', '30,62,120').replaceAll('20,8,50', '8,18,46').replaceAll('#lumieres', '#flocons').replaceAll('.etoile{', '.etoile_{').replaceAll('.pop .etoile', '.pop .flocon').replaceAll('#9a86dc', '#6f9ae0');

const FLAKE = `<svg class="flocon" viewBox="-16 -16 32 32" aria-hidden="true"><circle r="14.5" fill="#1f7fe0" stroke="#fff" stroke-width="2"/><g stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none">${[0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0-10V10M-3.4-8L0-5L3.4-8M-3.4 8L0 5L3.4 8"/>`).join('')}</g></svg>`;

/** @param {{best:number,stars:number,sex:string}} o */
export function openScreen({ best = 0, stars = 0 } = {}) {
  const record = best ? `<p class="record">Ton record : ${best} flocons, ${stars} étoile${stars > 1 ? 's' : ''} sur 3</p>` : '';
  return cover(`<style>${style}</style><div class="vol" data-etat="titre"><canvas aria-label="Course de luge au Mont Givré"></canvas><div id="toucher"></div>
<div id="jeu"><div id="haut"><div id="flocons">${FLAKE}<b>0</b></div><div id="trajet"><i></i><i></i><i></i><i class="toi"></i></div><div id="rang" role="status">4<sup>e</sup></div><button id="pause" aria-label="Pause"></button></div>
<div id="question"></div><div id="bulle"><img alt=""><p></p></div><div id="manette"><b></b></div><button id="sauter">Sauter</button></div>
<main class="couche" id="titre"><h1>La grande descente</h1><div class="bas">${record}<p>Pingo et ses cousins te défient : premier au village !</p><p class="aide tactile">Glisse ton doigt à gauche ou à droite pour tourner.</p><p class="aide clavier">Flèches gauche et droite pour tourner, Espace pour sauter.</p><button class="gros" id="partir" disabled>Partir</button><div id="avance"><i></i></div><button class="finir">Pas maintenant</button></div></main>
<div class="couche" id="arret"><h2>Pause</h2><button class="gros" id="reprendre">Continuer</button><button class="finir">Arrêter la course</button></div>
<div class="couche" id="fin"><div><h2></h2><div class="etoiles"></div><p class="bilan"></p><div class="choix"><button class="gros" id="encore">Recommencer</button><button class="finir">Revenir</button></div></div></div></div>`);
}
