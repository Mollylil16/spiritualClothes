// Le mannequin homme à l'image d'Eliman, fondateur de la marque : vanilles (twists), barbe pleine, visage rond, sourire.
// Tout est fabriqué ici, sans texture ni fichier en plus : de petits tubes accrochés aux triangles de la tête.
// Les points d'accroche sont choisis une fois sur le corps de base (carrure M), puis suivent le corps
// quelle que soit la carrure (même maillage, mêmes triangles). Tourne dans le worker (atelier.js).

// Petit hasard reproductible : le mannequin a toujours la même coiffure.
function hasard(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Interpolation par morceaux : [[x0, y0], [x1, y1], …]
const courbe = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, u] = pts[i - 1], [b, v] = pts[i]; return u + ((v - u) * (x - a)) / (b - a); }
  return pts[pts.length - 1][1];
};

// Repères sur le corps homme M (unité : 10 cm). Le visage regarde vers +z.
const AXE_Z = 0.45; // axe vertical de la tête, pour l'angle autour d'elle (0 = devant)
// Hauteur de la limite des cheveux selon l'angle : front, tempes, rouflaquettes, au-dessus de l'oreille, nuque.
const LISIERE = [[0, 17.4], [0.55, 17.33], [0.95, 17.12], [1.2, 16.95], [1.36, 16.62], [1.5, 16.62], [1.62, 17.02], [1.95, 16.85], [2.4, 16.35], [Math.PI, 16.12]];
// Haut de la barbe : de la rouflaquette jusqu'au coin de la bouche, et la moustache sous le nez.
const HAUT_BARBE = [[0, 16.3], [0.2, 16.3], [0.42, 16.2], [0.62, 16.3], [0.95, 16.48], [1.25, 16.66], [1.42, 16.72]];
const BAS_BARBE = [[0, 15.5], [0.6, 15.62], [1.0, 15.85], [1.3, 16.05], [1.45, 16.2]];

function poidsZones(P, n) {
  const cheveux = new Float32Array(n), barbe = new Float32Array(n), angle = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (y < 15.3 || Math.abs(x) > 1.3) continue;
    const t = Math.abs(Math.atan2(x, z - AXE_Z)); angle[i] = t;
    cheveux[i] = lisse(courbe(LISIERE, t) - 0.04, courbe(LISIERE, t) + 0.06, y);
    if (t < 1.5) {
      let b = lisse(courbe(HAUT_BARBE, t) + 0.05, courbe(HAUT_BARBE, t) - 0.05, y) * lisse(courbe(BAS_BARBE, t) - 0.08, courbe(BAS_BARBE, t) + 0.06, y) * lisse(1.5, 1.38, t);
      // Les lèvres restent visibles.
      const lx = Math.abs(x) / 0.37, ly = (y - 16.165) / 0.115;
      if (z > 1.2) b *= lisse(0.75, 1.15, Math.hypot(lx, ly));
      barbe[i] = b;
    }
  }
  return { cheveux, barbe, angle };
}

