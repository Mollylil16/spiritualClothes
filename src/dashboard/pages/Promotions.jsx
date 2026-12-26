import { useState } from 'react';
import { dateHeure, fcfa, libellePromo } from '../../lib/outils.js';
import { useDash } from '../Dashboard.jsx';
import Affiche from '../composants/Affiche.jsx';
import { Champ, Exemple, Interrupteur, Titre } from '../composants/champs.jsx';
import { Fiche } from './Livraisons.jsx';

const etat = (p) => { const t = Date.now(); if (!p.actif) return ['arret', 'Arrêtée']; if (p.debut && Date.parse(`${p.debut}Z`) > t) return ['attente', 'Programmée']; if ((p.fin && Date.parse(`${p.fin}Z`) <= t) || (p.limite && p.utilisations >= p.limite)) return ['arret', 'Terminée']; return ['marche', 'En cours']; };
export const Dates = ({ o }) => <div className="deux-colonnes"><Champ titre="Début (facultatif)" type="datetime-local" {...o.lier('debut')} /><Champ titre="Fin (facultatif)" type="datetime-local" aide="Heure d’Abidjan." {...o.lier('fin')} /></div>;

export default function Promotions() {
  const { promotions, categories, articles } = useDash(), [ouverte, setOuverte] = useState(null), [affiche, setAffiche] = useState(null);
  return (
    <>
      <Titre texte="Sans code, la réduction s’applique toute seule. Avec un code, le client l’écrit au moment de commander." action={<button type="button" className="bouton petit" onClick={() => setOuverte({ nom: '', type: 'pourcentage', valeur: 10, code: '', cible: 'tout', categorie: categories[0], articles: [], minimum: 0, limite: 0, debut: '', fin: '', actif: true })}>Créer une promotion</button>}>Promotions</Titre>
      <section className="carte-dash"><ul className="liste">{promotions.map((p) => { const [k, n] = etat(p); return <li key={p.id}><button type="button" onClick={() => setOuverte(p)}><b className="valeur">{libellePromo(p)}</b><span><strong>{p.nom}</strong> <Exemple x={p} /><small>{p.code ? `Code ${p.code}` : 'Automatique'} · {p.cible === 'tout' ? 'toute la boutique' : p.cible === 'categorie' ? p.categorie : `${p.articles.length} article${p.articles.length > 1 ? 's' : ''}`}{p.minimum > 0 && ` · dès ${fcfa(p.minimum)}`}{p.fin && ` · jusqu’au ${dateHeure(`${p.fin}Z`)}`}</small></span><small>{p.utilisations} utilisation{p.utilisations > 1 ? 's' : ''}</small><span className={`etat e-${k}`}>{n}</span></button><button type="button" className="bouton clair petit" onClick={() => setAffiche({ titre: p.nom, prix: libellePromo(p).replace(/\u202f|\u00a0/g, ' '), texte: p.code ? `Avec le code ${p.code}` : '' })}>Affiche</button></li>; })}</ul>{!promotions.length && <p className="discret">Aucune promotion pour le moment.</p>}</section>
      {ouverte && <Fiche x={ouverte} quoi="promotions" titre={ouverte.id ? ouverte.nom : 'Nouvelle promotion'} fermer={() => setOuverte(null)}>{(o) => <>
        <Champ titre="Nom" required maxLength="80" placeholder="Lancement" aide="Les clients le voient." {...o.lier('nom')} />
        <div className="deux-colonnes"><Champ titre="Type"><select {...o.lier('type')}><option value="pourcentage">Pourcentage</option><option value="montant">Montant en FCFA</option><option value="livraison">Livraison offerte</option></select></Champ>{o.f.type !== 'livraison' && <Champ titre="Réduction" type="number" min="1" max={o.f.type === 'pourcentage' ? 100 : undefined} required suffixe={o.f.type === 'pourcentage' ? '%' : 'FCFA'} {...o.lier('valeur')} />}</div>
        <Champ titre="Code (facultatif)" maxLength="30" placeholder="Laisse vide pour une réduction automatique" {...o.lier('code')} />
        <Champ titre="Sur quoi"><select {...o.lier('cible')}><option value="tout">Toute la boutique</option><option value="categorie">Une catégorie</option><option value="articles">Des articles choisis</option></select></Champ>
        {o.f.cible === 'categorie' && <Champ titre="Catégorie"><select {...o.lier('categorie')}>{categories.map((c) => <option key={c}>{c}</option>)}</select></Champ>}
        {o.f.cible === 'articles' && <fieldset className="cases">{articles.map((a) => <label key={a.id}><input type="checkbox" checked={o.f.articles.includes(a.id)} onChange={(e) => o.mettre('articles', (l) => (e.target.checked ? [...l, a.id] : l.filter((x) => x !== a.id)))} /> {a.nom}</label>)}</fieldset>}
        <div className="deux-colonnes"><Champ titre="Achat minimum" suffixe="FCFA" type="number" min="0" aide="0 = sans minimum." {...o.lier('minimum')} /><Champ titre="Nombre d’utilisations" type="number" min="0" aide="0 = sans limite." {...o.lier('limite')} /></div>
        <Dates o={o} /><Interrupteur titre="Active" checked={o.f.actif} onChange={(v) => o.mettre('actif', v)} />
      </>}</Fiche>}
      {affiche && <Affiche depart={affiche} fermer={() => setAffiche(null)} />}
    </>
  );
}
