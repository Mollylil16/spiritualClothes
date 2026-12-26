import { Link } from 'react-router';
export default function Introuvable() { return <div className="page vide"><h1 className="titre-page">Cette page n’existe pas</h1><p>L’article a peut-être été retiré.</p><Link to="/boutique" className="bouton">Voir la boutique</Link></div>; }
