import { Link } from 'react-router';
/** Lien interne (/boutique) ou externe (https://…), au choix du gérant. */
export default function Lien({ vers, children, ...p }) {
  return vers.startsWith('/') ? <Link to={vers} viewTransition {...p}>{children}</Link> : <a href={vers} target="_blank" rel="noopener noreferrer" {...p}>{children}</a>;
}
