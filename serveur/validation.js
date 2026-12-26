// Nettoie tout ce qui vient d'un formulaire avant de l'enregistrer.
import { MARQUE, MODELES_3D, COUPES, TAILLES } from '../config/marque.js';

export class Erreur extends Error {
  constructor(message, code = 400) { super(message); this.code = code; }
}
export const texte = (v, max = 200) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max) : '');
export const exige = (v, message, max) => { const t = texte(v, max); if (!t) throw new Erreur(message); return t; };
export const entier = (v, min = 0, max = 1e8) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
const parmi = (v, liste, defaut) => (liste.includes(v) ? v : defaut);
const hex = (v, defaut) => (/^#[0-9a-f]{6}$/i.test(v) ? v : defaut);
const date = (v) => (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) && !Number.isNaN(Date.parse(`${v}Z`)) ? v : '');
export const media = (v) => (/^\/(media|images)\/([\w-]+\/)?[\w-]+(\.[\w-]+)*\.(jpe?g|png|webp|mp4|webm)$/i.test(v) ? v : '');
const lien = (v) => { const t = texte(v, 300); return /^\/(?![/\\])/.test(t) || /^https:\/\/[^\s"'<>]+$/i.test(t) ? t : ''; };
const liste = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
// La marque ne vend que des hauts : un article ne peut prendre qu'une forme portée en haut du corps.
const FORMES = Object.keys(MODELES_3D).filter((k) => MODELES_3D[k].zone === 'haut');

/** Numéro ivoirien à 10 chiffres, ou numéro étranger avec son indicatif. Rend +225XXXXXXXXXX. */
export function telephone(v) {
  let n = texte(v, 30).replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  if (n.startsWith('00')) n = `+${n.slice(2)}`;
  if (/^\d{10}$/.test(n)) n = `+225${n}`;
  if (/^225\d{10}$/.test(n)) n = `+${n}`;
  if (!/^\+[1-9]\d{7,14}$/.test(n) || (n.startsWith('+225') && n.length !== 14)) throw new Erreur('Numéro de téléphone incomplet : 10 chiffres pour la Côte d’Ivoire, ou l’indicatif du pays.');
  return n;
}
export function email(v) {
  const t = texte(v, 120);
  if (t && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) throw new Erreur('Adresse e-mail incorrecte.');
  return t;
}

export const FICHES = {
  articles(x, base) {
    const tailles = liste(x.tailles, 20).map((t) => ({ nom: texte(t?.nom, 12), stock: entier(t?.stock, 0, 1e5) })).filter((t, i, l) => t.nom && l.findIndex((y) => y.nom === t.nom) === i);
    return {
      nom: exige(x.nom, 'Donne un nom à l’article.', 80), description: texte(x.description, 3000), prix: entier(x.prix, 0), prixBarre: entier(x.prixBarre, 0) || null,
      categorie: parmi(x.categorie, base.categories, base.categories[0] || ''), modele3d: parmi(x.modele3d, FORMES, ''), coupe: parmi(x.coupe, Object.keys(COUPES), 'droite'),
      tailles: tailles.length ? tailles : [{ nom: 'Unique', stock: 0 }],
      couleurs: liste(x.couleurs, 12).map((c) => ({ nom: texte(c?.nom, 30), hex: hex(c?.hex, '#E6D7BC') })).filter((c) => c.nom),
      photos: liste(x.photos, 8).map(media).filter(Boolean), motif3d: media(x.motif3d), motif3dDos: media(x.motif3dDos), vedette: !!x.vedette, visible: !!x.visible,
    };
  },
  clients: (x) => ({ nom: exige(x.nom, 'Donne le nom du client.', 80), telephone: telephone(x.telephone), email: email(x.email), ville: texte(x.ville, 60), adresse: texte(x.adresse, 300), note: texte(x.note, 1000) }),
  zones: (x) => ({ nom: exige(x.nom, 'Donne le nom de la zone.', 60), frais: entier(x.frais), delai: texte(x.delai, 60), actif: !!x.actif }),
  livreurs: (x) => ({ nom: exige(x.nom, 'Donne le nom du livreur.', 60), telephone: telephone(x.telephone) }),
  promotions(x, base, id) {
    const type = parmi(x.type, ['pourcentage', 'montant', 'livraison'], 'pourcentage'), code = texte(x.code, 30).toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (code && base.promotions.some((p) => p.code === code && p.id !== id)) throw new Erreur('Ce code est déjà utilisé par une autre promotion.');
    const r = {
      nom: exige(x.nom, 'Donne un nom à la promotion.', 80), type, valeur: type === 'livraison' ? 0 : entier(x.valeur, 0, type === 'pourcentage' ? 100 : 1e7), code,
      cible: parmi(x.cible, ['tout', 'categorie', 'articles'], 'tout'), categorie: parmi(x.categorie, base.categories, ''), articles: liste(x.articles, 500).filter((a) => base.articles.some((y) => y.id === a)),
      minimum: entier(x.minimum), limite: entier(x.limite), debut: date(x.debut), fin: date(x.fin), actif: !!x.actif,
    };
    if (type !== 'livraison' && !r.valeur) throw new Erreur('Indique le montant de la réduction.');
    if (r.debut && r.fin && r.fin <= r.debut) throw new Erreur('La fin doit être après le début.');
    return r;
  },
  annonces(x) {
    const r = {
      type: parmi(x.type, ['bandeau', 'publicite', 'popup'], 'bandeau'), titre: exige(x.titre, 'Écris le titre de l’annonce.', 120), texte: texte(x.texte, 600), image: media(x.image),
      bouton: texte(x.bouton, 40), lien: lien(x.lien), debut: date(x.debut), fin: date(x.fin), active: !!x.active,
    };
    if (r.bouton && !r.lien) throw new Erreur('Indique où mène le bouton : /boutique, ou une adresse qui commence par https://');
    if (r.debut && r.fin && r.fin <= r.debut) throw new Erreur('La fin doit être après le début.');
    return r;
  },
};

export function validerReglages(x) {
  const o = (v) => (v && typeof v === 'object' ? v : {}), D = MARQUE, tel = (v) => (texte(v, 30) ? telephone(v) : '');
  const paiements = D.paiements.map((d) => {
    const p = o(liste(x.paiements, 10).find((y) => y?.id === d.id));
    return { id: d.id, nom: texte(p.nom, 40) || d.nom, actif: !!p.actif, consigne: texte(p.consigne, 400) };
  });
  if (!paiements.some((p) => p.actif)) throw new Erreur('Garde au moins un moyen de paiement actif.');
  return {
    nom: exige(x.nom, 'La marque a besoin d’un nom.', 40), slogan: texte(x.slogan, 120), description: texte(x.description, 300), logo: media(x.logo), fondAccueil: media(x.fondAccueil),
    couleurs: Object.fromEntries(Object.entries(D.couleurs).map(([k, d]) => [k, hex(o(x.couleurs)[k], d)])),
    contact: { telephone: tel(o(x.contact).telephone), whatsapp: tel(o(x.contact).whatsapp), email: email(o(x.contact).email), adresse: texte(o(x.contact).adresse, 200), horaires: texte(o(x.contact).horaires, 200) },
    reseaux: Object.fromEntries(Object.keys(D.reseaux).map((k) => [k, lien(o(x.reseaux)[k])])),
    textes: Object.fromEntries(Object.keys(D.textes).map((k) => [k, texte(o(x.textes)[k], k === 'histoireTitre' ? 80 : 8000)])),
    paiements,
    guideTailles: Object.fromEntries(TAILLES.map((t) => [t, Object.fromEntries(['poitrine', 'longueur', 'hanches'].map((m) => [m, entier(o(o(x.guideTailles)[t])[m], 30, 250)]))])),
    guideConfirme: !!x.guideConfirme,
  };
}
