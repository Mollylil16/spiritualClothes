/** Une rangée de choix (taille, couleur, carrure). */
export default function Choix({ titre, options, valeur, onChange, aide, className = '' }) {
  return (
    <div className={`choix ${className}`} role="group" aria-label={titre}>
      <p>{titre}{aide && <small>{aide}</small>}</p>
      <div>{options.map((o) => (
        <button key={o.valeur} type="button" aria-pressed={o.valeur === valeur} disabled={o.inactif} onClick={() => onChange(o.valeur)} className={o.hex ? 'teinte' : undefined} title={o.titre} aria-label={o.titre}>
          {o.hex ? <i style={{ background: o.hex }} /> : o.nom}
        </button>))}
      </div>
    </div>
  );
}
