// Fabrique une affiche 1080 × 1920 pour les statuts WhatsApp, les stories Instagram et TikTok.
import { useEffect, useRef, useState } from 'react';
import { encreSur, fcfa } from '../../lib/outils.js';
import Icone from '../../vitrine/composants/Icone.jsx';
import { useDash } from '../Dashboard.jsx';
import Feuille from './Feuille.jsx';
import { Champ, ChoixImage, useForme } from './champs.jsx';

const charger = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function lignes(x, texte, largeur) {
  const L = []; let l = '';
  for (const mot of texte.split(/\s+/)) { const e = l ? `${l} ${mot}` : mot; if (x.measureText(e).width > largeur && l) { L.push(l); l = mot; } else l = e; }
  return l ? [...L, l] : L;
}
async function peindre(c, f, article, r) {
  await Promise.all([document.fonts.load('700 100px Anybody'), document.fonts.load('500 40px "Instrument Sans"')]).catch(() => {});
  const x = c.getContext('2d'), W = 1080, H = 1920, C = r.couleurs, photo = f.image || article?.photos[0];
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, C.surface); g.addColorStop(0.55, C.fond); g.addColorStop(1, C.accent);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const img = photo ? await charger(photo) : article?.modele3d ? await charger(`/images/formes/${article.modele3d}.webp`) : null;
  if (img && photo) { const e = Math.max(W / img.width, H / img.height); x.drawImage(img, (W - img.width * e) / 2, (H - img.height * e) / 2, img.width * e, img.height * e); }
  else if (img) {
    const t = document.createElement('canvas'); t.width = img.width; t.height = img.height; const y = t.getContext('2d');
    y.drawImage(img, 0, 0); y.globalCompositeOperation = 'multiply'; y.fillStyle = article.couleurs[0]?.hex || '#E6D7BC'; y.fillRect(0, 0, t.width, t.height); y.globalCompositeOperation = 'destination-in'; y.drawImage(img, 0, 0);
    const e = Math.min(940 / img.width, 1000 / img.height); x.drawImage(t, (W - img.width * e) / 2, 250, img.width * e, img.height * e);
  }
  // Carte en verre
  x.font = '700 92px Anybody'; const T = lignes(x, f.titre, 820).slice(0, 4); x.font = '500 42px "Instrument Sans"'; const D = lignes(x, f.texte, 820).slice(0, 4);
  const h = 110 + T.length * 96 + (D.length ? 24 + D.length * 56 : 0) + (f.prix ? 110 : 0), y0 = H - 210 - h;
  x.save(); x.beginPath(); x.roundRect(70, y0, 940, h, 56); x.clip(); x.filter = 'blur(38px)'; x.drawImage(c, 0, 0); x.filter = 'none'; x.fillStyle = `${C.surface}B8`; x.fillRect(0, 0, W, H); x.restore();
  x.strokeStyle = '#FFFFFFB0'; x.lineWidth = 3; x.beginPath(); x.roundRect(70, y0, 940, h, 56); x.stroke();
  let y = y0 + 130; x.fillStyle = C.texte; x.font = '700 92px Anybody'; for (const l of T) { x.fillText(l, 130, y); y += 96; }
  x.font = '500 42px "Instrument Sans"'; if (D.length) { y += 4; for (const l of D) { x.fillText(l, 130, y); y += 56; } }
  if (f.prix) { x.font = '700 58px "Instrument Sans"'; const w = x.measureText(f.prix).width; x.fillStyle = C.accent; x.beginPath(); x.roundRect(130, y - 26, w + 64, 88, 44); x.fill(); x.fillStyle = encreSur(C.accent); x.fillText(f.prix, 162, y + 38); }
  x.textAlign = 'center'; x.fillStyle = photo ? '#FFFFFF' : C.texte; if (photo) { x.shadowColor = '#000A'; x.shadowBlur = 24; }
  const logo = r.logo && (await charger(r.logo));
  if (logo) { const e = Math.min(420 / logo.width, 130 / logo.height); x.drawImage(logo, (W - logo.width * e) / 2, 90, logo.width * e, logo.height * e); } else { x.font = '700 64px Anybody'; x.fillText(r.nom, W / 2, 160); }
  x.font = '600 42px "Instrument Sans"'; if (!/^(localhost|127\.)/.test(location.host)) x.fillText(location.host, W / 2, H - 100); x.shadowBlur = 0; x.textAlign = 'left';
}

export default function Affiche({ depart, fermer }) {
  const { articles, reglages, dire } = useDash(), { f, mettre, lier } = useForme({ titre: '', texte: '', image: '', articleId: '', prix: '', ...depart }), ref = useRef(null), article = articles.find((a) => a.id === f.articleId), [blob, setBlob] = useState(null);
  useEffect(() => { let actif = true; const t = setTimeout(async () => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; await peindre(c, f, article, reglages); if (!actif) return; ref.current?.getContext('2d').drawImage(c, 0, 0); c.toBlob((b) => actif && setBlob(b), 'image/jpeg', 0.92); }, 250); return () => { actif = false; clearTimeout(t); }; }, [f, article, reglages]);
  const legende = [f.titre, f.texte, f.prix, article && !/^(localhost|127\.)/.test(location.host) ? `${location.origin}/article/${article.slug}` : ''].filter(Boolean).join('\n');
  const fichier = blob && new File([blob], 'affiche.jpg', { type: 'image/jpeg' }), partage = fichier && navigator.canShare?.({ files: [fichier] });
  const telecharger = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'affiche.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  return (
    <Feuille titre="Affiche à partager" fermer={fermer} pied={<div className="rangee"><button type="button" className="bouton" disabled={!blob} onClick={telecharger}><Icone nom="telecharger" taille={18} /> Télécharger</button>{partage && <button type="button" className="bouton clair" onClick={() => navigator.share({ files: [fichier], text: legende }).catch(() => {})}>Partager</button>}<button type="button" className="bouton clair" onClick={() => navigator.clipboard.writeText(legende).then(() => dire('Légende copiée'), () => dire('Copie refusée par le navigateur', 'erreur'))}>Copier la légende</button></div>}>
      <div className="affiche"><canvas ref={ref} width="1080" height="1920" role="img" aria-label="Aperçu de l’affiche" />
        <div className="pile"><Champ titre="Titre" {...lier('titre')} maxLength="70" /><Champ titre="Texte"><textarea rows="3" maxLength="160" {...lier('texte')} /></Champ>
          <Champ titre="Article"><select value={f.articleId} onChange={(e) => { const a = articles.find((y) => y.id === e.target.value); mettre('articleId', e.target.value); if (a) { mettre('prix', fcfa(a.prix).replace(/\u202f|\u00a0/g, ' ')); if (!f.titre) mettre('titre', a.nom); } }}><option value="">Aucun</option>{articles.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}</select></Champ>
          <Champ titre="Prix ou réduction" {...lier('prix')} maxLength="24" /><ChoixImage titre="Photo" valeur={f.image} onChange={(v) => mettre('image', v)} aide="Sans photo, l’affiche prend celle de l’article." /></div></div>
    </Feuille>
  );
}
