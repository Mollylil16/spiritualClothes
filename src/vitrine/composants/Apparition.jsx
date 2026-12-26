import { useEffect, useRef } from 'react';
/** Fait apparaître un bloc au ralenti quand il entre à l'écran. */
export default function Apparition({ balise: B = 'div', className = '', delai = 0, children, ...p }) {
  const ref = useRef(null);
  useEffect(() => {
    const e = ref.current;
    if (e.getBoundingClientRect().top < innerHeight) return undefined; // déjà visible : on ne cache rien
    e.classList.add('attend');
    const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { e.classList.add('la'); o.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' });
    o.observe(e);
    return () => o.disconnect();
  }, []);
  return <B ref={ref} className={className} style={{ '--delai': `${delai}ms` }} {...p}>{children}</B>;
}
