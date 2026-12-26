import { useState } from 'react';
import { TAILLES } from '../../../config/marque.js';
import { telAffiche } from '../../lib/outils.js';
import { useDash } from '../Dashboard.jsx';
import { Champ, ChoixImage, Interrupteur, Titre, useForme } from '../composants/champs.jsx';

const COULEURS = { fond: 'Fond', surface: 'Cartes', texte: 'Texte et boutons', moyen: 'Brun moyen', accent: 'Doré' };
const TEXTES = [['histoireTitre', 'Titre de l’histoire', 1], ['histoire', 'L’histoire de la marque', 5, 'Vide = pas affichée sur l’accueil.'], ['livraison', 'Livraison', 3], ['retours', 'Échanges et retours', 4], ['conditions', 'Conditions de vente', 5], ['confidentialite', 'Données personnelles', 5, 'Dis quelles informations tu gardes, pourquoi, et comment demander leur suppression.']];

export default function Reglages() {
  const { reglages, faire, identifiant } = useDash(), { f, setF, mettre, lier } = useForme({ ...reglages, contact: { ...reglages.contact, telephone: telAffiche(reglages.contact.telephone), whatsapp: telAffiche(reglages.contact.whatsapp) } });
  const dans = (g, k) => ({ value: f[g][k] ?? '', onChange: (e) => setF((x) => ({ ...x, [g]: { ...x[g], [k]: e.target.value } })) });
  const paiement = (i, v) => mettre('paiements', (l) => l.map((p, j) => (j === i ? { ...p, ...v } : p)));
  return (
    <>
      <Titre>Réglages</Titre>
      <form className="reglages" onSubmit={(e) => { e.preventDefault(); faire('PUT', 'reglages', f, 'Réglages en ligne'); }}>
        <section className="carte-dash"><h2>La marque</h2><div className="deux-colonnes"><Champ titre="Nom" required maxLength="40" {...lier('nom')} /><Champ titre="Phrase d’accueil" maxLength="120" {...lier('slogan')} /></div>
          <Champ titre="Description pour Google et WhatsApp"><textarea rows="2" maxLength="300" {...lier('description')} /></Champ>
          <ChoixImage titre="Logo" transparent max={800} valeur={f.logo} onChange={(v) => mettre('logo', v)} aide="PNG transparent de préférence. Sans logo, le nom s’écrit en lettres." />
          <ChoixImage titre="Fond de l’accueil (facultatif)" video max={2200} valeur={f.fondAccueil} onChange={(v) => mettre('fondAccueil', v)} aide="Photo, ou vidéo MP4 jouée au ralenti derrière le mannequin (moins de 10 Mo conseillé). Vide = le tissu animé." />
          <div className="teintes">{Object.entries(COULEURS).map(([k, n]) => <label key={k}><input type="color" {...dans('couleurs', k)} />{n}</label>)}</div></section>
        <section className="carte-dash"><h2>Contact</h2><div className="deux-colonnes"><Champ titre="Téléphone" type="tel" {...dans('contact', 'telephone')} /><Champ titre="WhatsApp" type="tel" {...dans('contact', 'whatsapp')} aide="Les clients pourront y envoyer leur commande." /><Champ titre="E-mail" type="email" {...dans('contact', 'email')} /><Champ titre="Horaires" {...dans('contact', 'horaires')} /></div><Champ titre="Adresse" {...dans('contact', 'adresse')} />
          <div className="deux-colonnes">{['instagram', 'facebook', 'tiktok'].map((k) => <Champ key={k} titre={k[0].toUpperCase() + k.slice(1)} type="url" placeholder="https://" {...dans('reseaux', k)} />)}</div></section>
        <section className="carte-dash"><h2>Paiement</h2><p className="discret">Le site n’encaisse rien : ces moyens se règlent directement avec le client.</p>{f.paiements.map((p, i) => <div key={p.id} className="pile"><Interrupteur titre={p.nom} checked={p.actif} onChange={(actif) => paiement(i, { actif })} />{p.actif && <Champ titre="Consigne pour le client" maxLength="400" value={p.consigne} onChange={(e) => paiement(i, { consigne: e.target.value })} />}</div>)}</section>
        <section className="carte-dash"><h2>Guide des tailles</h2><p className="discret">Tour du vêtement en centimètres, coupe droite. L’essayage 3D se sert de ce tableau.</p><div className="defile"><table className="guide"><thead><tr><th scope="col">Taille</th><th scope="col">Poitrine</th><th scope="col">Longueur</th><th scope="col">Hanches</th></tr></thead><tbody>{TAILLES.map((t) => <tr key={t}><th scope="row">{t}</th>{['poitrine', 'longueur', 'hanches'].map((m) => <td key={m}><input type="number" min="30" max="250" aria-label={`${m} ${t}`} value={f.guideTailles[t][m]} onChange={(e) => mettre('guideTailles', (g) => ({ ...g, [t]: { ...g[t], [m]: e.target.value } }))} /></td>)}</tr>)}</tbody></table></div><Interrupteur titre="Ce sont les vraies mesures de la marque" checked={f.guideConfirme} onChange={(v) => mettre('guideConfirme', v)} /></section>
        <section className="carte-dash"><h2>Textes</h2>{TEXTES.map(([k, n, h, aide]) => <Champ key={k} titre={n} aide={aide}>{h === 1 ? <input {...dans('textes', k)} /> : <textarea rows={h} {...dans('textes', k)} />}</Champ>)}</section>
        <div className="barre-enregistrer"><button className="bouton">Enregistrer les réglages</button></div>
      </form>
      <Compte identifiant={identifiant} />
    </>
  );
}

function Compte({ identifiant }) {
  const { faire } = useDash(), vide = { ancien: '', nouveau: '' }, { f, setF, lier } = useForme(vide);
  return (
    <section className="carte-dash"><h2>Compte et sauvegarde</h2>
      <form className="pile" onSubmit={async (e) => { e.preventDefault(); if (await faire('PUT', 'mot-de-passe', f, 'Mot de passe changé')) setF(vide); }}><input type="hidden" autoComplete="username" value={identifiant} readOnly /><div className="deux-colonnes"><Champ titre="Mot de passe actuel" type="password" required autoComplete="current-password" {...lier('ancien')} /><Champ titre="Nouveau mot de passe" type="password" required autoComplete="new-password" {...lier('nouveau')} /></div><div className="rangee"><button className="bouton clair petit">Changer le mot de passe</button><a className="bouton clair petit" href="/api/admin/export/sauvegarde">Télécharger une sauvegarde</a></div></form>
    </section>
  );
}
