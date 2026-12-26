// Les données de la boutique et le panier, partagés par toutes les pages de la vitrine.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { lire } from './api.js';

const Contexte = createContext(null);
export const useBoutique = () => useContext(Contexte);

const depart = () => { try { return JSON.parse(document.getElementById('boutique').textContent); } catch { return null; } };
const CLE = 'panier-v1';
const lirePanier = () => { try { const p = JSON.parse(localStorage.getItem(CLE)); return Array.isArray(p?.lignes) ? p : { lignes: [], code: '' }; } catch { return { lignes: [], code: '' }; } };

export function BoutiqueProvider({ children }) {
  const [donnees, setDonnees] = useState(depart), [panier, setPanier] = useState(lirePanier), [ouvert, setOuvert] = useState(false);
  const recharger = useCallback(() => lire('boutique').then(setDonnees).catch(() => {}), []);
  useEffect(() => { if (!donnees) recharger(); }, [donnees, recharger]);
  useEffect(() => {
    const retour = () => { if (!document.hidden) recharger(); };
    document.addEventListener('visibilitychange', retour);
    return () => document.removeEventListener('visibilitychange', retour);
  }, [recharger]);
  useEffect(() => { try { localStorage.setItem(CLE, JSON.stringify(panier)); } catch { /* navigation privée */ } }, [panier]);

  const actions = useMemo(() => {
    const meme = (a, b) => a.id === b.id && a.taille === b.taille && a.couleur === b.couleur;
    return {
      ajouter: (l) => setPanier((p) => { const x = p.lignes.find((y) => meme(y, l)); return { ...p, lignes: x ? p.lignes.map((y) => (y === x ? { ...y, qte: Math.min(20, y.qte + l.qte) } : y)) : [...p.lignes, l] }; }),
      quantite: (l, qte) => setPanier((p) => ({ ...p, lignes: qte < 1 ? p.lignes.filter((y) => !meme(y, l)) : p.lignes.map((y) => (meme(y, l) ? { ...y, qte } : y)) })),
      coder: (code) => setPanier((p) => ({ ...p, code })),
      vider: () => setPanier({ lignes: [], code: '' }),
    };
  }, []);
  const nombre = panier.lignes.reduce((s, l) => s + l.qte, 0);
  if (!donnees) return <p className="attente">Un instant…</p>;
  return <Contexte value={{ ...donnees, recharger, panier, nombre, ...actions, ouvert, setOuvert }}>{children}</Contexte>;
}
