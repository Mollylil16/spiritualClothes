import { calme } from '../../lib/outils.js';
/** L'article s'envole au ralenti vers le panier. */
export function voler(depuis, couleur) {
  const but = document.getElementById('bouton-panier');
  if (!depuis || !but || calme() || !depuis.animate) return;
  const a = depuis.getBoundingClientRect(), b = but.getBoundingClientRect(), n = document.createElement('i');
  n.className = 'envol'; n.style.background = couleur || 'var(--accent)'; n.style.left = `${a.left + a.width / 2}px`; n.style.top = `${a.top}px`;
  document.body.append(n);
  const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top;
  n.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${x * 0.35}px), calc(-50% + ${Math.min(y * 0.6, -120)}px)) scale(1.5)`, opacity: 1, offset: 0.45 }, { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.25)`, opacity: 0.4 }], { duration: 1200, easing: 'cubic-bezier(.45,.05,.2,1)' }).onfinish = () => n.remove();
}
