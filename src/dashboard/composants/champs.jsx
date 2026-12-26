import { useRef, useState } from 'react';
import { admin } from '../../lib/api.js';
import { calme, estVideo } from '../../lib/outils.js';
import Icone from '../../vitrine/composants/Icone.jsx';
import { useDash } from '../Dashboard.jsx';

/** Petit assistant de formulaire : lie un champ à une clé de l'objet en cours d'édition. */
export function useForme(depart) {
  const [f, setF] = useState(depart), mettre = (k, v) => setF((x) => ({ ...x, [k]: typeof v === 'function' ? v(x[k]) : v }));
  const lier = (k) => ({ value: f[k] ?? '', onChange: (e) => mettre(k, e.target.value) });
  return { f, setF, mettre, lier };
}
export const Champ = ({ titre, aide, suffixe, children, ...p }) => <label className="champ"><span>{titre}</span>{children || (suffixe ? <span className="avec-suffixe"><input {...p} /><i>{suffixe}</i></span> : <input {...p} />)}{aide && <small>{aide}</small>}</label>;
export const Interrupteur = ({ titre, aide, checked, onChange }) => <label className="interrupteur"><input type="checkbox" role="switch" checked={!!checked} onChange={(e) => onChange(e.target.checked)} /><span>{titre}{aide && <small>{aide}</small>}</span></label>;

// Réduit la photo avant l'envoi : plus léger pour les clients, et ça passe avec un petit réseau.
async function reduire(fichier, max, transparent) {
  const img = await createImageBitmap(fichier, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Cette image ne s’ouvre pas. Essaie en JPG ou en PNG.'); });
  const e = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
  const x = c.getContext('2d'); if (!transparent) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, non) => c.toBlob((b) => (b ? ok(b) : non(new Error('Image refusée.'))), transparent ? 'image/png' : 'image/jpeg', 0.86));
}
export function ChoixImage({ titre, aide, valeur, onChange, transparent, video, max = 1600, plusieurs, limite = 8 }) {
  const { dire } = useDash(), [envoi, setEnvoi] = useState(false), ref = useRef(null), liste = plusieurs ? valeur : valeur ? [valeur] : [];
  const recevoir = async (fichiers) => {
    setEnvoi(true);
    try {
      const urls = [];
      for (const f of [...fichiers].slice(0, plusieurs ? limite - liste.length : 1)) urls.push((await admin.image(video && f.type.startsWith('video/') ? f : await reduire(f, max, transparent))).url);
      if (plusieurs) onChange((l) => [...l, ...urls]); else if (urls[0]) onChange(urls[0]);
    } catch (e) { dire(e.message, 'erreur'); }
    setEnvoi(false); if (ref.current) ref.current.value = '';
  };
  const deplacer = (i, d) => { const l = [...liste]; [l[i], l[i + d]] = [l[i + d], l[i]]; onChange(l); };
  return (
    <div className="champ"><span>{titre}</span>
      <div className="images" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); recevoir(e.dataTransfer.files); }}>
        {liste.map((u, i) => <figure key={u} className={transparent ? 'damier' : ''}>{estVideo(u) ? <video src={u} muted loop autoPlay={!calme()} playsInline /> : <img src={u} alt={`${titre} ${i + 1}`} />}
          <figcaption>{plusieurs && i > 0 && <button type="button" onClick={() => deplacer(i, -1)} aria-label="Avancer cette photo"><Icone nom="retour" taille={16} /></button>}<button type="button" onClick={() => onChange(plusieurs ? liste.filter((x) => x !== u) : '')} aria-label="Enlever"><Icone nom="corbeille" taille={16} /></button></figcaption></figure>)}
        {(plusieurs ? liste.length < limite : !liste.length) && <label className="ajout-image"><input ref={ref} type="file" className="cache" accept={video ? 'image/*,video/mp4,video/webm' : 'image/*'} multiple={plusieurs} disabled={envoi} onChange={(e) => recevoir(e.target.files)} /><Icone nom="plus" /><span>{envoi ? 'Envoi…' : 'Ajouter'}</span></label>}
      </div>{aide && <small>{aide}</small>}</div>
  );
}
/** Bouton qui demande confirmation au deuxième clic. */
export function Supprimer({ onClick, children = 'Supprimer', confirmer = 'Confirmer la suppression' }) {
  const [sur, setSur] = useState(false);
  return <button type="button" className={`bouton petit ${sur ? 'rouge' : 'clair'}`} onBlur={() => setSur(false)} onClick={() => (sur ? onClick() : setSur(true))}>{sur ? confirmer : children}</button>;
}
export function Titre({ children, texte, action }) { return <header className="dash-titre"><div><h1>{children}</h1>{texte && <p>{texte}</p>}</div>{action}</header>; }
export const Statut = ({ statut, nom }) => <span className={`statut s-${statut}`}>{nom}</span>;
export const Exemple = ({ x }) => (x.exemple ? <span className="etiquette">Exemple</span> : null);
