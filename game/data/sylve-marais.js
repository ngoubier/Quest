// SYLVELUNE, étape 3 — le marais aux chaudrons : une carte à l'est de la forêt, et la clairière du crapaud géant.
// Nouveau sort : Métamorphose (gameplay/actors/shape.js). En petit renard, on marche sur les nénuphars et on entre dans les terriers.
// Nouvelle potion : la plume, qui fait flotter au-dessus de la vase. Boss : Gobe-Lune, que seul le sort Lévitation retourne.
import { changeShape, drinkFeather } from '../../gameplay/index.js';

export const MARAIS_ITEMS = {
  spell_fox: {
    icon: 'spell_fox',
    name: 'baguette de renard',
    description: 'Lance le sort Métamorphose ({b:item}) : tu deviens un petit renard. Il marche sur les nénuphars et se glisse dans les terriers.',
    role: 'Te change en petit renard',
    family: 'magic',
    quest: true,
    shape: true, // se lance aussi sous forme de renard
    tool: changeShape,
  },
  silver_lily: { icon: 'silver_lily', name: 'nénuphar d’argent', plural: 'nénuphars d’argent', description: 'Une fleur qui flotte et qui brille. Il en tombe des gouttes d’argent, pour les potions.', max: 8, quest: true },
  gold_moss: { icon: 'gold_moss', name: 'mousse d’or', plural: 'mousses d’or', description: 'Elle ne pousse que dans les cachettes des renards. On la réduit en poudre dorée.', max: 4, quest: true },
  feather_potion: { icon: 'feather_potion', name: 'potion de plume', plural: 'potions de plume', description: 'Bois-la, et tu flottes au-dessus de la vase pendant 16 secondes.', max: 3, use: drinkFeather },
  toadlet: { icon: 'toadlet', name: 'petit crapaud', plural: 'petits crapauds', description: 'Un des petits de Barbotin. Il fait « croâ » dans ta poche.', max: 5, quest: true },
  phoenix_feather: { icon: 'phoenix_feather', name: 'plume de phénix', description: 'Elle est toute chaude. Elle pointe toujours vers le ciel, comme si elle voulait rentrer chez elle...', quest: true },
};

export const MARAIS_QUESTS = [
  {
    id: 'marais',
    difficulty: 3,
    kind: 'main',
    title: 'Le crapaud qui avala la lune',
    won: 'Tu as libéré le marais aux chaudrons.',
    steps: [
      {
        goal: 'Retrouver Mère Roselle, dans le marais',
        done: 'sy_roselle',
        hints: ['Le marais est à l’est de la forêt. Suis le grand chemin, devant la tour d’Ondin, jusqu’au bout.', 'Sa cabane est tout près de l’entrée du marais, vers le nord.'],
      },
      {
        goal: 'Cueillir des nénuphars d’argent ({item:silver_lily/4}) et de la mousse d’or ({item:gold_moss/2})',
        done: [{ item: 'silver_lily', count: 4 }, { item: 'gold_moss', count: 2 }],
        hints: [
          'Les nénuphars d’argent flottent au milieu de l’eau. Deviens un renard ({b:item}) : les grandes feuilles te porteront.',
          'La mousse d’or pousse au bout des terriers. Il y en a un au nord de la cabane, et un autre au sud, de l’autre côté de l’eau.',
          'Pour prendre la baguette de renard, garde appuyé : {b:item}.',
        ],
      },
      {
        goal: 'Préparer la potion de plume, dans le chaudron de Mère Roselle',
        done: { item: 'feather_potion' },
        hints: ['Le chaudron est à côté de sa cabane. Lis bien la recette, puis mesure les gouttes et les pincées.'],
      },
      {
        goal: 'Traverser la vase, puis libérer le crapaud géant',
        done: 'gobelune_defeated',
        hints: [
          'La vase est à l’est, de l’autre côté de l’eau. Juste avant d’y entrer, ouvre ton sac et bois la potion de plume.',
          'Dans la vase, contourne les arbres : d’abord vers le sud, puis vers le nord. Plus de potion ? Le chaudron est à toi.',
          'Contre Gobe-Lune, l’épée rebondit. Prends la baguette de plume : le sort Lévitation le retourne !',
        ],
      },
      { goal: 'Raconter tout cela à Mère Roselle', done: 'sy_marsh', hints: ['Un terrier, près de la clairière, ramène tout droit à sa cabane.'] },
    ],
    rewards: [{ maxHp: 2 }, { give: 'coin', count: 30 }, { toast: 'Le marais est libre ! Ta vie maximale augmente.' }],
  },
  {
    id: 'crapotins',
    difficulty: 2,
    kind: 'side',
    title: 'Les petits de Barbotin',
    steps: [
      {
        goal: 'Retrouver les petits crapauds ({item:toadlet}/5)',
        done: { item: 'toadlet', count: 5 },
        hints: ['Deux sont sur les îles, au milieu de l’eau. Un renard peut y aller !', 'Un autre a suivi un terrier, au nord. Les deux derniers se cachent derrière des buissons, tout au sud.'],
      },
      { goal: 'Les ramener à Barbotin', done: 'sy_toadlets' },
    ],
  },
];

