import NomMarque from './NomMarque.jsx';

export default function Marque({ reglages }) {
  return (
    <span className="marque">
      {reglages.logo && <img className="logo" src={reglages.logo} alt="" width="44" height="44" />}
      <NomMarque nom={reglages.nom} className="logo-lettres" />
    </span>
  );
}
