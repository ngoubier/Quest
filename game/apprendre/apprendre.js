// LE MODE APPRENDRE, à côté du Quiz : frise du temps, cartes, mots, tables et fiches (bouton « Apprendre » de l'accueil).
// Les écrans sont en HTML (vue.js), posés par-dessus le jeu et chargés seulement ici. `start` ouvre un endroit précis :
// « Revoir la fiche » après une erreur au Quiz (content/apprendre/liens.js), ou les niveaux dans l'Espace parents.
import { Scene, drawNight } from '../../engine/index.js';
import { MessageScene, QuizScene } from '../../gameplay/index.js';
import { lireProgres, slotOf } from './progres.js';

const COLORS = ['#2a5ba6', '#10284f'];

export class LearnScene extends Scene {
  /** @param {{ profile: object, saves: object, practice: import('../../gameplay/index.js').Practice, start?: object, onPlayer?: () => void }} o */
  constructor({ profile, saves, practice, start = null, onPlayer = null }) {
    super();
    Object.assign(this, { profile, saves, practice, start, onPlayer });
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
      const etat = lireProgres(this.saves, this.profile);
      this.view = openView(this.host.attachShadow({ mode: 'open' }), {
        nom: this.profile.name,
        etat,
        garde: () => this.saves.save(slotOf(this.profile.id), etat),
        hibou: new URL('../img/portraits/owl.webp', import.meta.url).href,
        start: this.start,
        onPlayer: this.onPlayer && (() => ((this.host.hidden = true), this.onPlayer())),
        onQuiz: (fiche) => this._quiz(fiche),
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
    if (this.host) this.host.hidden = false;
  }

  /** Trois questions du Quiz sur le sujet d'une fiche ; elles comptent dans les progrès du Quiz. */
  _quiz(fiche) {
    const { subject, topic, ids } = fiche.quiz;
    const questions = this.practice.about({ subject, topic, ids });
    if (!questions.length) return;
    this.host.hidden = true;
    this.game.scenes.push(
      new QuizScene({
        questions,
        speaker: fiche.nom,
        quittable: true,
        onAnswer: (res) => {
          this.practice.record([res]);
          this.view.juge(fiche.mat, res.ok);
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
