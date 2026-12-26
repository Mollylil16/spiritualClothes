import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import './styles/base.css';
import './styles/vitrine.css';
import Vitrine from './vitrine/Vitrine.jsx';
import Accueil from './vitrine/pages/Accueil.jsx';
import Boutique from './vitrine/pages/Boutique.jsx';
import Article from './vitrine/pages/Article.jsx';
import Commander from './vitrine/pages/Commander.jsx';
import Suivi from './vitrine/pages/Suivi.jsx';
import Infos from './vitrine/pages/Infos.jsx';
import Introuvable from './vitrine/pages/Introuvable.jsx';
import { BASE, DEMO } from './lib/chemin.js';

const Dashboard = lazy(() => import('./dashboard/Dashboard.jsx'));

const routes = createBrowserRouter([
  {
    element: <Vitrine />,
    children: [
      { path: '/', element: <Accueil /> },
      { path: '/boutique', element: <Boutique /> },
      { path: '/article/:slug', element: <Article /> },
      { path: '/commander', element: <Commander /> },
      { path: '/suivi/:jeton?', element: <Suivi /> },
      { path: '/infos', element: <Infos /> },
      { path: '*', element: <Introuvable /> },
    ],
  },
  // Pas de dashboard sur le site de présentation : il n'y a pas de serveur derrière.
  ...(DEMO ? [] : [{ path: '/dashboard/*', element: <Suspense fallback={<p className="attente">Un instant…</p>}><Dashboard /></Suspense> }]),
], { basename: BASE.replace(/\/$/, '') || '/' });

createRoot(document.getElementById('racine')).render(<StrictMode><RouterProvider router={routes} /></StrictMode>);
