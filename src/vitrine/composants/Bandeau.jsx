import { useEffect, useState } from 'react';
import Lien from './Lien.jsx';

export default function Bandeau({ annonces }) {
  const [i, setI] = useState(0), n = annonces.length;
  useEffect(() => { if (n < 2) return undefined; const t = setInterval(() => setI((x) => x + 1), 6000); return () => clearInterval(t); }, [n]);
  const a = annonces[i % (n || 1)];
  if (!a) return null;
  return <p className="bandeau"><span key={a.id}>{a.titre}{a.bouton && a.lien && <> <Lien vers={a.lien}>{a.bouton}</Lien></>}</span></p>;
}
