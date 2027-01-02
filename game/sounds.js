// SONS DU JEU : bruitages, pas selon le sol, voix des monstres, ambiance de chaque lieu.
// Enregistrements : game/sons/ (origine : game/sons/CREDITS.md). Notes jouées par des instruments : engine/audio/instruments.js.
// Un nom de bruitage dit ce qui se passe (« coffre »), pas le fichier qu'on entend.

import { INTERIORS } from './ambience.js';

const rec = (files, vol, more = {}) => ({ files: [files].flat(), vol, ...more });
const tune = (type, vol, notes, more = {}) => ({ type, vol, notes, ...more });
const many = (name, n) => Array.from({ length: n }, (_, i) => `${name}_${i}`);
const VARY = { rate: [0.93, 1.07] };

export const SFX = {
  // ---------------------------------------------------------------- menus
  menu_move: rec('clic', 0.2),
  menu_ok: rec('clic_ok', 0.32),
  menu_no: rec('clic_non', 0.3),
  save: { voices: [rec('livre_ferme', 0.5), tune('harp', 0.22, [[784, 0.08], [1175, 0.2]], { at: 0.12 })] },

  // ---------------------------------------------------------------- pas (discrets)
  step_grass: rec(many('pas_herbe', 4), 0.27, VARY),
  step_snow: rec(many('pas_neige', 4), 0.32, VARY),
  step_wood: rec(many('pas_bois', 4), 0.32, VARY),
  step_stone: rec(many('pas_pierre', 4), 0.27, VARY),
  step_sand: rec(many('pas_sable', 3), 0.24, VARY),

  // ---------------------------------------------------------------- combat
  sword: rec(many('epee', 2), 0.42, VARY),
  hit: rec(many('coup', 3), 0.85, { ...VARY, buzz: 12 }),
  kill: { buzz: 25, voices: [rec('coup_fort', 0.8), rec('tissu', 0.3, { at: 0.06, rate: [1, 1.2] })] },
  hurt: { buzz: 45, voices: [rec('coup_fort', 0.9, { rate: [0.85, 0.95] }), rec('tissu', 0.45)] },
  arrow: rec('arc', 0.5, VARY),
  throw: rec(many('lance', 2), 0.45, VARY),
  fire: rec('feu', 0.42, VARY),
  boom: { buzz: 70, voices: [rec('explosion', 0.65), rec('sourd', 0.7)] },
  boss_dash: rec('grogne', 0.75, { rate: [0.75, 0.85] }),
  boss_leap: rec('souffle', 0.4, { rate: [0.7, 0.8] }),
  boss_smoke: rec('souffle', 0.4, { rate: [0.9, 1.1] }),
  boss_shield: rec('bouclier', 0.5, { rate: [0.96, 1.04], buzz: 12 }),
  boss_open: { buzz: [20, 40, 20], voices: [rec('verre', 0.6), tune('bell', 0.16, [[784, 0.1], [1047, 0.2]], { at: 0.1 })] },
  boss_down: { buzz: 80, voices: [rec('sourd', 0.9), rec('rugit_0', 0.6, { rate: [0.75, 0.75] })] },

  // ---------------------------------------------------------------- objets et mécanismes
  cut: rec(many('feuilles', 2), 0.42, VARY),
  pickup: { voices: [rec('ramasse', 0.4), tune('harp', 0.2, [[880, 0.06], [1319, 0.12]])] },
  coin: rec(many('pieces', 2), 0.6, VARY),
  heal: { voices: [rec('magie', 0.22, { rate: [1.1, 1.1] }), tune('harp', 0.24, [[659, 0.08], [880, 0.08], [1109, 0.2]])] },
  chest: { buzz: 25, voices: [rec('coffre_grince', 0.5), rec('coffre_ouvre', 0.6, { at: 0.35 })] },
  door: { voices: [rec('porte_ouvre', 0.5), rec('porte_ferme', 0.4, { at: 0.55 })] },
  unlock: { buzz: 20, voices: [rec('serrure', 0.6), rec('verrou', 0.4, { at: 0.35 })] },
  push: rec('bloc', 0.55, { rate: [0.6, 0.7] }),
  plate_on: rec('dalle', 0.6, { rate: [0.75, 0.8], buzz: 15 }),
  plate_off: rec('dalle', 0.4, { rate: [1, 1.05] }),
  lever: { buzz: 15, voices: [rec('levier', 0.65), rec('bois_0', 0.5, { at: 0.05 })] },
  gate_open: { voices: [rec('chaine', 0.4, { rate: [0.8, 0.85] }), rec('metal_1', 0.4, { at: 0.35 })] },
  gate_close: { voices: [rec('chaine', 0.3, { rate: [0.9, 0.95] }), rec('metal_0', 0.5, { at: 0.2 })] },
  switch: { voices: [rec('cloche', 0.4), tune('bell', 0.14, [[523, 0.07], [659, 0.07], [784, 0.07], [1047, 0.2]], { at: 0.05 })] },
  // Magie : le sort part, la plante pousse.
  spell: { voices: [rec('magie', 0.2, { rate: [1.25, 1.4] }), tune('bell', 0.14, [[1175, 0.06], [1568, 0.06], [2093, 0.18]])] },
  grow: { voices: [rec('feuillage', 0.3, { rate: [1.1, 1.2] }), tune('harp', 0.22, [[392, 0.09], [494, 0.09], [587, 0.09], [784, 0.09], [988, 0.09], [1175, 0.32]])] },
  thunder: { buzz: 25, voices: [rec('tonnerre', 0.55, { rate: [1.1, 1.3] })] },
  lift: { voices: [rec('souffle', 0.22, { rate: [1.2, 1.3] }), tune('bell', 0.15, [[523, 0.1], [659, 0.1], [831, 0.1], [1047, 0.1], [1319, 0.4]])] },
  morph: { voices: [rec('souffle', 0.25, { rate: [1.4, 1.5] }), tune('flute', 0.16, [[587, 0.07], [880, 0.07], [698, 0.07], [1175, 0.24]])] },
  flute: tune('flute', 0.3, [[784, 0.16], [988, 0.16], [1175, 0.24], [988, 0.12], [1319, 0.5]]),
  chime: rec('carillon', 0.4),
  dig: rec('creuse', 0.7, VARY),
  crack: rec(many('pierre', 2), 0.6, { rate: [1.1, 1.3] }),
  hook_grab: { buzz: 20, voices: [rec('metal_1', 0.5, { rate: [1.2, 1.3] }), rec('souffle', 0.3, { at: 0.05, rate: [1.3, 1.4] })] },
  hook_miss: rec('metal_0', 0.35, { rate: [1.4, 1.5] }),
  hook_land: rec('coup_0', 0.35, { rate: [0.8, 0.85] }),
  barrel_in: rec('bois_0', 0.6, { rate: [0.8, 0.85] }),
  barrel_out: rec('bois_1', 0.5, { rate: [1, 1.1] }),
  fall: rec('chute', 0.3, { rate: [0.8, 0.85], buzz: 30 }),
  bubble: rec('bulle', 0.5, VARY),
  drum: rec('tambour', 1, { solo: 1.5, buzz: 20 }),
  // Coquillages : quatre notes à reconnaître à l'oreille, toujours exactement les mêmes.
  shell_0: tune('bell', 0.32, [[523, 0.4]], { solo: 2.5 }),
  shell_1: tune('bell', 0.32, [[659, 0.4]], { solo: 2.5 }),
  shell_2: tune('bell', 0.32, [[784, 0.4]], { solo: 2.5 }),
  shell_3: tune('bell', 0.32, [[392, 0.4]], { solo: 2.5 }),

  // ---------------------------------------------------------------- petites mélodies
  // « Un secret ! » : la clochette du jeu, qui monte en sautillant
  secret: tune('bell', 0.24, [[587, 0.09], [880, 0.09], [740, 0.09], [1109, 0.09], [988, 0.09], [1480, 0.3]]),
  quest: { voices: [rec('livre_ouvre', 0.5), tune('harp', 0.3, [[523, 0.1], [659, 0.1], [784, 0.3]], { at: 0.12 })] },
  quest_done: { voices: [tune('harp', 0.3, [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.4]]), tune('bell', 0.1, [[0, 0.3], [2093, 0.3]])] },
  quiz_ok: { buzz: 20, voices: [tune('bell', 0.24, [[784, 0.1], [1047, 0.3]]), tune('harp', 0.18, [[392, 0.1], [523, 0.3]])] },
  quiz_ko: tune('flute', 0.2, [[330, 0.16], [262, 0.28]]),

  // Grands moments : une petite mélodie à plusieurs instruments pour chacun.
  moment_treasure: { solo: 2, buzz: [25, 60, 40], voices: [
    tune('harp', 0.34, [[392, 0.12], [523, 0.12], [659, 0.12], [784, 0.24], [659, 0.12], [880, 0.12], [1047, 0.7]]),
    tune('horn', 0.1, [[196, 0.36], [262, 0.24], [349, 0.24], [262, 0.7]]),
    tune('bell', 0.12, [[0, 0.84], [1319, 0.7]]),
  ] },
  moment_stone: { solo: 2.8, buzz: [25, 60, 25, 60, 60], voices: [
    tune('bell', 0.24, [[523, 0.14], [659, 0.14], [784, 0.14], [988, 0.14], [1175, 0.14], [1319, 0.14], [1568, 1.4]]),
    tune('flute', 0.16, [[262, 0.42], [330, 0.42], [392, 1.4]]),
    tune('bell', 0.07, [[0, 0.98], [1976, 0.12], [2349, 0.12], [1976, 0.12], [2349, 0.9]]),
  ] },
  moment_boss: { solo: 2.6, buzz: [40, 60, 80], voices: [
    tune('horn', 0.17, [[392, 0.13], [523, 0.13], [587, 0.13], [659, 0.36], [0, 0.04], [523, 0.13], [659, 0.13], [784, 1.1]]),
    tune('horn', 0.1, [[330, 0.39], [392, 0.4], [440, 0.26], [523, 1.1]]),
    tune('horn', 0.14, [[131, 0.39], [165, 0.4], [175, 0.26], [131, 1.1]]),
  ] },
  moment_quest: { solo: 1.6, voices: [
    tune('harp', 0.32, [[523, 0.11], [659, 0.11], [784, 0.2], [698, 0.11], [880, 0.11], [1047, 0.6]]),
    tune('flute', 0.14, [[262, 0.42], [349, 0.22], [262, 0.6]]),
  ] },
  moment_end: { solo: 6, voices: [
    tune('flute', 0.24, [[523, 0.3], [659, 0.3], [784, 0.5], [880, 0.2], [784, 0.3], [659, 0.3], [698, 0.5], [587, 0.2], [659, 0.3], [784, 0.3], [1047, 0.5], [988, 0.2], [1047, 1.6]]),
    tune('harp', 0.24, [[330, 0.6], [392, 0.7], [330, 0.6], [349, 0.7], [392, 0.6], [440, 0.7], [523, 1.6]]),
    tune('horn', 0.12, [[131, 0.6], [165, 0.7], [131, 0.6], [175, 0.7], [196, 0.6], [196, 0.7], [131, 1.6]]),
  ] },
  // Défaite : douce, elle ne gronde pas ; la dernière note remonte.
  gameover: { voices: [
    tune('flute', 0.2, [[392, 0.25], [349, 0.25], [330, 0.25], [262, 0.5], [294, 0.2], [330, 0.7]]),
    tune('harp', 0.22, [[196, 0.5], [165, 0.75], [131, 0.9]]),
  ] },

  // ---------------------------------------------------------------- voix : monstres battus, boss, chiot
  cry_goo: rec(many('gluant', 3), 0.7, VARY),
  cry_beast: rec('grogne', 0.55, { rate: [1.4, 1.6] }),
  cry_boar: rec('sanglier', 0.45, VARY),
  cry_small: rec('pop', 0.45, { rate: [1.1, 1.4] }),
  cry_wings: rec('ailes', 0.6, VARY),
  cry_bee: rec('abeille', 0.6, { rate: [1.1, 1.25] }),
  cry_hiss: rec('siffle', 0.4, VARY),
  cry_ghost: rec('plainte', 0.35, { rate: [1.15, 1.3] }),
  cry_bones: rec(many('bois', 2), 0.7, { rate: [1.1, 1.4] }),
  cry_metal: rec('metal_1', 0.5, VARY),
  cry_stone: rec(many('pierre', 2), 0.8, { rate: [0.75, 0.9] }),
  cry_snow: rec(['pas_neige_1', 'pas_neige_2'], 0.9, { rate: [0.7, 0.8] }),
  cry_water: rec('bulles', 0.6, VARY),
  cry_human: rec('surpris', 0.45, { rate: [1.1, 1.2] }),
  roar_goo: { buzz: 40, voices: [rec('gluant_1', 0.9, { rate: [0.5, 0.5] }), rec('rugit_0', 0.4, { rate: [0.8, 0.8] })] },
  roar_storm: { buzz: 50, voices: [rec('tonnerre', 0.8), rec('rugit_1', 0.4, { rate: [0.7, 0.7] })] },
  roar_big: { buzz: 50, voices: [rec('rugit_1', 0.7)] },
  roar_bull: { buzz: 50, voices: [rec('rugit_2', 0.75, { rate: [0.9, 0.9] })] },
  roar_wood: { buzz: 40, voices: [rec('coffre_grince', 0.7, { rate: [0.5, 0.5] }), rec('rugit_2', 0.4, { rate: [0.7, 0.7] })] },
  roar_sand: { buzz: 50, voices: [rec('sourd', 0.8), rec('rugit_0', 0.7)] },
  roar_sea: { buzz: 50, voices: [rec('bulles', 0.8, { rate: [0.6, 0.6] }), rec('rugit_1', 0.55, { rate: [0.75, 0.75] })] },
  roar_laugh: { buzz: 30, voices: [rec('rire', 0.6, { rate: [1.05, 1.05] })] },
  roar_dark: { buzz: 60, voices: [rec('rire', 0.75, { rate: [0.75, 0.75] }), rec('sourd', 0.6)] },
  // ---------------------------------------------------------------- le grand vol sur Azurine (game/vol/)
  fly_flap: rec('ailes', 0.2, { rate: [0.55, 0.65] }),
  fly_breath: { voices: [rec('magie', 0.45, { rate: [0.9, 1.1] }), rec('souffle', 0.5, { rate: [0.9, 1] })] },
  fly_poof: rec('souffle', 0.55, { rate: [1.1, 1.3] }),
  fly_swoosh: rec('souffle', 0.5, { rate: [0.6, 0.7] }),
  fly_bump: rec('tissu', 0.7, { rate: [0.6, 0.7], buzz: 40 }),
  fly_roar: rec(['rugit_0', 'rugit_1'], 0.42, { rate: [1.05, 1.2] }),
  fly_thunder: rec('tonnerre', 0.28, { rate: [0.8, 1] }),
  fly_wrong: rec('pop', 0.5, { rate: [0.6, 0.65] }),
  fly_spark: rec('pop', 0.18, { rate: [0.8, 1.3] }),
  // ---------------------------------------------------------------- minuscule, dans le jardin de Luciole (game/minuscule/)
  mini_step: rec(many('pas_herbe', 4), 0.16, { rate: [1.3, 1.6] }),
  mini_wood: rec(many('pas_bois', 2), 0.2, { rate: [1.2, 1.4] }),
  mini_jump: rec('tissu', 0.35, { rate: [1.2, 1.5] }),
  mini_boing: rec('bulle', 0.6, { rate: [0.8, 1] }),
  mini_drop: rec(many('goutte', 2), 0.7, { rate: [0.8, 1.1] }),
  mini_magic: rec('magie', 0.6),
  mini_thud: rec('sourd', 0.34, { rate: [0.7, 0.85], buzz: 20 }),
  mini_peck: { buzz: 60, voices: [rec('coup_fort', 0.6, { rate: [0.7, 0.8] }), rec('sourd', 0.7, { rate: [0.6, 0.7] })] },
  mini_puff: rec('souffle', 0.5, { rate: [1.2, 1.5] }),
  mini_wings: rec('ailes', 0.2, { rate: [1.5, 1.7] }),
  mini_push: rec(many('bois', 2), 0.4, { rate: [0.8, 0.9] }),
  mini_bird: rec(many('oiseau', 3), 0.18, { rate: [0.8, 1] }),
  mini_take: rec('ramasse', 0.6),
  // ---------------------------------------------------------------- dauphin, dans la mer de Sylvelune (game/dauphin/)
  lac_splash: { voices: [rec('bulles', 0.5, { rate: [1.2, 1.4] }), rec('souffle', 0.4, { rate: [1.2, 1.5] })] },
  lac_out: { voices: [rec(many('goutte', 2), 0.5, { rate: [0.8, 1] }), rec('souffle', 0.32, { rate: [1.5, 1.7] })] },
  lac_dash: rec('bulles', 0.35, { rate: [1.5, 1.7] }),
  lac_wrong: rec('pop', 0.5, { rate: [0.6, 0.65] }),
  lac_bump: rec('tissu', 0.6, { rate: [0.7, 0.8], buzz: 40 }),
  lac_magic: rec('magie', 0.5, { rate: [0.95, 1.05] }),
  lac_gate: rec('dalle', 0.6, { rate: [0.7, 0.8] }),
  // ---------------------------------------------------------------- la cité sous le lac (game/cite/)
  city_hoof: rec(many('goutte', 2), 0.13, { rate: [1.3, 1.8] }),
  city_grass: rec(many('pas_herbe', 3), 0.22, { rate: [0.8, 1] }),
  city_jump: rec('souffle', 0.25, { rate: [1.3, 1.5] }),
  city_splash: rec('bulle', 0.4, { rate: [0.8, 1] }),
  city_swim: rec('bulle', 0.12, { rate: [1.2, 1.6] }),
  city_flood: rec('souffle', 0.6, { rate: [0.5, 0.55], buzz: 30 }),
  city_wrong: rec('pop', 0.5, { rate: [0.6, 0.65] }),
  city_magic: rec('magie', 0.55),
  city_bells: rec('carillon', 0.5),
  // le livre magique (game/livre/)
  book_step: rec(many('pas_sable', 3), 0.16, { rate: [1.1, 1.4] }),
  book_jump: rec('souffle', 0.22, { rate: [1.3, 1.5] }),
  book_open: rec('livre_ouvre', 0.8),
  book_page: rec(many('feuilles', 2), 0.8, { rate: [0.7, 0.9] }),
  book_shut: rec('livre_ferme', 0.7),
  book_fold: rec('tissu', 0.6, { rate: [0.9, 1.2] }),
  book_rise: rec('tissu', 0.6, { rate: [0.9, 1.2], buzz: 40 }),
  book_pop: rec('pop', 0.5, { rate: [0.9, 1.1] }),
  book_tap: rec('clic', 0.5, { rate: [0.9, 1.2] }),
  book_wrong: rec('pop', 0.5, { rate: [0.55, 0.6] }),
  book_magic: rec('magie', 0.55),
  book_bells: rec('carillon', 0.5),
  book_wings: rec('ailes', 0.5, { rate: [0.9, 1.1] }),
  book_splash: rec('bulle', 0.6, { rate: [0.7, 0.8] }),
  book_ink: rec(many('gluant', 3), 0.6, { rate: [0.8, 1.1] }),
  book_cry: rec('plainte', 0.5, { rate: [1.2, 1.3] }),
  book_laugh: rec('rire', 0.4, { rate: [0.8, 0.85] }),
  book_lion: rec('rugit_0', 0.6),
  book_wolf: rec('loup', 0.6),
  book_storm: rec('tonnerre', 0.7),
  book_cat: rec('surpris', 0.3, { rate: [1.5, 1.6] }),
  book_hen: rec('oiseau_0', 0.5, { rate: [0.6, 0.65] }),
  // ---------------------------------------------------------------- la maison à l'envers (game/maison/)
  house_step: rec(many('pas_bois', 4), 0.22, { rate: [1, 1.2] }),
  house_soft: rec('tissu', 0.12, { rate: [1.3, 1.6] }),
  house_jump: rec('souffle', 0.22, { rate: [1.3, 1.5] }),
  house_land: rec('sourd', 0.3, { rate: [1.2, 1.4] }),
  house_lever: rec('levier', 0.8, { buzz: 30 }),
  house_turn: rec(many('bois', 2), 0.5, { rate: [0.5, 0.6] }),
  house_wind: rec('souffle', 0.5, { rate: [0.5, 0.6] }),
  house_umbrella: rec('tissu', 0.8, { rate: [0.8, 0.9] }),
  house_bump: rec('bloc', 0.13, { rate: [0.9, 1.6] }),
  house_ball: rec('sourd', 0.6, { rate: [0.8, 0.9] }),
  house_hic: rec('surpris', 0.6, { rate: [0.75, 0.8], buzz: 60 }),
  house_door: rec('porte_ouvre', 0.6),
  house_shut: rec('porte_ferme', 0.5),
  house_unlock: rec('verrou', 0.7),
  house_magic: rec('magie', 0.5),
  house_bells: rec('carillon', 0.5),
  house_gong: rec('cloche', 0.6),
  house_tick: rec('horloge', 0.5),
  house_clack: rec(many('metal', 2), 0.4),
  house_wrong: rec('pop', 0.5, { rate: [0.55, 0.6] }),
  house_laugh: rec('rire', 0.35, { rate: [1.3, 1.4] }),
  // ---------------------------------------------------------------- la forêt musicale (game/foret/)
  forest_grass: rec(many('pas_herbe', 3), 0.2, { rate: [0.8, 1] }),
  forest_jump: rec('souffle', 0.25, { rate: [1.3, 1.5] }),
  forest_splash: rec('bulle', 0.45, { rate: [0.7, 0.8] }),
  forest_wrong: rec('pop', 0.4, { rate: [0.55, 0.6] }),
  forest_magic: rec('magie', 0.5),
  forest_bells: rec('carillon', 0.45),
  forest_growl: rec('grogne', 0.45, { rate: [0.8, 0.95] }),
  forest_roar: rec('grogne', 0.9, { rate: [0.45, 0.5], buzz: 50 }),
  forest_laugh: rec('rire', 0.4, { rate: [0.7, 0.8] }),
  forest_yawn: rec('plainte', 0.4, { rate: [0.7, 0.8] }),
  forest_drum: rec('tambour', 0.55, { rate: [0.98, 1.02] }),
  forest_stomp: rec('tambour', 0.8, { rate: [0.55, 0.6] }),
  // ---------------------------------------------------------------- le géant endormi (game/geant/) ; son ronflement est fabriqué là-bas
  giant_step: rec(many('pas_herbe', 3), 0.16, { rate: [1.1, 1.4] }),
  giant_soft: rec(many('pas_neige', 2), 0.12, { rate: [1.2, 1.5] }),
  giant_climb: rec('feuillage', 0.2, { rate: [1.3, 1.7] }),
  giant_jump: rec('tissu', 0.35, { rate: [1.2, 1.5] }),
  giant_land: rec('sourd', 0.2, { rate: [1.2, 1.4] }),
  giant_boing: rec('bulle', 0.7, { rate: [0.7, 0.85], buzz: 25 }),
  giant_wrong: rec('pop', 0.5, { rate: [0.6, 0.65] }),
  giant_magic: rec('magie', 0.5),
  giant_wind: rec('souffle', 0.7, { rate: [0.6, 0.7], buzz: 20 }),
  giant_ouch: { buzz: [60, 40, 90], voices: [rec('tonnerre', 0.35, { rate: [0.6, 0.7] }), rec('grogne', 0.7, { rate: [0.4, 0.45] })] },
  giant_wings: rec('ailes', 0.5, { rate: [1.2, 1.5] }),
  giant_bird: rec(many('oiseau', 3), 0.6, { rate: [1.1, 1.3], buzz: 30 }),
  giant_take: rec('ramasse', 0.55),
  giant_gasp: rec('surpris', 0.4),
  giant_ding: { buzz: [40, 30, 80], voices: [rec('cloche', 0.6, { rate: [1.3, 1.3] }), rec('carillon', 0.6, { at: 0.1 })] },
  giant_tug: rec('bulle', 0.4, { rate: [0.5, 0.6], buzz: 12 }),
  // ---------------------------------------------------------------- le théâtre des ombres (game/ombres/)
  shade_step: rec(many('pas_bois', 2), 0.22, { rate: [1.1, 1.4] }),
  shade_jump: rec('tissu', 0.35, { rate: [1.2, 1.5] }),
  shade_land: rec('sourd', 0.2, { rate: [1.3, 1.6] }),
  shade_lamp: rec(many('bois', 2), 0.12, { rate: [1.3, 1.6] }),
  shade_magic: rec('magie', 0.55),
  shade_whoosh: rec('souffle', 0.35, { rate: [1, 1.3] }),
  shade_growl: rec('grogne', 0.6, { buzz: 40 }),
  shade_yap: rec('aboie_0', 0.45, { rate: [1.5, 1.7] }),
  shade_fall: rec('souffle', 0.4, { rate: [0.7, 0.8] }),
  shade_take: rec('ramasse', 0.6),
  // ---------------------------------------------------------------- la cime des étoiles, dans les arbres géants (game/arbres/)
  tree_step: rec(many('pas_herbe', 3), 0.16, { rate: [1.2, 1.5] }),
  tree_wood: rec(many('pas_bois', 2), 0.24, { rate: [1, 1.3] }),
  tree_jump: rec('tissu', 0.35, { rate: [1.2, 1.5] }),
  tree_boing: rec('bulle', 0.6, { rate: [0.8, 1] }),
  tree_wrong: rec('pop', 0.5, { rate: [0.6, 0.65] }),
  tree_magic: rec('magie', 0.55),
  tree_grab: { buzz: 15, voices: [rec('feuillage', 0.5, { rate: [1.2, 1.5] }), rec('tissu', 0.4)] },
  tree_swing: rec('souffle', 0.14, { rate: [0.9, 1.1] }),
  tree_wind: { buzz: 40, voices: [rec('souffle', 0.6, { rate: [0.45, 0.55] }), rec('feuillage', 0.5, { rate: [0.7, 0.8] })] },
  tree_rope: rec(many('bois', 2), 0.18, { rate: [0.7, 0.85] }),
  tree_ouch: rec('tissu', 0.7, { rate: [0.6, 0.7], buzz: 60 }),
  tree_land: rec(many('feuilles', 2), 0.25, { rate: [1.1, 1.4] }),
  tree_owl: rec('hibou', 0.5),
  tree_take: rec('ramasse', 0.6),
  bark: rec(many('aboie', 2), 0.4, { rate: [1.25, 1.4] }),
};

