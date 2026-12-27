// Le serveur : sert le site React et l'API. Aucune dépendance en production.
//   npm run dev    → avec rechargement automatique (Vite)
//   npm start      → version compilée, dans dist/
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { base, RACINE, MEDIAS } from './base.js';
import { repondre, boutiquePublique } from './api.js';
import { codeInstallation } from './auth.js';
import { Erreur } from './validation.js';

const DEV = process.argv.includes('--dev'), PORT = Number(process.env.PORT) || 3000, HOTE = process.env.HOTE || '127.0.0.1';
const PROXY = process.env.DERRIERE_PROXY === '1', DIST = path.join(RACINE, 'dist'), PUBLIC = path.join(RACINE, 'public');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', ico: 'image/x-icon', woff2: 'font/woff2', mp4: 'video/mp4', webm: 'video/webm', bin: 'application/octet-stream', txt: 'text/plain; charset=utf-8' };

let vite = null;
if (DEV) {
  const { createServer } = await import('vite');
  vite = await createServer({ root: RACINE, server: { middlewareMode: true }, appType: 'custom' });
} else if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('Le dossier dist manque. Lance « npm install » puis « npm run build », ou « npm run dev ».');
  process.exit(1);
}

const ech = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const FCFA = (n) => `${String(n).replace(/\B(?=(\d{3})+$)/g, ' ')} FCFA`;

function origine(req) {
  if (process.env.ADRESSE_DU_SITE) return process.env.ADRESSE_DU_SITE.replace(/\/$/, '');
  const h = String(req.headers.host || '');
  return /^[\w.:[\]-]+$/.test(h) ? `http${req.https ? 's' : ''}://${h}` : '';
}

// Titre, description et image de chaque page, pour Google et pour les liens partagés sur WhatsApp.
async function pageHtml(req, chemin) {
  let html = fs.readFileSync(path.join(DEV ? RACINE : DIST, 'index.html'), 'utf8');
  if (vite) html = await vite.transformIndexHtml(req.url, html);
  const b = boutiquePublique(), r = b.reglages, slugArticle = /^\/article\/([\w-]+)$/.exec(chemin)?.[1], a = b.articles.find((x) => x.slug === slugArticle);
  const prive = /^\/(dashboard|suivi|commander)/.test(chemin);
  const titre = a ? `${a.nom} · ${FCFA(a.prixFinal)} · ${r.nom}` : `${r.nom} · ${r.slogan}`, desc = a ? a.description.slice(0, 200) : r.description, image = a?.photos[0] || r.logo;
  const c = r.couleurs, o = origine(req);
  const tete = `<title>${ech(titre)}</title><meta name="description" content="${ech(desc)}"><meta property="og:type" content="${a ? 'product' : 'website'}"><meta property="og:title" content="${ech(titre)}"><meta property="og:description" content="${ech(desc)}"><meta property="og:site_name" content="${ech(r.nom)}">${image && o ? `<meta property="og:image" content="${ech(o + image)}">` : ''}${prive ? '<meta name="robots" content="noindex">' : ''}<meta name="theme-color" content="${c.fond}"><style>:root{--fond:${c.fond};--surface:${c.surface};--texte:${c.texte};--moyen:${c.moyen};--accent:${c.accent}}</style>`;
  const donnees = `<script type="application/json" id="boutique">${JSON.stringify(b).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ')}</script>`;
  const connue = slugArticle === undefined || !!a;
  return { html: html.replace('<!--tete-->', () => tete).replace('<!--donnees-->', () => donnees), statut: connue ? 200 : 404 };
}

const compresses = new Map();
function envoyer(req, res, statut, corps, type, cache = 'no-store') {
  let b = Buffer.isBuffer(corps) ? corps : Buffer.from(corps);
  res.setHeader('Content-Type', type); res.setHeader('Cache-Control', cache);
  if (/text|json|javascript|svg|octet/.test(type) && b.length > 1000) {
    const enc = /\bbr\b/.test(req.headers['accept-encoding'] || '') ? 'br' : /\bgzip\b/.test(req.headers['accept-encoding'] || '') ? 'gzip' : null;
    res.setHeader('Vary', 'Accept-Encoding');
    if (enc) {
      const cle = cache.includes('immutable') ? `${enc}${req.url.split('?')[0]}` : null;
      if (cle && compresses.has(cle)) b = compresses.get(cle);
      else {
        b = enc === 'br' ? zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: cle ? 9 : 4 } }) : zlib.gzipSync(b);
        if (cle) { if (compresses.size > 60) compresses.clear(); compresses.set(cle, b); }
      }
      res.setHeader('Content-Encoding', enc);
    }
  }
  res.writeHead(statut, { 'Content-Length': b.length });
  res.end(req.method === 'HEAD' ? undefined : b);
}

