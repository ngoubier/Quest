// Styles de « Découvrir » et du passeport. Tout est rangé sous .dec : les autres pages du mode Apprendre ne changent pas.
export const STYLES_DECOUVRIR = `.dec .fixe{display:none;position:absolute;left:50%;top:calc(50% - 25px);transform:translate(-50%,-50%);width:min(62%,260px)}
.dec .sans .fixe{display:block}.dec .sans canvas{display:none}
.dec .nuit{background:radial-gradient(120% 90% at 50% 20%,#27498a,#0c1c3c)}
.dec .scene canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
.dec .couches{justify-content:center}
.dec .couches button{flex:1 1 auto;padding:6px 8px;font-size:15px}
.dec .outils{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:8px}
.dec .outils button{width:46px;padding:0;font-size:22px}
.dec .legende{position:absolute;left:8px;top:8px;margin:0;display:grid;gap:3px;padding:6px 10px;border-radius:12px;background:rgba(12,28,60,.72);color:#fff;font-size:14px;pointer-events:none}
.dec .legende span{display:flex;align-items:center;gap:7px}
.dec .legende i{width:12px;height:12px;border-radius:50%;background:#9fe0ff;border:2px solid #fff;box-sizing:border-box}
.dec .legende .gris{background:#b9b3c9;border-color:#4b4560}
.dec .note .haut h2{font-size:22px}
.dec .note .rangee{justify-content:flex-start}
.dec .consigne{font:600 21px/1.2 'Iris Fredoka';color:var(--titre)}
.dec .tuile .art img{height:82px;width:auto}
.dec .tuile .art.large img{height:100%;width:100%;object-fit:cover}
.dec .tuile .art svg{display:block}
.dec .choisir .tuile .art{height:118px}
.dec .choisir .tuile.grande .art{height:150px}
@media(max-height:640px) and (orientation:portrait){
.dec .choisir .tuile .art{height:88px}
.dec .choisir .tuile.grande .art{height:110px}
.dec .tuile .art img{height:66px}
}
.dec .etoiles{position:absolute;inset:0;background-repeat:repeat;transition:background-position .7s ease-out}
.dec .espace canvas{transition:transform .28s ease-in,opacity .28s}
.dec .espace.part-g canvas{transform:translateX(-110%);opacity:.3}
.dec .espace.part-d canvas{transform:translateX(110%);opacity:.3}
.dec .espace.saute canvas{transition:none}
.dec .fleche{position:absolute;top:calc(50% - 50px);width:46px;min-height:58px;font-size:30px;padding:0 0 4px}
.dec .fleche.g{left:6px}
.dec .fleche.d{right:6px}
.dec .fleche:disabled{opacity:0;pointer-events:none}
.dec .route{position:absolute;left:6px;right:6px;bottom:4px;display:flex;justify-content:space-between;align-items:center}
.dec .route::before{content:"";position:absolute;left:16px;right:16px;top:50%;border-top:2px dashed #ffffff55}
.dec .route button{position:relative;background:none;box-shadow:none;padding:0;flex:1 1 0;max-width:60px;min-height:46px;display:flex;align-items:center;justify-content:center}
.dec .route img{width:24px;height:24px;object-fit:contain;transition:transform .25s}
.dec .route [aria-current=true] img{transform:scale(1.5);filter:drop-shadow(0 0 5px #ffd65a)}
.dec .fusee{position:absolute;font-size:38px;top:30%;left:-60px;pointer-events:none}
.dec .fusee.va{animation:fusee .75s linear}
.dec .fusee.vient{animation:fusee .75s linear reverse}
.dec .fusee span{display:block;transform:rotate(45deg)}
.dec .fusee.vient span{transform:rotate(-135deg)}
.dec .espace-note dl{gap:7px}
.dec .espace-note dd{font-size:17px;font-weight:800}
.dec .espace-note dt{font-size:13.500px}
.dec .age{background:#fff0c4;border-radius:12px;padding:6px 11px}
.dec .age b{font-size:18px}
@media(orientation:portrait) and (min-height:641px){
.dec .espace-note{height:292px}
}
@media(max-height:640px) and (orientation:portrait){
.dec .espace-note{height:248px}
.dec .espace-note dl div{padding:4px 9px}
}
.dec .tailles{position:absolute;inset:0;overflow-x:auto;display:flex;align-items:center;gap:20px;padding:0 26px 0 0}
.dec .tailles button{flex:none;background:none;box-shadow:none;color:#fff;padding:0 4px;min-width:52px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;height:100%;justify-content:center;border-radius:0}
.dec .tailles .rond{position:relative;display:flex;align-items:center;justify-content:center}
.dec .tailles .rond img{display:block;flex:none;max-width:none}
.dec .tailles .terres{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);display:flex;justify-content:center;pointer-events:none}
.dec .tailles .terres img{flex:none;filter:drop-shadow(0 0 2px #000);animation:pose .25s backwards}
.dec .tailles .bord{width:96px;height:100%;position:relative;overflow:hidden;justify-content:flex-end;padding:0 0 12px}
.dec .tailles .bord i{position:absolute;right:0;top:50%;border-radius:50%;transform:translateY(-50%);background:radial-gradient(circle closest-side,#ffb52e 82%,#ff8a1e 97%,#ffdf7a 99%);box-shadow:0 0 40px #ff9a2e}
.dec .tailles .bord b{position:relative;text-shadow:0 1px 6px #7a3000,0 0 3px #7a3000}
.dec .tailles [aria-pressed=true] b{background:var(--or);color:var(--encre);border-radius:9px;padding:2px 8px}
.dec .piste{display:flex;gap:4px;align-items:center;background:radial-gradient(120% 120% at 0 50%,#4a5fa0,#0c1c3c 60%);border-radius:16px;padding:10px 6px;flex:none}
.dec .piste div{flex:1;aspect-ratio:1;border-radius:50%;border:2px dashed #ffffff66;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:14px}
.dec .piste div.plein{border-color:transparent}
.dec .piste img{width:96%;height:96%;object-fit:contain}
.dec .piste .sol{flex:0 0 26px;border:0;aspect-ratio:auto}
.dec .piste .sol img{width:60px;height:60px;max-width:none;margin-left:-32px}
.dec .lot{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.dec .lot button{background:#14284f;color:#fff;box-shadow:0 4px 0 #071330;display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 2px;font-size:15px}
.dec .lot img{width:54px;height:54px;object-fit:contain}
.dec .lot button:disabled{visibility:hidden}
.dec .lot .bon,.dec .lot .non{color:var(--encre)}
.dec .cle{display:flex;flex-direction:column;gap:9px}
.dec .noeud{background:#1b4a96;color:#fff;border-radius:14px;padding:9px 13px;font:600 18px/1.2 'Iris Fredoka';display:flex;gap:10px;align-items:center}
.dec .feuilles{display:flex;flex-direction:column;gap:9px;margin:0 0 8px 15px;padding-left:16px;border-left:4px solid #9db8e2;position:relative}
.dec .feuilles button{position:relative;display:flex;align-items:center;gap:11px;text-align:left;padding:5px 11px 5px 5px;min-height:58px;font-size:16px}
.dec .feuilles button::before{content:"";position:absolute;left:-16px;width:16px;border-top:4px solid #9db8e2;top:50%}
.dec .feuilles img{width:62px;height:48px;object-fit:cover;border-radius:10px;flex:none}
.dec .feuilles span{flex:1;line-height:1.15}
.dec .feuilles b{display:block;font:600 18px 'Iris Fredoka';color:var(--titre)}
.dec .feuilles i{font-style:normal;font-size:14px;color:#8a5a00}
.dec .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.dec .photo.entier{object-fit:contain}
.dec .fondu{position:absolute;inset:-20px;width:calc(100% + 40px);height:calc(100% + 40px);object-fit:cover;filter:blur(16px) brightness(.7)}
.dec .credit{position:absolute;left:0;bottom:0;background:#0b1d3bcc;color:#fff;font-size:12px;padding:3px 9px;border-radius:0 10px 0 0;max-width:100%}
.dec .credit a{color:#ffe08a}
.dec .vignettes button{padding:0;width:66px;height:54px;overflow:hidden;position:relative}
.dec .vignettes img{width:100%;height:100%;object-fit:cover;display:block}
.dec .vignettes [aria-pressed=true]{outline:4px solid var(--or);outline-offset:-4px}
.dec .choix.un{grid-template-columns:1fr;gap:9px}
.dec .choix.un button{min-height:48px}
.dec .ranger-note{height:auto!important;flex:0 0 auto;min-height:min(280px,45vh)}
.dec .trombi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;flex:none}
.dec .trombi button{padding:0;overflow:hidden;position:relative;display:flex;flex-direction:column;aspect-ratio:1/1.16;min-height:0;transition:opacity .3s,filter .3s,transform .3s}
.dec .trombi img{width:100%;flex:1;min-height:0;object-fit:cover;display:block}
.dec .trombi span{flex:none;height:29px;display:grid;place-items:center;font-size:12.500px;line-height:1.05;padding:0 2px}
.dec .trombi .sorti{opacity:.28;filter:grayscale(1);transform:scale(.9);pointer-events:none}
.dec .questions{display:flex;flex-wrap:wrap;gap:9px 8px}
.dec .questions button{background:#e9f0fc;box-shadow:0 4px 0 #b9c9e6;font-size:15px;padding:4px 10px;min-height:40px}
.dec .questions button:disabled{opacity:.45}
@media(orientation:landscape) and (min-width:600px){
.dec .cote2{display:grid;grid-template-columns:1.1fr 1fr;gap:12px;align-items:start}
.dec .ranger-note{width:min(380px,46%)!important}
.dec .cle{display:grid;grid-template-columns:1fr 1fr;align-items:start}
.dec .trombi{max-width:520px}
}
.dec .rue{background:#8fc6ec;touch-action:pan-y}
.dec .rue .vue-rue{position:absolute;inset:0}
.dec .rue svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.dec .rue svg text{stroke:none}
.dec .chose{cursor:pointer}
.dec .chose:focus{outline:none}
.dec .chose:focus-visible,.dec .chose.ici{filter:drop-shadow(0 0 2.500px #fff) drop-shadow(0 0 2.500px #ffc53d) drop-shadow(0 0 1.500px #c98f10)}
.dec .rideau{position:absolute;top:0;bottom:0;width:6px;margin-left:-3px;background:#fff;box-shadow:0 0 12px #0008;pointer-events:none}
.dec .rideau::after{content:"◂ ▸";position:absolute;top:44%;left:50%;transform:translate(-50%,-50%);background:#fff;color:#1b4a96;border-radius:99px;padding:9px 10px;font-size:15px;white-space:nowrap;box-shadow:0 2px 8px #0006}
.dec .titre-epoque{position:absolute;left:10px;top:9px;background:#fffdf6ee;border-radius:12px;padding:5px 12px;pointer-events:none}
.dec .titre-epoque b{font:600 19px/1.1 'Iris Fredoka';color:var(--titre);display:block}
.dec .titre-epoque span{font-size:14px}
.dec .temps{position:relative;flex:none;height:62px;margin:0 2px}
.dec .temps input{position:absolute;left:0;right:0;top:0;width:100%;margin:0;height:40px;background:none;appearance:none;-webkit-appearance:none;box-shadow:none;cursor:pointer;touch-action:none}
.dec .temps input::-webkit-slider-runnable-track{height:12px;border-radius:9px;background:linear-gradient(90deg,#d9a05a,#7fb08a,#8a8fd0,#c98fb0,#7fc4e8);border:2px solid #fff}
.dec .temps input::-moz-range-track{height:10px;border-radius:9px;background:linear-gradient(90deg,#d9a05a,#7fb08a,#8a8fd0,#c98fb0,#7fc4e8);border:2px solid #fff}
.dec .temps input::-webkit-slider-thumb{-webkit-appearance:none;width:38px;height:38px;margin-top:-15px;border-radius:50%;background:var(--or);border:4px solid #fff;box-shadow:0 3px 8px #0007}
.dec .temps input::-moz-range-thumb{width:30px;height:30px;border-radius:50%;background:var(--or);border:4px solid #fff;box-shadow:0 3px 8px #0007}
.dec .temps div{position:absolute;left:0;right:0;top:36px;display:flex;justify-content:space-between}
.dec .temps button{background:none;box-shadow:none;color:#fff;min-height:28px;width:44px;padding:0;font-size:15.500px;text-align:center}
.dec .temps button[aria-pressed=true]{color:#ffd65a}
.dec .passeport{background:#fffdf6;border-radius:18px;padding:14px;color:var(--encre);box-shadow:0 4px 0 var(--bord)}
.dec .cadeau{display:flex;gap:13px;align-items:center;background:#fff0c4;border-radius:16px;padding:12px 14px;width:100%;text-align:left;box-shadow:0 4px 0 #e6c46a;margin-bottom:14px}
.dec .cadeau>span{font-size:46px;line-height:1;flex:none}
.dec .cadeau b{display:block;font:600 20px/1.15 'Iris Fredoka';color:var(--titre)}
.dec .cadeau p{font-size:16.500px}
.dec .cadeau.ferme>span{animation:remue 2.600s infinite}
.dec .tampons{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:10px}
.dec .tampons button{background:#f6efdc;box-shadow:none;border:2px dashed #dcd0b4;border-radius:16px;padding:9px 3px 7px;display:flex;flex-direction:column;align-items:center;gap:5px;font-size:15.500px}
.dec .tampons button svg{width:86px;height:86px;overflow:visible}
.dec .tampons .vide svg{opacity:.5;filter:grayscale(1)}
.dec .tampons small{font:600 14px/1.2 'Iris Nunito'}
.dec .tampons svg text{stroke:none}
.dec .petits{display:flex;gap:10px;flex-wrap:wrap}
.dec .petits span{font-size:30px}
.annonce{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:#0b1d3bf7;color:#fff;text-align:center;border-radius:18px;padding:20px}
.annonce h2{color:#fff;font-size:27px}
.annonce svg{width:190px;height:190px;overflow:visible;animation:tamp .5s cubic-bezier(.3,1.600,.5,1) backwards}
.annonce .papier{background:#f6efdc;border-radius:22px;padding:22px}
.annonce svg text{stroke:none}
@media(min-width:700px){
.dec .tampons{grid-template-columns:repeat(5,minmax(0,1fr))}
}
@media(max-height:640px) and (orientation:portrait){
.dec .trombi{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.dec .trombi span{font-size:11.500px}
.dec .questions{gap:7px 6px}
.dec .questions button{min-height:38px;font-size:14px}
}
@media(max-height:480px) and (orientation:landscape){
.dec .temps{height:44px}
.dec .temps div{top:0;opacity:0;pointer-events:none}
.dec .outils{flex-direction:row}
.dec .couches button{min-height:36px}
.dec .lot{grid-template-columns:repeat(8,minmax(0,1fr))}
}
.sources{color:#fff;font-size:14px;margin-top:18px}
.sources a{color:#ffe08a}
.sources summary{cursor:pointer;padding:8px 0}
.sources p{margin:0 0 7px}
@media(orientation:portrait) and (min-height:641px){
.dec .corps .note{height:196px}
.dec .tuiles.choisir .tuile:not(.grande) .art{height:106px}
}
@media(max-height:640px) and (orientation:portrait){
.dec .trombi button{aspect-ratio:1/1.02}
}
.dec .trombi+div{padding-top:2px}
.dec .espace-note dt{font-size:13px;white-space:nowrap}
.dec .espace-note p{line-height:1.25}
@media(orientation:portrait) and (min-height:641px){
.dec .espace-note{height:298px}
.dec .bete .note{height:236px}
}
@media(max-height:640px) and (orientation:portrait){
.dec .espace-note{height:262px}
.dec .bete .note{height:212px}
}
@keyframes fusee{to{left:110%}}
@keyframes pose{from{transform:scale(0)}}
@keyframes remue{0%,80%,100%{transform:none}85%{transform:rotate(-9deg)}92%{transform:rotate(9deg)}}
@keyframes tamp{from{transform:scale(2.600) rotate(16deg);opacity:0}}
.mini svg{width:70px;height:70px;overflow:visible}.mini text{stroke:none}
.dec .regle{display:block;font-size:14.5px;margin-top:10px}.dec .eus{margin:16px 0 6px}.dec .petits button{font-size:25px;width:50px;padding:0;background:#fff0c4}.dec #relit{margin-top:9px}
`;
