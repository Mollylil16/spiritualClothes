// Lecture du corps 3D (public/3d/mannequin.bin) et calcul des morphologies.
// Unité : 1 = 10 cm. Le corps vient de MakeHuman (licence CC0), voir outils/mannequin/.

const TYPES = { int8: Int8Array, uint8: Uint8Array, int16: Int16Array };

export function lireCorps(tampon) {
  const longueur = new DataView(tampon).getUint32(0, true);
  const tete = JSON.parse(new TextDecoder().decode(new Uint8Array(tampon, 4, longueur)));
  const depart = 4 + longueur;
  const brut = (nom) => {
    const p = tete.plan[nom];
    return new TYPES[p.type](tampon, depart + p.debut, p.taille);
  };
  // Les coordonnées sont rangées x…x y…y z…z pour mieux se compresser : on les remet par sommet.
  const vecteurs = (nom, echelle) => {
    const a = brut(nom), n = a.length / 3, r = new Float32Array(a.length);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) r[i * 3 + k] = a[k * n + i] * echelle;
    return r;
  };
  const faces = (nom) => {
    const a = brut(nom), r = new Uint32Array(a.length);
    let v = 0;
    for (let i = 0; i < a.length; i++) r[i] = v += a[i];
    return r;
  };
  const lot = (nom) => ({
    homme: vecteurs(`${nom}.homme`, 1 / 1500),
    femme: vecteurs(`${nom}.femme`, tete.echelles[`${nom}.femme`]),
    'homme-': vecteurs(`${nom}.homme-`, tete.echelles[`${nom}.homme-`]),
    'homme+': vecteurs(`${nom}.homme+`, tete.echelles[`${nom}.homme+`]),
    'femme-': vecteurs(`${nom}.femme-`, tete.echelles[`${nom}.femme-`]),
    'femme+': vecteurs(`${nom}.femme+`, tete.echelles[`${nom}.femme+`]),
    repos: vecteurs(`${nom}.repos`, nom === 'corps' ? 1 / 12 : 1 / 3000),
    bras: Float32Array.from(brut(`${nom}.bras`), (x) => x / 255),
    faces: faces(`${nom}.faces`),
  });
  return { corps: lot('corps'), collant: lot('collant'), mesures: tete.mesures, articulations: tete.articulations, repos: tete.repos };
}

// Chaque carrure : k va de -1 (mince) à +1,3 (très large), echelle agrandit tout le corps.
export const CARRURES = {
  S: { k: -1, echelle: 0.95 },
  M: { k: 0, echelle: 1 },
  L: { k: 0.42, echelle: 1.01 },
  XL: { k: 0.85, echelle: 1.02 },
  XXL: { k: 1.25, echelle: 1.03 },
};

const melange = (m, sexe, k) => (m[sexe] + (m[sexe + (k < 0 ? '-' : '+')] - m[sexe]) * Math.abs(k));

export function mesuresCarrure(donnees, sexe, carrure) {
  const { k, echelle } = CARRURES[carrure];
  const r = {};
  for (const nom of ['poitrine', 'taille', 'hanches', 'hauteur']) {
    const m = { [sexe]: donnees.mesures[sexe][nom], [`${sexe}-`]: donnees.mesures[`${sexe}-`][nom], [`${sexe}+`]: donnees.mesures[`${sexe}+`][nom] };
    r[nom] = Math.round(melange(m, sexe, k) * echelle);
  }
  return r;
}

export function former(donnees, sexe, carrure) {
  const { k, echelle } = CARRURES[carrure];
  const forme = (lot) => {
    const n = lot.homme.length, r = new Float32Array(n), d = lot[sexe + (k < 0 ? '-' : '+')], a = Math.abs(k);
    for (let i = 0; i < n; i++) r[i] = (lot.homme[i] + (sexe === 'femme' ? lot.femme[i] : 0) + d[i] * a) * echelle;
    return r;
  };
  const articulations = {};
  for (const [nom, p] of Object.entries(donnees.articulations[sexe])) articulations[nom] = p.map((x) => x * echelle);
  return { corps: forme(donnees.corps), collant: forme(donnees.collant), articulations, echelle, mesures: mesuresCarrure(donnees, sexe, carrure) };
}

export function normales(pos, tri, n = pos.length / 3) {
  const N = new Float32Array(n * 3);
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i] * 3, b = tri[i + 1] * 3, c = tri[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const s of [a, b, c]) { N[s] += x; N[s + 1] += y; N[s + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    N[i] /= l; N[i + 1] /= l; N[i + 2] /= l;
  }
  return N;
}

export function trianguler(quads) {
  const t = [];
  for (let i = 0; i < quads.length; i += 4) {
    const [a, b, c, d] = [quads[i], quads[i + 1], quads[i + 2], quads[i + 3]];
    t.push(a, b, c);
    if (c !== d) t.push(a, c, d);
  }
  return new Uint32Array(t);
}
