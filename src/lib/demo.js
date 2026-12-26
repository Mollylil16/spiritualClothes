// Version de présentation (GitHub Pages) : il n'y a pas de serveur.
// Le catalogue est écrit dans la page à l'export (outils/demo/exporter.mjs), les prix sont calculés
// avec le même code que le serveur, et une commande est gardée dans ce navigateur puis envoyée
// au gérant par WhatsApp depuis la page de suivi.
import { calculerPanier } from '../../serveur/promotions.js';

const donnees = () => JSON.parse(document.getElementById('boutique').textContent);
const base = () => { const d = donnees(); return { articles: d.articles, promotions: [], zones: d.zones }; };
const erreur = (message, code = 409) => Object.assign(new Error(message), { code });
const CLE = 'commandes-demo-v1';
const lues = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };

const devisPublic = (d) => ({
  lignes: d.lignes.map((l) => ({ cle: l.cle, id: l.article.id, slug: l.article.slug, nom: l.article.nom, photo: l.article.photos[0] || '', modele3d: l.article.modele3d, teinte: l.article.couleurs.find((c) => c.nom === l.couleur)?.hex || '', taille: l.taille.nom, couleur: l.couleur, qte: l.qte, stock: l.taille.stock, prixBase: l.article.prix, prix: l.prix, promo: l.promo?.nom || '' })),
  soucis: d.soucis, sousTotal: d.sousTotal, remise: d.remise, details: d.details, code: d.code, livraisonOfferte: d.livraisonOfferte, frais: d.frais, total: d.total,
});

function commander(x) {
  const nom = String(x.nom || '').trim(), chiffres = String(x.telephone || '').replace(/[^\d+]/g, '');
  if (!nom) throw erreur('Indiquez votre nom.', 400);
  if (chiffres.replace('+', '').length < 8) throw erreur('Indiquez un numéro de téléphone valide.', 400);
  if (x.code) throw erreur('Les codes promo ne marchent pas sur ce site de présentation.');
  const d = calculerPanier(base(), x);
  if (d.soucis.length) throw erreur(d.soucis[0]);
  if (!d.lignes.length) throw erreur('Votre panier est vide.', 400);
  if (!d.zone) throw erreur('Choisissez une zone de livraison.', 400);
  if (d.zone.id !== 'retrait' && !String(x.adresse || '').trim()) throw erreur('Indiquez votre adresse ou votre quartier.', 400);
  const r = donnees().reglages, moyen = r.paiements.find((p) => p.id === x.paiement) || r.paiements[0], maintenant = new Date().toISOString();
  const tout = lues(), numero = `SC-${String(Date.now()).slice(-6)}`, jeton = `demo-${crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2)}`;
  tout[jeton] = {
    numero, statut: 'nouvelle', historique: [{ statut: 'nouvelle', date: maintenant }], cree: maintenant, prenom: nom.split(' ')[0],
    lignes: d.lignes.map((l) => ({ articleId: l.article.id, slug: l.article.slug, nom: l.article.nom, taille: l.taille.nom, couleur: l.couleur, qte: l.qte, prixBase: l.article.prix, prix: l.prix, photo: l.article.photos[0] || '' })),
    sousTotal: d.sousTotal, remise: d.remise, promo: '', total: d.total,
    livraison: { zone: d.zone.nom, frais: d.frais, date: '' }, paiement: { nom: moyen?.nom || '', paye: false, consigne: moyen?.consigne || '' },
  };
  try { localStorage.setItem(CLE, JSON.stringify(tout)); } catch { /* navigation privée : la page de suivi ne la retrouvera pas */ }
  return { jeton, numero };
}

export async function demoApi(chemin, corps) {
  if (chemin === 'boutique') return donnees();
  if (chemin === 'panier') return devisPublic(calculerPanier(base(), corps || {}));
  if (chemin === 'commandes') return commander(corps || {});
  const suivi = /^suivi\/(.+)$/.exec(chemin);
  if (suivi) { const c = lues()[suivi[1]]; if (!c) throw erreur('Sur ce site de présentation, une commande ne se retrouve que dans le navigateur où elle a été passée.', 404); return c; }
  if (chemin === 'suivi') throw erreur('Sur ce site de présentation, le suivi se fait depuis le lien reçu après la commande.', 404);
  throw erreur('Indisponible sur ce site de présentation.', 404);
}
