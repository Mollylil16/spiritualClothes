import { useState } from 'react';
import { dateCourte, fcfa, telAffiche } from '../../lib/outils.js';
import { useDash } from '../Dashboard.jsx';
import Commande, { SUIVANT } from '../composants/Commande.jsx';
import Feuille from '../composants/Feuille.jsx';
import { Champ, Exemple, Interrupteur, Supprimer, Titre, useForme } from '../composants/champs.jsx';

const COLONNES = [['À préparer', ['confirmee']], ['Prêtes', ['preparee']], ['En route', ['en_livraison']], ['Livrées', ['livree']]];

export default function Livraisons() {
  const { commandes, livreurs, zones, faire } = useDash(), [ouverte, setOuverte] = useState(null), [zone, setZone] = useState(null), [livreur, setLivreur] = useState(null), [filtre, setFiltre] = useState('');
  const l = commandes.filter((c) => !filtre || c.livraison.livreurId === filtre);
  return (
    <>
      <Titre texte="Les commandes confirmées arrivent ici.">Livraisons</Titre>
      {livreurs.length > 0 && <div className="outils"><Champ titre="Livreur"><select value={filtre} onChange={(e) => setFiltre(e.target.value)}><option value="">Tous</option>{livreurs.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</select></Champ></div>}
      <div className="tableau">{COLONNES.map(([nom, statuts]) => {
        const ici = l.filter((c) => statuts.includes(c.statut)).sort((a, b) => (a.livraison.date || '9').localeCompare(b.livraison.date || '9') || a.cree.localeCompare(b.cree)), vus = nom === 'Livrées' ? ici.reverse().slice(0, 8) : ici;
        return <section key={nom}><h2>{nom} <small>{ici.length}</small></h2>{vus.map((c) => <article key={c.id}><button type="button" onClick={() => setOuverte(c.id)}><strong>{c.client.nom}</strong><span>{c.livraison.zone}{c.livraison.adresse && `, ${c.livraison.adresse}`}</span><small>{c.numero} · {fcfa(c.total)}{!c.paiement.paye && ' à encaisser'}</small><small>{livreurs.find((x) => x.id === c.livraison.livreurId)?.nom || 'Sans livreur'}{c.livraison.date && ` · ${dateCourte(c.livraison.date)}`}</small><Exemple x={c} /></button>{SUIVANT[c.statut] && <button type="button" className="bouton clair petit" onClick={() => faire('PATCH', `commandes/${c.id}`, { statut: SUIVANT[c.statut][0] })}>{SUIVANT[c.statut][1]}</button>}</article>)}{!ici.length && <p className="discret">Rien ici.</p>}</section>;
      })}</div>
      <div className="dash-grille">
        <section className="carte-dash"><div className="rang"><h2>Zones et tarifs</h2><button type="button" className="bouton petit" onClick={() => setZone({ nom: '', frais: 1000, delai: '', actif: true })}>Ajouter</button></div><ul className="liste">{zones.map((z) => <li key={z.id}><button type="button" onClick={() => setZone(z)}><span><strong>{z.nom}</strong> <Exemple x={z} /><small>{z.actif ? z.delai || 'Active' : 'Masquée'}</small></span><b>{z.frais ? fcfa(z.frais) : 'Gratuit'}</b></button></li>)}</ul></section>
        <section className="carte-dash"><div className="rang"><h2>Livreurs</h2><button type="button" className="bouton petit" onClick={() => setLivreur({ nom: '', telephone: '' })}>Ajouter</button></div><ul className="liste">{livreurs.map((x) => <li key={x.id}><button type="button" onClick={() => setLivreur(x)}><span><strong>{x.nom}</strong><small>{telAffiche(x.telephone)}</small></span></button></li>)}</ul>{!livreurs.length && <p className="discret">Ajoute un livreur pour lui attribuer des commandes.</p>}</section>
      </div>
      {ouverte && <Commande id={ouverte} fermer={() => setOuverte(null)} />}
      {zone && <Fiche x={zone} quoi="zones" titre="Zone de livraison" fermer={() => setZone(null)}>{(o) => <><Champ titre="Nom" required {...o.lier('nom')} /><Champ titre="Tarif" suffixe="FCFA" type="number" min="0" required {...o.lier('frais')} /><Champ titre="Délai (facultatif)" placeholder="24 à 48 h" {...o.lier('delai')} /><Interrupteur titre="Proposée aux clients" checked={o.f.actif} onChange={(v) => o.mettre('actif', v)} /></>}</Fiche>}
      {livreur && <Fiche x={livreur} quoi="livreurs" titre="Livreur" fermer={() => setLivreur(null)}>{(o) => <><Champ titre="Nom" required {...o.lier('nom')} /><Champ titre="Téléphone" type="tel" required {...o.lier('telephone')} /></>}</Fiche>}
    </>
  );
}

/** Petite fiche pour créer, modifier ou supprimer un élément simple. */
export function Fiche({ x, quoi, titre, fermer, children }) {
  const { faire } = useDash(), o = useForme(x);
  return <Feuille titre={titre} fermer={fermer} valider={async () => { if (await faire(x.id ? 'PUT' : 'POST', x.id ? `${quoi}/${x.id}` : quoi, o.f)) fermer(); }} pied={<div className="rangee"><button className="bouton">Enregistrer</button>{x.id && x.id !== 'retrait' && <Supprimer onClick={async () => { if (await faire('DELETE', `${quoi}/${x.id}`, null, 'Supprimé')) fermer(); }} />}</div>}>{children(o)}</Feuille>;
}