/** Voix d'un monstre battu, selon son image. */
const CRIES = {
  goo: ['blob', 'jelly', 'toad'], beast: ['wolf', 'lavawolf'], boar: ['boar'], small: ['squirrel', 'rat', 'shroom', 'imp'], wings: ['flyer', 'bat', 'vulture', 'firebat'], bee: ['wasp'],
  hiss: ['snake', 'scorpion'], ghost: ['ghost', 'mummy', 'wisp'], bones: ['skeleton', 'crab'], metal: ['armor'], stone: ['golem'], snow: ['snowman', 'penguin'], water: ['eel', 'lantern', 'tentacle'], human: ['thief'],
};
const ROARS = { boss: 'goo', yeti: 'big', ronce: 'wood', masque: 'laugh', minotaure: 'bull', worm: 'sand', kraken: 'sea', morgor: 'dark', gobelune: 'goo', orageon: 'storm', malombre: 'laugh' };
export const cryOf = Object.fromEntries([
  ...Object.entries(CRIES).flatMap(([cry, sprites]) => sprites.map((s) => [s, `cry_${cry}`])),
  ...Object.entries(ROARS).map(([s, r]) => [s, `roar_${r}`]),
]);

/** Bruit de pas d'une tuile (null : aucun, sous l'eau ou sur la glace où l'on glisse). */
export function stepOf(tile, def) {
  if (!tile || def.underwater || tile === 'ice') return null;
  if (/snow|igloo/.test(tile)) return 'step_snow';
  if (/sand|ash/.test(tile)) return 'step_sand';
  if (/^(floor|floor_alt|red_mushroom)$/.test(tile)) return 'step_grass';
  if (/bridge|pier|oak|shop|house|ladder|^door/.test(tile) && tile !== 'lava_bridge') return 'step_wood';
  if (tile === 'lily') return 'step_grass';
  if (/^(path|carpet)$/.test(tile)) return 'step_sand';
  return 'step_stone';
}

