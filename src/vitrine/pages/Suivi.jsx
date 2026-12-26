import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { lire, poster } from '../../lib/api.js';
import { useBoutique } from '../../lib/boutique.jsx';
import { STATUTS, cx, dateCourte, dateHeure, fcfa, whatsapp } from '../../lib/outils.js';

export default function Suivi() {
  const { jeton } = useParams();
  return jeton ? <Commande key={jeton} jeton={jeton} /> : <Recherche />;
}
function Recherche() {
  const [f, setF] = useState({ numero: '', telephone: '' }), [erreur, setErreur] = useState(''), aller = useNavigate();
  const chercher = (e) => { e.preventDefault(); setErreur(''); poster('suivi', f).then((r) => aller(`/suivi/${r.jeton}`)).catch((x) => setErreur(x.message)); };
  return (
    <div className="page etroite"><h1 className="titre-page">Suivre ma commande</h1>
      <form onSubmit={chercher} className="pile">
        <label className="champ"><span>Numéro de commande</span><input required placeholder="SC-1008" value={f.numero} onChange={(e) => setF({ ...f, numero: e.target.value })} /></label>
        <label className="champ"><span>Téléphone donné à la commande</span><input required type="tel" value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} /></label>
        {erreur && <p className="alerte" role="alert">{erreur}</p>}<button className="bouton large">Voir ma commande</button>
      </form></div>
  );
}
function Commande({ jeton }) {
  const { reglages } = useBoutique(), [q] = useSearchParams(), merci = q.get('merci'), [c, setC] = useState(null), [erreur, setErreur] = useState('');
  useEffect(() => {
    let actif = true; const charger = () => lire(`suivi/${jeton}`).then((x) => actif && setC(x)).catch((e) => actif && setErreur(e.message));
    charger(); const t = setInterval(() => !document.hidden && charger(), 45000);
    return () => { actif = false; clearInterval(t); };
  }, [jeton]);
  if (erreur && !c) return <div className="page vide"><h1 className="titre-page">Commande introuvable</h1><p>{erreur}</p></div>;
  if (!c) return <p className="attente">Un instant…</p>;
  const etapes = ['nouvelle', 'confirmee', 'preparee', 'en_livraison', 'livree'], rang = etapes.indexOf(c.statut), date = (s) => c.historique.findLast((h) => h.statut === s)?.date;
  const message = `Bonjour, je viens de passer la commande ${c.numero} : ${c.lignes.map((l) => `${l.qte} x ${l.nom} (${[l.taille, l.couleur].filter(Boolean).join(', ')})`).join(', ')}. Total : ${fcfa(c.total)}.`;
  return (
    <div className="page etroite">
      <h1 className="titre-page">{merci ? `Merci ${c.prenom}` : `Commande ${c.numero}`}</h1>
      {merci && <p className="chapo">Votre commande <strong>{c.numero}</strong> est enregistrée. Gardez ce numéro : avec votre téléphone, il permet de la suivre ici.</p>}
      {merci && reglages.contact.whatsapp && <a className="bouton" href={whatsapp(reglages.contact.whatsapp, message)} target="_blank" rel="noopener noreferrer">L’envoyer aussi sur WhatsApp</a>}
      {c.statut === 'annulee' ? <p className="alerte">Cette commande a été annulée le {dateCourte(date('annulee'))}.</p> : (
        <ol className="parcours">{etapes.map((s, i) => <li key={s} className={cx(i <= rang && 'fait', i === rang && 'ici')}><strong>{STATUTS[s].client}</strong>{i <= rang && date(s) && <small>{dateHeure(date(s))}</small>}{s === 'en_livraison' && i > rang && c.livraison.date && <small>Prévue le {dateCourte(c.livraison.date)}</small>}</li>)}</ol>)}
      <div className="recu verre">
        {c.lignes.map((l, i) => <p key={i}><span>{l.qte} × {l.nom} <small>{[l.taille, l.couleur].filter(Boolean).join(' · ')}</small></span><b>{fcfa(l.prix * l.qte)}</b></p>)}
        {c.remise > 0 && <p><span>{c.promo}</span><b>- {fcfa(c.remise)}</b></p>}
        <p><span>Livraison, {c.livraison.zone}</span><b>{c.livraison.frais ? fcfa(c.livraison.frais) : 'Gratuite'}</b></p>
        <p className="total"><span>Total</span><b>{fcfa(c.total)}</b></p>
        <p><span>{c.paiement.nom}</span><b>{c.paiement.paye ? 'Payé' : 'À payer'}</b></p>
        {!c.paiement.paye && c.paiement.consigne && <p className="discret">{c.paiement.consigne}</p>}
      </div>
    </div>
  );
}
