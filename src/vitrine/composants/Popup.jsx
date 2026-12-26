import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useBoutique } from '../../lib/boutique.jsx';
import Icone from './Icone.jsx';
import Lien from './Lien.jsx';

// Une annonce « pop-up » : une seule fois par visiteur, jamais pendant une commande.
export default function Popup() {
  const { annonces } = useBoutique(), { pathname } = useLocation(), ref = useRef(null), [a, setA] = useState(null);
  const candidate = annonces.find((x) => x.type === 'popup'), gene = /^\/(commander|suivi)/.test(pathname);
  useEffect(() => {
    if (!candidate || gene) return undefined;
    const cle = `vu-${candidate.id}`;
    try { if (localStorage.getItem(cle)) return undefined; } catch { /* rien */ }
    const t = setTimeout(() => { setA(candidate); try { localStorage.setItem(cle, '1'); } catch { /* rien */ } }, 5000);
    return () => clearTimeout(t);
  }, [candidate?.id, gene]); // eslint-disable-line
  useEffect(() => { if (a) ref.current?.showModal(); }, [a]);
  if (!a) return null;
  const fermer = () => ref.current?.close();
  return (
    <dialog ref={ref} className="popup verre" onClose={() => setA(null)} onClick={(e) => e.target === ref.current && fermer()} aria-labelledby="titre-popup">
      <button type="button" className="rond popup-fermer" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" /></button>
      {a.image && <img src={a.image} alt="" />}
      <div><h2 id="titre-popup">{a.titre}</h2>{a.texte && <p>{a.texte}</p>}{a.bouton && a.lien && <Lien vers={a.lien} className="bouton" onClick={fermer}>{a.bouton}</Lien>}</div>
    </dialog>
  );
}
