import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useBoutique } from '../../lib/boutique.jsx';
import Icone from './Icone.jsx';
import Marque from './Marque.jsx';
import Bandeau from './Bandeau.jsx';

export default function Entete() {
  const { reglages, nombre, setOuvert, annonces } = useBoutique(), [menu, setMenu] = useState(false), { key } = useLocation();
  const ref = useRef(null), bouton = useRef(null), nav = useRef(null);
  useEffect(() => setMenu(false), [key]); // chaque navigation (même vers une ancre de la page) referme le menu
  // Menu ouvert : le focus va au premier lien ; Échap referme et rend le focus au bouton.
  useEffect(() => {
    if (!menu) return undefined;
    nav.current?.querySelector('a')?.focus();
    const touche = (e) => { if (e.key === 'Escape') { setMenu(false); bouton.current?.focus(); } };
    document.addEventListener('keydown', touche);
    return () => document.removeEventListener('keydown', touche);
  }, [menu]);
  // La hauteur de l'en-tête change avec le bandeau d'annonce : la page se décale d'autant (--entete).
  useEffect(() => {
    const o = new ResizeObserver(() => document.documentElement.style.setProperty('--entete', `${ref.current?.offsetHeight || 66}px`));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  const liens = <><NavLink to="/boutique" viewTransition>Boutique</NavLink><Link to="/#cabine">Essayer</Link><NavLink to="/suivi" viewTransition>Suivre ma commande</NavLink><NavLink to="/infos" viewTransition>Infos</NavLink></>;
  return (
    <header className="entete" ref={ref}>
      <Bandeau annonces={annonces.filter((a) => a.type === 'bandeau')} />
      <div className="entete-verre verre">
        <Link to="/" viewTransition aria-label={`${reglages.nom}, accueil`}><Marque reglages={reglages} /></Link>
        <nav className="nav-large" aria-label="Principal">{liens}</nav>
        <div className="entete-actions">
          <button type="button" id="bouton-panier" className="rond" onClick={() => setOuvert(true)} aria-label={`Panier, ${nombre} article${nombre > 1 ? 's' : ''}`}><Icone nom="sac" />{nombre > 0 && <b key={nombre}>{nombre}</b>}</button>
          <button ref={bouton} type="button" className="rond nav-bouton" aria-expanded={menu} aria-controls="menu-mobile" aria-label="Menu" onClick={() => setMenu(!menu)}><Icone nom={menu ? 'fermer' : 'menu'} /></button>
        </div>
        {menu && <nav ref={nav} id="menu-mobile" className="nav-petite" aria-label="Menu">{liens}</nav>}
      </div>
    </header>
  );
}
