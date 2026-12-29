// Voix de synthèse du navigateur (aucun fichier) : utilisée pour les dictées et les mots d'anglais.
const code = (l) => String(l ?? '').toLowerCase().replace('_', '-'); // Android écrit « en_GB »

/** La voix la plus proche : même pays (en-GB), sinon même langue (en-US), sinon undefined. */
export function pickVoice(voices, lang) {
  const want = code(lang);
  return voices.find((v) => code(v.lang) === want) ?? voices.find((v) => code(v.lang).slice(0, 2) === want.slice(0, 2));
}

export const Speech = {
  get available() {
    return typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  },

  /** L'appareil a-t-il une voix pour cette langue ? (liste encore vide : on suppose que oui) */
  has(lang) {
    if (!this.available) return false;
    const voices = speechSynthesis.getVoices();
    return !voices.length || !!pickVoice(voices, lang);
  },

  /** Prononce un texte. Renvoie false si l'appareil ne sait pas parler. */
  speak(text, { lang = 'fr-FR', rate = 0.85 } = {}) {
    if (!this.available) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    const voice = pickVoice(speechSynthesis.getVoices(), lang);
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
    return true;
  },

  stop() {
    if (this.available) speechSynthesis.cancel();
  },
};
