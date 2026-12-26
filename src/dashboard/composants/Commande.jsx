// Le détail d'une commande, ouvert depuis Aperçu, Commandes, Livraisons et Clients.
import { useState } from 'react';
import { STATUTS, dateHeure, fcfa, telAffiche, whatsapp } from '../../lib/outils.js';
import Icone from '../../vitrine/composants/Icone.jsx';
import { useDash } from '../Dashboard.jsx';
import Feuille from './Feuille.jsx';
import { Champ, Exemple, Interrupteur, Statut, Supprimer } from './champs.jsx';

export const SUIVANT = { nouvelle: ['confirmee', 'Confirmer'], confirmee: ['preparee', 'Marquer prête'], preparee: ['en_livraison', 'Partie en livraison'], en_livraison: ['livree', 'Marquer livrée'] };

export default function Commande({ id, fermer }) {
  const { commandes, livreurs, reglages, faire } = useDash(), c = commandes.find((x) => x.id === id), [note, setNote] = useState(c?.noteInterne || '');
  if (!c) return null;
  const changer = (x, m) => faire('PATCH', `commandes/${id}`, x, m), suite = SUIVANT[c.statut];
  const lien = c.exemple ? '' : `\nSuivi : ${location.origin}/suivi/${c.jeton}`;
  const messages = { nouvelle: 'Nous avons bien reçu votre commande', confirmee: 'Votre commande est confirmée', preparee: 'Votre commande est prête', en_livraison: 'Votre commande est en route', livree: 'Votre commande a été livrée. Merci de votre confiance', annulee: 'Votre commande a été annulée' };
  const message = `Bonjour ${c.client.nom.split(' ')[0]}, ici ${reglages.nom}. ${messages[c.statut]} (${c.numero}, total ${fcfa(c.total)}).${lien}`;
  return (
    <Feuille titre={`Commande ${c.numero}`} fermer={fermer} pied={suite ? <button type="button" className="bouton large" onClick={() => changer({ statut: suite[0] }, `${c.numero} : ${STATUTS[suite[0]].nom.toLowerCase()}`)}>{suite[1]}</button> : null}>
      <div className="bon">
        <p className="rang"><Statut statut={c.statut} nom={STATUTS[c.statut].nom} /><Exemple x={c} /><span className="discret">{dateHeure(c.cree)}</span></p>
        <section><h3>{c.client.nom}</h3><p><a href={`tel:${c.client.telephone}`}>{telAffiche(c.client.telephone)}</a>{c.client.email && <> · <a href={`mailto:${c.client.email}`}>{c.client.email}</a></>}</p><p>{c.livraison.zone}{c.livraison.adresse && `, ${c.livraison.adresse}`}{c.livraison.repere && ` (repère : ${c.livraison.repere})`}</p>{c.noteClient && <p className="alerte douce">« {c.noteClient} »</p>}</section>
        <section className="bon-lignes">{c.lignes.map((l, i) => <p key={i}><span>{l.qte} × {l.nom} <small>{[l.taille, l.couleur].filter(Boolean).join(' · ')}</small></span><b>{fcfa(l.prix * l.qte)}</b></p>)}{c.remise > 0 && <p><span>{c.promo}</span><b>- {fcfa(c.remise)}</b></p>}<p><span>Livraison</span><b>{fcfa(c.livraison.frais)}</b></p><p className="total"><span>Total</span><b>{fcfa(c.total)}</b></p></section>
      </div>
      <Interrupteur titre="Payée" aide={c.paiement.nom} checked={c.paiement.paye} onChange={(paye) => changer({ paye })} />
      <div className="deux-colonnes">
        <Champ titre="Livreur" aide={!livreurs.length && 'Ajoute tes livreurs dans Livraisons.'}><select value={c.livraison.livreurId} onChange={(e) => changer({ livreurId: e.target.value })}><option value="">À choisir</option>{livreurs.map((l) => <option key={l.id} value={l.id}>{l.nom}</option>)}</select></Champ>
        <Champ titre="Livraison prévue" type="date" value={c.livraison.date} onChange={(e) => changer({ date: e.target.value })} />
      </div>
      <Champ titre="Note pour toi"><textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== c.noteInterne && changer({ noteInterne: note })} /></Champ>
      <Champ titre="Changer le statut"><select value={c.statut} onChange={(e) => changer({ statut: e.target.value })}>{Object.entries(STATUTS).map(([k, s]) => <option key={k} value={k}>{s.nom}</option>)}</select></Champ>
      <div className="rangee"><a className="bouton clair petit" href={whatsapp(c.client.telephone, message)} target="_blank" rel="noopener noreferrer">Prévenir sur WhatsApp</a><button type="button" className="bouton clair petit" onClick={() => window.print()}><Icone nom="imprimer" taille={18} /> Imprimer le bon</button>{(c.exemple || ['annulee', 'livree'].includes(c.statut)) && <Supprimer onClick={async () => { if (await faire('DELETE', `commandes/${id}`, null, 'Commande effacée')) fermer(); }} />}</div>
      <details><summary>Historique</summary><ul>{c.historique.map((h, i) => <li key={i}>{STATUTS[h.statut].nom}, {dateHeure(h.date)}</li>)}</ul></details>
    </Feuille>
  );
}
