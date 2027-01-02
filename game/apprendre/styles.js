// Styles du mode Apprendre. Ils ne sortent pas de sa fenêtre (shadow DOM, voir apprendre.js).
export const STYLES = `:host{position:fixed;inset:0;z-index:15;display:block;--nuit:#10284f;--bleu:#2a5ba6;--encre:#22304f;--papier:#fffdf6;--bord:#dcd0b4;--or:#ffc53d;--titre:#1b4a96;color-scheme:light}
*{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}
:host([hidden]){display:none}
#fond{height:100%;padding:env(safe-area-inset-top,0) env(safe-area-inset-right,0) env(safe-area-inset-bottom,0) env(safe-area-inset-left,0);background:linear-gradient(var(--bleu),var(--nuit));color:var(--encre);font:600 17px/1.35 'Iris Nunito',system-ui,sans-serif;overflow:hidden;user-select:none;-webkit-user-select:none}
#app{height:100%;max-width:1200px;margin:auto;display:flex;flex-direction:column}
header{display:flex;align-items:center;gap:10px;padding:8px 14px;color:#fff;flex:none}
h1{font:600 clamp(21px,6vw,28px)/1.1 'Iris Fredoka',sans-serif;margin:0;flex:1}h2{font:600 22px/1.15 'Iris Fredoka',sans-serif;margin:0;color:var(--titre)}p{margin:0}
button,select{font:800 16px/1.2 'Iris Nunito',sans-serif;color:var(--encre);border:0;border-radius:14px;background:var(--papier);box-shadow:0 4px 0 var(--bord);min-height:44px;padding:6px 12px;cursor:pointer;touch-action:manipulation}
button:active{transform:translateY(3px);box-shadow:0 1px 0 var(--bord)}button:focus-visible,select:focus-visible,[tabindex]:focus-visible{outline:3px solid var(--or);outline-offset:2px}
[aria-pressed=true],.or{background:var(--or);box-shadow:0 4px 0 #c98f10}
#retour{width:44px;font-size:30px;line-height:1;padding:0 0 4px}
#joueur{display:flex;align-items:center;gap:6px;max-width:42vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#vue{flex:1;min-height:0;padding:4px 14px 14px;display:flex;flex-direction:column;gap:10px}
.defile{overflow-y:auto;min-height:0;flex:1;padding-bottom:8px}
.guide{display:flex;gap:10px;align-items:center;color:#fff;margin-bottom:12px}.guide img{width:58px;height:58px;border-radius:50%;object-fit:cover;object-position:50% 20%;background:#9db8e2;border:3px solid var(--or);flex:none}
.tuiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 12px}
.tuile{text-align:left;padding:0;overflow:hidden;display:flex;flex-direction:column}.tuile.grande{grid-column:1/-1}
.tuile .art{height:96px;display:flex;align-items:center;justify-content:center;font-size:44px;gap:8px;overflow:hidden;position:relative}.tuile.grande .art{height:118px}.art svg{width:100%;height:100%}
.tuile b{font:600 20px/1.1 'Iris Fredoka';color:var(--titre);padding:9px 12px 1px}.tuile small{font:600 14px/1.25 'Iris Nunito';padding:0 12px 9px}
.tuile small i{display:block;font-style:normal;color:#8a5a00;font-weight:800;margin-top:3px}
.barre{display:flex;gap:8px;overflow-x:auto;flex:none;padding-bottom:5px;scrollbar-width:none}.barre button{flex:none}.barre .reste{flex:1}
.duo{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px}
.scene{flex:1;min-height:0;border-radius:18px;overflow:hidden;background:#7ec4ec;position:relative}
.note{flex:none;height:194px;background:var(--papier);border-radius:18px;box-shadow:0 4px 0 var(--bord);padding:12px 14px;display:flex;flex-direction:column;gap:5px;overflow-y:auto}
.note .haut{display:flex;gap:10px;align-items:center}.note .im{font-size:40px;line-height:1;flex:none}.note .date{font-weight:800;color:#8a5a00;font-size:15px}.note .haut>div{flex:1}
.ecoute{flex:none;width:46px;padding:0;font-size:21px}
.defil-carte{position:absolute;inset:0;overflow:auto;display:flex}.defil-carte svg{display:block;flex:none;margin:auto}
.zoom{position:absolute;right:8px;top:8px;display:flex;gap:8px}.zoom button{width:46px;font-size:24px;padding:0}
svg text{font-family:'Iris Nunito',sans-serif;font-weight:800;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round;fill:#22304f;text-anchor:middle;dominant-baseline:central}svg text.e{stroke:none;font-weight:400}svg text.n{stroke:none}
.cible{cursor:pointer}.cible:focus{outline:none}.cible:focus-visible .halo{stroke:#16305f;stroke-width:3}
.monte{animation:monte 2.4s ease-in-out infinite alternate}@keyframes monte{to{transform:translateY(-10px)}}
/* fiche : le dessin garde ses proportions */.dessin{overflow:hidden}
.note .im svg,.carte span svg{display:block;margin:auto}.choix span svg{display:inline-block}
@media(max-width:400px){.barre button{font-size:14.5px;padding:6px 9px}}
/* frise */
.frise{position:absolute;inset:0;overflow-x:auto;overflow-y:hidden;display:flex}
.ere{flex:none;position:relative;height:100%;background:linear-gradient(#fff8e8a8,#fff8e8a8),var(--c)}.ere h3{position:sticky;left:10px;display:inline-block;margin:6px 0 0 10px;font:600 17px/1.1 'Iris Fredoka';color:#1d2540}.ere h3 small{display:block;font:600 13px 'Iris Nunito'}
/* la barre du temps : chaque période est une flèche qui pointe vers la suivante ; --b : sa hauteur */
.ligne{position:absolute;z-index:1;pointer-events:none;left:0;right:calc(3px - var(--b)*.45);top:calc(50% + 4px);height:var(--b);background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 40'%3E%3Cpath d='M22 9l11 11-11 11' fill='none' stroke='%23fff' stroke-opacity='.5' stroke-width='5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") 0 0/auto 100%,var(--c);clip-path:polygon(0 0,calc(100% - var(--b)*.45) 0,100% 50%,calc(100% - var(--b)*.45) 100%,0 100%,calc(var(--b)*.45) 50%)}
.ere:first-child .ligne{clip-path:polygon(0 0,calc(100% - var(--b)*.45) 0,100% 50%,calc(100% - var(--b)*.45) 100%,0 100%)}.ere:last-child .ligne{right:3px}
.ligne b{position:absolute;top:50%;transform:translate(-50%,-50%);background:#fffdf5;color:#1d2540;border-radius:99px;box-shadow:0 0 0 7px var(--c);padding:2px 8px;font:800 15px/1.25 'Iris Nunito';white-space:nowrap}.ligne .debut{left:calc(var(--b)*.45 + 5px);transform:translateY(-50%);background:#1d2540;color:#fff}.ligne .auj{left:auto;right:calc(var(--b)*.45 + 3px)}

.carte span{font-size:30px;line-height:1.1}.carte em{font-style:normal;font-size:13px;color:#8a5a00}
.carte.vu{box-shadow:0 4px 0 #c98f10,inset 0 0 0 2px var(--or)}.carte[aria-pressed=true]{background:var(--or)}
.carte b{font-weight:800}
.role{display:block;font-weight:800;font-size:15px;color:var(--bleu)}.vie{display:block;font-size:14px}.fait b{color:#8a5a00}
/* jeux */
.jeu{flex:1;min-height:0;overflow-y:auto;background:var(--papier);border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:12px}
.choix{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 10px}.choix button{min-height:64px;background:#e9f0fc;box-shadow:0 4px 0 #b9c9e6}

.bon{background:#bfe9c5!important;box-shadow:0 4px 0 #55a863!important}.non{background:#ffd0cb!important;box-shadow:0 4px 0 #d4675c!important;animation:non .3s}@keyframes non{30%{transform:translateX(-6px)}70%{transform:translateX(6px)}}
.choix button.pris{background:#1b4a96;color:#fff;box-shadow:0 4px 0 #0b1d3b}.mot{font-size:18px}.mot small{display:block;font:600 14px/1.2 'Iris Nunito'}
.arbre{position:relative;flex:1;min-height:250px;max-height:380px;border-radius:16px;overflow:hidden;background:linear-gradient(#bfe3f5,#eef8e6)}.arbre svg{position:absolute;inset:0;width:100%;height:100%}
.feuille{position:absolute;transform:translate(-50%,-50%);background:#fff;border:3px solid #5aa35a;border-radius:20px;padding:3px 10px;min-height:0;box-shadow:none;font-weight:800;font-size:16px;white-space:nowrap}.feuille.vide{border-style:dashed;border-color:#8fb98f;color:#6a8a6a;background:#fffc}.feuille.tronc{background:#7a4f2a;border-color:#5a3518;color:#fff;font:600 19px 'Iris Fredoka'}
.message{min-height:48px;font-size:17px}.rangee{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.rangee>.message{flex:1 1 200px}
/* tables */
.grille{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:2px;aspect-ratio:1;width:100%;max-width:min(100%,calc(100dvh - 190px));margin:auto}
.grille button{min-height:0;padding:0;border-radius:5px;box-shadow:none;font-size:clamp(12px,3.4vw,17px);background:#eef3fb}.grille button:active{transform:none}.grille .tete{background:#c9d9f5;font-family:'Iris Fredoka';color:var(--titre)}.grille .voie{background:#ffeebf}.grille .ici{background:var(--or);outline:2px solid #a06f00}.grille .trouve{background:#bfe9c5}.grille .rate{background:#ffd0cb}
.points{display:flex;justify-content:center}.points svg{max-width:100%;height:auto}
.scene.plein{background:var(--papier);overflow-y:auto;padding:10px;display:flex}
/* fiches */
.liste{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 12px}
.dessin{position:absolute;inset:0;width:100%;height:100%}
.pastille circle{fill:#1b4a96;stroke:#fff;stroke-width:3}.pastille text{stroke:none;fill:#fff;font-size:15px}.pastille.vu circle{fill:#ffc53d}.pastille.vu text{fill:#22304f}.pastille.la circle{stroke:#22304f}

@media(orientation:portrait){.dessinee .scene{flex:0 1 auto;aspect-ratio:400/260}.dessinee .note{flex:1;height:auto;min-height:190px}}
@media(max-height:640px) and (orientation:portrait){.note{height:172px}.arbre{min-height:190px!important}.choix button{min-height:50px}.jeu{padding:10px;gap:9px}.choix{gap:9px}.grille{max-width:calc(100dvh - 348px)!important}}
@media(min-width:700px){.tuiles,.liste{grid-template-columns:repeat(3,minmax(0,1fr))}.tuile.grande{grid-column:span 2}}
@media(orientation:landscape) and (min-width:600px){.duo{flex-direction:row}.note{width:min(300px,38%);height:auto}.choix.large{grid-template-columns:repeat(4,minmax(0,1fr))}.cote{display:grid;grid-template-columns:1.2fr 1fr;align-items:start}.cote .arbre{height:100%}.cote .choix button{min-height:46px}}
@media(max-height:480px){header{padding:4px 14px}h1{font-size:22px}#vue{gap:6px;padding-bottom:8px}.jeu{padding:9px 12px;gap:8px}.message{min-height:24px}.barre button{min-height:38px}.note .im{font-size:30px}.grille{aspect-ratio:1.75;max-width:calc((100dvh - 136px)*1.75);font-size:13px}.grille button{font-size:13px}.scene.plein{padding:6px}.arbre{min-height:165px;height:175px!important}.arbre .feuille[style*="46px"]{font-size:30px!important}.feuille{font-size:14px;padding:1px 8px;border-width:2px}.choix button{min-height:46px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;scroll-behavior:auto!important}}
@media(orientation:portrait) and (min-height:641px){.frise-note{height:226px}}
@media(max-height:640px){.frise-note{font-size:15.5px;line-height:1.28}.frise-note h2{font-size:20px}.frise-note .im{font-size:32px}}
@media(max-height:640px) and (orientation:portrait){.frise-note{height:206px}}

/* frise : deux cartes par colonne, jamais coupées, et un trait qui montre l'ordre */
.epoques button{--f:linear-gradient(#fff9,#fff9),var(--c);background:var(--f);font-size:15px;min-height:40px}.epoques button[aria-current=true]{background:var(--or);outline:3px solid #fff;outline-offset:-3px}
.frise{--b:40px;container-type:inline-size;scroll-snap-type:x proximity}.cols{display:flex;height:100%;position:absolute;inset:0}.ere{display:block}.ere::before{content:"";display:block}
.ere{width:calc(var(--n,1)*var(--w))}.col{flex:none;width:var(--w);height:100%;position:relative;scroll-snap-align:start}.frise>*{--w:50cqw}
.ere h3{z-index:1;pointer-events:none}.ere h3 small{font-size:14px}
.carte{position:absolute;left:5px;right:5px;height:calc(50% - 57px);max-height:150px;padding:4px 7px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:16px;line-height:1.1;text-align:center}
.carte span{font-size:32px}.carte em{font-size:15px;color:#6b4300;font-weight:800}.carte[aria-pressed=true] em{color:#22304f}
.carte.h{bottom:calc(50% + 4px)}.carte.b{top:calc(50% + 12px + var(--b))}.carte::after{content:"";position:absolute;width:4px;height:14px;background:var(--c)}.carte.h::after{left:28%;top:100%}.carte.b::after{left:72%;bottom:100%}
.note .role{display:block;font-weight:800;color:#1b4a96;line-height:1.2}.note .vie{line-height:1.2}.note .rangee{margin-top:auto;gap:9px;padding:2px 0 4px;justify-content:flex-start}.note .rangee button{min-height:42px;flex:none}
@container (min-width:430px){.ere{--w:33.34cqw}}@container (min-width:640px){.ere{--w:25cqw}}@container (min-width:860px){.ere{--w:20cqw}}
@media(orientation:portrait) and (min-height:641px){.frise-note{height:252px}}
@media(max-height:640px) and (orientation:portrait){.epoques{display:none}.ere h3 small{display:none}.frise-note{height:214px}.frise-note .vie{display:none!important}.frise{--b:26px}.ligne b{font-size:14px;line-height:1.15;padding:1px 7px}.ligne{top:50%}.carte{height:calc(50% - 35px)}.carte.h{bottom:calc(50% + 4px)}.carte.b{top:calc(50% + 4px + var(--b))}.ere h3{font-size:15px}.zoom button{min-height:40px}.carte{font-size:14.5px}.carte em{font-size:14px}.carte span{font-size:24px}}
@media(max-height:480px) and (orientation:landscape){.frise{--b:32px}.carte{height:calc(50% - 50px)}.carte.b{top:calc(50% + 10px + var(--b))}.epoques{display:none}.ere h3 small{display:none}.ere,.frise>*{--w:50cqw!important}.carte{display:grid;grid-template-columns:34px minmax(0,1fr);align-content:center;column-gap:6px;text-align:left;font-size:15px}.carte span{grid-row:1/3;align-self:center;font-size:26px}.frise-note{font-size:15px;line-height:1.25;padding:9px 12px;gap:4px}}
/* cartes */
.vues{position:absolute;left:8px;top:8px;display:flex;gap:5px}.vues button{font-size:14px;padding:5px 8px;min-height:42px}.drapeau{display:block;border:1px solid #22304f;border-radius:4px;height:auto}
.note .drapeau{max-width:none}
/* fiche détaillée */
#vue{position:relative}.grande-fiche{position:absolute;inset:0 14px 14px;z-index:5;background:var(--papier);border-radius:18px;box-shadow:0 4px 0 var(--bord);overflow-y:auto;display:flex;flex-direction:column}
.gauche{flex:none;background:#10284f;color:#fff}.photos{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.photos figure{flex:0 0 100%;margin:0;scroll-snap-align:start}.photos img{display:block;width:100%;height:clamp(210px,38vh,420px);object-fit:cover}.photos figcaption{padding:7px 14px 4px;line-height:1.25}.photos small{display:block;font-size:13px;opacity:.9}.photos a{color:#ffe08a}
.suite{display:flex;justify-content:center;gap:2px;padding-bottom:4px}.suite button{background:none;box-shadow:none;min-height:30px;width:34px;padding:0}.suite button::before{content:"";display:block;width:12px;height:12px;border-radius:50%;margin:auto;background:#fff7}.suite button[aria-current=true]::before{background:var(--or)}
.embleme{display:flex;align-items:center;justify-content:center;font-size:110px;line-height:1;min-height:190px;background:linear-gradient(#dbe8fb,#f6efdc)}
.droite{padding:12px 16px 16px;display:flex;flex-direction:column;gap:10px}.droite .haut{display:flex;gap:10px;align-items:center}.droite .haut>div{flex:1}.droite h2{font-size:25px}.droite .role{font-weight:800;color:#1b4a96}.fait b{color:#6b4300}
dl{margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}dl div{background:#eef3fb;border-radius:12px;padding:7px 10px}dt{font-weight:800;font-size:14px;color:#1b4a96}dd{margin:0;line-height:1.22}
.sais{background:#fff0c4;border-radius:14px;padding:9px 12px}.sais b{color:#6b4300}.liens .rangee{justify-content:flex-start;gap:9px;margin-top:5px}.liens a{font-weight:800;color:#1b4a96;background:#eef3fb;border-radius:12px;padding:10px 12px;text-underline-offset:3px}
.droite>.rangee:last-child{justify-content:flex-start}
@media(orientation:landscape) and (min-width:600px){.grande-fiche{flex-direction:row;overflow:hidden}.gauche{width:44%;overflow-y:auto}.droite{flex:1;overflow-y:auto}.photos img{height:min(58vh,520px)}.embleme{height:100%}}
/* côté parents */
.niveaux{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}.niveaux article{background:var(--papier);border-radius:16px;box-shadow:0 4px 0 var(--bord);padding:10px 12px;display:flex;gap:12px;align-items:center}.niveaux article>span{font-size:32px}.niveaux article>div:nth-child(2){flex:1}.niveaux h2{font-size:19px}.marches{display:flex;gap:4px;margin:4px 0}.marches i{height:10px;flex:1;border-radius:5px;background:#d9e3f4}.marches i.plein{background:#2f66c2}.regle{display:flex;flex-direction:column;gap:8px}.regle button{width:44px;font-size:22px;padding:0;min-height:40px}.regle button:disabled{opacity:.35}.aide{color:#fff;margin-top:14px}
.vues{top:auto;bottom:8px}
#vue>[inert]{visibility:hidden}
@media(max-height:640px) and (orientation:portrait){.zf{top:3px;right:4px;gap:5px}.zf button{min-height:30px!important;height:30px;font-size:14px!important;padding:0 8px!important;width:auto;box-shadow:0 2px 0 var(--bord)}.carte{display:grid;grid-template-columns:28px minmax(0,1fr);align-content:center;column-gap:4px;text-align:left;font-size:14px;line-height:1.06;padding:2px 5px}.carte span{grid-row:1/3;align-self:center;font-size:23px}}
@media(max-height:480px) and (orientation:landscape){.zf{top:4px}.zf button{min-height:36px!important;height:36px}}
/* les boutons d'une note restent toujours visibles */
.note .rangee{position:sticky;bottom:-12px;background:var(--papier);padding:5px 0 8px;margin-bottom:-8px}.ere h3{font-size:16px;left:7px;margin-left:7px}
.vues{top:58px;bottom:auto;flex-direction:column;gap:3px}.vues button{min-height:35px;padding:2px 8px;box-shadow:0 2px 0 var(--bord)}.vues [aria-pressed=true]{box-shadow:0 2px 0 #c98f10}
@media(orientation:portrait) and (min-height:641px){.note{height:208px}.frise-note{height:262px}.dessinee .note{height:auto}}
@media(max-height:640px) and (orientation:portrait){.note{font-size:15.5px;line-height:1.28;height:192px;padding:9px 13px}.frise-note{height:222px}.note .rangee button{min-height:38px;padding:4px 11px}.note h2{font-size:20px}.note .ecoute{width:42px;min-height:40px}.note .im{font-size:32px}}
@media(max-height:480px) and (orientation:landscape){.note{font-size:15px;line-height:1.25}.note .rangee button{min-height:38px}.vues{top:48px}}
@media(orientation:portrait) and (min-height:641px){.vues{top:auto;bottom:8px;flex-direction:row;gap:5px}.vues button{min-height:38px}}

/* un portrait se voit en entier, de la tête aux pieds */
.photos img.haute{object-fit:contain;background:#0b1d3b}

/* écrans de choix */
.groupe{color:#fff;font-size:19px;margin:11px 2px 6px}.groupe:first-child{margin-top:0}.choisir{gap:12px}.choisir .tuile .art{height:112px;font-size:44px}.choisir .tuile b{font-size:19px;padding:8px 11px}.choisir .tuile small{padding:0 11px 9px;margin-top:-6px}
.choisir.c-cartes{gap:10px}.c-cartes .tuile .art{height:60px;font-size:33px}.c-cartes .tuile b{font-size:18px;padding:6px 11px}.c-cartes .tuile small{font-size:13.5px;padding-bottom:7px}
.choisir .drapeau{margin:0 3px}
@media(max-height:640px){.choisir .tuile .art{height:76px;font-size:36px}.c-cartes .tuile .art{height:56px;font-size:31px}}
@media(min-width:700px){.choisir{grid-template-columns:repeat(4,minmax(0,1fr))}.choisir .grande{grid-column:span 2}}
@media(min-width:700px) and (min-height:641px){.c-cartes .tuile .art{height:112px;font-size:44px}}
/* frise */
.ere h3 small{display:none}
@media(orientation:portrait) and (min-height:641px){.frise-note{height:262px}}
/* départements */
.plaque{display:inline-block;font:800 24px/1 'Iris Nunito';background:#1b4a96;color:#fff;border-radius:8px;padding:8px 9px;min-width:46px;text-align:center}
@media(max-height:640px) and (orientation:portrait){.departements .zoom{right:auto;left:8px;gap:6px}.departements .vues{top:60px}}
@media(orientation:portrait) and (min-height:641px){.departements+.note{height:222px}}
/* frise : la note est plus courte, et les cartes basses mettent le dessin à côté du nom */
.frise{container-type:size}
@media(orientation:portrait) and (min-height:641px){.frise-note{height:246px}}
.carte span svg{width:1.2em;height:1.2em}
@container (max-height:334px){.carte{display:grid;grid-template-columns:32px minmax(0,1fr);align-content:center;column-gap:6px;text-align:left;font-size:15px}.carte span{grid-row:1/3;align-self:center;font-size:27px}}
/* maths : fractions, heure, marché (maths.js). Le dessin ne change jamais de taille */
.mj svg text,.md svg text{stroke:none;user-select:none;-webkit-user-select:none}.mj .ch,.md .ch{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
.md{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:100%}.tuile .art .md svg{height:86%;width:auto;max-width:94%}.tuile .art .md .plein{width:100%;height:100%;max-width:none}.md .prix{background:#22304f;color:#fff;font:600 20px/1 'Iris Fredoka';border-radius:9px;padding:8px 10px;white-space:nowrap}
/* un jeu : la question, le dessin, puis les réponses ; le dessin ne change jamais de taille */
.mj{flex:1;min-height:0;background:var(--papier);border-radius:18px;padding:12px;display:grid;grid-template:"q" auto "d" minmax(0,1fr) "b" auto/minmax(0,1fr);gap:10px;overflow-y:auto}
.mj .q{text-wrap:balance;grid-area:q;text-align:center;font-size:21px}.mj .q .fr{font-size:25px;margin:0 3px}.mj .d{grid-area:d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:150px}.mj .b{grid-area:b;display:flex;flex-direction:column;gap:10px}
.mj .d>svg{flex:1;min-height:0;width:100%;height:100%}
.mj .rang{display:flex;gap:9px;justify-content:center;flex-wrap:wrap;align-items:center}
.mj .coupes button{width:52px;padding:0}.mj .en{flex:0 0 100%;text-align:center}.mj .coupes [aria-pressed=true]{background:var(--or);box-shadow:0 4px 0 #c98f10}
.mj .choix{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px 10px}.mj .choix button,.mj .bleu{background:#e9f0fc;box-shadow:0 4px 0 #b9c9e6}.mj .choix button{min-height:52px;font-size:19px}
.mj .b:has(>.fin:only-child){min-height:118px}.mj .fin{display:flex;gap:10px;align-items:center;min-height:89px}.mj .fin p{flex:1;font-size:16px;line-height:1.3}.mj .fin p b{color:var(--titre)}.mj .fin button{flex:none}
.mj .bon{background:#bfe9c5!important;box-shadow:0 4px 0 #55a863!important}.mj .non{background:#ffd0cb!important;box-shadow:0 4px 0 #d4675c!important}
.mj .fr{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;font:600 26px/1 'Iris Fredoka',sans-serif;color:var(--titre)}.mj .fr i{font-style:normal;padding:3px 6px}.mj .fr i+i{border-top:3px solid currentColor}
.mj .grande .fr{font-size:42px}.mj .grande{display:flex;gap:14px;align-items:center;justify-content:center;min-height:98px;text-align:left}.mj .grande p{flex:0 1 230px}.mj .grande p b{display:block;font:600 21px/1.15 'Iris Fredoka';color:var(--titre)}

/* pizza */
.mj .part{cursor:pointer;transition:transform .18s}.mj .part:focus{outline:none}.mj .part:focus-visible path:first-child{stroke:#16305f;stroke-width:5}
/* chocolat */
.mj .tab{width:100%;display:grid;grid-template-columns:56px minmax(0,1fr);gap:10px;align-items:center;background:#e9f0fc;box-shadow:0 4px 0 #b9c9e6;padding:8px 10px;max-width:560px}.mj .tab svg{width:100%;height:auto;display:block}
/* horloge */
.mj .cadran{touch-action:none}
.mj .ciel{width:100%;border-radius:14px;overflow:hidden;position:relative;flex:0 0 31%;min-height:96px}.mj .ciel>svg{position:absolute;inset:0;width:100%;height:100%}
.mj .moment{position:absolute;left:8px;bottom:8px;background:#fffdf6;border-radius:12px;padding:5px 11px;font-size:16px;display:flex;gap:8px;align-items:center}.mj .moment span{font-size:28px;line-height:1}
.mj .dit{display:flex;align-items:center;justify-content:center;gap:16px;text-align:center;min-height:56px}.mj .ecoute.heure{min-height:46px}.mj .qv{display:flex;align-items:center;justify-content:center;gap:10px}.mj .qv .ecoute{flex:none}.mj .d{position:relative}.mj .d>.ecoute{position:absolute;right:0;bottom:0;width:56px;min-height:52px;font-size:25px}.mj figcaption .ecoute{width:auto;padding:4px 9px;white-space:nowrap;color:var(--titre)}.mj figcaption .ecoute b{font:600 19px/1.2 'Iris Fredoka'}.mj figcaption .ecoute span{font-size:17px}.mj .dit b{display:block;font:600 27px/1.1 'Iris Fredoka';color:var(--titre)}
.mj .regle{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.mj .regle button{width:auto;min-height:44px;padding:4px 2px;font-size:16px;white-space:nowrap}.mj .regle .h{color:#1b4a96}.mj .regle .m{color:#8a4b00}
.mj .deux{display:flex;gap:12px;flex:1;min-height:0;width:100%}.mj .deux figure{flex:1;margin:0;display:flex;flex-direction:column;align-items:center;min-height:0}.mj .deux svg{flex:1;min-height:0;width:100%}.mj .deux figcaption{font:600 20px/1.2 'Iris Fredoka';color:var(--titre)}.mj .deux small{font:600 15px 'Iris Nunito';color:var(--encre)}
/* marché */
.mj .sous{background:none!important;box-shadow:none!important;padding:0;min-height:0;border-radius:8px;flex:none;line-height:0}.mj .sous svg{display:block;width:100%;height:auto}
.mj .tiroir{display:flex;flex-wrap:wrap;gap:7px 9px;justify-content:center;align-items:center;background:#e9dcc3;border-radius:14px;padding:9px 8px}.mj .tiroir .sous{min-width:44px;min-height:44px;display:grid;place-items:center}
.mj .compt{width:100%;flex:1;min-height:0;border-radius:14px;background:#b98752;box-shadow:inset 0 0 0 5px #a06f3d;padding:12px;display:flex;flex-wrap:wrap;gap:6px 8px;align-content:center;justify-content:center;align-items:center;overflow-y:auto}.mj .compt em{font-style:normal;color:#fff;font-weight:800;text-align:center}
.mj .compt.ok{box-shadow:inset 0 0 0 6px #55a863}.mj .compt.ko{box-shadow:inset 0 0 0 6px #d4675c}
.mj .etal{display:flex;gap:12px;align-items:center;justify-content:center;width:100%;flex:none}.mj .etal>span{font-size:46px;line-height:1}.mj .prix{background:#22304f;color:#fff;font:600 22px/1 'Iris Fredoka';border-radius:9px;padding:8px 12px;white-space:nowrap;flex:none}.mj .etal .sous{pointer-events:none}.mj .etal small{font-size:15px}
.mj .total{text-align:center;font-weight:800}
.mj .planche{flex:1;min-height:0;overflow-y:auto;width:100%;display:flex;flex-direction:column;gap:12px;justify-content:center}.mj .planche .rang{gap:11px 13px}.mj .planche .sous[aria-pressed=true] svg{filter:drop-shadow(0 0 0 #16305f);outline:4px solid var(--or);outline-offset:3px;border-radius:50%}.mj .planche .sous.billet[aria-pressed=true] svg{border-radius:4px}
.mj .fichep{min-height:176px;display:flex;flex-direction:column;gap:5px;border-top:3px solid #eee3c8;padding-top:10px}.mj .fichep .haut{display:flex;align-items:center;gap:10px}.mj .fichep h2{flex:1;font-size:24px}.mj .ecoute{width:46px;padding:0;font-size:21px;background:#e9f0fc;box-shadow:0 4px 0 #b9c9e6;flex:none}

@media(max-height:620px) and (orientation:portrait){.mj{padding:9px 10px;gap:7px}.mj .b{gap:8px}.mj .fin{min-height:82px}.mj .fin p{font-size:15px;line-height:1.22}.mj .choix button{min-height:46px}.mj .q{font-size:19px}.mj .etal>span{font-size:34px}.mj .prix{font-size:19px;padding:6px 10px}.mj .fichep{min-height:150px;font-size:16px}.mj .grande{min-height:84px}.mj .grande .fr{font-size:34px}.mj .ciel{flex-basis:25%;min-height:80px}.mj .d{min-height:130px}}
@media(orientation:landscape) and (min-width:600px){.mj{grid-template:"d q" auto "d b" minmax(0,1fr)/minmax(0,1.1fr) minmax(0,1fr);gap:10px 16px}.mj .b{justify-content:center}.mj.jour{grid-template:"d q" auto "d c" minmax(0,1fr) "d b" auto/minmax(0,1.1fr) minmax(0,1fr)}.mj.jour .d{display:contents}.mj.jour .ciel{grid-area:c;min-height:0;max-height:300px;align-self:center;height:100%}.mj.jour .d>svg{grid-area:d}}
@media(max-height:480px){.mj{padding:9px 12px}.mj .d{min-height:0}.mj .b{gap:8px}.mj .fin{min-height:62px}.mj .fin p{font-size:15px;line-height:1.22}.mj .choix button{min-height:44px}.mj .choix{gap:9px}.mj .grande{min-height:84px}.mj .fichep{min-height:0;font-size:16px}.mj .etal>span{font-size:32px}.mj .tiroir{padding:6px;gap:4px 7px}.mj .q{font-size:19px}}
/* cartes à plusieurs vues : les boutons sont au-dessus de la carte, ils ne cachent plus rien */
@media(orientation:portrait){.scene.europe,.scene.departements{background:none}.europe .defil-carte,.departements .defil-carte{top:50px;background:#7ec4ec;border-radius:18px}.scene .vues{top:0;bottom:auto;left:0;right:98px;flex-direction:row;gap:4px}.vues button{flex:1 1 auto;min-height:42px;font-size:13.5px;padding:2px 4px}.europe .zoom,.departements .zoom{left:auto!important;right:0;top:0;gap:6px}.europe .zoom button,.departements .zoom button{width:44px;min-height:42px}}
/* tuiles à trois dessins : aucun n'est coupé */
@media(max-width:480px){.tuile .art:has(>span:nth-child(3)){font-size:37px;gap:5px}.choisir.c-cartes .tuile .art:has(>span:nth-child(3)){font-size:31px}}
.mot span svg{width:1.3em;height:1.3em;vertical-align:middle}
/* album des drapeaux */
.coins{overflow-x:auto;flex-wrap:nowrap}.coins button{flex:none}.coins [aria-pressed=true]{background:var(--or)}
.album{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;padding:2px 2px 8px}
.album button{display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 4px 7px;min-width:0}.album span{height:66px;display:flex;align-items:center;justify-content:center}.album b{font-size:14px;line-height:1.1;font-weight:800;overflow-wrap:anywhere}
.drapeau.nu{border:0;border-radius:0}
.grand-drapeau{display:flex;justify-content:center;align-items:center;min-height:190px}.devine .choix button{font-size:16px}
@media(max-height:480px){.grand-drapeau{min-height:110px}.grand-drapeau .drapeau{width:auto;height:110px}}
`;
