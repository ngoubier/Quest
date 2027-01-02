// L'ÉCRAN du grand vol : ce qui se lit et se touche par-dessus la 3D. Dans un « shadow root », pour ne rien changer aux styles du jeu.
export const CSS = `*{box-sizing:border-box}.vol{position:fixed;inset:0;overflow:hidden;background:#2b1757;color:#fff;font:600 17px 'Iris Nunito',system-ui,sans-serif;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
canvas,#toucher{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}canvas{opacity:0;transition:opacity .8s}.pret canvas{opacity:1}
button{font:800 18px 'Iris Nunito',system-ui,sans-serif;color:#fff;min-height:48px;min-width:52px;padding:8px 18px;border-radius:16px;border:3px solid rgba(255,255,255,.85);background:rgba(43,23,87,.6);cursor:pointer;touch-action:manipulation}button[aria-pressed=true]{background:#ffe9a0;color:#2b1757;border-color:#ffe9a0}button:focus-visible{outline:3px solid #8ae8ff;outline-offset:3px}
.gros{background:#36a852;border-color:#fff;font:600 25px 'Iris Fredoka',sans-serif;padding:10px 44px;border-radius:22px;box-shadow:0 5px 0 rgba(20,8,50,.55),inset 0 3px 0 rgba(255,255,255,.3)}.gros:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(20,8,50,.55)}.gros:disabled{filter:grayscale(.7);opacity:.7}
.couche{position:fixed;inset:0;display:none;flex-direction:column;align-items:center;gap:12px;text-align:center;padding:max(18px,env(safe-area-inset-top)) 16px max(18px,env(safe-area-inset-bottom))}
h1,h2{margin:0;font:600 clamp(38px,11vmin,68px)/1.05 'Iris Fredoka',sans-serif;color:#ffe9a0;text-shadow:0 3px 0 #2b1757,0 0 22px rgba(43,23,87,.75);text-wrap:balance}p{margin:0;text-wrap:balance}.lisible{text-shadow:0 1px 3px #2b1757,0 0 12px #2b1757}
[data-etat=titre] #titre{display:flex;justify-content:space-between}#titre .bas{display:flex;flex-direction:column;align-items:center;gap:12px;background:rgba(43,23,87,.62);padding:16px 18px;border-radius:26px;max-width:480px}.choix{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}#avance{width:220px;height:10px;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden}#avance i{display:block;height:100%;width:0;background:#ffcf4a}.pret #avance{display:none}
#jeu{position:fixed;inset:0;pointer-events:none;display:none}[data-etat=vol] #jeu{display:block}#jeu button,#toucher{pointer-events:auto}[data-etat=titre] #toucher,[data-etat=fin] #toucher{display:none}
#haut{position:absolute;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));display:flex;gap:10px;align-items:center;justify-content:space-between}
#lumieres{display:flex;gap:7px;align-items:center;background:rgba(43,23,87,.82);border-radius:20px;padding:5px 15px 5px 9px;font:600 23px 'Iris Fredoka',sans-serif;font-variant-numeric:tabular-nums}.etoile{width:27px;height:27px;background:#ffcf4a;clip-path:polygon(50% 0,63% 34%,100% 36%,71% 59%,82% 95%,50% 74%,18% 95%,29% 59%,0 36%,37% 34%)}#lumieres.pop .etoile{animation:pop .3s}
#trajet{flex:1;max-width:360px;height:10px;border-radius:9px;background:rgba(43,23,87,.7);border:2px solid rgba(255,255,255,.75);position:relative;margin:0 14px}#trajet img{position:absolute;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:#4a90d8;object-fit:cover;border:2px solid #fff}#pause{width:48px;padding:0;border-radius:50%;background:#fff6e4;border:0;display:grid;place-items:center}#pause::before{content:"";width:16px;height:18px;border:solid #2b1757;border-width:0 6px}
#question{position:absolute;left:50%;top:calc(max(12px,env(safe-area-inset-top)) + 62px);transform:translate(-50%,-14px) scale(.8);opacity:0;background:#fff6e4;color:#2b1757;font:600 clamp(32px,8.5vmin,52px)/1.1 'Iris Fredoka',sans-serif;padding:8px 26px 11px;border-radius:24px;border:4px solid #ffcf4a;white-space:nowrap;transition:.25s;font-variant-numeric:tabular-nums}#question.on{opacity:1;transform:translate(-50%,0)}#question.oui{background:#d6f8cc;border-color:#36a852}#question.non{border-color:#9a86dc}
#bulle{position:absolute;left:50%;top:calc(max(12px,env(safe-area-inset-top)) + 64px);width:min(430px,calc(100% - 24px));transform:translate(-50%,-20px);opacity:0;display:flex;gap:10px;align-items:center;background:rgba(43,23,87,.86);border-radius:20px;padding:8px 16px 8px 8px;transition:.3s}#bulle.on{opacity:1;transform:translate(-50%,0)}#bulle img{width:56px;height:56px;border-radius:14px;object-fit:cover;background:#7ab0e0}#question.on~#bulle{opacity:0}
.bonus{position:absolute;left:0;right:0;top:34%;text-align:center;font:600 clamp(26px,7vmin,40px) 'Iris Fredoka',sans-serif;color:#ffe9a0;text-shadow:0 2px 0 #2b1757,0 0 14px #2b1757;animation:monte 1.5s forwards}.bonus.non{color:#dcd2ff}
#manette{position:absolute;left:max(14px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:132px;height:132px;border-radius:50%;background:rgba(60,40,110,.38);border:3px solid rgba(255,255,255,.75);display:none;place-items:center}#manette b{width:58px;height:58px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#fff,#d8ccf4);box-shadow:0 3px 8px rgba(20,8,50,.5)}#manette.on{background:rgba(60,40,110,.52)}
#jeu #souffle{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(26px,env(safe-area-inset-bottom));width:98px;height:98px;padding:0;border-radius:50%;background:#2f8fd8;font-size:17px;display:none;touch-action:none;box-shadow:0 5px 0 rgba(20,8,50,.55),inset 0 3px 0 rgba(255,255,255,.35)}#jeu #souffle.on{display:block;animation:pop .4s}#souffle:active{transform:translateY(3px);filter:brightness(1.25)}
@media (pointer:coarse){#manette{display:grid}.clavier{display:none}}@media (pointer:fine){.tactile{display:none}}
#arret{background:rgba(43,23,87,.72);justify-content:center}.pause #arret{display:flex}#fin{justify-content:flex-end;pointer-events:none}#fin.on{display:flex;animation:entre .5s}#fin>div{pointer-events:auto;background:rgba(43,23,87,.82);border-radius:28px;padding:18px 22px;display:flex;flex-direction:column;gap:12px;align-items:center;max-width:520px}#fin .bilan{white-space:pre-line}#fin h2{font-size:clamp(30px,8vmin,46px)}
.etoiles{display:flex;gap:10px}.etoiles i{width:54px;height:54px;background:rgba(255,255,255,.2);clip-path:polygon(50% 0,63% 34%,100% 36%,71% 59%,82% 95%,50% 74%,18% 95%,29% 59%,0 36%,37% 34%)}.etoiles i.oui{background:#ffcf4a;animation:pop .5s backwards}
@keyframes pop{0%{transform:scale(.6)}55%{transform:scale(1.3)}100%{transform:scale(1)}}@keyframes monte{0%{opacity:0;transform:translateY(16px) scale(.7)}18%{opacity:1;transform:none}70%{opacity:1}100%{opacity:0;transform:translateY(-30px)}}@keyframes entre{from{opacity:0;transform:translateY(20px)}}
@media (orientation:landscape){#titre{align-items:flex-start;justify-content:center!important;padding-left:max(5vw,env(safe-area-inset-left))}#titre h1{text-align:left}}.pause #bulle,.pause #question{visibility:hidden}
@media (max-height:520px){#titre{gap:4px}#titre .bas{gap:7px;padding:10px 16px;max-width:680px}#titre h1{font-size:34px}#titre .aide{display:none}#titre .bas .choix button{min-height:44px;padding:4px 14px}#fin>div{gap:7px;padding:10px 20px}.etoiles i{width:38px;height:38px}}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01s!important}.bonus{animation-duration:1.5s!important}}
`;

