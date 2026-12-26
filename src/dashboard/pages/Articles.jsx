import { useState } from 'react';
import { COUPES, TAILLES } from '../../../config/marque.js';
import { HAUTS } from '../../lib/essayage.js';
import { fcfa, stockTotal } from '../../lib/outils.js';
import Icone from '../../vitrine/composants/Icone.jsx';
import Visuel from '../../vitrine/composants/Visuel.jsx';
import { useDash } from '../Dashboard.jsx';
import Affiche from '../composants/Affiche.jsx';
import Feuille from '../composants/Feuille.jsx';
import { Champ, ChoixImage, Exemple, Interrupteur, Supprimer, Titre, useForme } from '../composants/champs.jsx';

const NEUF = { nom: '', description: '', prix: '', prixBarre: '', categorie: '', modele3d: 'tshirt', coupe: 'droite', tailles: TAILLES.map((nom) => ({ nom, stock: 0 })), couleurs: [], photos: [], motif3d: '', motif3dDos: '', vedette: true, visible: true };

export default function Articles() {
  const { articles, categories, faire } = useDash(), [ouvert, setOuvert] = useState(null), [affiche, setAffiche] = useState(null), [prix, setPrix] = useState({}), [cat, setCat] = useState(false);
  const change = Object.entries(prix).filter(([id, p]) => p !== '' && Number(p) !== articles.find((a) => a.id === id)?.prix);
  return (
    <>
      <Titre texte="Change un prix directement dans la liste, puis enregistre." action={<div className="rangee"><button type="button" className="bouton clair petit" onClick={() => setCat(true)}>Catégories</button><button type="button" className="bouton petit" onClick={() => setOuvert({ ...NEUF, categorie: categories[0] })}>Ajouter un article</button></div>}>Articles</Titre>
      <section className="carte-dash"><ul className="liste articles">{articles.map((a) => { const s = stockTotal(a); return (
        <li key={a.id}><button type="button" onClick={() => setOuvert(a)} aria-label={`Modifier ${a.nom}`}><Visuel article={a} etiquette={false} /><span><strong>{a.nom}</strong> <Exemple x={a} /><small>{a.categorie} · {s ? `${s} en stock` : 'épuisé'}{!a.visible && ' · masqué'}{!a.photos.length && ' · sans photo'}</small></span></button>
          <label className="avec-suffixe prix-rapide"><span className="cache">Prix de {a.nom}</span><input type="number" min="0" step="any" inputMode="numeric" value={prix[a.id] ?? a.prix} onChange={(e) => setPrix({ ...prix, [a.id]: e.target.value })} /><i>FCFA</i></label></li>); })}</ul>{!articles.length && <p className="discret">Ajoute ton premier article : une photo, un prix et le stock par taille.</p>}</section>
      {change.length > 0 && <div className="barre-enregistrer"><span>{change.length} prix modifié{change.length > 1 ? 's' : ''}</span><button type="button" className="bouton clair petit" onClick={() => setPrix({})}>Annuler</button><button type="button" className="bouton petit" onClick={async () => { if (await faire('PUT', 'prix', { prix: change.map(([id, p]) => ({ id, prix: Number(p) })) }, 'Prix en ligne')) setPrix({}); }}>Enregistrer</button></div>}
      {ouvert && <FicheArticle x={ouvert} fermer={() => setOuvert(null)} partager={(a) => { setOuvert(null); setAffiche({ articleId: a.id, titre: a.nom, prix: fcfa(a.prix).replace(/\u202f|\u00a0/g, ' ') }); }} />}
      {affiche && <Affiche depart={affiche} fermer={() => setAffiche(null)} />}
      {cat && <Categories fermer={() => setCat(false)} />}
    </>
  );
}