function fichier(req, res, dossier, relatif, cache) {
  const f = path.resolve(dossier, `.${relatif}`);
  if (!f.startsWith(dossier + path.sep) || /(^|\/)\./.test(relatif)) return false;
  let s; try { s = fs.statSync(f); } catch { return false; }
  if (!s.isFile()) return false;
  const type = TYPES[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream';
  if (!/video/.test(type)) { envoyer(req, res, 200, fs.readFileSync(f), type, cache); return true; }
  // Vidéos : lecture par morceaux (obligatoire sur iPhone).
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let a = 0, b = s.size - 1;
  if (m && (m[1] || m[2])) {
    if (m[1]) { a = Number(m[1]); if (m[2]) b = Math.min(b, Number(m[2])); } else a = Math.max(0, s.size - Number(m[2]));
    if (a > b) { res.writeHead(416, { 'Content-Range': `bytes */${s.size}` }); res.end(); return true; }
    res.setHeader('Content-Range', `bytes ${a}-${b}/${s.size}`);
  }
  res.writeHead(m ? 206 : 200, { 'Content-Type': type, 'Content-Length': b - a + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': cache });
  if (req.method === 'HEAD') res.end(); else fs.createReadStream(f, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
  return true;
}

const lireBrut = (req) => (max) => new Promise((ok, non) => {
  const m = []; let n = 0;
  req.on('data', (c) => { n += c.length; if (n > max) { non(new Erreur('Fichier trop lourd.', 413)); req.resume(); m.length = 0; } else m.push(c); });
  req.on('end', () => ok(Buffer.concat(m))); req.on('error', non);
});

const serveur = http.createServer(async (req, res) => {
  req.https = PROXY && String(req.headers['x-forwarded-proto']).split(',').pop().trim() === 'https';
  req.ip = (PROXY && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress;
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  if (!DEV) res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; worker-src 'self' blob:; connect-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  if (req.https) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  let chemin;
  try { chemin = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  try {
    if (chemin.startsWith('/api/')) {
      const lire = lireBrut(req);
      const json = async () => { try { const x = JSON.parse((await lire(1024 * 1024)).toString('utf8') || '{}'); return x && typeof x === 'object' ? x : {}; } catch (e) { throw e instanceof Erreur ? e : new Erreur('Demande illisible.'); } };
      const r = await repondre(req, res, chemin, json, lire);
      if (r.fichier !== undefined) { res.setHeader('Content-Disposition', `attachment; filename="${r.nom}"`); return envoyer(req, res, 200, r.fichier, r.type); }
      return envoyer(req, res, 200, JSON.stringify(r), 'application/json');
    }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
    if (/\/\.(?!well-known)/.test(chemin)) { res.writeHead(404); return res.end(); }
    if (chemin.startsWith('/media/')) { if (fichier(req, res, MEDIAS, chemin.slice(6), 'public, max-age=31536000, immutable')) return; res.writeHead(404); return res.end(); }
    if (chemin === '/robots.txt') return envoyer(req, res, 200, `User-agent: *\nDisallow: /dashboard\nDisallow: /suivi\nDisallow: /commander\nSitemap: ${origine(req)}/sitemap.xml\n`, TYPES.txt);
    if (chemin === '/sitemap.xml') { const o = origine(req); return envoyer(req, res, 200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/boutique', '/infos', ...base.articles.filter((a) => a.visible).map((a) => `/article/${a.slug}`)].map((u) => `<url><loc>${ech(o + u)}</loc></url>`).join('')}</urlset>`, 'application/xml'); }
    if (chemin !== '/' && path.extname(chemin)) {
      if (vite) return vite.middlewares(req, res, () => { if (!fichier(req, res, PUBLIC, chemin, 'no-cache')) { res.writeHead(404); res.end(); } });
      if (chemin !== '/index.html') { if (fichier(req, res, DIST, chemin, /^\/(assets|polices)\//.test(chemin) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600')) return; res.writeHead(404); return res.end(); }
    }
    if (vite && /^\/(@|node_modules|src)/.test(chemin)) return vite.middlewares(req, res, () => { res.writeHead(404); res.end(); });
    const p = await pageHtml(req, chemin);
    envoyer(req, res, p.statut, p.html, TYPES.html);
  } catch (e) {
    if (res.headersSent) return res.destroy();
    if (!(e instanceof Erreur)) console.error(e);
    envoyer(req, res, e instanceof Erreur ? e.code : 500, JSON.stringify({ erreur: e instanceof Erreur ? e.message : 'Un problème est survenu. Réessayez.' }), 'application/json');
  }
});
serveur.listen(PORT, HOTE, () => {
  console.log(`\n  Le site      http://localhost:${PORT}\n  Le dashboard http://localhost:${PORT}/dashboard`);
  if (!base.admin) console.log(`\n  Première fois : ouvre le dashboard et crée ton compte.\n  Code d’installation : ${codeInstallation}`);
  console.log('');
});
serveur.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Le port ${PORT} est déjà pris. Ajoute PORT=3001 dans un fichier .env.` : e); process.exit(1); });
