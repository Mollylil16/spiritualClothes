import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useEffect } from 'react';
import { BoutiqueProvider, useBoutique } from '../lib/boutique.jsx';
import { couleursSombres, useSombre } from '../lib/theme.js';
import Entete from './composants/Entete.jsx';
import Pied from './composants/Pied.jsx';
import TiroirPanier from './composants/TiroirPanier.jsx';
import Popup from './composants/Popup.jsx';

function Cadre() {
  const { reglages, setOuvert } = useBoutique(), { pathname } = useLocation(), sombre = useSombre();
  useEffect(() => {
    const html = document.documentElement, s = html.style, c = sombre ? couleursSombres(reglages.couleurs) : reglages.couleurs;
    for (const [k, v] of Object.entries(c)) s.setProperty(`--${k}`, v);
    html.classList.toggle('sombre', sombre);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c.fond);
    // En quittant la vitrine (vers le dashboard), on remet le thème clair de la marque.
    return () => { html.classList.remove('sombre'); for (const [k, v] of Object.entries(reglages.couleurs)) s.setProperty(`--${k}`, v); };
  }, [reglages.couleurs, sombre]);
  useEffect(() => { setOuvert(false); }, [pathname, setOuvert]);
  return (
    <>
      <a className="evitement" href="#contenu">Aller au contenu</a>
      <Entete />
      <main id="contenu"><Outlet /></main>
      <Pied />
      <TiroirPanier />
      <Popup />
      <ScrollRestoration />
    </>
  );
}
export default function Vitrine() { return <BoutiqueProvider><Cadre /></BoutiqueProvider>; }
