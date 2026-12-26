import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useBoutique } from '../../lib/boutique.jsx';
import { HAUTS } from '../../lib/essayage.js';
import { useCouleurs } from '../../lib/theme.js';
import { cx, estVideo, fcfa, libellePromo, melanger, stockTotal } from '../../lib/outils.js';
import Apparition from '../composants/Apparition.jsx';
import CarteArticle from '../composants/CarteArticle.jsx';
import Choix from '../composants/Choix.jsx';
import Compteur from '../composants/Compteur.jsx';
import Icone from '../composants/Icone.jsx';
import Lien from '../composants/Lien.jsx';
import NomQuiRespire from '../composants/NomQuiRespire.jsx';
import Tissu from '../composants/Tissu.jsx';
import Univers from '../composants/Univers.jsx';
import { Avis, ReglagesCorps, useEssayage } from '../composants/essayage.jsx';
import { voler } from '../composants/voler.js';
import Mannequin from '../mannequin/Mannequin.jsx';

// Côté de l'étiquette pour chaque bouton posé sur le mannequin (hauts uniquement).
const COTES = { poitrine: 'd', epaule: 'g', bras: 'g' }; // bras à gauche : sinon « Longsleeves » chevauche « T-shirts »

function Scene() {
  const { articles, reglages: r, ajouter } = useBoutique();
  const modeles = Object.entries(HAUTS).filter(([m]) => articles.some((a) => a.modele3d === m));
  const [modele, setModele] = useState(modeles[0]?.[0]), [choisi, setChoisi] = useState(null), [ajoute, setAjoute] = useState(false);
  const duModele = articles.filter((a) => a.modele3d === modele), article = duModele.find((a) => a.id === choisi) || duModele.find((a) => a.motif3d) || duModele[0];
  const e = useEssayage(article, r.guideTailles), stock = article?.tailles.find((t) => t.nom === e.taille)?.stock || 0;
  const video = useRef(null), c = useCouleurs(r.couleurs);
  useEffect(() => { if (video.current) video.current.playbackRate = 0.5; }, [r.fondAccueil]);
  useEffect(() => { if (!ajoute) return undefined; const t = setTimeout(() => setAjoute(false), 2500); return () => clearTimeout(t); }, [ajoute]);
  const choisirModele = (m) => { setModele(m); setChoisi(null); };
  const mettre = (ev) => { ajouter({ id: article.id, taille: e.taille, couleur: e.couleur?.nom || '', qte: 1 }); voler(ev.currentTarget, e.couleur?.hex); setAjoute(true); };
  return (
    <section className="scene" id="essayage" aria-label="Essayage sur mannequin" style={{ '--n': [...r.nom].length }}>
      {r.fondAccueil ? (estVideo(r.fondAccueil) ? <video ref={video} className="scene-fond" src={r.fondAccueil} muted loop autoPlay playsInline aria-hidden="true" /> : <img className="scene-fond" src={r.fondAccueil} alt="" />)
        : <Tissu className="scene-fond" couleurs={[melanger(c.moyen, c.fond, 0.38), melanger(c.fond, c.accent, 0.3), c.surface]} />}
      <NomQuiRespire balise="h1" nom={r.nom} className="scene-nom" />
      <div className="scene-accroche"><p>{r.slogan}</p>
        <div className="scene-actions"><Link to="/boutique" viewTransition className="bouton">Voir la boutique <Icone nom="fleche" taille={18} /></Link>{article && <a href="#cabine" className="lien scene-essayer">Essayer une taille</a>}</div></div>
      <Mannequin {...e.mannequin} boutons={modeles.filter(([, x]) => COTES[x.point]).map(([m, x]) => ({ modele: m, nom: x.nom, point: x.point, cote: COTES[x.point] }))} actif={modele} onBouton={choisirModele} />
      {article && (
        <div className="cabine verre" id="cabine" role="region" aria-label="Cabine d’essayage">
          <div className="cabine-types" role="group" aria-label="Type de vêtement">{modeles.map(([m, x]) => <button key={m} type="button" aria-pressed={m === modele} onClick={() => setModele(m) || setChoisi(null)}>{x.nom}</button>)}</div>
          <div className="cabine-articles">{duModele.map((a) => (
            <button key={a.id} type="button" aria-pressed={a.id === article.id} onClick={() => setChoisi(a.id)}><i style={{ background: a.couleurs[0]?.hex }} /><span>{a.nom}{a.exemple && <small> (exemple)</small>}</span><b>{fcfa(a.prixFinal)}</b></button>))}</div>
          {article.couleurs.length > 1 && <Choix titre="Couleur" aide={e.couleur?.nom} valeur={e.couleur?.nom} onChange={e.setCouleur} options={article.couleurs.map((c) => ({ valeur: c.nom, hex: c.hex, titre: c.nom }))} />}
          <Choix titre="Taille" valeur={e.taille} onChange={e.setTaille} options={article.tailles.map((t) => ({ valeur: t.nom, nom: t.nom }))} />
          <ReglagesCorps e={e} />
          <Avis e={e} />
          <div className="cabine-actions">
            <button type="button" className="bouton large" disabled={!stock} onClick={mettre}>{!stock ? `${e.taille} épuisé` : ajoute ? 'Ajouté au panier' : `Ajouter en ${e.taille}`}</button>
            <Link to={`/article/${article.slug}`} viewTransition className="lien">Voir l’article</Link>
          </div>
        </div>)}
    </section>
  );
}