function FicheArticle({ x, fermer, partager }) {
  const { categories, faire } = useDash(), { f, mettre, lier } = useForme(x);
  const liste = (k, i, v) => mettre(k, (l) => l.map((y, j) => (j === i ? { ...y, ...v } : y))), retirer = (k, i) => mettre(k, (l) => l.filter((_, j) => j !== i));
  return (
    <Feuille titre={x.id ? x.nom : 'Nouvel article'} fermer={fermer} valider={async () => { if (await faire(x.id ? 'PUT' : 'POST', x.id ? `articles/${x.id}` : 'articles', f)) fermer(); }}
      pied={<div className="rangee"><button className="bouton">Enregistrer</button>{x.id && <button type="button" className="bouton clair petit" onClick={() => partager(x)}>Faire une affiche</button>}{x.id && <Supprimer onClick={async () => { if (await faire('DELETE', `articles/${x.id}`, null, 'Article supprimé')) fermer(); }} />}</div>}>
      <ChoixImage titre="Photos" plusieurs valeur={f.photos} onChange={(v) => mettre('photos', v)} aide="La première est la principale. Idéal : en hauteur, 4 sur 5." />
      <Champ titre="Nom" required maxLength="80" {...lier('nom')} />
      <div className="deux-colonnes"><Champ titre="Prix" suffixe="FCFA" type="number" min="0" required {...lier('prix')} /><Champ titre="Ancien prix barré (facultatif)" suffixe="FCFA" type="number" min="0" {...lier('prixBarre')} />
        <Champ titre="Catégorie"><select {...lier('categorie')}>{categories.map((c) => <option key={c}>{c}</option>)}</select></Champ></div>
      <Champ titre="Description"><textarea rows="4" maxLength="3000" {...lier('description')} /></Champ>
      <fieldset className="champ"><legend>Stock par taille</legend><div className="tailles">{f.tailles.map((t, i) => <div key={i}><input aria-label="Taille" value={t.nom} maxLength="12" onChange={(e) => liste('tailles', i, { nom: e.target.value })} /><input aria-label={`Stock ${t.nom}`} type="number" min="0" value={t.stock} onChange={(e) => liste('tailles', i, { stock: e.target.value })} /><button type="button" className="rond" onClick={() => retirer('tailles', i)} aria-label={`Enlever ${t.nom}`}><Icone nom="fermer" taille={16} /></button></div>)}<button type="button" className="bouton clair petit" onClick={() => mettre('tailles', (l) => [...l, { nom: l.length ? '' : 'Unique', stock: 0 }])}>Ajouter une taille</button></div></fieldset>
      <fieldset className="champ"><legend>Couleurs</legend><div className="tailles">{f.couleurs.map((c, i) => <div key={i}><input type="color" aria-label="Teinte" value={c.hex} onChange={(e) => liste('couleurs', i, { hex: e.target.value })} /><input aria-label="Nom de la couleur" value={c.nom} maxLength="30" onChange={(e) => liste('couleurs', i, { nom: e.target.value })} /><button type="button" className="rond" onClick={() => retirer('couleurs', i)} aria-label={`Enlever ${c.nom}`}><Icone nom="fermer" taille={16} /></button></div>)}<button type="button" className="bouton clair petit" onClick={() => mettre('couleurs', (l) => [...l, { nom: '', hex: '#E6D7BC' }])}>Ajouter une couleur</button></div></fieldset>
      <fieldset className="champ"><legend>Essayage 3D</legend><div className="deux-colonnes"><Champ titre="Forme sur le mannequin"><select {...lier('modele3d')}><option value="">Pas d’essayage</option>{Object.entries(HAUTS).map(([k, m]) => <option key={k} value={k}>{m.nom}</option>)}{f.modele3d && !HAUTS[f.modele3d] && <option value={f.modele3d} disabled>{f.modele3d} (plus proposé : choisissez un haut)</option>}</select></Champ><Champ titre="Coupe"><select {...lier('coupe')}>{Object.entries(COUPES).map(([k, c]) => <option key={k} value={k}>{c.nom}</option>)}</select></Champ></div>
        {HAUTS[f.modele3d] && <ChoixImage titre="Dessin sur la poitrine (facultatif)" transparent max={1024} valeur={f.motif3d} onChange={(v) => mettre('motif3d', v)} aide="Un PNG transparent : logo ou imprimé, posé sur l’habit en 3D." />}
        {HAUTS[f.modele3d] && <ChoixImage titre="Dessin dans le dos (facultatif)" transparent max={1024} valeur={f.motif3dDos} onChange={(v) => mettre('motif3dDos', v)} aide="Le même principe, imprimé en grand dans le dos." />}</fieldset>
      <Interrupteur titre="Visible dans la boutique" checked={f.visible} onChange={(v) => mettre('visible', v)} /><Interrupteur titre="À la une sur l’accueil" checked={f.vedette} onChange={(v) => mettre('vedette', v)} />
    </Feuille>
  );
}

function Categories({ fermer }) {
  const { categories, faire } = useDash(), [l, setL] = useState(categories), [n, setN] = useState('');
  const ajouter = () => { if (n.trim() && !l.includes(n.trim())) setL([...l, n.trim()]); setN(''); };
  return <Feuille titre="Catégories" fermer={fermer} pied={<button type="button" className="bouton" onClick={async () => { if (await faire('PUT', 'categories', { categories: n.trim() ? [...l, n.trim()] : l })) fermer(); }}>Enregistrer</button>}>
    <ul className="liste-simple">{l.map((c) => <li key={c}><span>{c}</span><button type="button" className="rond" onClick={() => setL(l.filter((x) => x !== c))} aria-label={`Enlever ${c}`}><Icone nom="corbeille" taille={18} /></button></li>)}</ul>
    <div className="code"><Champ titre="Nouvelle catégorie" value={n} maxLength="40" onChange={(e) => setN(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouter(); } }} /><button type="button" className="bouton clair" onClick={ajouter}>Ajouter</button></div>
  </Feuille>;
}
