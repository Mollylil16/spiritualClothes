import { useState } from 'react';
import { STATUTS, dateHeure, fcfa } from '../../lib/outils.js';
import { useDash } from '../Dashboard.jsx';
import Commande from '../composants/Commande.jsx';
import { Exemple, Statut, Titre } from '../composants/champs.jsx';

export default function Commandes() {
  const { commandes } = useDash(), [statut, setStatut] = useState(''), [q, setQ] = useState(''), [ouverte, setOuverte] = useState(null);
  const l = [...commandes].filter((c) => (!statut || c.statut === statut) && `${c.numero} ${c.client.nom} ${c.client.telephone} ${c.livraison.zone}`.toLowerCase().includes(q.toLowerCase().trim())).sort((a, b) => b.cree.localeCompare(a.cree));
  return (
    <>
      <Titre action={<a className="bouton clair petit" href="/api/admin/export/commandes">Exporter pour Excel</a>}>Commandes</Titre>
      <div className="outils"><div className="onglets" role="group" aria-label="Statut"><button type="button" aria-pressed={!statut} onClick={() => setStatut('')}>Toutes</button>{Object.entries(STATUTS).map(([k, s]) => <button key={k} type="button" aria-pressed={statut === k} onClick={() => setStatut(k)}>{s.nom} <small>{commandes.filter((c) => c.statut === k).length}</small></button>)}</div>
        <input type="search" placeholder="Nom, numéro, téléphone" aria-label="Rechercher une commande" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <section className="carte-dash"><ul className="liste">{l.map((c) => <li key={c.id}><button type="button" onClick={() => setOuverte(c.id)}><span><strong>{c.client.nom}</strong> <Exemple x={c} /><small>{c.numero} · {dateHeure(c.cree)} · {c.livraison.zone}</small></span><Statut statut={c.statut} nom={STATUTS[c.statut].nom} /><b>{fcfa(c.total)}<small>{c.paiement.paye ? 'Payée' : 'À payer'}</small></b></button></li>)}</ul>{!l.length && <p className="discret">Aucune commande ici.</p>}</section>
      {ouverte && <Commande id={ouverte} fermer={() => setOuverte(null)} />}
    </>
  );
}
