import { useState } from 'react';
import { Link } from 'react-router';
import { STATUTS, dateHeure, fcfa } from '../../lib/outils.js';
import Icone from '../../vitrine/composants/Icone.jsx';
import { useDash } from '../Dashboard.jsx';
import Commande from '../composants/Commande.jsx';
import { Exemple, Statut, Supprimer, Titre } from '../composants/champs.jsx';
import Ventes from '../composants/Ventes.jsx';

export default function Apercu() {
  const d = useDash(), [ouverte, setOuverte] = useState(null), r = d.reglages;
  const vraies = d.commandes.filter((c) => c.statut !== 'annulee'), mois = new Date().toISOString().slice(0, 7), duMois = vraies.filter((c) => c.cree.startsWith(mois)), total = duMois.reduce((s, c) => s + c.total, 0);
  const exemples = ['articles', 'commandes', 'clients', 'promotions', 'annonces'].some((k) => d[k].some((x) => x.exemple));
  const chiffres = [['Ventes du mois', fcfa(total)], ['Commandes du mois', duMois.length], ['À confirmer', d.commandes.filter((c) => c.statut === 'nouvelle').length], ['À livrer', d.commandes.filter((c) => ['confirmee', 'preparee', 'en_livraison'].includes(c.statut)).length]];
  const faible = d.articles.filter((a) => a.visible).flatMap((a) => a.tailles.filter((t) => t.stock <= 2).map((t) => ({ a, t }))).sort((x, y) => x.t.stock - y.t.stock);
  const articlesVrais = d.articles.filter((a) => a.visible && !a.exemple);
  const liste = [
    [!!r.logo, 'Mettre le logo', 'reglages'], [articlesVrais.length > 0, 'Ajouter les vrais articles avec leurs prix', 'articles'], [articlesVrais.length > 0 && articlesVrais.every((a) => a.photos.length), 'Mettre une photo sur chaque article', 'articles'],
    [!!(r.contact.whatsapp || r.contact.telephone), 'Donner le numéro WhatsApp ou le téléphone', 'reglages'], [d.zones.some((z) => z.actif) && d.zones.every((z) => !z.exemple || !z.actif), 'Confirmer les zones et les tarifs de livraison', 'livraisons'],
    [r.guideConfirme, 'Mettre les vraies mesures dans le guide des tailles', 'reglages'], [!!(r.textes.retours && r.textes.conditions && r.textes.confidentialite), 'Écrire les retours, les conditions de vente et les données personnelles', 'reglages'], [!exemples, 'Effacer les exemples', ''],
  ], reste = liste.filter(([ok]) => !ok).length;
  return (
    <>
      <Titre texte={exemples ? 'Les chiffres comptent encore les commandes d’exemple.' : ''}>Aperçu</Titre>
      <dl className="chiffres">{chiffres.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>
      {reste > 0 && (
        <section className="carte-dash lancement"><h2>Avant le lancement : {reste} point{reste > 1 ? 's' : ''}</h2>
          <ul>{liste.map(([ok, texte, page]) => <li key={texte} className={ok ? 'fait' : ''}><i>{ok && <Icone nom="ok" taille={15} />}</i>{!ok && page ? <Link to={`/dashboard/${page}`}>{texte}</Link> : <span>{texte}</span>}{!ok && !page && <Supprimer confirmer="Oui, tout effacer" onClick={() => d.faire('DELETE', 'exemples', null, 'Exemples effacés')}>Effacer</Supprimer>}</li>)}</ul>
        </section>)}
      <div className="dash-grille">
        <section className="carte-dash"><h2>Ventes sur 14 jours</h2><Ventes commandes={d.commandes} /></section>
        <section className="carte-dash"><h2>Stock bas</h2>{faible.length ? <ul className="liste-simple">{faible.slice(0, 8).map(({ a, t }) => <li key={a.id + t.nom}><span>{a.nom} <small>{t.nom}</small></span><b className={t.stock ? '' : 'rouge-texte'}>{t.stock || 'Épuisé'}</b></li>)}</ul> : <p className="discret">Tout est en stock.</p>}</section>
      </div>
      <section className="carte-dash"><h2>Dernières commandes</h2>
        <ul className="liste">{[...d.commandes].sort((a, b) => b.cree.localeCompare(a.cree)).slice(0, 6).map((c) => <li key={c.id}><button type="button" onClick={() => setOuverte(c.id)}><span><strong>{c.client.nom}</strong> <Exemple x={c} /><small>{c.numero} · {dateHeure(c.cree)}</small></span><Statut statut={c.statut} nom={STATUTS[c.statut].nom} /><b>{fcfa(c.total)}</b></button></li>)}</ul>
        {!d.commandes.length && <p className="discret">Les commandes arrivent ici dès qu’un client valide son panier.</p>}
      </section>
      {ouverte && <Commande id={ouverte} fermer={() => setOuverte(null)} />}
    </>
  );
}
