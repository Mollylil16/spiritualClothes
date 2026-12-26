import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useBoutique } from '../../lib/boutique.jsx';
import { cx, fcfa, libellePromo, whatsapp } from '../../lib/outils.js';
import CarteArticle, { Prix } from '../composants/CarteArticle.jsx';
import Choix from '../composants/Choix.jsx';
import Compteur from '../composants/Compteur.jsx';
import Icone from '../composants/Icone.jsx';
import Visuel from '../composants/Visuel.jsx';
import { Avis, ReglagesCorps, useEssayage } from '../composants/essayage.jsx';
import { voler } from '../composants/voler.js';
import Mannequin from '../mannequin/Mannequin.jsx';
import Introuvable from './Introuvable.jsx';

export default function Article() {
  const { slug } = useParams(), { articles } = useBoutique(), a = articles.find((x) => x.slug === slug);
  return a ? <Fiche key={a.id} a={a} /> : <Introuvable />;
}

function Fiche({ a }) {
  const { articles, ajouter, setOuvert, reglages: r, zones } = useBoutique(), e = useEssayage(a, r.guideTailles);
  const [vue, setVue] = useState(0), [ajoute, setAjoute] = useState(false), minuterie = useRef(0);
  const enStock = a.tailles.find((t) => t.nom === e.taille)?.stock || 0, tout = a.tailles.some((t) => t.stock > 0), barre = a.prixFinal < a.prix ? a.prix : a.prixBarre > a.prix ? a.prixBarre : 0;
  const essai = vue === 'essai', proches = [...articles.filter((x) => x.id !== a.id && x.categorie === a.categorie), ...articles.filter((x) => x.categorie !== a.categorie)].slice(0, 4);
  useEffect(() => { document.title = `${a.nom} · ${r.nom}`; return () => { clearTimeout(minuterie.current); document.title = `${r.nom} · ${r.slogan}`; }; }, [a.nom, r.nom, r.slogan]);
  const mettre = (ev) => {
    ajouter({ id: a.id, taille: e.taille, couleur: e.couleur?.nom || '', qte: 1 }); voler(ev.currentTarget, e.couleur?.hex); setAjoute(true);
    // Pas d'ouverture forcée du panier : une confirmation discrète, et le client choisit de le voir ou de continuer.
    clearTimeout(minuterie.current); minuterie.current = setTimeout(() => setAjoute(false), 6000);
  };
  return (
    <div className="page">
      <p className="fil"><Link to="/boutique" viewTransition>Boutique</Link> / <Link to={`/boutique?categorie=${encodeURIComponent(a.categorie)}`} viewTransition>{a.categorie}</Link></p>
      <div className="fiche">
        <div className="fiche-images">
          <div className={cx('fiche-cadre', essai && 'fiche-essai')}>
            {essai ? <Mannequin {...e.mannequin} cadrage={e.cadrage} /> : <Visuel article={a} photo={a.photos[vue]} couleur={e.couleur?.hex} prioritaire style={{ viewTransitionName: 'photo-article' }} />}
          </div>
          <div className="vignettes">
            {(a.photos.length ? a.photos : ['']).map((p, i) => <button key={p || i} type="button" aria-pressed={vue === i} onClick={() => setVue(i)} aria-label={`Photo ${i + 1}`}><Visuel article={a} photo={p} couleur={e.couleur?.hex} etiquette={false} /></button>)}
            {e.essayable && <button type="button" className="vignette-essai" aria-pressed={essai} onClick={() => setVue('essai')}>Essayer en 3D</button>}
          </div>
        </div>
        <div className="fiche-texte">
          <h1>{a.nom}</h1>
          <p className="fiche-prix"><Prix final={a.prixFinal} barre={barre} /> {a.promo && <b className="pastille or">{libellePromo(a.promo)}</b>}</p>
          {a.exemple && <p className="alerte douce">Article et prix d’exemple.</p>}
          {a.promo?.fin && <Compteur fin={a.promo.fin} />}
          {a.couleurs.length > 0 && <Choix titre="Couleur" aide={e.couleur?.nom} valeur={e.couleur?.nom} onChange={e.setCouleur} options={a.couleurs.map((c) => ({ valeur: c.nom, hex: c.hex, titre: c.nom }))} />}
          <Choix titre="Taille" valeur={e.taille} onChange={e.setTaille} options={a.tailles.map((t) => ({ valeur: t.nom, nom: t.nom, inactif: !t.stock && !essai, titre: t.stock ? undefined : `${t.nom}, épuisé` }))} />
          {essai && <><ReglagesCorps e={e} /><Avis e={e} /></>}
          {enStock > 0 && enStock <= 3 && <p className="discret">Plus que {enStock} en {e.taille}.</p>}
          {/* Sur téléphone, cette barre reste collée en bas de l'écran : le prix et l'ajout au panier toujours à portée de pouce. */}
          <div className="fiche-actions">
            <p className="fiche-actions-prix" aria-hidden="true"><Prix final={a.prixFinal} barre={barre} /></p>
            <button type="button" className="bouton large" disabled={!enStock} onClick={mettre}>{!tout ? 'Épuisé' : !enStock ? `${e.taille} épuisé` : ajoute ? 'Ajouter encore' : 'Ajouter au panier'}</button>
          </div>
          <p className="confirmation" role="status">{ajoute && <><Icone nom="ok" taille={18} /> Ajouté au panier, taille {e.taille}. <button type="button" className="lien" onClick={() => { setAjoute(false); setOuvert(true); }}>Voir le panier</button></>}</p>
          {e.essayable && !essai && <button type="button" className="bouton clair large" onClick={() => setVue('essai')}>Essayer sur le mannequin</button>}
          <div className="fiche-details">
            <p className="multiligne">{a.description}</p>
            {zones.length > 0 && <details><summary>Livraison</summary><ul>{zones.map((z) => <li key={z.id}><span>{z.nom}{z.delai && ` · ${z.delai}`}{z.exemple && ' (exemple)'}</span><b>{z.frais ? fcfa(z.frais) : 'Gratuit'}</b></li>)}</ul></details>}
            {r.textes.retours && <details><summary>Échanges et retours</summary><p className="multiligne">{r.textes.retours}</p></details>}
          </div>
          {r.contact.whatsapp && <a className="lien" href={whatsapp(r.contact.whatsapp, `Bonjour, j’ai une question sur : ${a.nom}`)} target="_blank" rel="noopener noreferrer">Poser une question sur WhatsApp</a>}
        </div>
      </div>
      {proches.length > 0 && <section className="suite"><h2>À voir aussi</h2><div className="grille">{proches.map((x) => <CarteArticle key={x.id} article={x} sansMorphose />)}</div></section>}
    </div>
  );
}
