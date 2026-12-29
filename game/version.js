// Version affichée sur l'écran titre et la page d'accueil.
// Valeurs d'essai : la publication remplace ce fichier dans le site (tools/build-version.mjs).
export const VERSION = { number: 'essai', date: '' };
export const versionText = ({ number, date } = VERSION) => (date ? `v${number} · ${date}` : `Version d’${number}`);
