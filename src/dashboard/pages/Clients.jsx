import { useState } from 'react';
import { STATUTS, dateCourte, fcfa, telAffiche, whatsapp } from '../../lib/outils.js';
import { useDash } from '../Dashboard.jsx';
import Commande from '../composants/Commande.jsx';
import { Champ, Exemple, Statut, Titre } from '../composants/champs.jsx';
import { Fiche } from './Livraisons.jsx';

export default function Clients() {
  const { clients, commandes } = useDash(), [q, setQ] = useState(''), [tri, setTri] = useState('recent'), [ouvert, setOuvert] = useState(null), [commande, setCommande] = useState(null);
  const l = clients.map((c) => { const k = commandes.filter((x) => x.clientId === c.id && x.statut !== 'annulee').sort((a, b) => b.cree.localeCompare(a.cree)); return { ...c, k, total: k.reduce((s, x) => s + x.total, 0) }; })
    .filter((c) => `${c.nom} ${c.telephone} ${telAffiche(c.telephone)} ${c.ville}`.toLowerCase().includes(q.toLowerCase().trim())).sort((a, b) => (tri === 'total' ? b.total - a.total : (b.k[0]?.cree || b.cree).localeCompare(a.k[0]?.cree || a.cree)));
  return (
    <>
      <Titre texte="Chaque commande crée ou met à jour la fiche du client, par son numéro." action={<div className="rangee"><a className="bouton clair petit" href="/api/admin/export/clients">Exporter pour Excel</a><button type="button" className="bouton petit" onClick={() => setOuvert({ nom: '', telephone: '', email: '', ville: '', adresse: '', note: '', k: [] })}>Ajouter</button></div>}>Clients</Titre>
      <div className="outils"><input type="search" placeholder="Nom, téléphone, ville" aria-label="Rechercher un client" value={q} onChange={(e) => setQ(e.target.value)} /><select aria-label="Trier" value={tri} onChange={(e) => setTri(e.target.value)}><option value="recent">Les plus récents</option><option value="total">Ceux qui achètent le plus</option></select></div>
      <section className="carte-dash"><ul className="liste">{l.map((c) => <li key={c.id}><button type="button" onClick={() => setOuvert(c)}><span><strong>{c.nom}</strong> <Exemple x={c} /><small>{telAffiche(c.telephone)}{c.ville && ` · ${c.ville}`}</small></span><small>{c.k.length} commande{c.k.length > 1 ? 's' : ''}</small><b>{fcfa(c.total)}</b></button></li>)}</ul>{!l.length && <p className="discret">Aucun client ici.</p>}</section>
      {ouvert && !commande && <Fiche x={ouvert} quoi="clients" titre={ouvert.id ? ouvert.nom : 'Nouveau client'} fermer={() => setOuvert(null)}>{(o) => <>
        <div className="deux-colonnes"><Champ titre="Nom" required {...o.lier('nom')} /><Champ titre="Téléphone" type="tel" required {...o.lier('telephone')} /><Champ titre="E-mail" type="email" {...o.lier('email')} /><Champ titre="Ville ou commune" {...o.lier('ville')} /></div>
        <Champ titre="Adresse" {...o.lier('adresse')} /><Champ titre="Note"><textarea rows="2" {...o.lier('note')} /></Champ>
        {ouvert.id && <a className="bouton clair petit" href={whatsapp(ouvert.telephone)} target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a>}
        {ouvert.k.length > 0 && <section><h3>Commandes</h3><ul className="liste">{ouvert.k.map((c) => <li key={c.id}><button type="button" onClick={() => setCommande(c.id)}><span><strong>{c.numero}</strong><small>{dateCourte(c.cree)}</small></span><Statut statut={c.statut} nom={STATUTS[c.statut].nom} /><b>{fcfa(c.total)}</b></button></li>)}</ul></section>}
      </>}</Fiche>}
      {commande && <Commande id={commande} fermer={() => { setCommande(null); setOuvert(null); }} />}
    </>
  );
}