/** Une fois, à l'ouverture du fichier : où s'accrochent les vanilles et la barbe. P, N, tri : corps homme M. */
export function preparerEliman(P, N, tri) {
  const n = P.length / 3, { cheveux, barbe, angle } = poidsZones(P, n);
  const zone = (w, seuil) => { const T = []; for (let i = 0; i < tri.length; i += 3) if (w[tri[i]] + w[tri[i + 1]] + w[tri[i + 2]] > seuil) T.push(i / 3); return T; };
  const aire = (f) => {
    const a = tri[f * 3] * 3, b = tri[f * 3 + 1] * 3, c = tri[f * 3 + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  };
  // Tirage de points bien répartis (pas deux trop proches) sur les triangles d'une zone.
  function semer(faces, w, combien, ecart, graine) {
    const r = hasard(graine), cumul = [], pts = [];
    let s = 0; for (const f of faces) cumul.push(s += aire(f));
    for (let essai = 0; essai < combien * 30 && pts.length < combien; essai++) {
      let lo = 0, hi = cumul.length - 1; const v = r() * s;
      while (lo < hi) { const m = (lo + hi) >> 1; if (cumul[m] < v) lo = m + 1; else hi = m; }
      const f = faces[lo]; let u = r(), b = r(); if (u + b > 1) { u = 1 - u; b = 1 - b; }
      const [ia, ib, ic] = [tri[f * 3], tri[f * 3 + 1], tri[f * 3 + 2]], c = 1 - u - b;
      const p = [0, 1, 2].map((k) => P[ia * 3 + k] * c + P[ib * 3 + k] * u + P[ic * 3 + k] * b);
      const wp = w[ia] * c + w[ib] * u + w[ic] * b;
      if (r() > wp * 1.4 - 0.2) continue;
      if (pts.some((q) => (q.p[0] - p[0]) ** 2 + (q.p[1] - p[1]) ** 2 + (q.p[2] - p[2]) ** 2 < ecart * ecart)) continue;
      pts.push({ f, u, b, p, t: angle[ia] * c + angle[ib] * u + angle[ic] * b, w: wp, a: r(), g: r(), l: r() });
    }
    return pts;
  }
  const facesCheveux = zone(cheveux, 0.3), facesBarbe = zone(barbe, 0.25);
  // Visage : coins de la bouche qui remontent (sourire), joues et cou plus pleins.
  const visage = [];
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (y < 15.0 || y > 17.2) continue;
    let s = 0;
    if (z > 1.0 && y > 15.85 && y < 16.5) { const d = Math.hypot((Math.abs(x) - 0.3) / 0.22, (y - 16.15) / 0.17); s = Math.exp(-d * d * 1.4); }
    const t = Math.abs(Math.atan2(x, z - AXE_Z));
    // Joues : bas du visage, devant les oreilles. Cou : tout autour, sous la mâchoire.
    const joue = Math.exp(-(((y - 16.2) / 0.38) ** 2)) * lisse(1.65, 1.0, t) * lisse(0.05, 0.4, Math.abs(x));
    const cou = Math.exp(-(((y - 15.6) / 0.28) ** 2)) * lisse(15.2, 15.45, y); // s'arrête au-dessus du col
    if (s > 0.02 || joue > 0.02 || cou > 0.02) visage.push(i, s, joue, cou);
  }
  // Les yeux : les globes de MakeHuman sont les derniers sommets du corps. On les repeint (blanc, iris, pupille).
  let debutYeux = n;
  while (debutYeux > 0) { const j = debutYeux - 1, x = P[j * 3], y = P[j * 3 + 1], z = P[j * 3 + 2]; if (y < 16.6 || y > 17.25 || Math.abs(x) > 0.6 || z < 0.85) break; debutYeux = j; }
  const yeux = [];
  for (let i = 0; i < tri.length; i += 3) if (tri[i] >= debutYeux && tri[i + 1] >= debutYeux && tri[i + 2] >= debutYeux) yeux.push(i / 3);
  return {
    yeux, debutYeux,
    cheveux: semer(facesCheveux, cheveux, 400, 0.104, 7),
    barbe: semer(facesBarbe, barbe, 520, 0.056, 11),
    coqueCheveux: { faces: facesCheveux, w: cheveux }, coqueBarbe: { faces: facesBarbe, w: barbe },
    visage,
  };
}

/** Déforme un peu le visage du corps (en place, avant le calcul des normales). N : normales du corps M. */
export function arrondir(prep, positions, N0, echelle) {
  const v = prep.visage;
  for (let j = 0; j < v.length; j += 4) {
    const i = v[j] * 3, s = v[j + 1], joue = v[j + 2], cou = v[j + 3];
    positions[i] += Math.sign(positions[i]) * 0.05 * s * echelle;
    positions[i + 1] += 0.08 * s * echelle;
    positions[i + 2] -= 0.03 * s * echelle;
    const e = (0.16 * joue + 0.12 * cou) * echelle;
    for (let k = 0; k < 3; k++) positions[i + k] += N0[i + k] * e;
  }
}

