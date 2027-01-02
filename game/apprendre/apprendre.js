// APPRENDRE ET LE QUIZ : les mêmes matières et les mêmes thèmes, avec un interrupteur pour passer de l'un à l'autre (boutons « Apprendre » et « Quiz » de l'accueil).
// Les écrans sont en HTML (vue.js), posés par-dessus le jeu et chargés seulement ici ; les questions s'ouvrent dans QuizScene. `start` ouvre un endroit précis :
// « Revoir la fiche » après une erreur au Quiz (content/apprendre/liens.js), ou les niveaux dans l'Espace parents.
import { Scene, Speech, drawNight } from '../../engine/index.js';
import { MessageScene, QuizProgressScene, QuizScene } from '../../gameplay/index.js';
import { lessonOf } from '../../content/apprendre/liens.js';
import { matiereDe, nivDe } from '../../content/apprendre/plan.js';
import { lireProgres, slotOf } from './progres.js';
import { melangeDe, serieDe } from './series.js';

const COLORS = ['#2a5ba6', '#10284f'];
const SERIE = 10;

export class LearnScene extends Scene {
  /** @param {{ profile: object, saves: object, practice: import('../../gameplay/index.js').Practice, mode?: 'apprendre' | 'quiz', start?: object, etat?: object, onPlayer?: (mode: string) => void }} o  etat : les progrès déjà lus, à partager */
  constructor({ profile, saves, practice, mode = 'apprendre', start = null, etat = null, onPlayer = null }) {
    super();
    Object.assign(this, { profile, saves, practice, mode, start, onPlayer });
    this.etat = etat ?? lireProgres(saves, profile);
    this.margin = COLORS[1];
    this.musicLevel = 0.35;
  }

  async enter() {
    this.open = true;
    try {
      const { openView } = await import('./vue.js');
      if (!this.open) return; // refermé pendant le chargement
      this.host = document.createElement('div');
      this.host.hidden = this.manager.top !== this;
      document.body.append(this.host);
      this.view = openView(this.host.attachShadow({ mode: 'open' }), {
        nom: this.profile.name,
        etat: this.etat,
        garde: () => this.saves.save(slotOf(this.profile.id), this.etat),
        hibou: new URL('../img/portraits/owl.webp', import.meta.url).href,
        start: this.start,
        mode: this.mode,
        practice: this.practice,
        quiz: {
          serie: (theme) => this._serie(theme.nom, serieDe(this.practice, [theme], this._age)),
          melange: (matieres) => this._serie(matieres.length > 1 ? 'Questions mélangées' : matieres[0].nom, melangeDe(this.practice, matieres, this._age)),
          erreurs: () => this._serie('Mes erreurs', this.practice.review(SERIE)),
          semaine: () => this._dessus(new QuizProgressScene({ practice: this.practice, profile: this.profile })),
        },
        onPlayer: this.onPlayer && ((mode) => ((this.host.hidden = true), this.onPlayer(mode))),
        onQuiz: (fiche) => this._serie(fiche.nom, this.practice.about(fiche.quiz)), // trois questions sur le sujet d'une fiche
        son: (nom) => this.game.audio.play(nom),
        onClose: () => this.close(),
      });
    } catch (e) {
      console.error(e);
      if (!this.open) return;
      this.close();
      this.game.scenes.push(new MessageScene('Le mode Apprendre ne s’est pas chargé. Vérifie la connexion, puis réessaie.'));
    }
  }

  exit() {
    this.open = false;
    this.view?.ferme();
    this.host?.remove();
  }

  resume() {
    if (!this.host) return;
    this.view.rafraichit(); // les barres ont avancé
    this.host.hidden = false;
  }

  /** L'âge scolaire du niveau caché d'une matière. */
  _age = (niv) => 6 + this.etat.niv[niv];

  /** Un écran du jeu par-dessus la page. */
  _dessus(scene) {
    this.host.hidden = true;
    this.game.scenes.push(scene);
  }

  /** Une série de questions. Chaque réponse compte dans les progrès du Quiz et dans le niveau de sa matière. */
  _serie(titre, liste) {
    // Sans voix anglaise, les questions à l'oreille sont impossibles.
    const questions = Speech.has('en-GB') ? liste : liste.filter((q) => !q.listen);
    for (const q of questions) q.rubrique ??= matiereDe(q).nom; // erreurs gardées avant le plan commun
    if (!questions.length) return this._dessus(new MessageScene(liste.length ? 'Cet appareil n’a pas de voix anglaise. Un parent peut en ajouter une dans ses réglages : « Synthèse vocale ».' : 'Pas de question ici pour le moment.'));
    this._dessus(
      new QuizScene({
        questions,
        speaker: titre,
        quittable: true,
        // Après une erreur : la fiche, la carte ou la table qui donne la réponse. Mêmes progrès, pour ne rien écraser.
        lesson: (q) => {
          const start = lessonOf(q);
          const { profile, saves, practice, etat } = this;
          return start && (() => this.game.scenes.push(new LearnScene({ profile, saves, practice, etat, start })));
        },
        onAnswer: (res) => {
          this.practice.record([res]);
          if (!res.question?.custom) this.view.juge(nivDe(res.question ?? res), res.ok);
        },
      }),
    );
  }

  /** Échap ou retour au clavier, quand rien n'est choisi dans la page. */
  update() {
    if (this.view && this.input.cancelled()) this.view.retour();
    this.input.consumeTaps();
  }

  draw(r) {
    drawNight(r, 1, COLORS);
    if (!this.view) r.text('Un instant…', r.width / 2, r.height / 2, { color: '#ffffff', size: 12, font: this.game.style.font, align: 'center' });
  }
}
