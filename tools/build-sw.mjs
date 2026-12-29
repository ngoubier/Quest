// Écrit sw.js : liste des fichiers du jeu + version (empreinte du contenu).
// Lancé à chaque publication (.github/workflows/pages.yml) : node tools/build-sw.mjs <dossier du site>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';
const root = process.argv[2];
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => relative(root, join(d.parentPath, d.name)).split(sep).join('/'))
  .filter((f) => f !== 'sw.js' && !/(^|\/)\./.test(f) && /\.(js|html|png|webp|mp3|woff2|webmanifest)$/.test(f) && !f.startsWith('tools/'))
  .sort();
const h = createHash('sha256');
for (const f of files) h.update(f).update(readFileSync(join(root, f)));
writeFileSync(join(root, 'sw.js'), `// Généré par tools/build-sw.mjs : ne pas modifier à la main.
const PREFIX = 'quest-alia-';
const CACHE = PREFIX + '${h.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(['./', 'game/', ...files], null, 1)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
// N'efface que les anciennes versions de CE jeu : d'autres applis partagent la même adresse.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
`);
console.log(files.length, 'fichiers');
