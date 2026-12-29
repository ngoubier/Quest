// Écrit le numéro de version et sa date dans game/version.js du site publié.
// Lancé à chaque publication, avant build-sw.mjs : node tools/build-version.mjs <dossier du site>
//
// Numéro MAJEUR.MINEUR.CORRECTIF : celui de package.json, plus 1 au CORRECTIF pour chaque mise à jour
// de main depuis que ce numéro a été changé. Date : celle de cette mise à jour, à l'heure de Paris.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function numberFor(base, updates) {
  const [major, minor, patch] = base.split('.').map(Number);
  return `${major}.${minor}.${patch + updates}`;
}

/** « 29/12/2026 14:18 », à l'heure de Paris. */
export function parisDate(iso) {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const p = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

export function currentVersion(repo) {
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  if (git('rev-parse', '--is-shallow-repository') === 'true') throw new Error('Historique git incomplet : fetch-depth: 0 est nécessaire.');
  const base = JSON.parse(readFileSync(join(repo, 'package.json'), 'utf8')).version;
  // --first-parent : une PR fusionnée compte pour une seule mise à jour.
  const since = git('log', '-1', '--first-parent', '--diff-merges=first-parent', '--no-patch', '--format=%H', '-G"version":', '--', 'package.json');
  const updates = Number(git('rev-list', '--count', '--first-parent', `${since}..HEAD`));
  return { number: numberFor(base, updates), date: parisDate(git('log', '-1', '--format=%cI')) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = join(process.argv[2], 'game/version.js');
  const version = currentVersion('.');
  const source = readFileSync(file, 'utf8');
  const out = source.replace(/export const VERSION = .*;/, () => `export const VERSION = ${JSON.stringify(version)};`);
  if (out === source) throw new Error('VERSION introuvable dans game/version.js');
  writeFileSync(file, out);
  console.log(version.number, version.date);
}
