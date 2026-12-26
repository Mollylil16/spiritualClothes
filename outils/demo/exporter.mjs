// Site de présentation pour GitHub Pages, sans serveur : `npm run demo` (le site doit tourner : npm start).
// 1. compile la vitrine avec BASE=/spiritualClothes/ et VITE_DEMO=1 dans docs/
// 2. écrit dans la page le catalogue tel qu'il est maintenant (articles, prix, photos, zones, réglages)
// 3. copie index.html en 404.html, pour que les liens directs (/boutique, /article/...) marchent sur Pages
// Le dashboard n'y est pas, et une commande part chez le gérant par WhatsApp (voir src/lib/demo.js).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const RACINE = path.resolve(import.meta.dirname, '../..');
const BASE = process.env.BASE || '/spiritualClothes/';
const SITE = process.env.SITE || `https://mollylil16.github.io${BASE}`;
const SOURCE = process.env.SOURCE || 'http://localhost:3000';
const SORTIE = path.join(RACINE, 'docs');

const r = await fetch(`${SOURCE}/api/boutique`).catch(() => null);
if (!r?.ok) { console.error(`Le site doit tourner pour exporter son catalogue (${SOURCE}) : lance npm start dans un autre terminal.`); process.exit(1); }
const boutique = await r.json();

execSync(`npx vite build --outDir "${SORTIE}" --emptyOutDir`, { cwd: RACINE, stdio: 'inherit', env: { ...process.env, BASE, VITE_DEMO: '1' } });

// Les chemins des images enregistrés dans le catalogue commencent à la racine : on leur ajoute BASE.
const medias = new Set();
const rebaser = (v) => {
  if (typeof v === 'string' && /^\/(images|media)\//.test(v)) { if (v.startsWith('/media/')) medias.add(v); return BASE + v.slice(1); }
  if (Array.isArray(v)) return v.map(rebaser);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, rebaser(x)]));
  return v;
};
const donnees = rebaser(boutique);
// Les photos envoyées depuis le dashboard (/media/...) sont dans donnees/images : on copie seulement celles du catalogue.
for (const m of medias) {
  const de = path.join(RACINE, process.env.DOSSIER_DONNEES || 'donnees', 'images', path.basename(m)), vers = path.join(SORTIE, 'media', path.basename(m));
  if (fs.existsSync(de)) { fs.mkdirSync(path.dirname(vers), { recursive: true }); fs.copyFileSync(de, vers); } else console.warn('Photo introuvable :', m);
}

const ech = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const g = donnees.reglages, c = g.couleurs, titre = `${g.nom} · ${g.slogan}`, image = boutique.reglages.logo ? SITE + boutique.reglages.logo.slice(1) : '';
const tete = `<title>${ech(titre)}</title><meta name="description" content="${ech(g.description)}"><meta property="og:type" content="website"><meta property="og:title" content="${ech(titre)}"><meta property="og:description" content="${ech(g.description)}"><meta property="og:site_name" content="${ech(g.nom)}">${image ? `<meta property="og:image" content="${ech(image)}">` : ''}<meta property="og:url" content="${ech(SITE)}"><meta name="theme-color" content="${c.fond}"><style>:root{--fond:${c.fond};--surface:${c.surface};--texte:${c.texte};--moyen:${c.moyen};--accent:${c.accent}}</style>`;
const script = `<script type="application/json" id="boutique">${JSON.stringify(donnees).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ')}</script>`;

const page = path.join(SORTIE, 'index.html');
const html = fs.readFileSync(page, 'utf8').replace('<!--tete-->', () => tete).replace('<!--donnees-->', () => script);
fs.writeFileSync(page, html);
fs.writeFileSync(path.join(SORTIE, '404.html'), html);
fs.writeFileSync(path.join(SORTIE, '.nojekyll'), '');
// Pas besoin de la vidéo d'origine ni du dashboard sur Pages.
for (const f of fs.readdirSync(path.join(SORTIE, 'images'))) if (/^WhatsApp /.test(f)) fs.rmSync(path.join(SORTIE, 'images', f));
console.log(`\nSite de présentation prêt dans docs/ : ${boutique.articles.length} articles. Adresse une fois publié : ${SITE}`);
