// Le nom de la marque écrit comme sur les vêtements : le « o » de « Clothes » est le logo, le soleil au cauri (SPIRITUAL CL☉THE).
// Le logo prend la couleur du texte (currentColor), sa taille (em) et le thème. Le nom reste lu en entier.

/** Position du « o » à remplacer (celui de « Clothes »), ou -1 si le nom ne le contient pas. */
export function indexCauri(nom) {
  const m = /cl(o)th/i.exec(nom || '');
  return m ? m.index + 2 : -1;
}

/** Le logo de la marque (soleil et cauri) à la place du « o », dans la couleur du texte (masque sur currentColor). */
export function Cauri() {
  return <span className="cauri-lettre" aria-hidden="true" />;
}

/** Le nom en ligne (en-tête, etc.) : texte complet pour les lecteurs d'écran, glyphe à l'écran. */
export default function NomMarque({ nom, className = '' }) {
  const i = indexCauri(nom);
  if (i < 0) return <span className={className}>{nom}</span>;
  return (
    <span className={className}>
      <span className="cache">{nom}</span>
      <span aria-hidden="true">{nom.slice(0, i)}<Cauri />{nom.slice(i + 1)}</span>
    </span>
  );
}