/** Pose un écran entier sur le jeu, dans un « shadow root ». Sert aussi à game/minuscule/ et game/dauphin/. */
export function cover(html) {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;inset:0;z-index:50';
  // un doigt posé ici ne doit pas arriver jusqu'au jeu
  for (const n of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'click', 'wheel']) host.addEventListener(n, (e) => e.stopPropagation(), { passive: true });
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = html;
  document.body.append(host);
  return { host, root };
}

/** @param {{best:number,stars:number}} o  record du joueur */
export function openScreen({ best = 0, stars = 0 } = {}) {
  const record = best ? `<p class="record">Ton record : ${best} lumières, ${stars} étoile${stars > 1 ? 's' : ''} sur 3</p>` : '';
  return cover(`<style>${CSS}</style><div class="vol" data-etat="titre"><canvas aria-label="Azurine en vol au-dessus de Sylvelune"></canvas><div id="toucher"></div>
<div id="jeu"><div id="haut"><div id="lumieres"><span class="etoile"></span><b>0</b></div><div id="trajet"><img alt=""></div><button id="pause" aria-label="Pause"></button></div>
<div id="question" role="status"></div><div id="bulle"><img alt=""><p></p></div><div id="manette"><b></b></div><button id="souffle">Souffler</button></div>
<main class="couche" id="titre"><h1>Le grand vol</h1><div class="bas">${record}<p class="aide tactile">Pose ton doigt sur l’écran et glisse : Azurine te suit.</p><p class="aide clavier">Flèches du clavier pour voler, Espace pour souffler dans l’orage.</p><button class="gros" id="partir" disabled>S’envoler</button><div id="avance"><i></i></div><button class="finir">Pas maintenant</button></div></main>
<div class="couche" id="arret"><h2>Pause</h2><button class="gros" id="reprendre">Continuer</button><button class="finir">Se poser</button></div>
<div class="couche" id="fin"><div><h2>Quel vol !</h2><div class="etoiles"></div><p class="bilan"></p><div class="choix"><button class="gros" id="encore">Revoler</button><button class="finir">Se poser</button></div></div></div></div>`);
}
