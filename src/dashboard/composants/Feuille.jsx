import { useEffect, useRef } from 'react';
import Icone from '../../vitrine/composants/Icone.jsx';
/** Panneau qui s'ouvre par-dessus la page, pour créer ou modifier. */
export default function Feuille({ titre, fermer, children, pied, valider }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); }, []);
  const B = valider ? 'form' : 'div';
  return (
    <dialog ref={ref} className="feuille" onClose={fermer} onClick={(e) => e.target === ref.current && !valider && ref.current.close()} aria-label={titre}>
      <B className="feuille-contenu" onSubmit={valider ? (e) => { e.preventDefault(); valider(); } : undefined}>
        <header><h2>{titre}</h2><button type="button" className="rond" onClick={() => ref.current.close()} aria-label="Fermer"><Icone nom="fermer" /></button></header>
        <div className="feuille-corps">{children}</div>
        {pied && <footer>{pied}</footer>}
      </B>
    </dialog>
  );
}
