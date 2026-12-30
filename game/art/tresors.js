// Dessins 2D des trésors cachés et de leurs cachettes (16 × 16). Les modèles 3D : vue3d/tresors.js.
import { P } from '../../demos/01-moteur/themes.js';

const INK = {
  k: '#3a2412', w: '#ffffff', g: '#ffd23f', G: '#c8860a', y: '#fff3b0', r: '#e8303a', R: '#a01828', b: '#3a8ae8', B: '#1f4fa0', c: '#a8ecff', C: '#4ab4e0',
  e: '#4aba4a', E: '#237a30', n: '#a86a34', N: '#6e421c', s: '#d4dae6', S: '#8a94a8', p: '#b06ae8', P: '#6a34a8', o: '#ff9a3a', O: '#d0601a', m: '#ffb4cc', M: '#e87a9a', d: '#4a4450', D: '#2a2630', i: '#fff6e0',
};

/** Douze lignes de douze lettres, une couleur par lettre. */
const ART = {
  tr_gland: '.....NN.....|....NN......|..nnnnnnn...|.nNnNnNnNn..|.NnNnNnNnN..|..ggggggG...|..gyggggG...|..gyggggG...|..gggggGG...|...gggGG....|....gGG.....|.....G......',
  tr_cloche: '.....gg.....|.....GG.....|....gggG....|...gyggGG...|...gyggGG...|..ggyggGG...|..gyggggGG..|..gyggggGG..|.gggggggGGG.|.GGGGGGGGGG.|.....kk.....|.....kk.....',
  tr_trefle: '...ee..ee...|..eeeeeeee..|..eEeeeeEe..|...eeEEee...|..eeeEEeee..|.eeeEeeEeee.|.eEeeeeeeEe.|..eee.Eeee..|...e..E.e...|......E.....|.....EE.....|.....E......',
  tr_flocon: '.....CC.....|..C..cc..C..|...c.cc.c...|....cccc....|.C..cwwc..C.|.cccwCCwccc.|.cccwCCwccc.|.C..cwwc..C.|....cccc....|...c.cc.c...|..C..cc..C..|.....CC.....',
  tr_boule: '....cccc....|..ccwwcccc..|.ccwcccEccc.|.cwcccEEEcc.|.cccccEEEcc.|.ccwcEEEEEc.|.cccccnncwc.|.wwwwwwwwww.|..wwwwwwww..|..RrrrrrrR..|.RrrrrrrrrR.|.RRRRRRRRRR.',
  tr_moufle: '....rrrr....|...rrrrrr...|...rmrrrrR..|...rmrrrrR..|...rrrrrrR..|.rrrrrrrrR..|.rrrrrrrrR..|.RrrrrrrrR..|...rrrrrrR..|...wwwwwww..|...wswswsw..|...wwwwwww..',
  tr_plume: '.........ii.|.......iinn.|......iinNn.|.....innNn..|....innNnn..|....inNnn...|...innNnn...|...inNnn....|...nNnn.....|...Nn.......|..N.........|.N..........',
  tr_flute: '..........nn|.........nno|........nNn.|.......non..|......nNn...|.....non....|....nNn.....|...non......|..nNn.......|.rrn........|.rn.........|............',
  tr_jade: '....eeee....|..eeceeeee..|.eeceeeceeE.|.eeeeeeeeeE.|.eceeeceeeE.|.EeeeeeeeEE.|...EciicE...|....ciic....|....ciic....|....ciic....|...EciicE...|...EEEEEE...',
  tr_lampion: '.....kk.....|....kkkk....|...bbcbbB...|..bbcbbbbB..|.bbcbbbbbbB.|.bbcbyybbbB.|.bbcbyybbbB.|..bbcbbbbB..|...bbcbbB...|....kkkk....|.....gg.....|.....gg.....',
  tr_masque: '............|.g........g.|.pg......gp.|.ppgp..pgpp.|.pppppppppP.|.pwwppppwwP.|.pkwppppkwP.|.pppppppppP.|..ppppppPP..|...pprrPP...|....pppP....|.....pP.....',
  tr_musique: '......nn....|.....nNNn...|....nNNNNn..|...nNgNNNNn.|....NgNNNN..|............|.nnnnnnnnnn.|.noooooooon.|.nogGgGgGonk|.noooooooonk|.nnnnnnnnnn.|.NNNNNNNNNN.',
  tr_toupie: '.....kk.....|.....kk.....|.....nn.....|...rrrrrr...|..rmrrrrrR..|.gggggggggG.|.bcbbbbbbbB.|..bbbbbbbB..|...gggggG...|....rrrR....|.....rR.....|.....kk.....',
  gold_watch: '.....gg.....|....g..g....|.....GG.....|...gggggg...|..giiiiiiG..|.gii.ki.iiG.|.giiikiiiiG.|.giiikkkiiG.|.gi.iiii.iG.|..giiiiiiG..|...gGGGGG...|............',
  tr_de: '............|..wwwwwwww..|.wsssssssww.|.wsssssssswS|.wskksskkswS|.wskksskkswS|.wsssssssswS|.wssskksssSS|.wssskksssSS|.wskksskkswS|.wskksskksSS|..SSSSSSSSS.',
  tr_scarabee: '....kBBk....|...kBbbBk...|.k.BbccbB.k.|..kBbbbbBk..|..BbbccbbbB.|.kBbcbBbbBk.|..BbcbBbbB..|.kBbbbBbbBk.|..BbbbBbbB..|..kBbbBbBk..|.k..BBBB..k.|............',
  tr_lampe: '......gg....|.....gGGg...|.....gggG...|...gggggggG.|y.ggyggggGgG|gggyggggGG.G|.ggyggggGG.G|..ggggggGGG.|...ggggGG...|.....gG.....|...ggggGG...|..GGGGGGGG..',
  tr_pyramide: '............|.....yy.....|.....gG.....|....ggGG....|....yyGG....|...ggggGG...|...ggggGG...|..yyyyyGGG..|..gggggGGG..|.gggggggGGG.|.yyyyyyyGGG.|GGGGGGGGGGGG',
  tr_coquillage: '............|....mmmm....|..mmwmmwmm..|.mwmmwmmwmM.|.mwmmwmmwmM.|.mmwmwmwmmM.|.mmwmwmwmMM.|..mmwwwmMM..|...mmwmMM...|....mwMM....|...mMMMMM...|............',
  tr_ancre: '.....ss.....|....s..s....|.....sS.....|...ssssSS...|.....sS.....|.....sS.....|.s...sS...S.|sss..sS..SSS|.ss..sS..SS.|..ss.sS.SS..|...sssSSS...|.....SS.....',
  tr_etoile: '.....oo.....|.....oO.....|....oyoO....|....oooO....|oooooyooooOO|.ooyoooooyO.|..oooooooO..|...ooyoooO..|...oooooOO..|..oyooOoyO..|..oOO..OOO..|.oO......OO.',
  tr_oeuf: '.....rr.....|....roor....|...rooooR...|..rowooRoR..|..rwoooooR..|.roooRoooRR.|.rooooooooR.|.roRoooRooR.|.rooooooooR.|..roooRoRR..|...RooooR...|....RRRR....',
  tr_harpe: '..gg....gg..|.gyGg..ggGg.|.gG.gggg.Gg.|.gGswswswGg.|.gGswswswGg.|.gGswswswGg.|.gGswswswGg.|..gGwswsGg..|..gGwswsGg..|...gGggGg...|....gGGg....|...gggggg...',
  tr_miroir: '...gggggg...|..gyccccGg..|.gyccwwccGg.|.gccwwcccCg.|.gcwwccccCg.|.gcwccccCCg.|..gcccccCg..|...gGCCGg...|....gggg....|.....gG.....|.....gG.....|.....pP.....',
  tr_lune: '....ggg.....|..ggyyg.....|.ggyyg....w.|.gyyg....wsw|ggyyg.....w.|gyyyg.......|gyyygg......|ggyyygg...gg|.gyyyygggggg|.ggyyyyyyyG.|..gggyyygG..|....GGGG....',
  tr_rubis: '............|...rrrrrr...|..rmmrrrRR..|.rmmrrrrrRR.|.RRRRRRRRRR.|.rmrrrrrrRR.|..rmrrrrRR..|..rrrrrRRR..|...rrrrRR...|....rrRR....|.....rR.....|............',
  // la table des énigmes (son hibou) et les objets enchantés
  puzzle_table: '...N....N...|...NnnnnN...|..NnwnnwnN..|..NnknnknN..|..NnnggnnN..|...NiiiiN...|.nnnnnnnnnn.|.nbbnggnrrn.|.nnnnnnnnnn.|..NNNNNNNN..|...Nn..nN...|...NN..NN...',
  ench_boots: '..nnnnn.....|..ggggg.....|..nonnN.....|..nonnN...cc|..nonnN.ccwc|..nonnNccwc.|..nonnncccc.|..nnonnnnN..|..nnnoonnnN.|..nnnnnnnnN.|..GGGGGGGGG.|..NNN..NNNN.',
  ench_magnet: '..rrrrrrrr..|.rrmmrrrrrr.|.rmmrrrrrrR.|.rmrrRRrrrR.|.rmrR..RrrR.|.rmrR..RrrR.|.rmrR..RrrR.|.rrrR..RrrR.|.wwwS..wwwS.|.wwsS..wwsS.|............|..g..gg..g..',
  ench_lens: '...gggg.....|..gcccCg....|.gcwwcccg...|.gcwccccg...|.gcccccCg...|.gCcccCCg...|..gcCCCg....|...gggggG...|......Gnn...|.......nnn..|........nnN.|.........NN.',
  ench_purse: '....gGgg....|...gG..gg...|....pppp....|...GggggG...|..pppppppP..|.ppmpppppPP.|.pmppggppPP.|.pmpgggGpPP.|.pppgggGpPP.|.ppppgGppPP.|..pppppPPP..|...PPPPPP...',
  ench_gem: '............|..cccccccc..|.cwwccccpCC.|cwwcccccppCC|CCCCCCCCCCCC|.cwccccpppC.|..cwcccppC..|...cwcppC...|....ccpC....|.....pC.....|......C.....|............',
  tr_casque: '......rr....|....rrrrr...|...rrsssrr..|..rssssssS..|..swssssssS.|..swssssssS.|..sddddddddS|..ssssssssS.|..sdsdsdsdS.|..ssssssssS.|...sssssSS..|....SSSSS...',
};