// ----------------------------------------------------------------- potion
export const FEATHER_RECIPE = {
  id: 'feather',
  name: 'Potion de plume',
  icon: 'feather_potion',
  color: '#8ad8ff',
  when: 'sy_roselle',
  needs: { silver_lily: 4, gold_moss: 2 },
  parts: [
    { icon: 'silver_lily', one: 'goutte d’argent', many: 'gouttes d’argent' },
    { icon: 'gold_moss', one: 'pincée d’or', many: 'pincées d’or' },
  ],
  tables: {
    young: [[1, 3, 1, 2], [1, 2, 2, 3], [1, 4, 2, 2]],
    mid: [[2, 8, 6, 4], [6, 12, 18, 3], [4, 16, 12, 2]],
    old: [[4, 12, 8, 6], [2, 14, 10, 3], [6, 24, 18, 4]],
  },
  gives: 'feather_potion',
  count: 2,
  max: 2,
  after: [{ say: 'La potion est si légère que les fioles essaient de s’envoler ! Bois-la au bord de la vase, pas avant.', speaker: 'Mère Roselle' }],
};

// ----------------------------------------------------------------- habitants
const ROSELLE = {
  type: 'npc',
  name: 'Mère Roselle, la sorcière du marais',
  role: 'quest',
  involved: ['marais'],
  sprite: 'roselle',
  dialogue: [
    {
      when: { quest: 'marais', step: 0 },
      do: [
        {
          say: [
            'Tiens, tiens ! Un petit renard qui marche debout ! Ondin m’a prévenue. Moi, c’est Roselle. J’ai le nez vert, mais le cœur tendre.',
            'Une nuit, Malombre est venu dans mon marais. Il a jeté la lumière des lanternes dans la gueule de Gobe-Lune, mon gros crapaud.',
            'Depuis, Gobe-Lune gronde, il brille de l’intérieur, et il ne reconnaît plus personne. Il est derrière la vase, à l’est.',
            'La vase avale tout ce qui est lourd. Il te faut une potion de plume ! Rapporte-moi 4 nénuphars d’argent et 2 mousses d’or.',
          ],
        },
        { setFlag: 'sy_roselle' },
        { say: 'Les nénuphars sont sur l’eau, la mousse au fond des terriers. Pour un renard, c’est une promenade !' },
      ],
    },
    { when: { quest: 'marais', step: 1 }, do: [{ say: ['4 nénuphars d’argent, sur l’eau. 2 mousses d’or, au bout des terriers. Tu en as {item:silver_lily} et {item:gold_moss}.', 'Un terrier s’ouvre au nord de ma cabane. L’autre est au sud, sur la rive d’en face.'] }] },
    { when: { quest: 'marais', step: 2 }, do: [{ say: 'Quelle belle récolte ! Le chaudron bout déjà. À toi de mesurer : trop de gouttes, et c’est le nuage vert !' }] },
    {
      when: { quest: 'marais', step: 3 },
      do: [{ say: ['Bois la potion au bord de la vase, à l’est. Elle dure 16 secondes : contourne les arbres sans traîner.', 'Gobe-Lune est trop lourd et trop dur pour ton épée. Mais un crapaud, ça déteste s’envoler... Tu vois ce que je veux dire ?'] }],
    },
    {
      when: { quest: 'marais', step: 4 },
      do: [
        {
          say: [
            'J’ai entendu son rire d’ici ! Mon Gobe-Lune, mon gros patapouf... Tu me l’as rendu.',
            'Et Malombre s’est enfui vers les îles qui flottent au-dessus des nuages ? Alors garde bien cette plume de phénix. Elle connaît le chemin.',
            'Voilà pour toi : une gorgée de ma soupe d’étoiles. Elle rend plus fort. Et elle a meilleur goût qu’elle n’en a l’air !',
            'Tu entends ce grondement ? Ce n’est pas l’orage : c’est la montagne qui ronfle ! Un géant y dort. Va donc voir : cherche « Le géant endormi » sur ta carte.',
          ],
        },
        { setFlag: 'sy_marsh' },
      ],
    },
    { when: { quest: 'marais', status: 'none' }, do: [{ say: 'Chut ! Tu vas réveiller mes chaudrons.' }] },
    { do: [{ say: ['Les lucioles sont revenues, et Gobe-Lune ronfle comme avant. Tout va bien.', 'Mon chaudron est à toi : 4 nénuphars d’argent et 2 mousses d’or pour deux potions de plume.'] }] },
  ],
};

