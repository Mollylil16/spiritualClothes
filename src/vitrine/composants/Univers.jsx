import { R } from '../../lib/chemin.js';
// L'univers de la marque : le lookbook vidéo (sans son) en plein écran sur téléphone,
// dans un cadre vertical sur ordinateur. La vidéo ne se charge et ne joue que lorsqu'elle est à l'écran.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { calme } from '../../lib/outils.js';
import Icone from './Icone.jsx';
import NomMarque from './NomMarque.jsx';

export default function Univers({ nom, ligne }) {
  const boite = useRef(null), video = useRef(null);
  // Mouvement réduit ou économie de données : l'affiche seule, aucune lecture.
  const [lire] = useState(() => !calme() && !(typeof navigator !== 'undefined' && navigator.connection?.saveData));
  useEffect(() => {
    const v = video.current;
    if (!lire || !v) return undefined;
    v.muted = true; v.defaultMuted = true; // aucun son, jamais
    const o = new IntersectionObserver(([x]) => {
      if (x.isIntersecting) { if (v.preload !== 'auto') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }, { threshold: 0.2 });
    o.observe(boite.current);
    return () => { o.disconnect(); v.pause(); };
  }, [lire]);
  return (
    <section ref={boite} className="univers" aria-labelledby="univers-titre">
      <img className="univers-flou" src={R('/images/univers-flou.webp')} alt="" loading="lazy" />
      <div className="univers-cadre">
        {lire
          ? <video ref={video} src={R('/images/univers.mp4')} poster={R('/images/univers-affiche.webp')} muted loop playsInline preload="none" disablePictureInPicture disableRemotePlayback aria-hidden="true" tabIndex={-1} />
          : <img src={R('/images/univers-affiche.webp')} alt="" loading="lazy" />}
      </div>
      <div className="univers-texte">
        <h2 id="univers-titre"><NomMarque nom={nom} /></h2>
        {ligne && <p>{ligne}</p>}
        <Link to="/boutique" viewTransition className="bouton">Voir la boutique <Icone nom="fleche" taille={18} /></Link>
      </div>
    </section>
  );
}
