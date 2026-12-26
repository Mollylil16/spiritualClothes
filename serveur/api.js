// Toutes les adresses /api/… : d'abord celles de la vitrine, puis celles du dashboard.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { base, sauver, reglages, changerReglages, nouvelId, MEDIAS } from './base.js';
import { calculerPanier, prixArticle, enCours, promoActive } from './promotions.js';
import { Erreur, FICHES, texte, exige, entier, telephone, email, validerReglages } from './validation.js';
import { slug } from './exemples.js';
import * as auth from './auth.js';

export const STATUTS = ['nouvelle', 'confirmee', 'preparee', 'en_livraison', 'livree', 'annulee'];
const maintenant = () => new Date().toISOString();
const trouver = (liste, id, quoi = 'Élément') => { const x = liste.find((y) => y.id === id); if (!x) throw new Erreur(`${quoi} introuvable.`, 404); return x; };

// ───────── Vitrine ─────────
export function boutiquePublique() {
  const r = reglages(), recentes = (l) => [...l].sort((a, b) => !!a.exemple - !!b.exemple || b.cree.localeCompare(a.cree));
  // Dès qu'une vraie annonce est en ligne, l'exemple du même type disparaît.
  const annonces = recentes(base.annonces.filter((a) => a.active && enCours(a))), vraies = new Set(annonces.filter((a) => !a.exemple).map((a) => a.type));
  return {
    reglages: { ...r, paiements: r.paiements.filter((p) => p.actif) },
    categories: base.categories.filter((c) => base.articles.some((a) => a.visible && a.categorie === c)),
    articles: base.articles.filter((a) => a.visible).map((a) => {
      const { prix, promo } = prixArticle(a, base.promotions);
      return { ...a, prixFinal: prix, promo: promo && { nom: promo.nom, fin: promo.fin, type: promo.type, valeur: promo.valeur } };
    }),
    zones: base.zones.filter((z) => z.actif),
    annonces: annonces.filter((a) => !a.exemple || !vraies.has(a.type)),
    promos: recentes(base.promotions.filter((p) => !p.code && promoActive(p))).map(({ id, nom, type, valeur, minimum, fin }) => ({ id, nom, type, valeur, minimum, fin })),
  };
}

const devisPublic = (d) => ({
  lignes: d.lignes.map((l) => ({ cle: l.cle, id: l.article.id, slug: l.article.slug, nom: l.article.nom, photo: l.article.photos[0] || '', modele3d: l.article.modele3d, teinte: l.article.couleurs.find((c) => c.nom === l.couleur)?.hex || '', taille: l.taille.nom, couleur: l.couleur, qte: l.qte, stock: l.taille.stock, prixBase: l.article.prix, prix: l.prix, promo: l.promo?.nom || '' })),
  soucis: d.soucis, sousTotal: d.sousTotal, remise: d.remise, details: d.details, code: d.code, livraisonOfferte: d.livraisonOfferte, frais: d.frais, total: d.total,
});

