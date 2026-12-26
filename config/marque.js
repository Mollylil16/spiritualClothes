// ─────────────────────────────────────────────────────────────
//  LA MARQUE, EN UN SEUL ENDROIT
//  Nom, couleurs, contacts, textes. Tout ce qui est modifié ensuite
//  dans Dashboard > Réglages passe devant ce fichier.
// ─────────────────────────────────────────────────────────────

export const MARQUE = {
  nom: 'SpiritualClothes',
  slogan: 'La première collection est là.',
  description: 'Vêtements SpiritualClothes : t-shirts, longsleeves et démembrés. Commande en ligne et livraison.',
  logo: '/images/logo.png', // symbole affiché à côté du nom. Vide = le nom seul, en lettres.

  couleurs: {
    fond: '#EFE5D4', // beige de la page
    surface: '#FAF5EB', // beige clair des cartes
    texte: '#2E1B12', // brun profond
    moyen: '#7B4F35', // brun moyen
    accent: '#C8973F', // doré
  },

  contact: { telephone: '', whatsapp: '', email: '', adresse: '', horaires: '' },
  reseaux: { instagram: '', facebook: '', tiktok: '' },

  // Une photo ou une vidéo derrière le mannequin (facultatif). La vidéo est jouée au ralenti.
  fondAccueil: '',

  textes: {
    histoireTitre: 'Notre histoire',
    histoire: '',
    livraison: '',
    retours: '',
    conditions: '',
    confidentialite: '',
  },

  // Aucun paiement en ligne n'est branché : ces moyens se règlent à la main avec le client.
  paiements: [
    { id: 'livraison', nom: 'Espèces à la livraison', actif: true, consigne: 'Préparez le montant exact si possible.' },
    { id: 'mobile', nom: 'Mobile Money', actif: false, consigne: '' },
  ],

  // Tours du vêtement posé (en cm), par taille. À remplacer par les vraies mesures de la marque.
  // C'est ce tableau qui dit au client si une taille est serrée ou ample sur le mannequin.
  guideTailles: {
    S: { poitrine: 102, longueur: 68, hanches: 98 },
    M: { poitrine: 108, longueur: 70, hanches: 104 },
    L: { poitrine: 114, longueur: 72, hanches: 110 },
    XL: { poitrine: 121, longueur: 74, hanches: 116 },
    XXL: { poitrine: 128, longueur: 76, hanches: 124 },
  },
  guideConfirme: false,
};

// Les vêtements vendus que le mannequin sait porter, et l'endroit du corps où le bouton s'affiche.
// Uniquement des hauts : le pantalon que porte le mannequin est un habit neutre, il n'est pas à vendre.
export const MODELES_3D = {
  tshirt: { nom: 'T-shirts', zone: 'haut', point: 'poitrine' },
  debardeur: { nom: 'Démembrés', zone: 'haut', point: 'epaule' },
  longsleeve: { nom: 'Longsleeves', zone: 'haut', point: 'bras' },
};

export const COUPES = { ajustee: { nom: 'Ajustée', cm: -5 }, droite: { nom: 'Droite', cm: 0 }, ample: { nom: 'Ample', cm: 10 } };
export const TAILLES = ['S', 'M', 'L', 'XL', 'XXL'];
