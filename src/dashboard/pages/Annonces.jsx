import { useState } from 'react';
import { dateHeure } from '../../lib/outils.js';
import { useDash } from '../Dashboard.jsx';
import Affiche from '../composants/Affiche.jsx';
import { Champ, ChoixImage, Exemple, Interrupteur, Titre } from '../composants/champs.jsx';
import { Dates } from './Promotions.jsx';
import { Fiche } from './Livraisons.jsx';

const TYPES = { bandeau: ['Bandeau', 'Une ligne en haut de toutes les pages.'], publicite: ['Publicité', 'Un grand espace sur l’accueil, avec image et bouton.'], popup: ['Pop-up', 'S’ouvre une seule fois par visiteur, après quelques secondes.'] };

export default function Annonces() {
  const { annonces } = useDash(), [ouverte, setOuverte] = useState(null), [affiche, setAffiche] = useState(null), t = Date.now();
  const etat = (a) => (!a.active ? ['arret', 'Arrêtée'] : a.debut && Date.parse(`${a.debut}Z`) > t ? ['attente', 'Programmée'] : a.fin && Date.parse(`${a.fin}Z`) <= t ? ['arret', 'Terminée'] : ['marche', 'En ligne']);
  return (
    <>
      <Titre texte="Fais parler de la marque sur le site, puis partage l’affiche en statut WhatsApp ou en story." action={<div className="rangee"><button type="button" className="bouton clair petit" onClick={() => setAffiche({})}>Faire une affiche</button><button type="button" className="bouton petit" onClick={() => setOuverte({ type: 'publicite', titre: '', texte: '', image: '', bouton: '', lien: '/boutique', debut: '', fin: '', active: true })}>Créer une annonce</button></div>}>Annonces</Titre>
      <section className="carte-dash"><ul className="liste">{annonces.map((a) => { const [k, n] = etat(a); return <li key={a.id}><button type="button" onClick={() => setOuverte(a)}><span><strong>{a.titre}</strong> <Exemple x={a} /><small>{TYPES[a.type][0]}{a.fin && ` · jusqu’au ${dateHeure(`${a.fin}Z`)}`}</small></span><span className={`etat e-${k}`}>{n}</span></button><button type="button" className="bouton clair petit" onClick={() => setAffiche({ titre: a.titre, texte: a.texte, image: a.image })}>Affiche</button></li>; })}</ul>{!annonces.length && <p className="discret">Aucune annonce pour le moment.</p>}</section>
      {ouverte && <Fiche x={ouverte} quoi="annonces" titre={ouverte.id ? 'Modifier l’annonce' : 'Nouvelle annonce'} fermer={() => setOuverte(null)}>{(o) => <>
        <Champ titre="Où" aide={TYPES[o.f.type][1]}><select {...o.lier('type')}>{Object.entries(TYPES).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}</select></Champ>
        <Champ titre="Titre" required maxLength="120" {...o.lier('titre')} />
        {o.f.type !== 'bandeau' && <><Champ titre="Texte"><textarea rows="3" maxLength="600" {...o.lier('texte')} /></Champ><ChoixImage titre="Image" valeur={o.f.image} onChange={(v) => o.mettre('image', v)} max={2000} /></>}
        <div className="deux-colonnes"><Champ titre="Bouton (facultatif)" maxLength="40" placeholder="Voir la collection" {...o.lier('bouton')} /><Champ titre="Où il mène" placeholder="/boutique ou https://…" {...o.lier('lien')} /></div>
        <Dates o={o} /><Interrupteur titre="En ligne" checked={o.f.active} onChange={(v) => o.mettre('active', v)} />
      </>}</Fiche>}
      {affiche && <Affiche depart={affiche} fermer={() => setAffiche(null)} />}
    </>
  );
}