function commander(corps) {
  const cle = texte(corps.cle, 60);
  const nom = exige(corps.nom, 'Indiquez votre nom.', 80), tel = telephone(corps.telephone), mail = email(corps.email);
  // Double clic ou réseau lent : une seule commande. La clé seule ne suffit pas à retrouver une commande,
  // il faut aussi le téléphone du client, sinon n'importe qui obtiendrait le lien de suivi.
  const deja = cle && base.commandes.find((c) => c.cle === cle);
  if (deja && deja.client.telephone === tel) return { jeton: deja.jeton, numero: deja.numero };
  if (deja) throw new Erreur('Cette commande ne peut pas être enregistrée. Rechargez la page, puis validez à nouveau.', 409);
  const d = calculerPanier(base, corps);
  if (d.soucis.length) throw new Erreur(d.soucis[0], 409);
  if (!d.lignes.length) throw new Erreur('Votre panier est vide.');
  if (!d.zone) throw new Erreur('Choisissez une zone de livraison.');
  if (corps.code && !d.code?.ok) throw new Erreur(d.code?.message || 'Code promo refusé.', 409);
  if (entier(corps.totalVu) !== d.total) throw new Erreur('Un prix vient de changer. Vérifiez le nouveau total, puis validez.', 409);
  const adresse = d.zone.id === 'retrait' ? '' : exige(corps.adresse, 'Indiquez votre adresse ou votre quartier.', 300);
  const moyen = reglages().paiements.find((p) => p.actif && p.id === corps.paiement);
  if (!moyen) throw new Erreur('Choisissez un moyen de paiement.');

  let client = base.clients.find((c) => c.telephone === tel);
  if (client) Object.assign(client, { email: client.email || mail, adresse: client.adresse || adresse, ville: client.ville || d.zone.nom });
  else base.clients.push((client = { id: nouvelId(), nom, telephone: tel, email: mail, ville: d.zone.nom, adresse, note: '', cree: maintenant() }));
  for (const l of d.lignes) l.taille.stock -= l.qte;
  for (const p of d.promos) p.utilisations++;
  const commande = {
    id: nouvelId(), numero: `SC-${++base.compteur}`, jeton: crypto.randomBytes(18).toString('base64url'), cle, clientId: client.id, client: { nom, telephone: tel, email: mail },
    livraison: { zoneId: d.zone.id, zone: d.zone.nom, frais: d.frais, adresse, repere: texte(corps.repere, 200), livreurId: '', date: '' },
    lignes: d.lignes.map((l) => ({ articleId: l.article.id, slug: l.article.slug, nom: l.article.nom, taille: l.taille.nom, couleur: l.couleur, qte: l.qte, prixBase: l.article.prix, prix: l.prix, photo: l.article.photos[0] || '' })),
    sousTotal: d.sousTotal, remise: d.remise, promo: d.details.map((x) => x.nom).join(', '), promoIds: d.promos.map((p) => p.id), total: d.total,
    paiement: { id: moyen.id, nom: moyen.nom, paye: false }, statut: 'nouvelle', historique: [{ statut: 'nouvelle', date: maintenant() }], noteClient: texte(corps.note, 500), noteInterne: '', cree: maintenant(),
  };
  base.commandes.push(commande);
  sauver();
  return { jeton: commande.jeton, numero: commande.numero };
}

const suiviPublic = (c) => ({ numero: c.numero, statut: c.statut, historique: c.historique, lignes: c.lignes, sousTotal: c.sousTotal, remise: c.remise, promo: c.promo, total: c.total, livraison: { zone: c.livraison.zone, frais: c.livraison.frais, date: c.livraison.date }, paiement: { nom: c.paiement.nom, paye: c.paiement.paye, consigne: reglages().paiements.find((p) => p.id === c.paiement.id)?.consigne || '' }, prenom: c.client.nom.split(' ')[0], cree: c.cree });