// Un calcul selon l'âge : une différence, une multiplication, puis deux étapes.
const family = [
  { say: 'Croâ ! C’est juste ! Mes petits, dites merci !' },
  { take: 'toadlet', count: 5 },
  { setFlag: 'sy_toadlets' },
  { give: 'coin', count: 25, announce: true },
  { give: 'hint', count: 2, announce: true },
];
const sum = (ask, good, wrong, help) => ({ ask, choices: [good, wrong[0], wrong[1]].map((label) => ({ label, do: label === good ? family : [{ say: help }] })) });
const BARBOTIN = {
  type: 'npc',
  name: 'Barbotin, le vieux crapaud',
  role: 'quest',
  gives: ['crapotins'],
  sprite: 'crapaud',
  dialogue: [
    {
      when: { quest: 'crapotins', status: 'none' },
      do: [
        {
          ask: 'Croâ ! Mes cinq petits sont partis jouer, et je n’ai plus de bonnes jambes. Tu les retrouves ?\nQuête : {level:crapotins}',
          choices: [
            { label: 'Oui', do: [{ startQuest: 'crapotins' }, { say: 'Merci ! Un conseil de crapaud : si tu cherches quelque chose, c’est toujours au dernier endroit où tu regardes.' }] },
            { label: 'Non', do: [{ say: 'Croâ... Un conseil de crapaud : ne mets jamais ta soupe dans tes bottes.' }] },
          ],
        },
      ],
    },
    {
      when: { quest: 'crapotins', step: 1 },
      do: [
        { say: 'Un, deux, trois, quatre, cinq... Ils sont tous là ! Mais le soir, je m’embrouille toujours dans mes comptes.' },
        {
          if: { age: 10 },
          then: [sum('Chacun de mes 5 petits mange 3 mouches par jour. Combien de mouches il leur faut pour 4 jours ?', '60 mouches', ['15 mouches', '12 mouches'], 'Cherche d’abord pour un seul jour : 5 fois 3 mouches. Ensuite, il y a 4 jours !')],
          else: [
            {
              if: { age: 8 },
              then: [sum('Mes 5 petits ont 4 pattes chacun. Combien de pattes je dois laver ce soir ?', '20 pattes', ['9 pattes', '16 pattes'], 'Compte de 4 en 4 : un petit, 4 pattes. Deux petits, 8 pattes... Continue jusqu’à 5 !')],
              else: [sum('J’ai 5 petits. 2 dorment déjà. Combien sont encore réveillés ?', '3 petits', ['2 petits', '7 petits'], 'Montre 5 doigts, puis plies-en 2. Combien de doigts restent levés ?')],
            },
          ],
        },
      ],
    },
    { when: { quest: 'crapotins', status: 'active' }, do: [{ say: 'Tu en as {item:toadlet} sur 5. Un conseil de crapaud : un renard passe là où les bottes ne passent pas.' }] },
    { do: [{ say: 'Ils dorment tous les cinq. Un conseil de crapaud : quand tout va bien, assieds-toi et écoute la pluie.' }] },
  ],
};

