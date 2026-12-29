// Fabrique game/sons/*.mp3 à partir des enregistrements d'origine (voir game/sons/CREDITS.md). Pas lancé à la publication.
//   node tools/build-sounds.mjs <dossier public/sounds du paquet npm game-sound-effects 0.2.6>
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, readdirSync } from 'node:fs';

const SRC = process.argv[2];
const OUT = new URL('../game/sons/', import.meta.url).pathname;
const K = { r: 'rpg-audio', i: 'impact-sounds', u: 'interface-sounds', s: 'sci-fi-sounds', o: 'opengameart', f: 'freesound' };
const path = (s) => `${SRC}/${K[s[0]]}/${s.slice(2)}.mp3`;

// nom : [origine, début (s), durée (s), grave coupé sous (Hz)]
export const EFFECTS = {
  ...Object.fromEntries([['herbe', 'grass'], ['neige', 'snow'], ['bois', 'wood'], ['pierre', 'concrete']].flatMap(([fr, en]) => [0, 1, 2, 3].map((n) => [`pas_${fr}_${n}`, [`i:footstep_${en}_00${n}`, 0, 0.32]]))),
  pas_sable_0: ['i:footstep_carpet_000'], pas_sable_1: ['i:footstep_carpet_001'], pas_sable_2: ['i:footstep_carpet_003'],
  epee_0: ['r:knifeSlice'], epee_1: ['r:knifeSlice2', 0.2],
  coup_0: ['i:impactPunch_medium_000'], coup_1: ['i:impactPunch_medium_001'], coup_2: ['i:impactPunch_medium_002'],
  coup_fort: ['i:impactPunch_heavy_001'], tissu: ['r:cloth2'],
  feuilles_0: ['o:leaves-1'], feuilles_1: ['o:leaves-3'],
  pieces_0: ['r:handleCoins'], pieces_1: ['r:handleCoins2'],
  ramasse: ['r:handleSmallLeather'],
  coffre_grince: ['r:creak1'], coffre_ouvre: ['r:doorOpen_1'], porte_ouvre: ['r:doorOpen_2', 0, 0.9], porte_ferme: ['r:doorClose_4'],
  serrure: ['o:unlock-3'], verrou: ['r:metalLatch'], dalle: ['r:metalClick'], levier: ['o:lever-1'], chaine: ['o:chain-3'],
  metal_0: ['i:impactMetal_heavy_001'], metal_1: ['i:impactPlate_heavy_002'], bouclier: ['o:clang-3', 0, 0.9], cloche: ['i:impactBell_heavy_000'],
  pierre_0: ['i:impactMining_002'], pierre_1: ['i:impactMining_003'], bloc: ['r:doorClose_4'],
  verre: ['i:impactGlass_heavy_000'], bois_0: ['i:impactWood_light_000'], bois_1: ['i:impactWood_light_002'],
  livre_ouvre: ['o:page_turn-1'], livre_ferme: ['r:bookClose'],
  lance_0: ['o:whoosh-2'], lance_1: ['o:whoosh-5'], souffle: ['o:whoosh-4', 0, 0.7], arc: ['o:spring-3'],
  feu: ['o:portal-1'], bulle: ['o:bubbles-5'], creuse: ['o:dig-1', 0, 0.35], explosion: ['s:explosionCrunch_000'], sourd: ['s:lowFrequency_explosion_001'],
  tambour: ['o:drum-3', 0, 0.8, 30], carillon: ['o:chime-4'], magie: ['o:magic-4'], chute: ['o:whoosh-1', 0, 1],
  clic: ['u:drop_002'], clic_ok: ['u:drop_003'], clic_non: ['u:back_004'],
  // voix
  gluant_0: ['o:squish-1'], gluant_1: ['o:squish-3'], gluant_2: ['o:squish-4'], grogne: ['o:roar-5'], ailes: ['o:wing_flap-2'], abeille: ['f:bee-3', 0.9, 0.8],
  sanglier: ['f:pig-2', 0, 0.7], siffle: ['o:hiss-1'], plainte: ['o:zombie-5'], pop: ['o:pop-2'], bulles: ['o:bubbles-2'], surpris: ['f:gasp-2'],
  rugit_0: ['o:roar-1'], rugit_1: ['o:roar-2'], rugit_2: ['o:roar-3'], rire: ['o:laugh-1'], aboie_0: ['o:dog-1'], aboie_1: ['o:dog-3'],
  // autour du héros, de temps en temps
  oiseau_0: ['o:bird-1', 0, 2.2], oiseau_1: ['o:bird-2', 0, 1.6], oiseau_2: ['o:bird-4'], hibou: ['f:owl-1', 0.3, 1.6], mouette_0: ['o:seagull-4', 0, 0.8, 300], mouette_1: ['o:seagull-5', 0, 1.1, 300],
  goutte_0: ['f:drip-2', 0, 0.7], goutte_1: ['f:drip-4', 0, 0.7], glace: ['o:ice-2'], horloge: ['o:clock_tick-1', 0, 3.1], feuillage: ['o:leaves-5'], loup: ['f:wolf_howl-1', 0.4, 4.4], tonnerre: ['o:thunder-1', 0.8, 3.2],
};
// Fonds sonores, joués en boucle : le jeu fond la fin dans le début (engine/audio/Soundscape.js).
export const LOOPS = { fond_foret: 'o:forest-2', fond_vent: 'o:wind-4', fond_nuit: 'o:crickets-1', fond_eau: 'o:water_flow-3', fond_feu: 'o:campfire-1' };

if (SRC) {
  const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (f.endsWith('.mp3')) rmSync(OUT + f);
  const enc = (rate) => ['-ac', '1', '-ar', '32000', '-b:a', rate, '-map_metadata', '-1', '-fflags', '+bitexact'];
  for (const [name, [from, start = 0, len = 9, low = 50]] of Object.entries(EFFECTS)) {
    // fin adoucie : jamais de coupure nette
    ff(['-ss', String(start), '-t', String(len), '-i', path(from), '-af', `highpass=f=${low},areverse,silenceremove=start_periods=1:start_threshold=-55dB,afade=d=0.05,areverse`, ...enc('48k'), `${OUT}${name}.mp3`]);
  }
  for (const [name, from] of Object.entries(LOOPS)) ff(['-i', path(from), '-af', 'highpass=f=70', ...enc('48k'), `${OUT}${name}.mp3`]);
  // la mer : quatre vagues qui se chevauchent
  const waves = [['ocean_wave-1', 0], ['ocean_wave-4', 2.6], ['ocean_wave-2', 5.4], ['ocean_wave-1', 6.8], ['ocean_wave-3', 9.4], ['ocean_wave-4', 11]];
  ff([...waves.flatMap(([w]) => ['-i', path(`o:${w}`)]), '-filter_complex', `${waves.map(([, t], i) => `[${i}]adelay=${t * 1000}:all=1[a${i}]`).join(';')};${waves.map((_, i) => `[a${i}]`).join('')}amix=inputs=${waves.length}:normalize=0:duration=longest,highpass=f=70`, ...enc('48k'), `${OUT}fond_mer.mp3`]);
  // sous l'eau : le courant, étouffé, et des bulles
  ff(['-i', path('o:water_flow-3'), '-i', path('o:bubbles-1'), '-filter_complex', '[0]lowpass=f=320,volume=1.6[a];[1]lowpass=f=900,volume=0.7,adelay=1200:all=1[b];[a][b]amix=inputs=2:normalize=0:duration=first', ...enc('48k'), `${OUT}fond_abysses.mp3`]);
}