// ───────── Dashboard ─────────
function changerCommande(c, x) {
  if (x.statut !== undefined && x.statut !== c.statut) {
    if (!STATUTS.includes(x.statut)) throw new Erreur('Statut inconnu.');
    const stockDe = (l) => base.articles.find((a) => a.id === l.articleId)?.tailles.find((t) => t.nom === l.taille);
    if (!c.exemple && x.statut === 'annulee') {
      for (const l of c.lignes) { const t = stockDe(l); if (t) t.stock += l.qte; }
      for (const id of c.promoIds) { const p = base.promotions.find((y) => y.id === id); if (p) p.utilisations = Math.max(0, p.utilisations - 1); }
    }
    if (!c.exemple && c.statut === 'annulee') {
      const manque = c.lignes.find((l) => { const t = stockDe(l); return t && t.stock < c.lignes.filter((y) => y.articleId === l.articleId && y.taille === l.taille).reduce((s, y) => s + y.qte, 0); });
      if (manque) throw new Erreur(`Plus assez de stock pour ${manque.nom} en ${manque.taille}.`, 409);
      // La place libérée par l'annulation a pu être reprise par une autre commande : on ne dépasse pas la limite.
      const promos = c.promoIds.map((id) => base.promotions.find((y) => y.id === id)).filter(Boolean);
      const pleine = promos.find((p) => p.limite && p.utilisations >= p.limite);
      if (pleine) throw new Erreur(`La promotion « ${pleine.nom} » a atteint sa limite de ${pleine.limite} utilisations : cette commande ne peut pas être réactivée. Augmente la limite dans Promotions, ou crée une nouvelle commande.`, 409);
      for (const l of c.lignes) { const t = stockDe(l); if (t) t.stock -= l.qte; }
      for (const p of promos) p.utilisations++;
    }
    c.statut = x.statut;
    c.historique.push({ statut: x.statut, date: maintenant() });
    if (x.statut === 'livree' && c.paiement.id === 'livraison') c.paiement.paye = true;
  }
  if (x.paye !== undefined) c.paiement.paye = !!x.paye;
  if (x.livreurId !== undefined) c.livraison.livreurId = base.livreurs.some((l) => l.id === x.livreurId) ? x.livreurId : '';
  if (x.date !== undefined) c.livraison.date = /^\d{4}-\d\d-\d\d$/.test(x.date) ? x.date : '';
  if (x.noteInterne !== undefined) c.noteInterne = texte(x.noteInterne, 1000);
}

function slugLibre(nom, id) {
  const s = slug(nom); let r = s, i = 2;
  while (base.articles.some((a) => a.slug === r && a.id !== id)) r = `${s}-${i++}`;
  return r;
}

function supprimerExemples() {
  for (const k of ['commandes', 'clients', 'articles', 'promotions', 'annonces']) base[k] = base[k].filter((x) => !x.exemple);
  // Un vrai client a pu passer commande sur une boutique d'exemple : ses commandes restent.
}

