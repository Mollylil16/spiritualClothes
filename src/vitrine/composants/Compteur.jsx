import { useEffect, useState } from 'react';
export default function Compteur({ fin }) {
  const [t, setT] = useState(() => Date.now()), reste = Math.max(0, Date.parse(`${fin}Z`) - t);
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(i); }, []);
  if (!reste) return null;
  const s = Math.floor(reste / 1000), v = [[Math.floor(s / 86400), 'jours'], [Math.floor(s / 3600) % 24, 'heures'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 's']];
  return <div className="compteur" role="timer">{v.map(([n, u]) => <span key={u}><b>{String(n).padStart(2, '0')}</b>{u}</span>)}</div>;
}