// ------------------------------------------------------------------ ambiances
const BIRDS = { files: many('oiseau', 3), every: [7, 18], vol: 0.16, rate: [0.95, 1.05] };
const DRIPS = { files: many('goutte', 2), every: [3, 9], vol: 0.3, rate: [0.85, 1.1] };
const GULLS = { files: many('mouette', 2), every: [8, 20], vol: 0.18, rate: [0.95, 1.05] };
const under = { loops: [['fond_vent', 0.07]], spots: [DRIPS] };

export const SCAPES = {
  prebois: { loops: [['fond_foret', 0.3]], spots: [BIRDS] },
  souterrains: under,
  givre: { loops: [['fond_vent', 0.3]], spots: [{ files: ['loup'], every: [40, 90], vol: 0.07 }] },
  givre_temple: { loops: [['fond_vent', 0.14]], spots: [{ files: ['glace'], every: [9, 22], vol: 0.2, rate: [0.8, 1] }] },
  seve: { loops: [['fond_foret', 0.34]], spots: [BIRDS, { files: ['feuillage'], every: [9, 20], vol: 0.2 }, { files: ['hibou'], every: [30, 60], vol: 0.14 }] },
  seve_chene: { loops: [['fond_vent', 0.08]], spots: [{ files: ['coffre_grince'], every: [14, 30], vol: 0.12, rate: [0.55, 0.7] }, { files: ['feuillage'], every: [8, 18], vol: 0.14 }] },
  sylve: { loops: [['fond_foret', 0.22], ['fond_eau', 0.05]], spots: [BIRDS, { files: ['carillon'], every: [16, 34], vol: 0.07, rate: [1.1, 1.4] }, { files: ['hibou'], every: [40, 80], vol: 0.12 }] },
  sylve_malombre: { loops: [['fond_vent', 0.11]], spots: [{ files: ['souffle'], every: [10, 22], vol: 0.09, rate: [0.45, 0.6] }] },
  sylve_iles: { loops: [['fond_vent', 0.16]], spots: [{ ...BIRDS, every: [12, 30], vol: 0.1 }, { files: ['souffle'], every: [9, 20], vol: 0.1, rate: [0.5, 0.7] }] },
  sylve_plage: { loops: [['fond_mer', 0.3]], spots: [GULLS, { files: ['carillon'], every: [18, 36], vol: 0.06, rate: [1.1, 1.4] }] },
  sylve_marais: { loops: [['fond_nuit', 0.12], ['fond_eau', 0.07]], spots: [{ files: many('gluant', 3), every: [6, 15], vol: 0.1, rate: [0.5, 0.75] }, { files: ['bulles'], every: [8, 20], vol: 0.12, rate: [0.6, 0.9] }, { files: ['hibou'], every: [30, 60], vol: 0.12 }] },
  aurore: { loops: [['fond_nuit', 0.13], ['fond_eau', 0.04]], spots: [{ files: ['hibou'], every: [16, 38], vol: 0.16 }] },
  aurore_egouts: { loops: [['fond_eau', 0.12]], spots: [DRIPS] },
  temps: { loops: [['fond_vent', 0.1]], spots: [{ files: ['horloge'], every: [10, 24], vol: 0.12 }] },
  temps_arene: { loops: [['fond_vent', 0.14]] },
  soleil: { loops: [['fond_vent', 0.22]], spots: [{ files: ['siffle'], every: [25, 60], vol: 0.05, rate: [0.8, 0.9] }] },
  soleil_dune: { loops: [['fond_vent', 0.34]] },
  soleil_temple: under,
  marees: { loops: [['fond_mer', 0.34]], spots: [GULLS] },
  marees_fond: { loops: [['fond_abysses', 0.4]], spots: [{ files: ['bulles', 'bulle'], every: [5, 12], vol: 0.16, rate: [0.7, 1] }] },
  volcan: { loops: [['fond_feu', 0.4], ['fond_vent', 0.08]], spots: [{ files: ['tonnerre'], every: [18, 45], vol: 0.3, rate: [0.7, 0.8] }] },
  volcan_chateau: { loops: [['fond_feu', 0.3], ['fond_vent', 0.06]] },
};
const HOME = { loops: [['fond_feu', 0.2]] }; // boutiques et maisons : le feu de la cheminée

/** Ambiance sonore d'une carte. */
export const scapeFor = (mapId, def) => (INTERIORS.has(mapId) ? HOME : SCAPES[def.level] ?? null);

/** Tous les enregistrements utilisés. */
export const usedFiles = () => {
  const out = new Set();
  const see = (s) => { (s.files ?? []).forEach((f) => out.add(f)); (s.voices ?? []).forEach(see); };
  Object.values(SFX).forEach(see);
  for (const s of [...Object.values(SCAPES), HOME]) { (s.loops ?? []).forEach(([f]) => out.add(f)); (s.spots ?? []).forEach(see); }
  return out;
};