const MOUND = { '': ['#8a5a2c', '#a8743c', '#5e3a18'], snow: ['#dcecfa', '#ffffff', '#9ab4d0'], sand: ['#d8a850', '#f2cc7a', '#a87a30'], ash: ['#6a6068', '#8a8088', '#3a3238'] };
const LEAVES = { '': ['#2f8a34', '#5cc04a', '#1c5a24'], dry: ['#a8803a', '#d0a85a', '#6e4e1e'], weed: ['#1f8a6a', '#4ac49a', '#0f5a48'] };

const COVERS = {
  mound: (c, look) => {
    const [mid, light, dark] = MOUND[look];
    P(c, 2, 12, 12, 2, dark);
    P(c, 2, 9, 12, 3, mid);
    P(c, 4, 7, 8, 2, mid);
    P(c, 5, 7, 5, 1, light);
    P(c, 3, 9, 3, 1, light);
    P(c, 10, 10, 2, 1, dark);
    P(c, 6, 11, 2, 1, light);
    // une croix, comme sur une carte au trésor
    for (const [x, y] of [[6, 8], [7, 9], [8, 10], [8, 8], [6, 10]]) P(c, x, y, 1, 1, '#e03a2a');
  },
  leaves: (c, look) => {
    const [mid, light, dark] = LEAVES[look];
    P(c, 1, 7, 14, 7, dark);
    P(c, 3, 3, 10, 11, dark);
    P(c, 2, 7, 12, 5, mid);
    P(c, 4, 4, 8, 8, mid);
    for (const [x, y] of [[4, 5], [8, 4], [3, 8], [7, 7], [11, 8]]) P(c, x, y, 2, 1, light);
    for (const [x, y] of [[6, 5], [10, 6], [4, 10], [8, 9], [12, 10]]) P(c, x, y, 2, 2, '#ffd23f'), P(c, x, y, 1, 1, '#fff6c0');
  },
  rock: (c) => {
    P(c, 1, 6, 14, 8, '#5a5560');
    P(c, 3, 3, 10, 11, '#5a5560');
    P(c, 2, 6, 11, 6, '#8a8592');
    P(c, 4, 4, 8, 7, '#8a8592');
    P(c, 5, 4, 5, 2, '#b4b0bc');
    for (const [x, y] of [[8, 3], [7, 5], [8, 7], [6, 9], [7, 11], [9, 8], [11, 9], [5, 7]]) P(c, x, y, 1, 2, '#211d28');
  },
  ice: (c) => {
    P(c, 2, 3, 12, 12, '#3f94c4');
    P(c, 3, 2, 10, 12, '#a4e2fa');
    P(c, 5, 6, 6, 5, '#e8a83a'); // le coffre, deviné dans la glace
    P(c, 5, 8, 6, 1, '#8a5a1a');
    P(c, 4, 3, 2, 6, '#ffffff');
    P(c, 10, 4, 1, 3, '#ffffff');
    P(c, 11, 11, 1, 2, '#ffffff');
  },
};

export const HIDDEN_FRAMES = [
  ...Object.keys(ART),
  ...Object.keys(MOUND).map((k) => `hide_mound${k && `_${k}`}`),
  ...Object.keys(LEAVES).map((k) => `hide_leaves${k && `_${k}`}`),
  'hide_rock',
  'hide_ice',
];

export function paintHidden(c, name) {
  const cover = /^hide_([a-z]+)_?([a-z]*)$/.exec(name);
  if (cover) return COVERS[cover[1]](c, cover[2]);
  paintRows(c, ART[name]);
}

/** Un objet en lettres : douze lignes de douze couleurs (INK), séparées par « | ». */
export const paintRows = (c, rows) => rows.split('|').forEach((row, y) => [...row].forEach((ch, x) => INK[ch] && P(c, x + 2, y + 2, 1, 1, INK[ch])));
