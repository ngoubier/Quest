// Styles des écrans communs d'Apprendre et du Quiz (menus.js). --c : la couleur de la matière ; --clair : son fond.
export const STYLES_MENUS = `h1:has(.rond){display:flex;align-items:center;font-size:clamp(19px,5.4vw,28px);line-height:1.05}h1 .rond{flex:none;display:inline-grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--clair);font-size:21px;margin-right:8px;vertical-align:middle}
.inter{display:grid;grid-template-columns:1fr 1fr;gap:4px;flex:none;background:#0b1d3b;border-radius:16px;padding:4px}
.inter button{background:none;box-shadow:none;color:#dbe6fb;min-height:44px;border-radius:12px;font-size:17px}.inter button[aria-pressed=true]{background:var(--or);color:#22304f}
.mats{flex:1;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(84px,1fr);gap:10px;overflow-y:auto;padding-bottom:5px}
.mat{display:flex;flex-direction:column;text-align:left;padding:0;overflow:hidden}.mat .ic{flex:1;min-height:28px;display:grid;place-items:center;container-type:size;line-height:1;background:var(--clair)}.mat .ic span{font-size:min(42px,76cqh)}
.mat .t{padding:5px 11px 9px}.mat b{display:block;font:600 18px/1.15 'Iris Fredoka';color:var(--c);white-space:nowrap}.mat small{font:600 14px/1.2 'Iris Nunito';display:block}
.jauge{display:block;height:7px;border-radius:9px;background:#e6dcc4;overflow:hidden;margin-top:5px}.jauge i{display:block;height:100%;border-radius:9px;background:var(--c)}
.mat.autre{background:#21488a;color:#fff;box-shadow:0 4px 0 #0b1d3b}.mat.autre .ic{background:none}.mat.autre b{color:#fff}.mat.autre small{color:#dbe6fb}
.bas{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px;flex:none;padding-bottom:4px}.bas button{padding:6px 8px}
.themes .tuile .art{height:clamp(62px,12vh,92px)}.themes .tuile b{color:var(--c);font-size:18px;padding-top:8px}.themes .tuile small{padding-bottom:10px}
.themes .tuile b:last-child{padding-bottom:12px}.themes .tuile .jauge{margin:5px 0 0}
.tuile.seule{grid-column:1/-1}.themes .tuile.seule .art{height:clamp(84px,20vh,136px)}
.long{width:100%;min-height:52px;font:600 19px/1.1 'Iris Fredoka'}button.long{margin-top:14px}
/* progrès */
.lignes{display:grid;gap:9px}.lignes button{display:grid;grid-template-columns:42px minmax(0,1fr);gap:0 10px;align-items:center;text-align:left;padding:8px 12px}.lignes .rond{width:40px;height:40px;border-radius:50%;background:var(--clair);display:grid;place-items:center;font-size:23px;grid-row:1/3}.lignes b{font:600 18px/1.1 'Iris Fredoka';color:var(--c)}
.lignes .paire{display:grid;grid-template-columns:82px 1fr;gap:3px 8px;align-items:center;font-size:14px;margin-top:3px}.lignes .jauge{margin:0}.jauge.d i{background:#2a5ba6}.jauge.r i{background:#e0a318}
.pass{display:flex;gap:12px;align-items:center;width:100%;text-align:left;margin-bottom:12px;background:#f6efdc}.pass svg{width:58px;height:58px;flex:none}.pass b{font:600 19px/1.1 'Iris Fredoka';color:#1b4a96;display:block}
/* effacer les réponses au Quiz (remise.js) */
.remise h2{color:#fff;font-size:19px;margin:2px 0 10px}.remise article{background:var(--papier);border-radius:16px;box-shadow:0 4px 0 var(--bord);padding:14px 16px;max-width:640px;margin:0 auto}.remise article h2{color:#1b4a96;font-size:21px}.remise article p{margin:10px 0 0;font-size:17px;line-height:1.4}
.quoi{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.quoi button{display:flex;gap:9px;align-items:center;text-align:left;padding:7px 9px;border:3px solid transparent;min-height:56px}.quoi button:first-child,.quoi button:last-child{grid-column:1/-1}.quoi button[aria-checked=true]{border-color:var(--or)}.quoi button:disabled{opacity:.5}.quoi .rond{width:34px;height:34px;flex:none;border-radius:50%;background:var(--clair);display:grid;place-items:center;font-size:19px}.quoi b,.aussi b{display:block;font:600 16px/1.15 'Iris Fredoka'}.quoi small,.aussi small{display:block;font:600 14px/1.25 'Iris Nunito'}
.aussi{display:flex;gap:12px;align-items:center;text-align:left;width:100%;margin-top:12px;padding:9px 12px}.aussi i{flex:none;width:46px;height:28px;border-radius:14px;background:#c5cfe2;position:relative}.aussi i:after{content:'';position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff}.aussi[aria-checked=true] i{background:#2a5ba6}.aussi[aria-checked=true] i:after{left:21px}.bas button:disabled{opacity:.5}
@media(min-width:700px){.quoi{grid-template-columns:repeat(4,minmax(0,1fr))}.quoi button:first-child,.quoi button:last-child{grid-column:auto}.mats{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(96px,190px)}.lignes{grid-template-columns:1fr 1fr}.long{max-width:640px;display:block;margin-inline:auto!important}}
@media(max-height:480px){.mats{grid-auto-rows:minmax(74px,1fr)}.inter button{min-height:38px}}
@media(max-height:620px) and (orientation:portrait){.mats{gap:8px;grid-auto-rows:minmax(74px,1fr)}.mat .t{padding:3px 10px 7px}.mat b{font-size:17px}}
`;
