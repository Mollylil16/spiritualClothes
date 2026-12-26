import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router';
import '../styles/dashboard.css';
import { admin } from '../lib/api.js';
import Icone from '../vitrine/composants/Icone.jsx';
import Acces from './Acces.jsx';
import Apercu from './pages/Apercu.jsx';
import Commandes from './pages/Commandes.jsx';
import Livraisons from './pages/Livraisons.jsx';
import Clients from './pages/Clients.jsx';
import Articles from './pages/Articles.jsx';
import Promotions from './pages/Promotions.jsx';
import Annonces from './pages/Annonces.jsx';
import Reglages from './pages/Reglages.jsx';

const Contexte = createContext(null);
export const useDash = () => useContext(Contexte);

const PAGES = [
  ['', 'Aperçu', 'apercu', Apercu], ['commandes', 'Commandes', 'commandes', Commandes], ['livraisons', 'Livraisons', 'livraisons', Livraisons], ['articles', 'Articles', 'articles', Articles],
  ['clients', 'Clients', 'clients', Clients], ['promotions', 'Promotions', 'promotions', Promotions], ['annonces', 'Annonces', 'annonces', Annonces], ['reglages', 'Réglages', 'reglages', Reglages],
];

export default function Dashboard() {
  const [etat, setEtat] = useState(null), [erreur, setErreur] = useState('');
  const verifier = useCallback(() => admin.lire('etat').then(setEtat).catch((e) => setErreur(e.message)), []);
  useEffect(() => { document.title = 'Dashboard'; verifier(); }, [verifier]);
  if (erreur) return <p className="attente">{erreur}</p>;
  if (!etat) return <p className="attente">Un instant…</p>;
  return etat.connecte ? <Coque sortir={verifier} /> : <Acces installe={etat.installe} entrer={verifier} />;
}

function Coque({ sortir }) {
  const [d, setD] = useState(null), [toast, setToast] = useState(null), [plus, setPlus] = useState(false), connues = useRef(null), { pathname } = useLocation();
  const dire = useCallback((texte, type = 'ok') => setToast({ texte, type, id: Date.now() }), []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), toast.type === 'ok' ? 3500 : 7000); return () => clearTimeout(t); }, [toast]);
  useEffect(() => setPlus(false), [pathname]);

  const recevoir = useCallback((x) => {
    // Prévient le gérant quand une commande arrive pendant que le dashboard est ouvert.
    const nouvelles = x.commandes.filter((c) => c.statut === 'nouvelle' && !c.exemple), avant = connues.current;
    if (avant) { const n = nouvelles.filter((c) => !avant.has(c.id)); if (n.length) { dire(`Nouvelle commande ${n.at(-1).numero}`); sonner(); } }
    connues.current = new Set(x.commandes.map((c) => c.id));
    document.title = nouvelles.length ? `(${nouvelles.length}) Dashboard` : 'Dashboard';
    setD(x);
  }, [dire]);
  const charger = useCallback(() => admin.lire('tout').then(recevoir).catch((e) => (e.code === 401 ? sortir() : dire(e.message, 'erreur'))), [recevoir, sortir, dire]);
  useEffect(() => { charger(); const t = setInterval(charger, 30000); return () => clearInterval(t); }, [charger]);

  /** Envoie un changement au serveur. Rend true si c'est enregistré. */
  const faire = useCallback(async (method, chemin, corps, message = 'Enregistré') => {
    try { const x = await admin.envoyer(method, chemin, corps); if (x.commandes) recevoir(x); if (message) dire(message); return true; } catch (e) { if (e.code === 401) sortir(); dire(e.message, 'erreur'); return false; }
  }, [recevoir, dire, sortir]);

  if (!d) return <p className="attente">Un instant…</p>;
  const attente = d.commandes.filter((c) => c.statut === 'nouvelle').length;
  const lien = ([chemin, nom, icone]) => <NavLink key={chemin} to={`/dashboard/${chemin}`} end={!chemin}><Icone nom={icone} /><span>{nom}</span>{chemin === 'commandes' && attente > 0 && <b>{attente}</b>}</NavLink>;
  return (
    <Contexte value={{ ...d, faire, dire, charger }}>
      <div className="dash">
        <aside className="dash-cote"><p className="dash-nom">{d.reglages.nom}</p><nav aria-label="Dashboard">{PAGES.map(lien)}</nav>
          <div className="dash-bas"><Link to="/" reloadDocument><Icone nom="fleche" /><span>Voir le site</span></Link><button type="button" onClick={() => admin.envoyer('POST', 'deconnexion').finally(sortir)}><Icone nom="sortir" /><span>Se déconnecter</span></button></div>
        </aside>
        <main className="dash-page"><Routes>{PAGES.map(([chemin, , , P]) => <Route key={chemin} path={chemin} element={<P />} />)}<Route path="*" element={<p>Cette page n’existe pas.</p>} /></Routes></main>
        <nav className="dash-mobile" aria-label="Dashboard">{PAGES.slice(0, 4).map(lien)}<button type="button" aria-expanded={plus} onClick={() => setPlus(!plus)}><Icone nom={plus ? 'fermer' : 'menu'} /><span>Plus</span></button>
          {plus && <div className="dash-plus">{PAGES.slice(4).map(lien)}<Link to="/" reloadDocument><Icone nom="fleche" /><span>Voir le site</span></Link><button type="button" onClick={() => admin.envoyer('POST', 'deconnexion').finally(sortir)}><Icone nom="sortir" /><span>Se déconnecter</span></button></div>}
        </nav>
        {toast && <p key={toast.id} popover="manual" ref={auPremierPlan} className={`toast ${toast.type}`} role={toast.type === 'ok' ? 'status' : 'alert'}>{toast.texte}</p>}
      </div>
    </Contexte>
  );
}

// Le message passe au-dessus des panneaux ouverts.
const auPremierPlan = (e) => { try { e?.showPopover?.(); } catch { /* déjà ouvert */ } };

function sonner() {
  try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.connect(g).connect(c.destination); o.frequency.setValueAtTime(660, c.currentTime); o.frequency.setValueAtTime(880, c.currentTime + 0.16); g.gain.setValueAtTime(0.15, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.7); o.start(); o.stop(c.currentTime + 0.7); } catch { /* son bloqué par le navigateur */ }
}
