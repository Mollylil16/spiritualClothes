import { useEffect, useRef, useState } from 'react';
import { poster } from './api.js';
/** Demande au serveur le vrai prix du panier (promotions, stock, livraison). */
export function useDevis(panier, zoneId, actif = true, tour = 0) {
  const [devis, setDevis] = useState(null), [erreur, setErreur] = useState(''), n = useRef(0), cle = JSON.stringify([panier, zoneId]);
  useEffect(() => {
    if (!actif || !panier.lignes.length) { if (!panier.lignes.length) setDevis(null); return; }
    const i = ++n.current;
    poster('panier', { ...panier, zoneId }).then((d) => { if (i === n.current) { setDevis(d); setErreur(''); } }).catch((e) => i === n.current && setErreur(e.message));
  }, [cle, actif, tour]); // eslint-disable-line
  return { devis, erreur };
}
