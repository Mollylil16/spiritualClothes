// L'état partagé d'un essayage : quel article, quelle taille, sur quelle carrure.
import { useMemo, useState } from 'react';
import { TAILLES } from '../../../config/marque.js';
import { mesurer, verdict } from '../../lib/essayage.js';
import Choix from './Choix.jsx';

// Tenue de base du mannequin. Le pantalon n'est pas un article (la marque ne vend que des hauts) :
// il habille le bas du corps pour que l'essayage d'un haut ait l'air naturel.
const NEUTRE = { haut: { type: 'tshirt', couleur: '#F5EEDF', motif: '', aisance: 10, longueur: 0 }, bas: { type: 'pantalon', couleur: '#6B4A35', motif: '', aisance: 10, longueur: 0 } };
// Tours du mannequin par carrure (cm), les mêmes que ceux calculés par la 3D : sert avant qu'elle soit chargée.
const CORPS = {
  homme: { S: [94, 87], M: [98, 97], L: [104, 101], XL: [110, 105], XXL: [115, 109] },
  femme: { S: [83, 88], M: [90, 97], L: [96, 102], XL: [101, 107], XXL: [106, 112] },
};

export function useEssayage(article, guide) {
  const [sexe, setSexe] = useState('homme'), [carrure, setCarrure] = useState('M');
  const [choisie, setTaille] = useState(null), [teinte, setCouleur] = useState(null), [mesuresCorps, setMesures] = useState(null);
  const tailles = article?.tailles || [];
  const taille = tailles.some((t) => t.nom === choisie) ? choisie : (tailles.find((t) => t.nom === 'M' && t.stock > 0) || tailles.find((t) => t.stock > 0) || tailles[0])?.nom;
  const couleur = article?.couleurs.find((c) => c.nom === teinte) || article?.couleurs[0];
  const [poitrine, hanches] = CORPS[sexe][carrure], corps = mesuresCorps?.cle === sexe + carrure ? mesuresCorps : { poitrine, hanches };
  const mesure = article ? mesurer(article, taille, guide) : null, avis = mesure ? verdict(mesure, corps) : null;
  const tenue = useMemo(() => {
    const t = { ...NEUTRE };
    if (mesure) t[mesure.zone] = { type: article.modele3d, couleur: couleur?.hex || '#E6D7BC', motif: article.motif3d || '', motifDos: article.motif3dDos || '', aisance: avis.cm, longueur: mesure.longueur };
    return t;
  }, [article?.id, taille, couleur?.hex, avis?.cm, mesure?.longueur]); // eslint-disable-line
  return {
    sexe, carrure, taille, couleur, corps, avis, tenue, setSexe, setCarrure, setTaille, setCouleur, essayable: !!mesure,
    mannequin: { sexe, carrure, haut: tenue.haut, bas: tenue.bas, onMesures: (m) => setMesures({ ...m, cle: sexe + carrure }) },
    cadrage: mesure ? 'haut' : 'corps',
  };
}

export function ReglagesCorps({ e }) {
  return (
    <div className="reglages-corps">
      <Choix titre="Corps" valeur={e.sexe} onChange={e.setSexe} options={[{ valeur: 'homme', nom: 'Homme' }, { valeur: 'femme', nom: 'Femme' }]} />
      <Choix titre="Carrure" aide={`poitrine ${e.corps.poitrine} cm, hanches ${e.corps.hanches} cm`} valeur={e.carrure} onChange={e.setCarrure} options={TAILLES.map((t) => ({ valeur: t, nom: t }))} />
    </div>
  );
}
export function Avis({ e }) {
  if (!e.avis) return null;
  return (
    <div className={`avis avis-${e.avis.niveau}`} role="status">
      <strong>Taille {e.taille} : {e.avis.titre.toLowerCase()}</strong><span>{e.avis.detail}</span>
      <small>Mannequin en {e.carrure}, poitrine {e.corps.poitrine} cm. Une idée de la coupe, pas une garantie que ça vous ira.</small>
    </div>
  );
}
