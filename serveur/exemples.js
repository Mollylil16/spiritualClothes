// La boutique telle qu'elle est au premier lancement. Tout porte « exemple: true »
// et s'efface d'un bouton dans le dashboard.
import { ARTICLES, CATEGORIES, ZONES } from '../config/catalogue-exemple.js';

export const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'article';

export function creerBoutiqueExemple(id) {
  const jour = 864e5, t0 = Date.now(), iso = (j, h = 0) => new Date(t0 - j * jour - h * 36e5).toISOString();
  const articles = ARTICLES.map(({ stock, ...a }, i) => ({
    id: id(), slug: slug(a.nom), description: 'Description d’exemple : matière, coupe, entretien. À remplacer.', prixBarre: null, photos: [], motif3d: '', vedette: false, visible: true, ...a,
    tailles: Object.entries(stock).map(([nom, n]) => ({ nom, stock: n })), exemple: true, cree: iso(i),
  }));
  const zones = ZONES.map((z) => ({ id: id(), actif: true, exemple: true, ...z }));
  zones.push({ id: 'retrait', nom: 'Retrait sur place', frais: 0, delai: '', actif: false, exemple: true });
  const clients = ['A', 'B', 'C', 'D'].map((l, i) => ({
    id: id(), nom: `Client exemple ${l}`, telephone: `+22500000000${i}${i}`, email: '', ville: zones[i].nom, adresse: 'Adresse d’exemple', note: '', exemple: true, cree: iso(9 - i),
  }));
  const recettes = [
    [0, 9, [[0, 'M', 2]], 'livree', 1], [1, 7, [[4, 'L', 1], [2, 'M', 1]], 'livree', 3], [2, 5, [[5, 'XL', 1]], 'livree', 2], [0, 3, [[1, 'M', 1]], 'livree', 5],
    [3, 2, [[1, 'L', 1], [3, 'L', 1]], 'en_livraison', 4], [1, 1, [[0, 'S', 1]], 'preparee', 6], [2, 0, [[4, 'M', 1], [0, 'L', 1]], 'nouvelle', 2],
  ];
  const suite = ['nouvelle', 'confirmee', 'preparee', 'en_livraison', 'livree'];
  const commandes = recettes.map(([c, j, l, statut, h], i) => {
    const lignes = l.map(([a, taille, qte]) => ({ articleId: articles[a].id, slug: articles[a].slug, nom: articles[a].nom, taille, couleur: articles[a].couleurs[0].nom, qte, prixBase: articles[a].prix, prix: articles[a].prix, photo: '' }));
    const sousTotal = lignes.reduce((s, x) => s + x.prix * x.qte, 0), z = zones[c], cl = clients[c];
    return {
      id: id(), numero: `SC-${1001 + i}`, jeton: `exemple-${id()}`, cle: '', clientId: cl.id, client: { nom: cl.nom, telephone: cl.telephone, email: '' },
      livraison: { zoneId: z.id, zone: z.nom, frais: z.frais, adresse: 'Adresse d’exemple', repere: '', livreurId: '', date: '' },
      lignes, sousTotal, remise: 0, promo: '', promoIds: [], total: sousTotal + z.frais, paiement: { id: 'livraison', nom: 'Espèces à la livraison', paye: statut === 'livree' },
      statut, historique: suite.slice(0, suite.indexOf(statut) + 1).map((s) => ({ statut: s, date: iso(j, h) })), noteClient: '', noteInterne: '', exemple: true, cree: iso(j, h),
    };
  });
  return {
    version: 1, reglages: {}, compteur: 1000 + commandes.length, admin: null, sessions: [], categories: CATEGORIES, articles, clients, commandes, zones, livreurs: [],
    promotions: [
      { id: id(), nom: 'Promo d’exemple', type: 'pourcentage', valeur: 15, code: '', cible: 'categorie', categorie: 'Démembrés', articles: [], minimum: 0, limite: 0, utilisations: 0, debut: '', fin: '', actif: false, exemple: true, cree: iso(0) },
      { id: id(), nom: 'Code d’exemple', type: 'montant', valeur: 2000, code: 'EXEMPLE', cible: 'tout', categorie: '', articles: [], minimum: 20000, limite: 0, utilisations: 0, debut: '', fin: '', actif: true, exemple: true, cree: iso(0) },
    ],
    annonces: [
      { id: id(), type: 'bandeau', titre: 'Exemple d’annonce : écris la tienne dans le dashboard', texte: '', image: '', bouton: '', lien: '', debut: '', fin: '', active: true, exemple: true, cree: iso(0) },
      { id: id(), type: 'publicite', titre: 'Ta publicité s’affiche ici', texte: 'Exemple à remplacer dans Dashboard > Annonces : une image, deux phrases et un bouton.', image: '', bouton: 'Voir la boutique', lien: '/boutique', debut: '', fin: '', active: true, exemple: true, cree: iso(0) },
    ],
  };
}
