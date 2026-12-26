// Ventes des 14 derniers jours : une seule série, des barres fines, le détail au survol et en tableau.
import { useState } from 'react';
import { dateCourte, fcfa } from '../../lib/outils.js';

export default function Ventes({ commandes }) {
  const [vu, setVu] = useState(null), jours = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10));
  const v = jours.map((j) => { const l = commandes.filter((c) => c.statut !== 'annulee' && c.cree.startsWith(j)); return { j, n: l.length, total: l.reduce((s, c) => s + c.total, 0) }; });
  const haut = Math.max(...v.map((x) => x.total)), pas = [1000, 2000, 5000, 10000, 20000, 25000, 50000, 100000, 200000, 500000, 1e6, 2e6, 5e6, 1e7].find((p) => haut / p <= 4) || 2e7, max = Math.max(pas, Math.ceil(haut / pas) * pas), traits = Array.from({ length: Math.round(max / pas) + 1 }, (_, i) => i * pas);
  const court = (n) => (n >= 1e6 ? `${n / 1e6} M` : n >= 1000 ? `${n / 1000} k` : n);
  return (
    <div className="ventes">
      <div className="ventes-trace" onPointerLeave={() => setVu(null)}>
        <div className="ventes-axe">{traits.map((t) => <span key={t} style={{ bottom: `${(t / max) * 100}%` }}>{court(t)}</span>)}</div>
        <div className="ventes-barres">{v.map((x, i) => <button key={x.j} type="button" aria-label={`${dateCourte(x.j)} : ${fcfa(x.total)}, ${x.n} commandes`} onPointerEnter={() => setVu(i)} onFocus={() => setVu(i)} onBlur={() => setVu(null)}><i style={{ height: `${(x.total / max) * 100}%` }} />{i % 3 === 1 && <small>{dateCourte(x.j)}</small>}</button>)}</div>
        {vu !== null && <p className="bulle" style={{ left: `calc(44px + (100% - 44px) * ${(vu + 0.5) / 14})` }} data-cote={vu > 9 ? 'g' : vu < 4 ? 'd' : 'm'}><strong>{fcfa(v[vu].total)}</strong><span>{dateCourte(v[vu].j)} · {v[vu].n} commande{v[vu].n > 1 ? 's' : ''}</span></p>}
      </div>
      <details><summary>Voir en tableau</summary><div className="defile"><table><thead><tr><th scope="col">Jour</th><th scope="col">Commandes</th><th scope="col">Ventes</th></tr></thead><tbody>{v.map((x) => <tr key={x.j}><td>{dateCourte(x.j)}</td><td>{x.n}</td><td>{fcfa(x.total)}</td></tr>)}</tbody></table></div></details>
    </div>
  );
}