/** Fabrique la chevelure et la barbe pour ce corps (positions et normales déjà à la bonne carrure). */
export function coiffer(prep, P, N, tri, { tete, echelle }) {
  const pos = [], nor = [], idx = [];
  const C = [0, tete[1] + 0.42 * echelle, tete[2] + 0.1 * echelle], R = [0.9 * echelle, 1.18 * echelle, 1.06 * echelle];
  const point = (f, u, b, src) => { const c = 1 - u - b, A = tri[f * 3] * 3, B = tri[f * 3 + 1] * 3, D = tri[f * 3 + 2] * 3; return [0, 1, 2].map((k) => src[A + k] * c + src[B + k] * u + src[D + k] * b); };
  const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // Garde un point hors de la tête (ellipsoïde un peu plus grand que le crâne).
  const dehors = (p, marge) => {
    const q = [(p[0] - C[0]) / R[0], (p[1] - C[1]) / R[1], (p[2] - C[2]) / R[2]], d = Math.hypot(...q);
    const m = 1 + marge; if (d >= m || p[1] < C[1] - 0.55 * R[1]) return p;
    return [C[0] + (q[0] / d) * m * R[0], C[1] + (q[1] / d) * m * R[1], C[2] + (q[2] / d) * m * R[2]];
  };

  // Un tube effilé le long d'une ligne : côtés fois anneaux sommets, plus un bout.
  function tube(ligne, rayon, cotes, torsade) {
    const debut = pos.length / 3, L = ligne.length;
    let dir = unit(ligne[1].map((x, k) => x - ligne[0][k]));
    let a = unit(croix(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    for (let i = 0; i < L; i++) {
      if (i > 0) dir = unit(ligne[Math.min(i + 1, L - 1)].map((x, k) => x - ligne[i - 1][k]));
      const d = a[0] * dir[0] + a[1] * dir[1] + a[2] * dir[2];
      a = unit([a[0] - d * dir[0], a[1] - d * dir[1], a[2] - d * dir[2]]);
      const b = croix(dir, a), s = i / (L - 1), r = rayon(s);
      for (let j = 0; j < cotes; j++) {
        const phi = (j / cotes) * 2 * Math.PI, ca = Math.cos(phi), sa = Math.sin(phi);
        const rr = r * (1 + torsade * Math.cos(2 * phi - s * 14));
        const nn = [a[0] * ca + b[0] * sa, a[1] * ca + b[1] * sa, a[2] * ca + b[2] * sa];
        pos.push(ligne[i][0] + nn[0] * rr, ligne[i][1] + nn[1] * rr, ligne[i][2] + nn[2] * rr); nor.push(...nn);
      }
    }
    const fin = ligne[L - 1], av = ligne[L - 2], bout = unit(fin.map((x, k) => x - av[k]));
    pos.push(fin[0] + bout[0] * rayon(1) * 0.8, fin[1] + bout[1] * rayon(1) * 0.8, fin[2] + bout[2] * rayon(1) * 0.8); nor.push(...bout);
    for (let i = 0; i < L - 1; i++) for (let j = 0; j < cotes; j++) {
      const p = debut + i * cotes + j, q = debut + i * cotes + ((j + 1) % cotes);
      idx.push(p, q, p + cotes, q, q + cotes, p + cotes);
    }
    const t = debut + L * cotes;
    for (let j = 0; j < cotes; j++) idx.push(debut + (L - 1) * cotes + j, debut + (L - 1) * cotes + ((j + 1) % cotes), t);
  }

  // Coque sombre sous les cheveux et la barbe : la peau ne se voit pas entre les mèches.
  function coque({ faces, w }, epaisseur) {
    const debut = pos.length / 3, num = new Map();
    for (const f of faces) for (let k = 0; k < 3; k++) {
      const v = tri[f * 3 + k];
      if (!num.has(v)) {
        num.set(v, num.size);
        const e = epaisseur(v, w[v]) * echelle;
        pos.push(P[v * 3] + N[v * 3] * e, P[v * 3 + 1] + N[v * 3 + 1] * e, P[v * 3 + 2] + N[v * 3 + 2] * e); nor.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
      }
      idx.push(debut + num.get(v));
    }
  }
  coque(prep.coqueCheveux, (v, w) => 0.012 + 0.05 * w);
  coque(prep.coqueBarbe, (v, w) => {
    const y = P[v * 3 + 1] / echelle, z = P[v * 3 + 2] / echelle;
    return 0.005 + w * (0.08 + 0.11 * lisse(16.15, 15.7, y) * lisse(0.8, 1.4, z)); // plus fournie au menton
  });

  // Les vanilles : elles sortent du crâne, montent un peu puis retombent tout autour.
  for (const s of prep.cheveux) {
    const p0 = point(s.f, s.u, s.b, P), n0 = unit(point(s.f, s.u, s.b, N));
    const devant = lisse(0.9, 0.2, s.t), dessus = lisse(17.4 * echelle, 17.85 * echelle, p0[1]);
    // Devant : courtes, relevées vers l'arrière (le front reste dégagé). Dessus : basculent d'un côté. Côtés et nuque : retombent.
    // Une vanille sur trois, devant, retombe sur le front (sans cacher les yeux).
    const tombe = devant > 0.3 && s.g > 0.62 ? 1 : 0;
    const L = (0.55 + 0.25 * s.l - 0.3 * devant - 0.15 * dessus + 0.02 * tombe) * echelle, segs = 5, pas = L / segs;
    let dir = unit([n0[0] + (s.a - 0.5) * 1.4 * dessus, n0[1] - 0.3 * (1 - dessus) * (1 - devant) + 0.25 * devant * (1 - tombe), n0[2] - 0.6 * devant * (1 - tombe) - 0.5 * dessus * (1 - devant)]);
    const chute = (0.3 + 0.14 * s.g) * (1 - 0.5 * devant * (1 - tombe)) + 0.12 * dessus;
    const ligne = [p0.map((x, k) => x - n0[k] * 0.02)];
    let p = p0;
    for (let i = 0; i < segs; i++) {
      dir = unit([dir[0], dir[1] - chute, dir[2]]);
      p = dehors([p[0] + dir[0] * pas, p[1] + dir[1] * pas, p[2] + dir[2] * pas], 0.05);
      ligne.push(p);
    }
    const r0 = (0.056 + 0.014 * s.a) * echelle;
    tube(ligne, (t) => r0 * (1 - 0.25 * t * t), 5, 0.2);
  }

  // La barbe : de courtes mèches qui suivent le visage vers le bas.
  for (const s of prep.barbe) {
    const p0 = point(s.f, s.u, s.b, P), n0 = unit(point(s.f, s.u, s.b, N));
    const menton = lisse(16.1 * echelle, 15.7 * echelle, p0[1]);
    const e = (0.05 + 0.1 * menton) * s.w * echelle;
    const base = [p0[0] + n0[0] * e, p0[1] + n0[1] * e, p0[2] + n0[2] * e];
    const moustache = p0[1] > 16.2 * echelle && Math.abs(p0[0]) < 0.4 * echelle ? 1 : 0;
    const L = (0.05 + 0.04 * s.l + 0.035 * menton - 0.02 * moustache) * echelle;
    const dir = unit([n0[0] * 0.35 + (s.a - 0.5) * 0.3 + Math.sign(p0[0]) * 0.8 * moustache, n0[1] * 0.3 - 1, n0[2] * 0.35]);
    const mid = [base[0] + dir[0] * L * 0.5 + n0[0] * L * 0.15, base[1] + dir[1] * L * 0.5, base[2] + dir[2] * L * 0.5 + n0[2] * L * 0.15];
    const ligne = [base.map((x, k) => x - n0[k] * 0.03 * echelle), mid, [base[0] + dir[0] * L, base[1] + dir[1] * L, base[2] + dir[2] * L]];
    const r0 = (0.03 + 0.012 * s.g) * echelle;
    tube(ligne, (t) => r0 * (1 - 0.55 * t), 3, 0);
  }

  return { positions: Float32Array.from(pos), normales: Float32Array.from(nor), tri: Uint32Array.from(idx), yeux: peindreYeux(prep, P, N, tri) };
}

// Yeux : une copie des globes, posée juste devant, avec des couleurs par sommet (aucune texture).
function peindreYeux({ yeux, debutYeux }, P, N, tri) {
  const num = new Map(), pos = [], nor = [], col = [], idx = [];
  const centres = [[0, 0, 0, 0], [0, 0, 0, 0]];
  for (let v = debutYeux; v < P.length / 3; v++) { const c = centres[P[v * 3] > 0 ? 0 : 1]; c[0] += P[v * 3]; c[1] += P[v * 3 + 1]; c[2] += P[v * 3 + 2]; c[3]++; }
  for (const c of centres) for (let k = 0; k < 3; k++) c[k] /= c[3] || 1;
  const regard = [0, -0.08, 1]; // vers l'avant, un peu vers le bas (vers le client)
  for (const f of yeux) for (let k = 0; k < 3; k++) {
    const v = tri[f * 3 + k];
    if (!num.has(v)) {
      num.set(v, num.size);
      const c = centres[P[v * 3] > 0 ? 0 : 1], d = [P[v * 3] - c[0], P[v * 3 + 1] - c[1], P[v * 3 + 2] - c[2]], l = Math.hypot(...d) || 1;
      const cos = (d[0] * regard[0] + d[1] * regard[1] + d[2] * regard[2]) / l / Math.hypot(...regard);
      const teinte = cos > 0.955 ? [0.03, 0.02, 0.015] : cos > 0.86 ? [0.13, 0.07, 0.04] : cos > 0.84 ? [0.06, 0.035, 0.02] : [0.72, 0.66, 0.58];
      pos.push(P[v * 3] + N[v * 3] * 0.006, P[v * 3 + 1] + N[v * 3 + 1] * 0.006, P[v * 3 + 2] + N[v * 3 + 2] * 0.006); nor.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); col.push(...teinte);
    }
    idx.push(num.get(v));
  }
  return { positions: Float32Array.from(pos), normales: Float32Array.from(nor), couleurs: Float32Array.from(col), tri: Uint32Array.from(idx) };
}
