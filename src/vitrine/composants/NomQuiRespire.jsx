// Le nom de la marque : chaque lettre s'élargit et se resserre l'une après l'autre, comme un souffle.
// Le « o » de « Clothes » est le logo de la marque (soleil et cauri) ; il respire avec les autres lettres.
import { Cauri, indexCauri } from './NomMarque.jsx';

export default function NomQuiRespire({ nom, balise: B = 'span', className = '' }) {
  const L = [...nom], c = indexCauri(nom);
  return (
    <B className={`souffle ${className}`} style={{ '--n': L.length }}>
      <span className="cache">{nom}</span>
      {L.map((l, i) => (
        <span key={i} aria-hidden="true" className={i === c ? 'souffle-cauri' : undefined} style={{ '--i': i / L.length }}>
          {i === c ? <Cauri /> : l === ' ' ? '\u00a0' : l}
        </span>
      ))}
    </B>
  );
}
