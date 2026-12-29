// INTERFACE DU ROYAUME D'IRIS — couleurs, fenêtres et polices.
import { roundRect } from '../../engine/index.js';

/** Police du texte (ronde et très lisible) et police des titres. Fichiers : game/fonts/ (licence OFL). */
export const FONT = "'Iris Nunito', 'Nunito', 'Trebuchet MS', system-ui, sans-serif";
export const TITLE_FONT = "'Iris Fredoka', 'Fredoka', 'Trebuchet MS', system-ui, sans-serif";

/** Déclare les polices du jeu (à appeler une fois, dans le navigateur) et commence à les charger. */
export function loadFonts(base = './fonts/') {
  if (typeof document === 'undefined') return Promise.resolve();
  const style = document.createElement('style');
  style.textContent = `
    @font-face{font-family:'Iris Nunito';src:url('${base}nunito-600.woff2') format('woff2');font-weight:400;font-display:swap}
    @font-face{font-family:'Iris Nunito';src:url('${base}nunito-800.woff2') format('woff2');font-weight:700;font-display:swap}
    @font-face{font-family:'Iris Fredoka';src:url('${base}fredoka-600.woff2') format('woff2');font-weight:400 700;font-display:swap}
  `;
  document.head.appendChild(style);
  return Promise.all(['8px', 'bold 8px'].map((w) => document.fonts.load(`${w} 'Iris Nunito'`)).concat(document.fonts.load("20px 'Iris Fredoka'"))).catch(() => {});
}

/** Couleurs de l'interface : fenêtres crème, encre violette, touches de doré. */
export const UI_COLORS = {
  box: '#fff7e4',
  border: '#dcc08a',
  text: '#35206b',
  accent: '#6432c4',
  dim: '#76658f',
  good: '#1c8a43',
  bad: '#c92a47',
  onDark: { text: '#ffffff', accent: '#ffd35a', dim: '#d6caf2' },
};

/** Fenêtre crème aux coins ronds, avec une tranche dorée en bas. Dessinée à la taille demandée : toujours nette. */
export const creamPanel = {
  paint(r, x, y, w, h) {
    const rad = Math.min(8, h * 0.3);
    roundRect(r, x + 0.5, y + 1.5, w - 1, h, rad, 'rgba(30,12,70,.35)');
    roundRect(r, x, y, w, h, rad, '#d9b777');
    roundRect(r, x, y, w, h - 2, rad, '#fffdf6');
    roundRect(r, x + 1, y + 1, w - 2, h - 4, rad - 1, '#fff7e4');
  },
};
