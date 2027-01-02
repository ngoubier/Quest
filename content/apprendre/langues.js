// LES JEUX DE LANGUE du mode Apprendre : verbes à conjuguer, phrases du train, mots de la maison en anglais.
// Les écrans : game/apprendre/langues.js ; les dessins : dessins-langues.js.

// ------------------------------------------------ la conjugaison
// Présent : six formes, « | » sépare le radical de la terminaison. Imparfait et futur : le radical seul.
// [id, infinitif, suite de la phrase, dessin, présent, radical imparfait, radical futur, participe, auxiliaire, niveau]
export const VERBES = [
  ['etre', 'être', 'en retard', '⏰', 'suis,es,est,sommes,êtes,sont', 'ét', 'ser', 'été', 'a', 0],
  ['avoir', 'avoir', 'de la chance', '🍀', 'ai,as,a,avons,avez,ont', 'av', 'aur', 'eu', 'a', 0],
  ['aller', 'aller', 'à la plage', '🏖️', 'vais,vas,va,allons,allez,vont', 'all', 'ir', 'allé', 'e', 1],
  ['faire', 'faire', 'du vélo', '🚲', 'fai|s,fai|s,fai|t,fais|ons,faites,font', 'fais', 'fer', 'fait', 'a', 1],
  ['chanter', 'chanter', 'sous la douche', '🚿', 'chant|e,chant|es,chant|e,chant|ons,chant|ez,chant|ent', 'chant', 'chanter', 'chanté', 'a', 0],
  ['jouer', 'jouer', 'au ballon', '⚽', 'jou|e,jou|es,jou|e,jou|ons,jou|ez,jou|ent', 'jou', 'jouer', 'joué', 'a', 0],
  ['manger', 'manger', 'à la cantine', '🍽️', 'mang|e,mang|es,mang|e,mange|ons,mang|ez,mang|ent', 'mange/mang', 'manger', 'mangé', 'a', 1],
  ['lancer', 'lancer', 'la balle', '🥎', 'lanc|e,lanc|es,lanc|e,lanç|ons,lanc|ez,lanc|ent', 'lanç/lanc', 'lancer', 'lancé', 'a', 1],
  ['finir', 'finir', 'à midi', '🕛', 'fini|s,fini|s,fini|t,finiss|ons,finiss|ez,finiss|ent', 'finiss', 'finir', 'fini', 'a', 2],
  ['choisir', 'choisir', 'un livre', '📚', 'choisi|s,choisi|s,choisi|t,choisiss|ons,choisiss|ez,choisiss|ent', 'choisiss', 'choisir', 'choisi', 'a', 2],
  ['dire', 'dire', 'bonjour', '👋', 'di|s,di|s,di|t,dis|ons,dites,dis|ent', 'dis', 'dir', 'dit', 'a', 2],
  ['venir', 'venir', 'à l’école', '🏫', 'vien|s,vien|s,vien|t,ven|ons,ven|ez,vienn|ent', 'ven', 'viendr', 'venu', 'e', 2],
  ['voir', 'voir', 'la mer', '🌊', 'voi|s,voi|s,voi|t,voy|ons,voy|ez,voi|ent', 'voy', 'verr', 'vu', 'a', 2],
  ['prendre', 'prendre', 'le train', '🚆', 'prend|s,prend|s,prend,pren|ons,pren|ez,prenn|ent', 'pren', 'prendr', 'pris', 'a', 2],
  ['pouvoir', 'pouvoir', 'nager', '🏊', 'peu|x,peu|x,peu|t,pouv|ons,pouv|ez,peuv|ent', 'pouv', 'pourr', 'pu', 'a', 2],
  ['vouloir', 'vouloir', 'une glace', '🍦', 'veu|x,veu|x,veu|t,voul|ons,voul|ez,veul|ent', 'voul', 'voudr', 'voulu', 'a', 2],
].map(([id, inf, suite, im, pr, imp, fut, pp, aux, cl]) => ({ id, inf, suite, im, pr: pr.split(','), imp: imp.split('/'), fut, pp, aux, cl }));
export const GROUPES_V = [['Les quatre plus utiles', 0, 4], ['Ils finissent par -er', 4, 8], ['Comme finir', 8, 10], ['Les rebelles', 10, 16]];
export const PRONOMS = ['je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles'], RANG = { je: 0, tu: 1, il: 2, elle: 2, on: 2, nous: 3, vous: 4, ils: 5, elles: 5 };
export const TEMPS = { imp: ['Avant', 'imparfait', 1], pc: ['Hier', 'passé composé', 2], pr: ['Maintenant', 'présent', 0], fut: ['Demain', 'futur', 1] };
const TERM = { imp: ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'], fut: ['ai', 'as', 'a', 'ons', 'ez', 'ont'] };
const AUX = { a: ['ai', 'as', 'a', 'avons', 'avez', 'ont'], e: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'] };

// rend [début, terminaison]. Dans les dessins : « je » est un garçon, « tu » une fille, « nous », « vous » et « ils » un garçon et une fille.
export function conjugue(v, t, p) {
  const r = RANG[p];
  if (t === 'pr') { const [a, b = ''] = v.pr[r].split('|'); return [a, b]; }
  if (t === 'imp') return [v.imp[r === 3 || r === 4 ? v.imp.length - 1 : 0], TERM.imp[r]];
  if (t === 'fut') return [v.fut, TERM.fut[r]];
  return [`${AUX[v.aux][r]} ${v.pp}`, v.aux === 'e' ? { tu: 'e', elle: 'e', on: 's', nous: 's', vous: 's', ils: 's', elles: 'es' }[p] ?? '' : ''];
}
export const forme = (v, t, p) => conjugue(v, t, p).join('');
export const sujet = (p, f) => (p === 'je' && /^[aeéêiou]/.test(f) ? 'j’' : p + ' ');
export function astuce(v, t, p) {
  const r = RANG[p], f = forme(v, t, p);
  if (t === 'pc') {
    if (v.aux === 'a') return `Deux mots : « avoir » au présent, puis « ${v.pp} », qui ne change pas ici.`;
    return { je: `Un garçon parle. Une fille écrirait : je suis ${v.pp}e.`, tu: `On parle à une fille : ${v.pp}e. À un garçon : ${v.pp}.`, il: `Avec « être », ${v.pp} s’accorde avec le sujet.`, elle: 'Avec « être », on ajoute -e pour une fille.', on: `Ici, « on » veut dire « nous » : on peut écrire ${v.pp} ou ${v.pp}s.`, nous: 'Avec « être », on ajoute -s quand on est plusieurs.', vous: 'On parle à plusieurs enfants : on ajoute -s.', ils: 'Un garçon et une fille : on dit « ils », avec -s.', elles: 'Que des filles : on ajoute -es.' }[p];
  }
  if (t === 'imp') return v.imp.length > 1 && v.imp[0] !== v.imp[1] && r !== 3 && r !== 4 ? (v.id === 'manger' ? 'On garde un e après le g, pour le son « j ».' : 'Le c prend une cédille devant a, pour le son « s ».') : `À l’imparfait, avec « ${p} », c’est toujours -${TERM.imp[r]}.`;
  if (t === 'fut') return `Au futur, avec « ${p} », c’est toujours -${TERM.fut[r]}.`;
  if (v.id === 'manger' && r === 3) return 'On garde un e après le g, pour le son « j ».';
  if (v.id === 'lancer' && r === 3) return 'Le c prend une cédille devant o, pour le son « s ».';
  if (r === 1) return /x$/.test(f) ? 'Peux et veux : avec « je » et « tu », un -x au lieu du -s.' : 'Avec « tu », le verbe finit presque toujours par -s.';
  if (r === 3) return v.id === 'etre' ? 'Nous sommes : le seul qui ne finit pas par -ons.' : 'Avec « nous », le verbe finit par -ons.';
  if (r === 4) return /tes$/.test(f) ? 'Trois rebelles : vous êtes, vous faites, vous dites.' : 'Avec « vous », le verbe finit par -ez.';
  if (r === 5) return /ont$/.test(f) ? 'Ils sont, ils ont, ils vont, ils font : quatre verbes en -ont.' : 'Avec « ils » et « elles », on écrit -ent, mais on ne l’entend pas.';
  if (/x$/.test(f)) return 'Peux et veux : avec « je » et « tu », un -x au lieu du -s.';
  if (v.inf.endsWith('er') && v.id !== 'aller') return `Avec « ${p} », les verbes en -er finissent par -e.`;
  return ['etre', 'avoir', 'aller'].includes(v.id) ? 'Ce verbe change beaucoup : on l’apprend par cœur.' : r === 0 ? 'Ici, avec « je », le verbe finit par -s.' : v.id === 'prendre' ? `Avec « ${p} », prend garde son d, sans -t.` : `Ici, avec « ${p} », le verbe finit par -t.`;
}

// ------------------------------------------------ le train des phrases
export const ROLES = { s: ['Qui ?', 'le sujet', '#2f66c2'], v: ['Fait quoi ?', 'le verbe', '#b35c00'], o: ['Quoi ?', 'le complément', '#7546b8'], l: ['Où ?', 'le lieu', '#a8397d'], t: ['Quand ?', 'le moment', '#a8397d'] };
// [niveau, wagons « rôle:texte:dessin », verbe mal accordé]
// Ajouter à la fin : les progrès gardent la place de chaque phrase.
export const PHRASES = [
  [0, 's:Le chat:🐱|v:dort:😴', 'dorment'], [0, 's:Le bébé:👶|v:pleure:😭', 'pleurent'], [0, 's:Les oiseaux:🐦|v:chantent:🎵', 'chante'], [0, 's:Le cheval:🐴|v:galope:💨', 'galopent'],
  [0, 's:Le chien:🐶|v:mange:😋|o:un os:🦴', 'mangent'], [0, 's:Zoé:👧|v:lit:👀|o:un livre:📖', 'lisent'],
  [1, 's:Les enfants:🧒|v:jouent:⚽|l:dans la cour:🏫', 'joue'], [1, 's:Le facteur:🧑|v:apporte:🚲|o:une lettre:✉️', 'apportent'], [1, 's:Mes amis:👫|v:regardent:👀|o:un film:🎬', 'regarde'],
  [1, 's:Le boulanger:🧑‍🍳|v:prépare:👐|o:le pain:🥖', 'préparent'], [1, 's:Les poissons:🐟|v:nagent:🫧|l:dans la rivière:🏞️', 'nage'], [1, 's:Le singe:🐒|v:épluche:👐|o:une banane:🍌', 'épluchent'],
  [2, 's:Le jardinier:🧑‍🌾|v:arrose:💦|o:les fleurs:🌷|t:le matin:🌅', 'arrosent'], [2, 's:Ma sœur:👧|v:range:👐|o:ses jouets:🧸|l:dans le coffre:📦', 'rangent'],
  [2, 's:L’écureuil:🐿️|v:cache:🤫|o:des noisettes:🌰|l:sous les feuilles:🍂', 'cachent'], [2, 's:Les abeilles:🐝|v:fabriquent:👐|o:du miel:🍯|l:dans la ruche:🛖', 'fabrique'], [2, 's:Les pompiers:🧑‍🚒|v:éteignent:💦|o:le feu:🔥|l:dans la forêt:🌲', 'éteint'],
  [3, 't:Chaque matin,:🌅|s:le coq:🐓|v:réveille:📣|o:la ferme:🏡', 'réveillent'], [3, 'l:Dans la savane,:🌾|s:les lions:🦁|v:chassent:🐾|o:les gazelles:🦌', 'chasse'], [3, 'l:Au fond du jardin,:🌳|s:mon grand-père:👴|v:plante:🌱|o:des tomates:🍅', 'plantent'],
  [3, 't:Hier soir,:🌙|s:nous:🧑‍🤝‍🧑|v:avons vu:👀|o:une étoile filante:🌠', 'ont vu'], [3, 't:Demain,:📅|s:tu:🫵|v:prendras:🎫|o:le train:🚆', 'prendra'], [3, 'l:Sur la place,:⛲|s:les musiciens:🎻|v:jouent:🎶|o:une valse:💃', 'joue'],
].map(([cl, w, piege], id) => ({ id, cl, piege, w: w.split('|').map((x) => { const [r, t, im] = x.split(':'); return { r, t, im }; }) }));
// la phrase folle : toutes les combinaisons sont correctes
export const FOLLE = {
  s: [['Le dragon', 'Les dragons', '🐉'], ['La sorcière', 'Les sorcières', '🧙‍♀️'], ['Mon chat', 'Mes chats', '🐱'], ['Le robot', 'Les robots', '🤖'], ['Ma grand-mère', 'Mes grands-mères', '👵'], ['Le fantôme', 'Les fantômes', '👻'], ['La maîtresse', 'Les maîtresses', '👩‍🏫'], ['L’escargot', 'Les escargots', '🐌']],
  v: [['mange', '😋'], ['cherche', '🔍'], ['dessine', '✏️'], ['lave', '🧼'], ['cache', '🤫'], ['porte', '💪'], ['dévore', '😈']],
  o: [['une chaussette', 'de chaussette', '🧦'], ['un gâteau', 'de gâteau', '🎂'], ['un éléphant', 'd’éléphant', '🐘'], ['une couronne', 'de couronne', '👑'], ['un fromage', 'de fromage', '🧀'], ['des nuages', 'de nuages', '☁️'], ['une citrouille', 'de citrouille', '🎃'], ['un ballon', 'de ballon', '⚽']],
  l: [['sur la Lune', '🌕'], ['dans la baignoire', '🛁'], ['sous le lit', '🛏️'], ['à l’école', '🏫'], ['en haut d’un arbre', '🌳'], ['dans un igloo', '❄️'], ['au marché', '🧺']],
};

// ------------------------------------------------ la maison en anglais
// objet : [anglais, français, phrase anglaise, phrase française] ; {} devient « the fridge », ou « it » dans la devinette
export const PIECES = {
  kitchen: { en: 'the kitchen', fr: 'la cuisine', o: {
    window: ['window', 'la fenêtre', 'You look outside through {}.', 'On regarde dehors par la fenêtre.'],
    cupboard: ['cupboard', 'le placard', 'You keep plates in {}.', 'On range les assiettes dans le placard.'],
    fridge: ['fridge', 'le frigo', 'You keep milk cold in {}.', 'On garde le lait au frais dans le frigo.'],
    sink: ['sink', 'l’évier', 'You wash the dishes in {}.', 'On lave la vaisselle dans l’évier.'],
    oven: ['oven', 'le four', 'You bake cakes in {}.', 'On fait cuire les gâteaux dans le four.'],
    chair: ['chair', 'la chaise', 'You sit on {}.', 'On s’assoit sur la chaise.'],
    table: ['table', 'la table', 'You put dinner on {}.', 'On pose le dîner sur la table.'],
    apple: ['apple', 'la pomme', 'You can eat {}.', 'On peut manger la pomme.'],
    cup: ['cup', 'la tasse', 'You drink tea from {}.', 'On boit du thé dans la tasse.'] } },
  living: { en: 'the living room', fr: 'le salon', o: {
    picture: ['picture', 'le tableau', 'An artist painted {}.', 'Un artiste a peint le tableau.'],
    clock: ['clock', 'l’horloge', '{} tells the time.', 'L’horloge donne l’heure.'],
    bookcase: ['bookcase', 'la bibliothèque', 'You keep books in {}.', 'On range les livres dans la bibliothèque.'],
    lamp: ['lamp', 'la lampe', '{} gives light.', 'La lampe éclaire.'],
    sofa: ['sofa', 'le canapé', 'You sit on {} with friends.', 'On s’assoit sur le canapé avec des amis.'],
    television: ['television', 'la télévision', 'You watch films on {}.', 'On regarde des films à la télévision.'],
    rug: ['rug', 'le tapis', 'You walk on {}.', 'On marche sur le tapis.'],
    box: ['box', 'la boîte', '{} is made of cardboard.', 'La boîte est en carton.'],
    plant: ['plant', 'la plante', '{} needs water.', 'La plante a besoin d’eau.'] } },
  bedroom: { en: 'the bedroom', fr: 'la chambre', o: {
    window: ['window', 'la fenêtre', 'You look outside through {}.', 'On regarde dehors par la fenêtre.'],
    wardrobe: ['wardrobe', 'l’armoire', 'You hang your clothes in {}.', 'On accroche ses vêtements dans l’armoire.'],
    lamp: ['lamp', 'la lampe', '{} gives light.', 'La lampe éclaire.'],
    bed: ['bed', 'le lit', 'You sleep in {}.', 'On dort dans le lit.'],
    pillow: ['pillow', 'l’oreiller', 'You put your head on {}.', 'On pose sa tête sur l’oreiller.'],
    teddy: ['teddy bear', 'l’ours en peluche', 'You can hug {}.', 'On peut serrer l’ours en peluche dans ses bras.'],
    toybox: ['toy box', 'le coffre à jouets', 'You keep toys in {}.', 'On range les jouets dans le coffre à jouets.'],
    book: ['book', 'le livre', 'You read {}.', 'On lit le livre.'] } },
  bathroom: { en: 'the bathroom', fr: 'la salle de bains', o: {
    towel: ['towel', 'la serviette', 'You dry yourself with {}.', 'On se sèche avec la serviette.'],
    mirror: ['mirror', 'le miroir', 'You see your face in {}.', 'On voit son visage dans le miroir.'],
    toothbrush: ['toothbrush', 'la brosse à dents', 'You clean your teeth with {}.', 'On se lave les dents avec la brosse à dents.'],
    soap: ['soap', 'le savon', '{} makes bubbles.', 'Le savon fait des bulles.'],
    toilet: ['toilet', 'les toilettes', 'You flush {}.', 'On tire la chasse d’eau des toilettes.'],
    basin: ['washbasin', 'le lavabo', 'You wash your hands in {}.', 'On se lave les mains dans le lavabo.'],
    duck: ['rubber duck', 'le canard de bain', '{} is yellow and it floats.', 'Le canard de bain est jaune et il flotte.'],
    bath: ['bath', 'la baignoire', 'You lie down in {} to wash.', 'On s’allonge dans la baignoire pour se laver.'],
    basket: ['basket', 'le panier', 'You put dirty clothes in {}.', 'On met les vêtements sales dans le panier.'] } },
  garden: { en: 'the garden', fr: 'le jardin', o: {
    sun: ['sun', 'le soleil', '{} shines in the sky.', 'Le soleil brille dans le ciel.'],
    butterfly: ['butterfly', 'le papillon', '{} has four wings.', 'Le papillon a quatre ailes.'],
    fence: ['fence', 'la clôture', '{} goes around the garden.', 'La clôture fait le tour du jardin.'],
    tree: ['tree', 'l’arbre', 'Birds build nests in {}.', 'Les oiseaux font leur nid dans l’arbre.'],
    bench: ['bench', 'le banc', 'You sit on {}.', 'On s’assoit sur le banc.'],
    bike: ['bike', 'le vélo', 'You can ride {}.', 'On peut rouler avec le vélo.'],
    pond: ['pond', 'la mare', 'Frogs live in {}.', 'Les grenouilles vivent dans la mare.'],
    ball: ['ball', 'le ballon', 'You can kick {}.', 'On peut taper dans le ballon.'],
    flower: ['flower', 'la fleur', '{} smells nice.', 'La fleur sent bon.'] } },
};
export const PREPS = { in: 'dans', on: 'sur', under: 'sous', behind: 'derrière', 'next to': 'à côté de' };
// cachettes du chat : [objet, place, x, y (ses pattes), dessiné derrière l’objet ?]
export const CACHETTES = {
  kitchen: [['table', 'under', 205, 292, 1], ['fridge', 'on', 52, 72, 0], ['chair', 'on', 88, 247, 0], ['table', 'on', 272, 224, 0], ['oven', 'next to', 375, 262, 0], ['sink', 'in', 148, 174, 1]],
  living: [['sofa', 'on', 215, 212, 0], ['sofa', 'behind', 190, 168, 1], ['box', 'in', 46, 268, 1], ['rug', 'on', 205, 284, 0], ['bookcase', 'on', 40, 70, 0], ['television', 'on', 345, 126, 0]],
  bedroom: [['bed', 'under', 240, 288, 0], ['bed', 'on', 250, 190, 0], ['toybox', 'in', 358, 264, 1], ['wardrobe', 'on', 55, 62, 0], ['toybox', 'next to', 300, 294, 0]],
  bathroom: [['bath', 'in', 75, 196, 1], ['basket', 'in', 368, 262, 1], ['toilet', 'on', 318, 199, 0], ['basin', 'in', 258, 172, 1], ['basket', 'next to', 308, 294, 0]],
  garden: [['bench', 'under', 190, 240, 1], ['bench', 'on', 205, 203, 0], ['tree', 'in', 92, 96, 0], ['tree', 'behind', 120, 228, 1], ['pond', 'next to', 158, 292, 0], ['fence', 'behind', 262, 158, 1]],
};
