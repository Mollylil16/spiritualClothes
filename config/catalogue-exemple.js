// ─────────────────────────────────────────────────────────────
//  ARTICLES ET PRIX D'EXEMPLE (en FCFA)
//  Tout est inventé pour montrer le site. Deux façons de mettre les vrais prix :
//   • Dashboard > Articles : tape le nouveau prix dans la liste, c'est en ligne tout de suite.
//   • Ici, AVANT le premier lancement (ce fichier ne sert qu'à créer la boutique la première fois ;
//     pour repartir de zéro, supprime le dossier « donnees »).
// ─────────────────────────────────────────────────────────────

const stock = (n) => ({ S: n, M: n + 2, L: n + 2, XL: n, XXL: Math.max(0, n - 3) });
const SABLE = { nom: 'Sable', hex: '#E6D7BC' }, BRUN = { nom: 'Brun', hex: '#4A2D1F' }, NOIR = { nom: 'Noir', hex: '#1F1A17' };
const CREME = { nom: 'Crème', hex: '#F5EEDF' }, OCRE = { nom: 'Ocre', hex: '#B9782F' }, OLIVE = { nom: 'Olive', hex: '#6A6A45' };

export const ARTICLES = [
  { nom: 'T-shirt Souffle', prix: 8000, categorie: 'T-shirts', modele3d: 'tshirt', coupe: 'droite', couleurs: [CREME, BRUN, NOIR], stock: stock(6), vedette: true },
  { nom: 'T-shirt Lumière', prix: 8000, categorie: 'T-shirts', modele3d: 'tshirt', coupe: 'ample', couleurs: [OCRE, SABLE], stock: stock(5), vedette: true },
  { nom: 'Démembré Aube', prix: 7000, categorie: 'Démembrés', modele3d: 'debardeur', coupe: 'ajustee', couleurs: [SABLE, NOIR], stock: stock(8), vedette: true },
  { nom: 'Démembré Racine', prix: 7000, categorie: 'Démembrés', modele3d: 'debardeur', coupe: 'droite', couleurs: [BRUN, CREME], stock: stock(4) },
  { nom: 'Longsleeve Harmattan', prix: 10000, categorie: 'Longsleeves', modele3d: 'longsleeve', coupe: 'droite', couleurs: [SABLE, OLIVE], stock: stock(4), vedette: true },
  { nom: 'Longsleeve Silence', prix: 10000, categorie: 'Longsleeves', modele3d: 'longsleeve', coupe: 'ample', couleurs: [BRUN, CREME, NOIR], stock: stock(3), vedette: true },
];

// La marque vend seulement des t-shirts, des longsleeves et des démembrés.
export const CATEGORIES = ['T-shirts', 'Longsleeves', 'Démembrés'];

export const ZONES = [
  { nom: 'Bonoua', frais: 1000, delai: '' },
  { nom: 'Grand-Bassam', frais: 1500, delai: '' },
  { nom: 'Abidjan', frais: 2000, delai: '' },
  { nom: 'Autre ville', frais: 3000, delai: '' },
];
