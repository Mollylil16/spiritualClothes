// Les vêtements 3D sont cousus par le code : on prend la surface du corps, on la découpe
// selon un patron, puis on la fait tomber comme un tissu.
//
// Pour retoucher un vêtement : change son patron dans PATRONS (longueur, manche, col…).
// Pour en ajouter un : ajoute une ligne à PATRONS, puis son nom dans config/marque.js (MODELES_3D).
//
// Repères du corps au repos (axe y) : cou 5,9 · épaule 5,2 · poitrine 3,8 · taille 1,9 · hanche 0,5 · genou -3,6 · cheville -7,4.
// « manche » : 0 = épaule, 1 = coude, 2 = poignet.

import { normales, trianguler } from './corps.js';

export const PATRONS = {
  tshirt: { zone: 'haut', bas: 0.85, rallonge: 1.65, manche: 0.6, col: 0.98, bord: 0.05 },
  debardeur: { zone: 'haut', bas: 0.85, rallonge: 1.55, manche: null, col: 1.12, bord: 0.055 },
  // Longsleeve : le t-shirt, tissu fin, avec la manche longue jusqu'au poignet (sans côtes ni épaisseur de pull).
  longsleeve: { zone: 'haut', bas: 0.85, rallonge: 1.6, manche: 1.9, col: 0.98, bord: 0.05 },
  // Pull et hoodie : plus vendus, gardés pour mémoire (aucune interface ne les propose).
  pull: { zone: 'haut', bas: 0.85, rallonge: 1.3, manche: 1.9, col: 0.95, bord: 0.08, epaisseur: 0.12, cotes: true },
  hoodie: { zone: 'haut', bas: 0.85, rallonge: 1.4, manche: 1.9, col: 1.0, bord: 0.08, epaisseur: 0.16, cotes: true, capuche: true },
  // Le haut du pantalon s'arrête sous le t-shirt : on ne le voit jamais, un haut est toujours porté.
  pantalon: { zone: 'bas', haut: 0.1, jambe: -7.2, bord: 0.05, epaisseur: 0.05 },
  short: { zone: 'bas', haut: 0.1, jambe: -2.9, bord: 0.05, epaisseur: 0.08 },
};

