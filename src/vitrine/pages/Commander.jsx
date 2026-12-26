import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { poster } from '../../lib/api.js';
import { useBoutique } from '../../lib/boutique.jsx';
import { useDevis } from '../../lib/devis.js';
import { fcfa } from '../../lib/outils.js';
import { LignesPanier } from '../composants/TiroirPanier.jsx';

export default function Commander() {
  const { panier, nombre, zones, reglages, coder, vider, recharger } = useBoutique(), aller = useNavigate();
  const [f, setF] = useState({ nom: '', telephone: '', email: '', adresse: '', repere: '', note: '', paiement: reglages.paiements[0]?.id }), [zoneId, setZone] = useState(''), [code, setCode] = useState(panier.code);
  const [erreur, setErreur] = useState(''), [envoi, setEnvoi] = useState(false), [tour, setTour] = useState(0), [cle] = useState(() => crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now());
  const { devis, erreur: soucis } = useDevis(panier, zoneId, true, tour), retrait = zoneId === 'retrait';
  useEffect(() => { if (zones.length === 1) setZone(zones[0].id); }, [zones]);
  const champ = (nom, titre, p = {}, aide) => <label className="champ"><span>{titre}</span><input value={f[nom]} onChange={(e) => setF({ ...f, [nom]: e.target.value })} {...p} />{aide && <small>{aide}</small>}</label>;

  if (!nombre) return <div className="page vide"><h1 className="titre-page">Votre panier est vide</h1><Link to="/boutique" className="bouton">Voir la boutique</Link></div>;
  const valider = async (e) => {
    e.preventDefault();
    if (envoi || !devis) return;
    setEnvoi(true); setErreur('');
    try {
      const r = await poster('commandes', { ...f, ...panier, code: devis.code?.ok ? panier.code : '', zoneId, totalVu: devis.total, cle });
      aller(`/suivi/${r.jeton}?merci=1`, { replace: true }); vider(); recharger();
    } catch (x) { setErreur(x.message); setTour((t) => t + 1); setEnvoi(false); }
  };
  return (
    <div className="page">
      <h1 className="titre-page">Commander</h1>
      <form className="caisse" onSubmit={valider}>
        <div className="caisse-champs">
          <fieldset><legend>Vos coordonnées</legend>
            {champ('nom', 'Nom et prénom', { required: true, autoComplete: 'name', maxLength: 80 })}
            {/* Pas de pattern : le serveur (serveur/validation.js, telephone) accepte aussi les numéros étrangers et les espaces ; il dit lui-même ce qui manque. */}
            {champ('telephone', 'Téléphone', { required: true, type: 'tel', autoComplete: 'tel', inputMode: 'tel', maxLength: 30, placeholder: '07 00 00 00 00' }, '10 chiffres, ex. 07 00 00 00 00. Depuis l’étranger, avec l’indicatif (+33…). Il sert à confirmer et à suivre la commande.')}
            {champ('email', 'E-mail (facultatif)', { type: 'email', autoComplete: 'email' })}
          </fieldset>
          <fieldset><legend>Livraison</legend>
            <div className="options">{zones.map((z) => <label key={z.id}><input type="radio" name="zone" required checked={zoneId === z.id} onChange={() => setZone(z.id)} /><span>{z.nom}{z.exemple && ' (exemple)'}{z.delai && <small>{z.delai}</small>}</span><b>{z.frais ? fcfa(z.frais) : 'Gratuit'}</b></label>)}</div>
            {!zones.length && <p className="alerte">La livraison n’est pas encore ouverte.</p>}
            {!retrait && <>{champ('adresse', 'Quartier et adresse', { required: true, autoComplete: 'street-address', maxLength: 300 })}{champ('repere', 'Point de repère (facultatif)', { placeholder: 'Pharmacie, école, carrefour…', maxLength: 200 })}</>}
            <label className="champ"><span>Message (facultatif)</span><textarea rows="2" maxLength="500" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
          </fieldset>
          <fieldset><legend>Paiement</legend>
            <div className="options">{reglages.paiements.map((p) => <label key={p.id}><input type="radio" name="paiement" checked={f.paiement === p.id} onChange={() => setF({ ...f, paiement: p.id })} /><span>{p.nom}{p.consigne && <small>{p.consigne}</small>}</span></label>)}</div>
          </fieldset>
        </div>
        <aside className="caisse-resume verre">
          <h2>Votre commande</h2>
          {soucis && <p className="alerte">{soucis}</p>}{devis?.soucis.map((s) => <p key={s} className="alerte">{s}</p>)}
          {devis && <LignesPanier devis={devis} />}
          <div className="code"><label className="champ"><span>Code promo</span><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); coder(code.trim()); } }} /></label><button type="button" className="bouton clair" onClick={() => coder(code.trim())}>Appliquer</button></div>
          {devis?.code && <p className={devis.code.ok ? 'reussi' : 'alerte'} role="status">{devis.code.message}</p>}
          {devis && <dl className="comptes">
            <div><dt>Sous-total</dt><dd>{fcfa(devis.sousTotal)}</dd></div>
            {devis.details.map((d) => <div key={d.nom} className="reduc"><dt>{d.nom}</dt><dd>{d.livraison ? 'Livraison offerte' : `- ${fcfa(d.montant)}`}</dd></div>)}
            <div><dt>Livraison</dt><dd>{devis.frais === null ? 'Choisissez une zone' : devis.frais ? fcfa(devis.frais) : 'Gratuite'}</dd></div>
            <div className="total"><dt>Total</dt><dd>{fcfa(devis.total)}</dd></div>
          </dl>}
          {erreur && <p className="alerte" role="alert">{erreur}</p>}
          <button className="bouton large" disabled={envoi || !devis?.lignes.length}>{envoi ? 'Envoi…' : 'Valider la commande'}</button>
          <p className="discret">Rien n’est débité en ligne. {reglages.textes.conditions && <Link to="/infos#conditions">Conditions de vente</Link>}</p>
        </aside>
      </form>
    </div>
  );
}
