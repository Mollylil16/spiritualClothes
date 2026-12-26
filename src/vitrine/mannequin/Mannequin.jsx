import { R } from '../../lib/chemin.js';
// Le mannequin 3D dans la page : souris, doigt, clavier et boutons posés sur le corps.
// La 3D (three.js) se charge après le reste de la page, une image fixe tient la place en attendant.
import { useEffect, useRef, useState } from 'react';
import { calme } from '../../lib/outils.js';
import Icone from '../composants/Icone.jsx';

export default function Mannequin({ sexe, carrure, haut, bas, cadrage = 'corps', boutons = [], actif, onBouton, onMesures }) {
  const boite = useRef(null), toile = useRef(null), scene = useRef(null), atelier = useRef(null), numero = useRef(0), refs = useRef({});
  const [etat, setEtat] = useState('attente'); // attente · economie · charge · pret · erreur
  const [demarre, setDemarre] = useState(false), [occupe, setOccupe] = useState(false);
  const mesures = useRef(onMesures); mesures.current = onMesures;

  const lancer = () => { setDemarre(true); setEtat((e) => (e === 'attente' || e === 'economie' ? 'charge' : e)); };

  // On ne charge la 3D que lorsqu'elle arrive à l'écran, et jamais d'office en mode économie de données.
  useEffect(() => {
    if (navigator.connection?.saveData) { setEtat('economie'); return undefined; }
    const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { o.disconnect(); (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(lancer); } }, { rootMargin: '200px' });
    o.observe(boite.current);
    return () => o.disconnect();
  }, []);

  useEffect(() => {
    if (!demarre) return undefined;
    let fini = false;
    const oeil = new IntersectionObserver(([x]) => scene.current?.montrer(x.isIntersecting)), taille = new ResizeObserver(() => scene.current?.reveiller());
    import('./scene.js').then(({ creerScene }) => {
      if (fini) return;
      const surPoints = (pts) => {
        for (const { nom, x, y, vu } of pts) {
          const b = refs.current[nom]; if (!b) continue;
          b.style.transform = `translate3d(${x}px, ${y}px, 0)`; b.dataset.vu = vu ? '1' : '0';
        }
      };
      scene.current = creerScene(toile.current, { cadrage, surPoints, calme: calme() });
      atelier.current = new Worker(new URL('./atelier.js', import.meta.url), { type: 'module' });
      oeil.observe(boite.current); taille.observe(boite.current);
      setEtat('scene');
    }).catch(() => !fini && setEtat('erreur'));
    return () => { fini = true; oeil.disconnect(); taille.disconnect(); atelier.current?.terminate(); scene.current?.detruire(); scene.current = null; };
  }, [demarre]); // eslint-disable-line

  const pretAHabiller = etat === 'scene' || etat === 'pret';
  const cle = JSON.stringify([sexe, carrure, haut, bas]);
  useEffect(() => {
    if (!pretAHabiller) return;
    const id = ++numero.current, w = atelier.current;
    setOccupe(true);
    w.onmessage = ({ data }) => {
      if (data.id !== numero.current) return; // une demande plus récente est partie
      setOccupe(false);
      if (data.erreur) { setEtat('erreur'); return; }
      const style = (v) => ({ cle: JSON.stringify([v, sexe, carrure]), couleur: v.couleur, motif: v.motif, motifDos: v.motifDos });
      scene.current?.habiller(data.resultat, { haut: style(haut), bas: style(bas) });
      mesures.current?.(data.resultat.mesures);
      setEtat('pret');
    };
    w.onerror = () => setEtat('erreur');
    const v = ({ type, aisance, longueur }) => ({ type, aisance, longueur });
    w.postMessage({ id, url: R('/3d/mannequin.bin'), demande: { sexe, carrure, vetements: [v(haut), v(bas)] } });
  }, [pretAHabiller, cle]); // eslint-disable-line

  useEffect(() => { scene.current?.cadrer(cadrage); }, [cadrage, etat]);

  // La souris fait pivoter doucement ; en appuyant et en glissant (ou au doigt), on fait le tour complet.
  useEffect(() => {
    const suivre = (e) => {
      if (e.pointerType !== 'mouse' || !scene.current) return;
      const r = boite.current.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) scene.current.viser(Math.max(-1, Math.min(1, ((e.clientX - r.left - r.width / 2) / innerWidth) * 2)));
    };
    window.addEventListener('pointermove', suivre, { passive: true });
    return () => window.removeEventListener('pointermove', suivre);
  }, []);
  const prise = useRef(null);
  const saisir = (e) => { if (e.button) return; prise.current = { x: e.clientX, t: performance.now() }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* rien */ } scene.current?.saisir(); };
  const glisser = (e) => { const p = prise.current; if (!p) return; const t = performance.now(); scene.current?.glisser(e.clientX - p.x, (t - p.t) / 1000); prise.current = { x: e.clientX, t }; };
  const lacher = () => { if (prise.current) { prise.current = null; scene.current?.lacher(); } };
  const touches = (e) => { const d = { ArrowLeft: -3, ArrowRight: 3 }[e.key]; if (d) { e.preventDefault(); scene.current?.tourner(d); } };

  const vivant = etat === 'pret';
  return (
    <div ref={boite} className={`mannequin ${vivant ? 'pret' : ''} ${occupe && vivant ? 'occupe' : ''}`}>
      <img className="mannequin-image" src={R('/images/mannequin.webp')} alt="" width="780" height="1230" />
      <canvas ref={toile} tabIndex={vivant ? 0 : -1} role="img" aria-label="Mannequin 3D. Flèches gauche et droite pour le faire tourner." onPointerDown={saisir} onPointerMove={glisser} onPointerUp={lacher} onPointerCancel={lacher} onKeyDown={touches} />
      {vivant && boutons.map((b) => (
        <button key={b.modele} type="button" ref={(n) => { refs.current[b.point] = n; }} className={`point point-${b.cote} verre`} aria-pressed={actif === b.modele}
          onPointerEnter={() => scene.current?.retenir(true)} onPointerLeave={() => scene.current?.retenir(false)} onClick={() => onBouton(b.modele)}>
          <i /><span>{b.nom}</span>
        </button>
      ))}
      {etat === 'economie' && <button type="button" className="bouton clair mannequin-lancer" onClick={lancer}>Charger le mannequin 3D</button>}
      {etat === 'erreur' && <p className="mannequin-note verre">Le mannequin 3D ne s’affiche pas sur cet appareil. Les articles restent disponibles dans la boutique.</p>}
      {vivant && <p className="mannequin-aide"><Icone nom="tourner" taille={20} /> Glissez pour tourner</p>}
    </div>
  );
}
