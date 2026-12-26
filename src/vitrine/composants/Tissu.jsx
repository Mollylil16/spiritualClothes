// Le tissu qui ondule au ralenti derrière le verre. Un seul petit shader, sans image à charger.
import { useEffect, useRef } from 'react';
import { calme } from '../../lib/outils.js';
import { FRAGMENT, SOMMET } from './tissu-shader.js';

const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/** couleurs : [ombre, tissu, lumière] en hexadécimal */
export default function Tissu({ couleurs, vitesse = 1, className = '' }) {
  const ref = useRef(null), cle = couleurs.join();
  useEffect(() => {
    const c = ref.current, gl = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return undefined; // le dégradé CSS reste en place
    const compiler = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, compiler(gl.VERTEX_SHADER, SOMMET)); gl.attachShader(p, compiler(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return undefined;
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const lieu = gl.getAttribLocation(p, 'p');
    gl.enableVertexAttribArray(lieu); gl.vertexAttribPointer(lieu, 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(p, n);
    cle.split(',').forEach((h, i) => gl.uniform3fv(u(`c${i}`), rvb(h)));
    const uT = u('t'), uR = u('r'), uM = u('m'), souris = [0.5, 0.5], doigt = [0.5, 0.5];
    let image = 0, visible = true, prec = 0;
    const dessiner = (t) => {
      image = 0;
      if (t - prec > 30) { // 30 images par seconde suffisent pour un mouvement lent
        prec = t;
        const e = Math.min(1, 720 / Math.max(c.clientWidth, 1)), l = Math.max(2, Math.round(c.clientWidth * e)), h = Math.max(2, Math.round(c.clientHeight * e));
        if (c.width !== l || c.height !== h) { c.width = l; c.height = h; }
        gl.viewport(0, 0, l, h);
        for (const i of [0, 1]) doigt[i] += (souris[i] - doigt[i]) * 0.03;
        gl.uniform1f(uT, 20 + (t / 1000) * vitesse); gl.uniform2f(uR, l, h); gl.uniform2f(uM, doigt[0], doigt[1]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (visible && !calme()) image = requestAnimationFrame(dessiner);
    };
    const relancer = () => { if (!image) image = requestAnimationFrame(dessiner); };
    const oeil = new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) relancer(); });
    const taille = new ResizeObserver(relancer);
    const bouger = (e) => { const r = c.getBoundingClientRect(); souris[0] = (e.clientX - r.left) / r.width; souris[1] = 1 - (e.clientY - r.top) / r.height; };
    oeil.observe(c); taille.observe(c); window.addEventListener('pointermove', bouger, { passive: true });
    c.classList.add('pret');
    return () => { cancelAnimationFrame(image); visible = false; oeil.disconnect(); taille.disconnect(); window.removeEventListener('pointermove', bouger); };
  }, [cle, vitesse]);
  return <div className={`tissu ${className}`} aria-hidden="true" style={{ '--t0': couleurs[0], '--t1': couleurs[1], '--t2': couleurs[2] }}><canvas ref={ref} /></div>;
}
