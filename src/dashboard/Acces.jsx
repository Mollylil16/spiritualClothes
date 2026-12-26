import { useState } from 'react';
import { admin } from '../lib/api.js';

export default function Acces({ installe, entrer }) {
  const [f, setF] = useState({ identifiant: '', motDePasse: '', encore: '', code: '' }), [erreur, setErreur] = useState(''), [envoi, setEnvoi] = useState(false);
  const champ = (nom, titre, p, aide) => <label className="champ"><span>{titre}</span><input required value={f[nom]} onChange={(e) => setF({ ...f, [nom]: e.target.value })} {...p} />{aide && <small>{aide}</small>}</label>;
  const valider = async (e) => {
    e.preventDefault(); setErreur('');
    if (!installe && f.motDePasse !== f.encore) { setErreur('Les deux mots de passe sont différents.'); return; }
    setEnvoi(true);
    try { await admin.envoyer('POST', installe ? 'connexion' : 'installer', f); entrer(); } catch (x) { setErreur(x.message); setEnvoi(false); }
  };
  return (
    <main className="acces"><form className="verre pile" onSubmit={valider}>
      <h1>{installe ? 'Dashboard' : 'Crée ton compte'}</h1>
      {!installe && <p>Ce compte ouvre le dashboard de la boutique. Il n’y en a qu’un.</p>}
      {!installe && champ('code', 'Code d’installation', { autoComplete: 'off' }, 'Il est écrit dans le terminal où tourne le site.')}
      {champ('identifiant', 'Identifiant', { autoComplete: 'username', autoCapitalize: 'none' })}
      {champ('motDePasse', 'Mot de passe', { type: 'password', autoComplete: installe ? 'current-password' : 'new-password' }, !installe && '10 caractères au moins.')}
      {!installe && champ('encore', 'Le même mot de passe', { type: 'password', autoComplete: 'new-password' })}
      {erreur && <p className="alerte" role="alert">{erreur}</p>}
      <button className="bouton large" disabled={envoi}>{installe ? 'Se connecter' : 'Créer le compte'}</button>
    </form></main>
  );
}
