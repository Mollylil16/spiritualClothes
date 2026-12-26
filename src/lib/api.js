async function appeler(url, options = {}) {
  let r;
  try { r = await fetch(url, options); } catch { throw new Error('Connexion impossible. Vérifiez le réseau et réessayez.'); }
  const x = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(x.erreur || 'Un problème est survenu. Réessayez.'), { code: r.status });
  return x;
}
const envoi = (method, corps, plus) => ({ method, headers: { 'Content-Type': 'application/json', ...plus }, body: JSON.stringify(corps ?? {}) });

export const lire = (chemin) => appeler(`/api/${chemin}`);
export const poster = (chemin, corps) => appeler(`/api/${chemin}`, envoi('POST', corps));
export const admin = {
  lire: (chemin) => appeler(`/api/admin/${chemin}`),
  envoyer: (method, chemin, corps) => appeler(`/api/admin/${chemin}`, envoi(method, corps, { 'X-Dashboard': '1' })),
  image: (fichier) => appeler('/api/admin/images', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Dashboard': '1' }, body: fichier }),
};
