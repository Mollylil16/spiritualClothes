// Calcul des prix. Tout se calcule ici, côté serveur : le navigateur ne décide jamais d'un prix.
//  • Promo sans code et sans minimum : baisse directement le prix de l'article (la meilleure gagne).
//  • Promo sans code avec minimum : réduit le panier dès que le minimum est atteint (la meilleure gagne).
//  • Promo avec code : s'ajoute aux deux autres, un seul code par commande.

// Les dates du dashboard sont à l'heure d'Abidjan, qui est l'heure UTC.
const instant = (d) => (d ? Date.parse(`${d}Z`) : NaN);
export const enCours = (x, t = Date.now()) => !(instant(x.debut) > t) && !(instant(x.fin) <= t);
export const promoActive = (p, t) => p.actif && enCours(p, t) && (!p.limite || p.utilisations < p.limite);
export const concerne = (p, a) => p.cible === 'tout' || (p.cible === 'categorie' ? p.categorie === a.categorie : p.articles.includes(a.id));
const arrondi = (n) => Math.round(n / 5) * 5;

export function prixArticle(a, promos) {
  let prix = a.prix, promo = null;
  for (const p of promos) {
    if (p.code || p.minimum || p.type === 'livraison' || !promoActive(p) || !concerne(p, a)) continue;
    const n = Math.max(0, arrondi(p.type === 'pourcentage' ? a.prix * (1 - p.valeur / 100) : a.prix - p.valeur));
    if (n < prix) { prix = n; promo = p; }
  }
  return { prix, promo };
}

function remisePanier(p, lignes) {
  const eligible = lignes.filter((l) => concerne(p, l.article)).reduce((s, l) => s + l.prix * l.qte, 0);
  if (!eligible || p.type === 'livraison') return 0;
  return Math.min(eligible, p.type === 'pourcentage' ? arrondi((eligible * p.valeur) / 100) : p.valeur);
}

export function calculerPanier(base, { lignes = [], code = '', zoneId = '' }) {
  const groupes = new Map(), soucis = [];
  for (const l of (Array.isArray(lignes) ? lignes : []).slice(0, 60)) {
    const article = base.articles.find((a) => a.id === l?.id && a.visible);
    if (!article) { soucis.push('Un article de votre panier n’est plus en vente.'); continue; }
    const taille = article.tailles.find((t) => t.nom === l.taille);
    if (!taille) { soucis.push(`Choisissez une taille pour ${article.nom}.`); continue; }
    const couleur = article.couleurs.some((c) => c.nom === l.couleur) ? l.couleur : article.couleurs[0]?.nom || '';
    const qte = Math.min(20, Math.max(1, Math.floor(Number(l.qte)) || 1)), cle = `${article.id}|${taille.nom}|${couleur}`, g = groupes.get(cle);
    if (g) g.qte = Math.min(20, g.qte + qte); else groupes.set(cle, { cle, article, taille, couleur, qte });
  }
  // Le stock est par taille, toutes couleurs confondues.
  const pris = new Map(), L = [];
  for (const g of groupes.values()) {
    const k = `${g.article.id}|${g.taille.nom}`, libre = g.taille.stock - (pris.get(k) || 0);
    if (libre <= 0) { soucis.push(`${g.article.nom} en ${g.taille.nom} est épuisé.`); continue; }
    if (g.qte > libre) { soucis.push(`Il ne reste que ${libre} ${g.article.nom} en ${g.taille.nom}.`); g.qte = libre; }
    pris.set(k, (pris.get(k) || 0) + g.qte);
    const { prix, promo } = prixArticle(g.article, base.promotions);
    L.push({ ...g, prix, promo });
  }
  const sousTotal = L.reduce((s, l) => s + l.prix * l.qte, 0);
  const promos = base.promotions.filter((p) => promoActive(p) && sousTotal >= p.minimum);
  const utilisees = new Set(L.map((l) => l.promo).filter(Boolean)), details = [];
  let remise = 0, livraisonOfferte = false, codeInfo = null;

  const auto = promos.filter((p) => !p.code && p.minimum && p.type !== 'livraison').map((p) => [remisePanier(p, L), p]).sort((a, b) => b[0] - a[0])[0];
  if (auto?.[0]) { remise += auto[0]; utilisees.add(auto[1]); details.push({ nom: auto[1].nom, montant: auto[0] }); }
  const port = promos.find((p) => !p.code && p.type === 'livraison' && L.some((l) => concerne(p, l.article)));
  if (port) { livraisonOfferte = true; utilisees.add(port); details.push({ nom: port.nom, livraison: true }); }

  code = String(code || '').trim().toUpperCase().slice(0, 30);
  if (code) {
    const p = base.promotions.find((x) => x.code === code);
    if (!p || !promoActive(p)) codeInfo = { ok: false, message: 'Ce code n’existe pas ou n’est plus valable.' };
    else if (sousTotal < p.minimum) codeInfo = { ok: false, message: `Ce code marche à partir de ${p.minimum.toLocaleString('fr-FR')} FCFA d’achat.` };
    else if (p.type === 'livraison' ? !L.some((l) => concerne(p, l.article)) : !remisePanier(p, L)) codeInfo = { ok: false, message: 'Ce code ne concerne pas les articles du panier.' };
    else {
      codeInfo = { ok: true, message: `Code ${code} appliqué.` };
      utilisees.add(p);
      if (p.type === 'livraison') { livraisonOfferte = true; details.push({ nom: `Code ${code}`, livraison: true }); }
      else { const m = Math.min(sousTotal - remise, remisePanier(p, L)); remise += m; details.push({ nom: `Code ${code}`, montant: m }); }
    }
  }
  const zone = base.zones.find((z) => z.id === zoneId && z.actif) || null;
  const frais = zone ? (livraisonOfferte ? 0 : zone.frais) : null;
  return { lignes: L, soucis, sousTotal, remise, details, code: codeInfo, livraisonOfferte, zone, frais, total: sousTotal - remise + (frais || 0), promos: [...utilisees] };
}
