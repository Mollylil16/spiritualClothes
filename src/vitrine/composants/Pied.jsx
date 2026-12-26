import { Link } from 'react-router';
import { useBoutique } from '../../lib/boutique.jsx';
import { telAffiche, whatsapp } from '../../lib/outils.js';
import NomQuiRespire from './NomQuiRespire.jsx';

export default function Pied() {
  const { reglages: r, categories } = useBoutique(), c = r.contact, reseaux = Object.entries(r.reseaux).filter(([, u]) => u);
  return (
    <footer className="pied">
      <div className="pied-colonnes">
        <div><h2>Boutique</h2>{categories.map((x) => <Link key={x} to={`/boutique?categorie=${encodeURIComponent(x)}`}>{x}</Link>)}</div>
        <div><h2>Aide</h2><Link to="/suivi">Suivre ma commande</Link><Link to="/infos">Livraison et retours</Link></div>
        {(c.telephone || c.whatsapp || c.email || c.adresse) && (
          <div><h2>Contact</h2>
            {c.telephone && <a href={`tel:${c.telephone}`}>{telAffiche(c.telephone)}</a>}{c.whatsapp && <a href={whatsapp(c.whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
            {c.email && <a href={`mailto:${c.email}`}>{c.email}</a>}{c.adresse && <p>{c.adresse}</p>}{c.horaires && <p>{c.horaires}</p>}
          </div>)}
        {reseaux.length > 0 && <div><h2>Réseaux</h2>{reseaux.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n[0].toUpperCase() + n.slice(1)}</a>)}</div>}
      </div>
      <NomQuiRespire nom={r.nom} className="pied-nom" />
      <p className="pied-bas"><span>© {new Date().getFullYear()} {r.nom}</span><span className="pied-credit">Photos et vidéo : Vision 2.8</span></p>
    </footer>
  );
}
