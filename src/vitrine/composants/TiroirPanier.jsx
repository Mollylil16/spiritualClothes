import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useBoutique } from '../../lib/boutique.jsx';
import { useDevis } from '../../lib/devis.js';
import { fcfa } from '../../lib/outils.js';
import Icone from './Icone.jsx';
import Visuel from './Visuel.jsx';

export function LignesPanier({ devis, compact }) {
  const { quantite } = useBoutique();
  return (
    <ul className="lignes">{devis.lignes.map((l) => (
      <li key={l.cle}>
        <Visuel article={{ nom: l.nom, photos: [l.photo], modele3d: l.modele3d, teinte: l.teinte }} photo={l.photo} etiquette={false} />
        <div><strong>{l.nom}</strong><small>{[l.taille, l.couleur].filter(Boolean).join(' · ')}{l.promo && ` · ${l.promo}`}</small>
          {!compact && <span className="quantite"><button type="button" onClick={() => quantite(l, l.qte - 1)} aria-label={l.qte > 1 ? `Enlever un ${l.nom}` : `Retirer ${l.nom} du panier`}><Icone nom={l.qte > 1 ? 'moins' : 'corbeille'} taille={16} /></button><b>{l.qte}</b><button type="button" onClick={() => quantite(l, l.qte + 1)} disabled={l.qte >= Math.min(20, l.stock)} aria-label={`Ajouter un ${l.nom}`}><Icone nom="plus" taille={16} /></button></span>}
          {compact && l.qte > 1 && <small>Quantité : {l.qte}</small>}
        </div>
        <span className="prix">{l.prix < l.prixBase && <s>{fcfa(l.prixBase * l.qte)}</s>} {fcfa(l.prix * l.qte)}</span>
      </li>))}
    </ul>
  );
}

export default function TiroirPanier() {
  const { ouvert, setOuvert, panier, nombre } = useBoutique(), ref = useRef(null), aller = useNavigate(), { devis, erreur } = useDevis(panier, '', ouvert);
  useEffect(() => { const d = ref.current; if (ouvert && !d.open) d.showModal(); if (!ouvert && d.open) d.close(); }, [ouvert]);
  return (
    <dialog ref={ref} className="tiroir verre" onClose={() => setOuvert(false)} onClick={(e) => e.target === ref.current && setOuvert(false)} aria-labelledby="titre-panier">
      <div className="tiroir-contenu">
        <header><h2 id="titre-panier">Panier</h2><button type="button" className="rond" onClick={() => setOuvert(false)} aria-label="Fermer le panier"><Icone nom="fermer" /></button></header>
        {!nombre ? <div className="vide"><p>Votre panier est vide.</p><button type="button" className="bouton" onClick={() => aller('/boutique')}>Voir la boutique</button></div> : (
          <>
            {devis?.soucis.map((s) => <p className="alerte" key={s}>{s}</p>)}{erreur && <p className="alerte">{erreur}</p>}
            {devis && <LignesPanier devis={devis} />}
            {devis && <footer><p className="total" aria-live="polite"><span>Sous-total</span><strong>{fcfa(devis.sousTotal)}</strong></p><p className="discret">Livraison et codes promo à l’étape suivante.</p><button type="button" className="bouton large" disabled={!devis.lignes.length} onClick={() => aller('/commander')}>Commander</button></footer>}
          </>)}
      </div>
    </dialog>
  );
}