const SIGNATURES = [
  ['jpg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff], ['png', (b) => b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))],
  ['webp', (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'], ['mp4', (b) => b.toString('latin1', 4, 8) === 'ftyp'], ['webm', (b) => b.readUInt32BE(0) === 0x1a45dfa3],
];

const csv = (lignes) => `\ufeff${lignes.map((l) => l.map((v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; }).join(';')).join('\r\n')}`;

function toutLeDashboard() {
  const { articles, clients, commandes, zones, livreurs, promotions, annonces, categories } = base;
  return { reglages: reglages(), identifiant: base.admin.identifiant, articles, clients, commandes: commandes.map(({ cle, ...c }) => c), zones, livreurs, promotions, annonces, categories };
}

/** Rend un objet (envoyé en JSON), ou { fichier, nom, type } pour un téléchargement. */
export async function repondre(req, res, chemin, lireJson, lireBrut) {
  const M = req.method, est = (m, c) => M === m && chemin === c;

  if (est('GET', '/api/boutique')) return boutiquePublique();
  if (est('POST', '/api/panier')) { auth.freiner(req, 'panier', 240, 5); return devisPublic(calculerPanier(base, await lireJson())); }
  if (est('POST', '/api/commandes')) { auth.freiner(req, 'commande', 15, 30); return commander(await lireJson()); }
  if (est('POST', '/api/suivi')) {
    auth.freiner(req, 'suivi', 12, 15);
    const x = await lireJson(), n = texte(x.numero, 20).toUpperCase().replace(/^(SC)?-?/, 'SC-'), tel = telephone(x.telephone);
    const c = base.commandes.find((y) => y.numero === n && y.client.telephone === tel);
    if (!c) throw new Erreur('Aucune commande avec ce numéro et ce téléphone.', 404);
    return { jeton: c.jeton };
  }
  const suivi = M === 'GET' && /^\/api\/suivi\/([\w-]{10,60})$/.exec(chemin);
  if (suivi) { auth.freiner(req, 'suivi-lien', 120, 15); const c = base.commandes.find((y) => y.jeton === suivi[1]); if (!c) throw new Erreur('Commande introuvable.', 404); return suiviPublic(c); }

  if (!chemin.startsWith('/api/admin/')) throw new Erreur('Adresse inconnue.', 404);
  // Un autre site ne peut pas agir à la place du gérant : cookie Strict, et en-tête que seul le dashboard envoie.
  if (M !== 'GET' && req.headers['x-dashboard'] !== '1') throw new Erreur('Demande refusée.', 403);
  const quoi = chemin.slice('/api/admin/'.length);

  if (est('GET', '/api/admin/etat')) return { installe: !!base.admin, connecte: auth.connecte(req) };
  if (est('POST', '/api/admin/installer')) {
    auth.freiner(req, 'installer', 10, 15);
    if (base.admin) throw new Erreur('Le compte existe déjà.', 409);
    const x = await lireJson();
    if (texte(x.code, 20).toUpperCase() !== auth.codeInstallation) throw new Erreur('Code d’installation incorrect : regarde dans le terminal où tourne le site.', 403);
    await auth.definirCompte(x.identifiant, x.motDePasse); auth.ouvrirSession(req, res);
    return { ok: true };
  }
  if (est('POST', '/api/admin/connexion')) {
    auth.freiner(req, 'connexion', 8, 15);
    const x = await lireJson();
    if (!(await auth.motDePasseBon(x.identifiant, x.motDePasse))) throw new Erreur('Identifiant ou mot de passe incorrect.', 401);
    auth.relacher(req, 'connexion'); auth.ouvrirSession(req, res);
    return { ok: true };
  }
  if (!auth.connecte(req)) throw new Erreur('Connecte-toi d’abord.', 401);

  if (est('POST', '/api/admin/deconnexion')) { auth.fermerSession(req, res); return { ok: true }; }
  if (est('GET', '/api/admin/tout')) return toutLeDashboard();
  if (est('PUT', '/api/admin/mot-de-passe')) {
    auth.freiner(req, 'connexion', 8, 15);
    const x = await lireJson();
    if (!(await auth.motDePasseBon(base.admin.identifiant, x.ancien))) throw new Erreur('L’ancien mot de passe est incorrect.', 403);
    await auth.definirCompte(base.admin.identifiant, x.nouveau); auth.ouvrirSession(req, res);
    return { ok: true };
  }
  if (est('PUT', '/api/admin/reglages')) { changerReglages(validerReglages(await lireJson())); sauver(); return toutLeDashboard(); }
  if (est('PUT', '/api/admin/categories')) {
    const x = await lireJson(), noms = [...new Set((Array.isArray(x.categories) ? x.categories : []).map((c) => texte(c, 40)).filter(Boolean))].slice(0, 30);
    const perdue = base.categories.find((c) => !noms.includes(c) && base.articles.some((a) => a.categorie === c));
    if (perdue) throw new Erreur(`Des articles sont encore dans « ${perdue} ». Change leur catégorie d’abord.`, 409);
    base.categories = noms; sauver(); return toutLeDashboard();
  }
  if (est('DELETE', '/api/admin/exemples')) { supprimerExemples(); sauver(); return toutLeDashboard(); }
  if (est('POST', '/api/admin/images')) {
    const b = await lireBrut(60 * 1024 * 1024), s = b.length > 12 && SIGNATURES.find(([, ok]) => ok(b));
    if (!s) throw new Erreur('Format non reconnu. Utilise JPG, PNG ou WebP pour une image, MP4 ou WebM pour une vidéo.');
    if (!/mp4|webm/.test(s[0]) && b.length > 12 * 1024 * 1024) throw new Erreur('Image trop lourde (12 Mo au maximum).');
    const nom = `${crypto.randomBytes(9).toString('hex')}.${s[0]}`;
    await fs.promises.writeFile(path.join(MEDIAS, nom), b);
    return { url: `/media/${nom}` };
  }
  if (est('GET', '/api/admin/export/clients')) {
    const n = (id) => base.commandes.filter((c) => c.clientId === id && c.statut !== 'annulee');
    return { type: 'text/csv; charset=utf-8', nom: 'clients.csv', fichier: csv([['Nom', 'Téléphone', 'E-mail', 'Ville', 'Adresse', 'Commandes', 'Total FCFA', 'Note'], ...base.clients.map((c) => [c.nom, c.telephone, c.email, c.ville, c.adresse, n(c.id).length, n(c.id).reduce((s, y) => s + y.total, 0), c.note])]) };
  }
  if (est('GET', '/api/admin/export/commandes')) {
    return { type: 'text/csv; charset=utf-8', nom: 'commandes.csv', fichier: csv([['Numéro', 'Date', 'Client', 'Téléphone', 'Zone', 'Adresse', 'Articles', 'Remise', 'Livraison', 'Total FCFA', 'Paiement', 'Payé', 'Statut'], ...base.commandes.map((c) => [c.numero, c.cree.slice(0, 16).replace('T', ' '), c.client.nom, c.client.telephone, c.livraison.zone, c.livraison.adresse, c.lignes.map((l) => `${l.qte} x ${l.nom} ${l.taille} ${l.couleur}`).join(', '), c.remise, c.livraison.frais, c.total, c.paiement.nom, c.paiement.paye ? 'oui' : 'non', c.statut])]) };
  }
  if (est('GET', '/api/admin/export/sauvegarde')) { const { admin, sessions, ...reste } = base; return { type: 'application/json', nom: `sauvegarde-${maintenant().slice(0, 10)}.json`, fichier: JSON.stringify(reste, null, 1) }; }

  const [collection, id] = quoi.split('/');
  if (collection === 'commandes' && id) {
    const c = trouver(base.commandes, id, 'Commande');
    if (M === 'PATCH') changerCommande(c, await lireJson());
    else if (M === 'DELETE') {
      if (!c.exemple && !['annulee', 'livree'].includes(c.statut)) throw new Erreur('Annule la commande avant de l’effacer, pour remettre le stock.', 409);
      base.commandes = base.commandes.filter((y) => y !== c);
    } else throw new Erreur('Action inconnue.', 405);
    sauver(); return toutLeDashboard();
  }
  if (collection === 'prix' && M === 'PUT') { // changement rapide depuis la liste des articles
    const x = await lireJson();
    // Tout ou rien : on vérifie chaque article avant de changer le moindre prix.
    const changements = (Array.isArray(x.prix) ? x.prix : []).map((p) => [trouver(base.articles, p?.id, 'Article'), entier(p?.prix)]);
    for (const [a, prix] of changements) { a.prix = prix; delete a.exemple; }
    sauver(); return toutLeDashboard();
  }
  if (Object.hasOwn(FICHES, collection)) {
    if (M === 'POST' && !id) {
      const x = { id: nouvelId(), ...FICHES[collection](await lireJson(), base), cree: maintenant() };
      if (collection === 'articles') x.slug = slugLibre(x.nom, x.id);
      if (collection === 'promotions') x.utilisations = 0;
      if (collection === 'clients' && base.clients.some((c) => c.telephone === x.telephone)) throw new Erreur('Un client a déjà ce numéro.', 409);
      base[collection].push(x);
    } else if (M === 'PUT' && id) {
      const ancien = trouver(base[collection], id), x = FICHES[collection](await lireJson(), base, id);
      if (collection === 'clients' && base.clients.some((c) => c.telephone === x.telephone && c.id !== id)) throw new Erreur('Un client a déjà ce numéro.', 409);
      Object.assign(ancien, x);
      delete ancien.exemple; // modifié par le gérant : ce n'est plus un exemple
      if (collection === 'articles') ancien.slug = slugLibre(x.nom, id);
    } else if (M === 'DELETE' && id) {
      trouver(base[collection], id);
      if (collection === 'clients' && base.commandes.some((c) => c.clientId === id)) throw new Erreur('Ce client a des commandes : efface-les d’abord.', 409);
      base[collection] = base[collection].filter((y) => y.id !== id);
    } else throw new Erreur('Action inconnue.', 405);
    sauver(); return toutLeDashboard();
  }
  throw new Erreur('Adresse inconnue.', 404);
}