const SHUT = 'sy_shortcut';
const wisp = { type: 'enemy', kind: 'wisp', sprite: 'wisp', hp: 1, speed: 30, behavior: 'chase', sight: 62 };
const heart = { type: 'pickup', item: 'heart' };

export const MARAIS_MAPS = {
  sylve_marais: {
    name: 'Le marais aux chaudrons',
    travel: true, // dehors : la carte de Sylvelune permet de voyager
    level: 'sylve_marais',
    region: 'sylve',
    camera: 'follow',
    legend: { '.': 'floor', ',': 'floor_alt', '=': 'path', T: 'forest_tree', '~': 'river', b: 'bush', o: 'lily', v: 'bog' },
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTT..t.m.TTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTT2.....TTTTTTTTTTTT',
      'TTTTTT...1..TTTTTTTTTTTT.m.TTTTTTTTTTTTT',
      'TTTTTT....b.~~~~~~~~~~TTTTTTTTTTTTTTTTTT',
      'TTTTT........~~so~~~~~....TTTTTTTTTTTTTT',
      'TT............~~o~~~~.....TTTTTTTTTTTTTT',
      'TT............~.t.~~......vvTvvvT....TTT',
      'TT.6.........~s...~~..k....vTvvvT....TTT',
      'TTT....=....~~~~oos~~.....vvTvvvv....5TT',
      'TTT....=R.C..~~~o~~~~~...vvvTvvvv....TTT',
      'TT.....=......~~ooo~~..h..vvTvTvv.....TT',
      'T...S..=......ooo~oo......vvTvTvv======E',
      'W=========...oo~~~o~......vvTvTvv.....TT',
      'TTT.........~~oo~~s~~.....vvTvTvv.....TT',
      'TTT.........~~~o~~~~~~....vvvvTvv..k..TT',
      'TT.......B...~~oo~~~~~..kvvvvvTvv.....TT',
      'TT............~~o~~~~.....vTvvTvv..h..TT',
      'TT............~~...~...b...TvvTvv..w.TTT',
      'TT..b......w.~~~.t.o...bt.TTTTTTTTTTTTTT',
      'TTT.........~~~~~~~s~.....TTTTTTTTTTTTTT',
      'TTTTTTbb....~~~~~~~~~~..3.T.4....TTTTTTT',
      'TTTTT.t......~~~~~~~~~TTTTT....m.TTTTTTT',
      'TTTTT.........TTTTTTTTTTTTT......TTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    ],
    objects: {
      W: { type: 'warp', tile: 'path', to: 'sylve', at: [44, 14], facing: 'left' },
      E: { type: 'warp', tile: 'path', to: 'sylve_mare', at: [1, 5], facing: 'right' },
      R: ROSELLE,
      B: BARBOTIN,
      C: { type: 'cauldron', recipes: [FEATHER_RECIPE], idle: 'Un chaudron tout cabossé. Il chantonne. Demande d’abord à Mère Roselle !' },
      S: { type: 'sign', text: ['LE MARAIS AUX CHAUDRONS. Au nord : Mère Roselle, sorcière. Frapper avant d’entrer, essuyer ses pattes.', 'À l’est : la vase. Ne pas marcher dessus. Vraiment.'] },
      1: { type: 'burrow', link: 'nord', out: 'down' },
      2: { type: 'burrow', link: 'nord', out: 'right' },
      3: { type: 'burrow', link: 'sud', out: 'up' },
      4: { type: 'burrow', link: 'sud', out: 'down' },
      5: { type: 'burrow', link: 'retour', out: 'left' },
      6: { type: 'burrow', link: 'retour', out: 'right', shutBy: SHUT },
      s: { type: 'pickup', tile: 'lily', item: 'silver_lily', persist: false },
      m: { type: 'pickup', item: 'gold_moss', persist: false },
      t: { type: 'pickup', item: 'toadlet', when: { quest: 'crapotins', status: 'active' } },
      k: { type: 'enemy', kind: 'toad', sprite: 'toad', hp: 2, speed: 30, behavior: 'hopper', sight: 84 },
      w: wisp,
      h: heart,
    },
  },
  sylve_mare: {
    name: 'La clairière aux chaudrons',
    level: 'sylve_marais',
    region: 'sylve',
    camera: 'rooms',
    legend: { '.': 'floor', ',': 'floor_alt', '=': 'path', T: 'forest_tree', '~': 'river', o: 'lily' },
    rows: [
      'TTTTTTTTTTTTTTTT',
      'T~~~........~~~T',
      'T~~....P.....~~T',
      'T~............~T',
      'T........M.....T',
      'W==......G...A.T',
      'T..............T',
      'T~............~T',
      'T~~....h.....~~T',
      'T~~~........~~~T',
      'TTTTTTTTTTTTTTTT',
    ],
    objects: {
      W: { type: 'warp', tile: 'path', to: 'sylve_marais', at: [38, 13], facing: 'left' },
      G: {
        type: 'boss',
        name: 'Gobe-Lune',
        sprite: 'gobelune',
        hp: 6,
        flag: 'gobelune_defeated',
        meltWith: 'lift',
        shots: 'mud',
        moves: ['tongue', 'leap', 'volley'],
        rest: 1.3,
        shieldText: '« CROÂÂÂ ! Repose-moi par terre ! Non ? Alors réponds à ma question ! »',
        resistText: 'L’épée rebondit sur son gros dos. Soulève-le, avec le sort Lévitation !',
        defeatedText: 'Gobe-Lune recrache la lumière du marais : il est libre !',
      },
      P: {
        type: 'npc',
        name: 'Gobe-Lune, le crapaud géant',
        sprite: 'gobedoux',
        showWhen: 'gobelune_defeated',
        dialogue: [{ do: [{ say: ['Gobe-Lune te lèche la joue, du menton jusqu’au front. C’est chaud, et ça colle.', 'Il a l’air très content. Et très désolé.'] }] }],
        echo: [{ do: [{ say: ['Croââ. J’avais une lune dans le ventre. Ça chatouille, et ça empêche de dormir.', 'Le sort qui soulève, c’était rigolo. On recommence quand tu veux. Mais doucement.'] }] }],
      },
      M: {
        type: 'apparition',
        sprite: 'malombre',
        name: 'Malombre',
        flag: 'sy_malombre2',
        when: 'gobelune_defeated',
        near: 200,
        say: ['Mon beau crapaud ! Tu me le paieras, {player} !', 'Garde ton marais, il sent la soupe. Mes îles flottent au-dessus des nuages : là-haut, aucun renard ne me trouvera !'],
      },
      A: { type: 'chest', item: 'phoenix_feather', appearWhen: 'gobelune_defeated' },
      h: heart,
    },
  },
};