const C = 10; // nombres par sommet : position 0-2, position au repos 3-5, poids du bras 6, normale 7-9
const borne = (x, a, b) => Math.min(b, Math.max(a, x));
const doux = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- le patron : positif = on garde le tissu, négatif = on coupe ----------
export function decoupes(type, repos) {
  const p = PATRONS[type];
  const S = repos.epaule, E = repos.coude, W = repos.poignet;
  const longueurBras = (x, y, z) => {
    x = Math.abs(x);
    const proj = (A, B) => {
      const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      return ((x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
    };
    const a = proj(S, E);
    return a < 1 ? a : 1 + Math.max(0, proj(E, W));
  };
  if (p.zone === 'bas') {
    return [
      { nom: 'ceinture', f: (x, y) => p.haut - 0.06 * Math.abs(x) - y },
      { nom: 'jambe', f: (x, y) => y - p.jambe },
    ];
  }
  const d = [{ nom: 'bas', f: (x, y, z, w) => (w > 0.3 ? 9 : y - p.bas) }];
  if (p.manche === null) {
    // Débardeur (« démembré » pour la marque) : l'emmanchure part près du cou et s'élargit jusqu'à l'aisselle.
    d.push({ nom: 'manche', f: (x, y, z, w) => Math.min(1.42 + 0.9 * doux(4.7, 3.2, y) - Math.abs(x), 0.55 - w) });
  } else {
    d.push({ nom: 'manche', f: (x, y, z, w) => (w < 0.05 ? 9 : p.manche - longueurBras(x, y, z)) });
  }
  // Col : une boule posée à la base du cou, un peu en avant pour que le devant soit plus creusé.
  d.push({ nom: 'col', f: (x, y, z) => Math.min(Math.hypot(x, (y - 5.95) * 0.95, z - 0.42) - p.col, 5.9 - y) });
  return d;
}

// ---------- outils de maillage ----------
function subdiviser(quads, A, n) {
  const F = quads.length / 4, V = A.length / n, aretes = new Map();
  const cle = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a);
  const centres = new Float32Array(F * n), eF = [], eV = [], somF = new Float32Array(V * n), valF = new Uint8Array(V);
  for (let f = 0; f < F; f++) {
    for (let k = 0; k < 4; k++) for (let c = 0; c < n; c++) centres[f * n + c] += A[quads[f * 4 + k] * n + c] / 4;
    for (let k = 0; k < 4; k++) {
      const a = quads[f * 4 + k], b = quads[f * 4 + ((k + 1) % 4)], q = cle(a, b);
      if (!aretes.has(q)) { aretes.set(q, eV.length); eV.push([a, b]); eF.push([]); }
      eF[aretes.get(q)].push(f);
      for (let c = 0; c < n; c++) somF[a * n + c] += centres[f * n + c];
      valF[a]++;
    }
  }
  const Ea = eV.length, R = new Float32Array((V + F + Ea) * n);
  const somE = new Float32Array(V * n), valE = new Uint8Array(V), somB = new Float32Array(V * n), valB = new Uint8Array(V);
  R.set(centres, V * n);
  for (let e = 0; e < Ea; e++) {
    const [a, b] = eV[e], fs = eF[e], o = (V + F + e) * n;
    for (let c = 0; c < n; c++) {
      const m = (A[a * n + c] + A[b * n + c]) / 2;
      R[o + c] = fs.length === 2 ? m / 2 + (centres[fs[0] * n + c] + centres[fs[1] * n + c]) / 4 : m;
      somE[a * n + c] += m; somE[b * n + c] += m;
      if (fs.length === 1) { somB[a * n + c] += A[b * n + c]; somB[b * n + c] += A[a * n + c]; }
    }
    valE[a]++; valE[b]++;
    if (fs.length === 1) { valB[a]++; valB[b]++; }
  }
  for (let v = 0; v < V; v++) for (let c = 0; c < n; c++) {
    const i = v * n + c, m = valF[v];
    R[i] = valB[v] ? (somB[i] / valB[v]) * 0.25 + A[i] * 0.75 : (somF[i] / m + (2 * somE[i]) / valE[v] + (m - 3) * A[i]) / m;
  }
  const Q = new Uint32Array(F * 16);
  for (let f = 0; f < F; f++) for (let k = 0; k < 4; k++) {
    const a = quads[f * 4 + k], b = quads[f * 4 + ((k + 1) % 4)], z = quads[f * 4 + ((k + 3) % 4)];
    Q.set([a, V + F + aretes.get(cle(a, b)), V + f, V + F + aretes.get(cle(z, a))], (f * 4 + k) * 4);
  }
  return { quads: Q, A: R };
}

function couper(maille, { nom, f }) {
  const { A, tri } = maille;
  const val = (i) => f(A[i * C + 3], A[i * C + 4], A[i * C + 5], A[i * C + 6]);
  const V = A.length / C, g = new Float32Array(V);
  for (let i = 0; i < V; i++) g[i] = val(i);
  const pts = Array.from(A), neuf = new Map(), T = [], bord = [];
  const point = (a, b) => {
    const q = a < b ? `${a},${b}` : `${b},${a}`;
    if (!neuf.has(q)) {
      const t = g[a] / (g[a] - g[b]);
      neuf.set(q, pts.length / C);
      for (let c = 0; c < C; c++) pts.push(A[a * C + c] + (A[b * C + c] - A[a * C + c]) * t);
    }
    return neuf.get(q);
  };
  for (let i = 0; i < tri.length; i += 3) {
    const s = [tri[i], tri[i + 1], tri[i + 2]], ok = s.map((v) => g[v] >= 0), n = ok.filter(Boolean).length;
    if (n === 3) T.push(...s);
    else if (n) {
      while (!(n === 1 ? ok[0] : !ok[0])) { s.push(s.shift()); ok.push(ok.shift()); }
      const p = point(s[0], s[1]), q = point(s[0], s[2]);
      if (n === 1) { T.push(s[0], p, q); bord.push([p, q]); }
      else { T.push(p, s[1], s[2], p, s[2], q); bord.push([q, p]); }
    }
  }
  return { A: Float32Array.from(pts), tri: T, bords: [...maille.bords, { nom, segments: bord }] };
}

function compacter({ A, tri, bords }) {
  const inv = new Map(), pts = [];
  const num = (v) => {
    if (!inv.has(v)) { inv.set(v, inv.size); for (let c = 0; c < C; c++) pts.push(A[v * C + c]); }
    return inv.get(v);
  };
  const T = Uint32Array.from(tri, num);
  const contours = [];
  for (const { nom, segments } of bords) {
    const suite = new Map(segments.filter(([a, b]) => a !== b && inv.has(a) && inv.has(b)).map(([a, b]) => [inv.get(a), inv.get(b)]));
    while (suite.size) {
      const [debut] = suite.keys(), boucle = [];
      let v = debut;
      while (suite.has(v)) { boucle.push(v); const s = suite.get(v); suite.delete(v); v = s; }
      if (boucle.length > 8) contours.push({ nom, boucle });
    }
  }
  return { A: Float32Array.from(pts), tri: T, contours };
}

// Petit bruit lisse, pour des plis qui ne se répètent pas.
const hasard = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function bruit(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = doux(0, 1, x - X), v = doux(0, 1, y - Y), w = doux(0, 1, z - Z);
  let r = 0;
  for (let i = 0; i < 8; i++) {
    const a = i & 1, b = (i >> 1) & 1, c = i >> 2;
    r += hasard(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  }
  return r * 2 - 1;
}

function membre(points) {
  // Pour un point, donne sa place le long du bras ou de la jambe et le point de l'axe le plus proche.
  return (x, y, z) => {
    let mieux = null;
    for (let i = 0; i < points.length - 1; i++) {
      const [A, B] = [points[i], points[i + 1]], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      let t = ((x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
      t = borne(t, i ? 0 : -0.4, i === points.length - 2 ? 1.4 : 1);
      const q = [A[0] + d[0] * t, A[1] + d[1] * t, A[2] + d[2] * t], r = Math.hypot(x - q[0], y - q[1], z - q[2]);
      if (!mieux || r < mieux.r) mieux = { t: i + t, q, r };
    }
    return mieux;
  };
}

/**
 * Coud un vêtement sur un corps.
 * aisance : différence en cm entre le tour du vêtement et le tour du corps (négatif = trop petit).
 * longueur : cm en plus ou en moins par rapport au patron.
 */
export function coudre(donnees, forme, type, { aisance = 10, longueur = 0 } = {}) {
  const patron = PATRONS[type], { collant } = donnees, V = collant.bras.length, e = forme.echelle;
  let A = new Float32Array(V * 7);
  for (let i = 0; i < V; i++) A.set([...forme.collant.subarray(i * 3, i * 3 + 3), ...collant.repos.subarray(i * 3, i * 3 + 3), collant.bras[i]], i * 7);
  let quads = collant.faces;
  for (let k = 0; k < 2; k++) ({ quads, A } = subdiviser(quads, A, 7));
  const tri0 = trianguler(quads), n0 = A.length / 7, P0 = new Float32Array(n0 * 3);
  for (let i = 0; i < n0; i++) P0.set(A.subarray(i * 7, i * 7 + 3), i * 3);
  const N0 = normales(P0, tri0), B = new Float32Array(n0 * C);
  for (let i = 0; i < n0; i++) { B.set(A.subarray(i * 7, i * 7 + 7), i * C); B.set(N0.subarray(i * 3, i * 3 + 3), i * C + 7); }

  let maille = { A: B, tri: tri0, bords: [] };
  for (const d of decoupes(type, donnees.repos)) maille = couper(maille, d);
  const { A: S, tri, contours } = compacter(maille), n = S.length / C;

  // 1. On décolle le tissu du corps.
  const serre = aisance < 4, ampleur = borne(aisance / 14, 0, 1.6);
  const mini = 0.035 + (patron.epaisseur || 0) * (serre ? 0.35 : 1);
  const jeu = Math.max(mini, (aisance / 10 / (2 * Math.PI)) * 0.85 + mini * 0.6);
  const P = new Float32Array(n * 3), src = (i, k) => S[i * C + k];
  // Un haut passe par-dessus le pantalon ; un pantalon serre à la ceinture.
  const ecart = (i) => (patron.zone === 'haut' ? mini + 0.12 * doux(2.8, 0.85, src(i, 4)) * (1 - src(i, 6)) : mini);
  const art = forme.articulations, cote = (p) => [-p[0], p[1], p[2]];
  const bras = [membre([art.epaule, art.coude, art.poignet]), membre([art.epaule, art.coude, art.poignet].map(cote))];
  const jambes = [membre([art.hanche, art.genou, art.cheville]), membre([art.hanche, art.genou, art.cheville].map(cote))];
  for (let i = 0; i < n; i++) {
    const epaules = patron.zone === 'haut' ? 1 - 0.75 * doux(4.3, 5.3, src(i, 4)) * (1 - src(i, 6)) : doux(0.1, -2.2, src(i, 4)); // posé sur les épaules ou serré à la ceinture
    for (let k = 0; k < 3; k++) P[i * 3 + k] = src(i, k) + src(i, 7 + k) * Math.max(ecart(i), jeu * epaules);
  }

  // 2. On le laisse tomber.
  const rayon = new Float32Array(n); // en bas du buste : distance à l'axe à ne pas perdre pendant le lissage
  if (patron.zone === 'haut') {
    // Le bas descend plus loin que la surface découpée : on étire de la taille jusqu'à l'ourlet.
    const plus = (patron.rallonge + longueur / 10) * e;
    for (let i = 0; i < n; i++) { const t = borne((3 - src(i, 4)) / (3 - patron.bas), 0, 1) * (1 - doux(0.2, 0.5, src(i, 6))); P[i * 3 + 1] -= plus * t; }
  }
  if (patron.zone === 'haut') tomberBuste(); else tomberJambes();
  if (patron.manche) tomberManches();

  function tomberBuste() {
    const NT = 56, pas = 0.12, haut = art.epaule[1] - 1.35 * e, zc = 0.25 * e, NY = 70, G = new Float32Array(NT * NY).fill(-1);
    const polaire = (x, z) => ((Math.atan2(z - zc, x) / (2 * Math.PI) + 1) % 1) * NT;
    for (let i = 0; i < n; i++) {
      if (src(i, 6) > 0.35) continue;
      const y = (haut - P[i * 3 + 1]) / pas;
      if (y < -1 || y >= NY - 1) continue;
      const t = polaire(P[i * 3], P[i * 3 + 2]), r = Math.hypot(P[i * 3], P[i * 3 + 2] - zc), c = Math.max(0, Math.round(y)) * NT + (Math.round(t) % NT);
      G[c] = Math.max(G[c], r);
    }
    // Les hanches et le pantalon, même sous l'ourlet : le tissu doit passer autour.
    for (let i = 0; i < n0; i++) {
      const b = i * C, ry = B[b + 4];
      if (B[b + 6] > 0.2 || ry > 1.6 || ry < -1.6) continue;
      const o = mini + 0.1 + (serre ? 0.12 : 0.06), x = B[b] + B[b + 7] * o, z = B[b + 2] + B[b + 9] * o, y = Math.round((haut - B[b + 1]) / pas);
      if (y < 0 || y >= NY) continue;
      const c = y * NT + (Math.round(polaire(x, z)) % NT);
      G[c] = Math.max(G[c], Math.hypot(x, z - zc));
    }
    const retour = serre ? 0.45 : 0.1 / (1 + ampleur * 6);
    let prec = null;
    for (let y = 0; y < NY; y++) {
      const L = G.subarray(y * NT, y * NT + NT), vide = L.every((r) => r < 0);
      if (vide) { if (prec) L.set(prec); continue; }
      for (let p = 0; p < NT; p++) for (let t = 0; t < NT; t++) if (L[t] < 0) {
        const a = L[(t + 1) % NT], b = L[(t + NT - 1) % NT];
        if (a > 0 || b > 0) L[t] = a > 0 && b > 0 ? (a + b) / 2 : Math.max(a, b);
      }
      if (prec) for (let t = 0; t < NT; t++) L[t] = Math.max(L[t], prec[t] + (L[t] - prec[t]) * retour);
      for (let p = 0; p < 3; p++) { const M = L.slice(); for (let t = 0; t < NT; t++) L[t] = Math.max(M[t] * 0.98, (M[(t + 1) % NT] + 2 * M[t] + M[(t + NT - 1) % NT]) / 4); }
      // Le tissu ne rentre pas dans les creux du corps : il se tend d'un relief à l'autre.
      for (let p = 0; p < 2; p++) for (let k = 1; k <= 9; k++) {
        const M = L.slice(), cos = Math.cos((k / NT) * 2 * Math.PI);
        for (let t = 0; t < NT; t++) { const a = M[(t + k) % NT], b = M[(t + NT - k) % NT]; L[t] = Math.max(L[t], (2 * a * b * cos) / (a + b)); }
      }
      prec = L.slice();
    }
    for (let i = 0; i < n; i++) {
      const y = (haut - P[i * 3 + 1]) / pas, w = 1 - doux(0.2, 0.6, src(i, 6));
      if (y <= 0 || w === 0) continue;
      const t = polaire(P[i * 3], P[i * 3 + 2]), a = Math.floor(t), y0 = Math.min(NY - 2, Math.floor(y)), ft = t - a, fy = Math.min(1, y - y0);
      const g = (yy, tt) => G[yy * NT + (tt % NT)];
      const R = (g(y0, a) * (1 - ft) + g(y0, a + 1) * ft) * (1 - fy) + (g(y0 + 1, a) * (1 - ft) + g(y0 + 1, a + 1) * ft) * fy;
      const r = Math.hypot(P[i * 3], P[i * 3 + 2] - zc) || 1, q = 1 + (Math.max(R / r, 1) - 1) * w * doux(0, 6, y);
      P[i * 3] *= q; P[i * 3 + 2] = zc + (P[i * 3 + 2] - zc) * q;
      rayon[i] = r * q * (1 - doux(0.02, 0.1, src(i, 6)));
    }
  }

  function tube(i, m, rayon, w, chute) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], { q, r } = m, k = 1 + (Math.max(rayon, r) / r - 1) * w;
    P[i * 3] = q[0] + (x - q[0]) * k; P[i * 3 + 1] = q[1] + (y - q[1]) * k - chute * w; P[i * 3 + 2] = q[2] + (z - q[2]) * k;
  }

  function tomberManches() {
    for (const [c, m] of bras.entries()) {
      const rs = [];
      for (let i = 0; i < n; i++) if (src(i, 6) > 0.9 && (src(i, 0) > 0) === !c) { const a = m(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (a.t > 0.3 && a.t < 0.45) rs.push(a.r); }
      const large = (rs.reduce((s, r) => s + r, 0) / (rs.length || 1)) * (0.97 + 0.07 * ampleur);
      for (let i = 0; i < n; i++) {
        if (src(i, 6) < 0.5 || (src(i, 0) > 0) !== !c) continue;
        const a = m(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), w = doux(0.5, 1, src(i, 6)) * doux(0.05, 0.4, a.t);
        const fin = patron.cotes ? 1 - doux(1.72, 1.86, a.t) : 1; // le poignet en côtes resserre
        const vise = patron.manche > 1 ? large * (1 - 0.13 * doux(0.6, 1.8, a.t)) : large;
        if (!serre) tube(i, a, vise, w * fin, 0.05 * ampleur * fin);
      }
    }
  }

  function tomberJambes() {
    const entre = (art.hanche[1] - 1.15 * e);
    for (const [c, m] of jambes.entries()) {
      const rs = [];
      for (let i = 0; i < n; i++) if ((src(i, 0) > 0) === !c) { const a = m(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (a.t > 0.42 && a.t < 0.55) rs.push(a.r); }
      const cuisse = rs.reduce((s, r) => s + r, 0) / (rs.length || 1);
      for (let i = 0; i < n; i++) {
        if ((src(i, 0) > 0) !== !c) continue;
        const a = m(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), w = doux(entre, entre - 1.6 * e, P[i * 3 + 1]);
        tube(i, a, cuisse * (type === 'short' ? 1.06 : 1 - (0.27 - 0.06 * ampleur) * doux(0.5, 1.7, a.t)), w * (serre ? 0.5 : 1), 0);
      }
    }
  }

  // 3. On lisse, sans jamais rentrer dans le corps.
  const voisins = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < tri.length; i += 3) for (let k = 0; k < 3; k++) { voisins[tri[i + k]].add(tri[i + ((k + 1) % 3)]); voisins[tri[i + ((k + 1) % 3)]].add(tri[i + k]); }
  const liste = voisins.map((s) => [...s]), bord = new Uint8Array(n);
  for (const { boucle } of contours) for (const v of boucle) bord[v] = 1;
  const lisserBords = () => {
    for (const { nom, boucle } of contours) {
      if (nom === 'bas') {
        const y = boucle.reduce((s, v) => s + P[v * 3 + 1], 0) / boucle.length;
        for (const v of boucle) P[v * 3 + 1] += (y - P[v * 3 + 1]) * 0.5; // ourlet bien droit
      }
      const L = boucle.length, M = boucle.map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
      boucle.forEach((v, i) => { for (let k = 0; k < 3; k++) P[v * 3 + k] = (M[(i + 1) % L][k] + 2 * M[i][k] + M[(i + L - 1) % L][k]) / 4; });
    }
  };
  const lisser = (tours) => {
    for (let t = 0; t < tours; t++) {
      const M = P.slice();
      for (let i = 0; i < n; i++) {
        if (bord[i]) continue;
        const v = liste[i];
        for (let k = 0; k < 3; k++) { let s = 0; for (const j of v) s += M[j * 3 + k]; P[i * 3 + k] = M[i * 3 + k] * 0.4 + (s / v.length) * 0.6; }
      }
      lisserBords();
    }
  };
  const repousser = () => {
    for (let i = 0; i < n; i++) {
      const libre = patron.zone === 'haut' ? doux(2.4, 1.7, src(i, 4)) * (1 - src(i, 6)) : 0; // en bas, le tissu pend : il ne suit plus la peau
      if (libre && rayon[i]) {
        const zc = 0.25 * e, r = Math.hypot(P[i * 3], P[i * 3 + 2] - zc) || 1, q = 1 + (Math.max(1, (rayon[i] * 0.99) / r) - 1) * libre;
        P[i * 3] *= q; P[i * 3 + 2] = zc + (P[i * 3 + 2] - zc) * q;
        if (libre === 1) continue;
      }
      let d = 0;
      for (let k = 0; k < 3; k++) d += (P[i * 3 + k] - src(i, k)) * src(i, 7 + k);
      const m = ecart(i) * (1 - libre) - 9 * libre;
      if (d < m) for (let k = 0; k < 3; k++) P[i * 3 + k] += src(i, 7 + k) * (m - d);
    }
  };
  lisser(serre ? 4 : 14); repousser(); lisser(2); repousser();

  // 4. Les plis.
  let N = normales(P, tri, n);
  const hautY = art.epaule[1], basY = patron.zone === 'haut' ? hautY - 7 * e : 0;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], w = src(i, 6), t = borne((hautY - y) / (hautY - basY), 0, 1);
    let d;
    if (serre) d = bruit(x * 0.7, y * 3.2, z * 0.7) * 0.03;
    else if (w > 0.5) d = bruit(x * 1.3 + y * 1.5, y * 2.1 - x, z * 1.5) * 0.06 * (0.4 + ampleur);
    else if (patron.zone === 'haut') d = (bruit(x * 1.25 + y * 0.25, y * 0.42, z * 1.25) * 0.15 + bruit(x * 3 - y * 0.3, y * 0.8, z * 3) * 0.045) * (0.25 + 0.8 * ampleur) * doux(0.12, 0.75, t);
    else d = (bruit(x * 1.5, y * 0.5, z * 1.5) * 0.1 + bruit(x * 1.2, y * 1.6 + x, z * 1.2) * 0.06) * (0.4 + ampleur);
    for (let k = 0; k < 3; k++) P[i * 3 + k] += N[i * 3 + k] * d * (patron.cotes && bord[i] ? 0.2 : 1);
  }
  lisser(1); repousser();
  N = normales(P, tri, n);

  // Place du visuel sur la poitrine : 0 à 1 de gauche à droite et de bas en haut.
  // Dans le dos : plus grand, plus bas, et retourné pour se lire de derrière.
  const uv = new Float32Array(n * 2), uvDos = new Float32Array(n * 2), cy = hautY - 1.55 * e, cote2 = 2.9 * e, cyDos = hautY - 2.2 * e, coteDos = 3.8 * e;
  for (let i = 0; i < n; i++) {
    const manche = src(i, 6) >= 0.3, devant = N[i * 3 + 2] > 0.15 && !manche, dos = N[i * 3 + 2] < -0.15 && !manche;
    uv[i * 2] = devant ? P[i * 3] / cote2 + 0.5 : -9; uv[i * 2 + 1] = devant ? (P[i * 3 + 1] - cy) / cote2 + 0.5 : -9;
    uvDos[i * 2] = dos ? -P[i * 3] / coteDos + 0.5 : -9; uvDos[i * 2 + 1] = dos ? (P[i * 3 + 1] - cyDos) / coteDos + 0.5 : -9;
  }
  return { positions: P, normales: N, tri, uv, uvDos, bords: contours.filter((c) => c.nom !== 'ceinture').map((c) => ourlet(c, P, N, patron, e)) };
}

// Le bord cousu : un petit tube aplati le long de chaque ouverture (et la capuche baissée du hoodie).
function ourlet({ nom, boucle }, P, N, patron, e) {
  const L = boucle.length, K = 8, pos = [], tri = [];
  let zmin = Infinity, zmax = -Infinity;
  for (const v of boucle) { zmin = Math.min(zmin, P[v * 3 + 2]); zmax = Math.max(zmax, P[v * 3 + 2]); }
  const capuche = patron.capuche && nom === 'col';
  // Direction moyenne sur quelques points voisins, pour un bord régulier.
  const moyenne = (i) => { const r = [0, 0, 0]; for (let d = -6; d <= 6; d++) { const w = boucle[(i + d + L) % L] * 3; for (let q = 0; q < 3; q++) r[q] += N[w + q]; } return norme(r); };
  for (let i = 0; i < L; i++) {
    const v = boucle[i] * 3, a = boucle[(i + L - 5) % L] * 3, b = boucle[(i + 5) % L] * 3;
    const T = norme([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]]), n = moyenne(i), B = norme(croix(T, n));
    const dos = capuche ? 1 - doux(0.05, 0.95, (P[v + 2] - zmin) / (zmax - zmin)) : 0;
    const ep = capuche ? (0.13 + 0.3 * dos) * e : patron.bord * 0.42, large = capuche ? (0.17 + 0.62 * dos) * e : patron.bord * (patron.cotes ? 2.6 : 1.4);
    for (let k = 0; k < K; k++) {
      const an = (k / K) * 2 * Math.PI, cx = Math.cos(an) * ep, sx = Math.sin(an) * large;
      for (let q = 0; q < 3; q++) pos.push(P[v + q] + n[q] * (cx + (capuche ? ep * 0.55 : 0)) + B[q] * sx * (capuche ? 1 : 1) - (capuche && q === 1 ? 0.3 * dos * e : 0));
      const j = (i + 1) % L, l = (k + 1) % K;
      tri.push(i * K + k, j * K + k, j * K + l, i * K + k, j * K + l, i * K + l);
    }
  }
  const positions = Float32Array.from(pos), t = Uint32Array.from(tri);
  const M = normales(positions, t);
  // Si le tube est à l'envers, on retourne ses faces.
  const v0 = boucle[0] * 3;
  if (M[0] * N[v0] + M[1] * N[v0 + 1] + M[2] * N[v0 + 2] < 0) { for (let i = 0; i < t.length; i += 3) [t[i], t[i + 1]] = [t[i + 1], t[i]]; for (let i = 0; i < M.length; i++) M[i] *= -1; }
  return { nom, positions, normales: M, tri: t };
}
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norme = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

// Triangles du corps encore visibles quand il porte ces vêtements (le reste est caché dessous).
export function peauVisible(donnees, triCorps, types) {
  const { repos, bras } = donnees.corps, cache = new Uint8Array(bras.length);
  for (const type of types) {
    const d = decoupes(type, donnees.repos);
    for (let i = 0; i < bras.length; i++) {
      if (!cache[i] && d.every(({ f }) => f(repos[i * 3], repos[i * 3 + 1], repos[i * 3 + 2], bras[i]) > 0.16)) cache[i] = 1;
    }
  }
  const T = [];
  for (let i = 0; i < triCorps.length; i += 3) if (!(cache[triCorps[i]] && cache[triCorps[i + 1]] && cache[triCorps[i + 2]])) T.push(triCorps[i], triCorps[i + 1], triCorps[i + 2]);
  return Uint32Array.from(T);
}
