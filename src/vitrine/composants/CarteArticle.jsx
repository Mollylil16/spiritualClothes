import { Link, useViewTransitionState } from 'react-router';
import { fcfa, libellePromo, stockTotal } from '../../lib/outils.js';
import Visuel from './Visuel.jsx';

export default function CarteArticle({ article: a, grande, sansMorphose }) {
  const vers = `/article/${a.slug}`, transition = useViewTransitionState(vers), epuise = !stockTotal(a), barre = a.prixFinal < a.prix ? a.prix : a.prixBarre > a.prix ? a.prixBarre : 0;
  return (
    <Link to={vers} viewTransition className={`carte${grande ? ' carte-grande' : ''}`}>
      <span className="carte-image">
        <Visuel article={a} className="un" style={transition && !sansMorphose ? { viewTransitionName: 'photo-article' } : undefined} />
        {(a.photos[1] || (!a.photos[0] && a.couleurs[1])) && <Visuel article={a} photo={a.photos[1]} couleur={a.couleurs[1]?.hex} className="deux" alt="" aria-hidden="true" etiquette={false} />}
        <span className="pastilles">{a.exemple && <b className="pastille">Exemple</b>}{epuise ? <b className="pastille">Épuisé</b> : a.promo && <b className="pastille or">{libellePromo(a.promo)}</b>}</span>
      </span>
      <span className="carte-texte"><strong>{a.nom}</strong><span className="prix"><Prix final={a.prixFinal} barre={barre} /></span></span>
    </Link>
  );
}

/** Le prix, partout dans le même ordre : l'ancien prix barré, puis le prix à payer. */
export function Prix({ final, barre }) {
  if (!(barre > 0)) return fcfa(final);
  return <><s><span className="cache">Au lieu de </span>{fcfa(barre)}</s> <span>{fcfa(final)}<span className="cache"> aujourd’hui</span></span></>;
}
