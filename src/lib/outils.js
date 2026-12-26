export const fcfa = (n) => `${Math.round(n || 0).toString().replace(/\B(?=(\d{3})+$)/g, '\u202f')}\u00a0FCFA`;
export const cx = (...c) => c.filter(Boolean).join(' ');
const F = (o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Abidjan', ...o });
export const dateCourte = (d) => F({ day: 'numeric', month: 'short' }).format(new Date(d));
export const dateHeure = (d) => F({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(d));
export const telAffiche = (t) => (/^\+225\d{10}$/.test(t || '') ? t.slice(4).replace(/(\d\d)(?=\d)/g, '$1 ') : t || '');
export const whatsapp = (tel, texte = '') => `https://wa.me/${(tel || '').replace(/\D/g, '')}${texte ? `?text=${encodeURIComponent(texte)}` : ''}`;
export const STATUTS = {
  nouvelle: { nom: 'Nouvelle', client: 'Commande reçue' }, confirmee: { nom: 'Confirmée', client: 'Commande confirmée' }, preparee: { nom: 'Prête', client: 'Colis prêt' },
  en_livraison: { nom: 'En livraison', client: 'En route vers vous' }, livree: { nom: 'Livrée', client: 'Livrée' }, annulee: { nom: 'Annulée', client: 'Annulée' },
};
export const stockTotal = (a) => a.tailles.reduce((s, t) => s + t.stock, 0);
export const libellePromo = (p) => (p.type === 'pourcentage' ? `-${p.valeur}\u00a0%` : p.type === 'montant' ? `-${fcfa(p.valeur)}` : 'Livraison offerte');
export const calme = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const estVideo = (u) => /\.(mp4|webm)$/i.test(u || '');
/** Encre lisible (brun ou crème) sur une couleur donnée. */
export function encreSur(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.22 ? '#2E1B12' : '#FAF5EB';
}
export const melanger = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
