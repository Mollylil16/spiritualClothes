import { DEMO } from './chemin.js';
async function appeler(url, options = {}) {
  let r;
  try { r = await fetch(url, options); } catch { throw new Error('Connexion impossible. Vérifiez le réseau et réessayez.'); }
  const x = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(x.erreur || 'Un problème est survenu. Réessayez.'), { code: r.status });
  return x;
}
const envoi = (method, corps, plus) => ({ method, headers: { 'Content-Type': 'application/json', ...plus }, body: JSON.stringify(corps ?? {}) });

// Sur le site de présentation (DEMO), pas de serveur : lib/demo.js répond à sa place.
const demo = (chemin, corps) => import('./demo.js').then((m) => m.demoApi(chemin, corps));
export const lire = (chemin) => (DEMO ? demo(chemin) : appeler(`/api/${chemin}`));
export const poster = (chemin, corps) => (DEMO ? demo(chemin, corps) : appeler(`/api/${chemin}`, envoi('POST', corps)));
export const admin = {
  lire: (chemin) => appeler(`/api/admin/${chemin}`),
  envoyer: (method, chemin, corps) => appeler(`/api/admin/${chemin}`, envoi(method, corps, { 'X-Dashboard': '1' })),
  image: (fichier) => appeler('/api/admin/images', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Dashboard': '1' }, body: fichier }),
};
