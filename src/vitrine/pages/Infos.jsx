import { useBoutique } from '../../lib/boutique.jsx';
import { TAILLES } from '../../../config/marque.js';
import { fcfa } from '../../lib/outils.js';

export default function Infos() {
  const { reglages: r, zones } = useBoutique(), t = r.textes;
  const bloc = (id, titre, texte) => texte && <section id={id}><h2>{titre}</h2><p className="multiligne">{texte}</p></section>;
  return (
    <div className="page etroite infos"><h1 className="titre-page">Infos</h1>
      {zones.length > 0 && <section id="livraison"><h2>Livraison</h2>{t.livraison && <p className="multiligne">{t.livraison}</p>}<table><tbody>{zones.map((z) => <tr key={z.id}><th scope="row">{z.nom}{z.exemple && ' (exemple)'}</th><td>{z.delai}</td><td>{z.frais ? fcfa(z.frais) : 'Gratuit'}</td></tr>)}</tbody></table></section>}
      <section id="tailles"><h2>Guide des tailles</h2><p>{r.guideConfirme ? 'Mesures du vêtement, en centimètres.' : 'Mesures d’exemple, en attendant celles de la marque.'}</p>
        <table><thead><tr><th scope="col">Taille</th><th scope="col">Tour de poitrine</th><th scope="col">Longueur</th><th scope="col">Tour de hanches</th></tr></thead><tbody>{TAILLES.map((x) => <tr key={x}><th scope="row">{x}</th><td>{r.guideTailles[x].poitrine}</td><td>{r.guideTailles[x].longueur}</td><td>{r.guideTailles[x].hanches}</td></tr>)}</tbody></table></section>
      {bloc('retours', 'Échanges et retours', t.retours)}{bloc('conditions', 'Conditions de vente', t.conditions)}{bloc('confidentialite', 'Vos données', t.confidentialite)}
    </div>
  );
}