function Promo({ promo }) {
  return (
    <Apparition balise="section" className="promo">
      <p className="promo-valeur">{libellePromo(promo)}</p>
      <div><h2>{promo.nom}</h2>{promo.minimum > 0 && <p>Dès {fcfa(promo.minimum)} d’achat.</p>}<Link to="/boutique?promo=1" viewTransition className="lien">Voir les articles</Link></div>
      {promo.fin && <Compteur fin={promo.fin} />}
    </Apparition>
  );
}

function Publicite({ annonce: a, couleurs }) {
  return (
    <section className="publicite">
      {a.image ? <img src={a.image} alt="" loading="lazy" /> : <Tissu couleurs={[couleurs.texte, couleurs.moyen, couleurs.accent]} vitesse={0.8} />}
      <Apparition className="publicite-carte verre"><h2>{a.titre}</h2>{a.texte && <p>{a.texte}</p>}{a.bouton && a.lien && <Lien vers={a.lien} className="bouton">{a.bouton}</Lien>}</Apparition>
    </section>
  );
}

export default function Accueil() {
  const { articles, annonces, promos, categories, reglages: r } = useBoutique();
  const vedettes = articles.filter((a) => a.vedette && stockTotal(a)).slice(0, 5), t = r.textes;
  return (
    <>
      <Scene />
      <Univers nom={r.nom} ligne={categories.join(' · ')} />
      {vedettes.length > 0 && (
        <section className="bloc">
          <div className="bloc-titre"><h2>À la une</h2><Link to="/boutique" viewTransition className="lien">Tous les articles</Link></div>
          <div className={cx('grille', vedettes.length === 5 && 'grille-une')}>{vedettes.map((a, i) => <Apparition key={a.id} delai={i * 90}><CarteArticle article={a} grande={i === 0} /></Apparition>)}</div>
        </section>)}
      {promos.slice(0, 1).map((p) => <Promo key={p.id} promo={p} />)}
      {annonces.filter((a) => a.type === 'publicite').map((a) => <Publicite key={a.id} annonce={a} couleurs={r.couleurs} />)}
      {categories.length > 1 && (
        <section className="bloc">
          <h2 className="cache">Catégories</h2>
          <ul className="categories">{categories.map((c) => <li key={c}><Link to={`/boutique?categorie=${encodeURIComponent(c)}`} viewTransition><span>{c}</span><small>{articles.filter((a) => a.categorie === c).length}</small></Link></li>)}</ul>
        </section>)}
      {t.histoire && <Apparition balise="section" className="bloc histoire"><h2>{t.histoireTitre}</h2><p>{t.histoire}</p></Apparition>}
      <section className="bloc etapes">
        <h2>Commander, c’est simple</h2>
        <ol><li><h3>Choisissez</h3><p>Essayez la taille sur le mannequin, puis ajoutez au panier.</p></li><li><h3>Donnez votre numéro</h3><p>Votre nom, votre téléphone et votre quartier suffisent. Pas de compte à créer.</p></li><li><h3>Recevez</h3><p>Suivez la livraison avec votre numéro de commande.</p></li></ol>
      </section>
    </>
  );
}
