import { useSyncExternalStore } from 'react';
import { useSearchParams } from 'react-router';
import { useBoutique } from '../../lib/boutique.jsx';
import CarteArticle from '../composants/CarteArticle.jsx';
import Icone from '../composants/Icone.jsx';

const plat = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const TRIS = { nouveaux: ['Les plus récents', (a, b) => b.cree.localeCompare(a.cree)], 'prix-bas': ['Prix croissant', (a, b) => a.prixFinal - b.prixFinal], 'prix-haut': ['Prix décroissant', (a, b) => b.prixFinal - a.prixFinal] };

// Sur téléphone (moins de 600 px), taille, tri et promo se replient sous « Filtrer et trier ».
const etroit = typeof matchMedia !== 'undefined' ? matchMedia('(max-width: 599px)') : null;
const useEtroit = () => useSyncExternalStore((f) => { etroit?.addEventListener('change', f); return () => etroit?.removeEventListener('change', f); }, () => !!etroit?.matches, () => false);

export default function Boutique() {
  const { articles, categories } = useBoutique(), [q, setQ] = useSearchParams();
  const v = (k) => q.get(k) || '', mettre = (k, x) => setQ((p) => { const n = new URLSearchParams(p); if (x) n.set(k, x); else n.delete(k); return n; }, { replace: true, preventScrollReset: true });
  const tailles = [...new Set(articles.flatMap((a) => a.tailles.map((t) => t.nom)))];
  const liste = articles.filter((a) => (!v('categorie') || a.categorie === v('categorie')) && (!v('taille') || a.tailles.some((t) => t.nom === v('taille') && t.stock > 0)) && (!v('promo') || a.prixFinal < a.prix || a.prixBarre > a.prix) && (!v('q') || plat(`${a.nom} ${a.categorie} ${a.couleurs.map((c) => c.nom).join(' ')}`).includes(plat(v('q'))))).sort((TRIS[v('tri')] || TRIS.nouveaux)[1]);
  const petit = useEtroit(), actifs = ['taille', 'tri', 'promo'].filter((k) => v(k)).length;
  const reglages = <>
    <label><span className="cache">Taille</span><select value={v('taille')} onChange={(e) => mettre('taille', e.target.value)}><option value="">Toutes les tailles</option>{tailles.map((t) => <option key={t}>{t}</option>)}</select></label>
    <label><span className="cache">Trier</span><select value={v('tri')} onChange={(e) => mettre('tri', e.target.value)}>{Object.entries(TRIS).map(([k, [n]]) => <option key={k} value={k === 'nouveaux' ? '' : k}>{n}</option>)}</select></label>
    <label className="case"><input type="checkbox" checked={!!v('promo')} onChange={(e) => mettre('promo', e.target.checked ? '1' : '')} /> En promotion</label>
  </>;
  return (
    <div className="page">
      <h1 className="titre-page">{v('categorie') || 'Boutique'}</h1>
      <div className="filtres">
        <div className="filtres-categories" role="group" aria-label="Catégorie"><button type="button" aria-pressed={!v('categorie')} onClick={() => mettre('categorie', '')}>Tout</button>{categories.map((c) => <button key={c} type="button" aria-pressed={v('categorie') === c} onClick={() => mettre('categorie', c)}>{c}</button>)}</div>
        <label className="recherche"><Icone nom="recherche" taille={18} /><span className="cache">Rechercher</span><input type="search" placeholder="Rechercher" value={v('q')} onChange={(e) => mettre('q', e.target.value)} /></label>
        {petit ? <details className="filtres-plus"><summary>Filtrer et trier{actifs > 0 && ` (${actifs})`}</summary><div>{reglages}</div></details> : reglages}
      </div>
      <p className="resultats" role="status">{liste.length} article{liste.length > 1 ? 's' : ''}</p>
      {liste.length ? <div className="grille">{liste.map((a) => <CarteArticle key={a.id} article={a} />)}</div> : <div className="vide"><p>Aucun article avec ces choix.</p><button type="button" className="bouton clair" onClick={() => setQ({})}>Tout afficher</button></div>}
    </div>
  );
}
