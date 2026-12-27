// Travaille dans un « worker » : les calculs lourds ne bloquent pas la page.
import { lireCorps, former, normales, trianguler } from './corps.js';
import { coudre, peauVisible, PATRONS } from './vetements.js';
import { preparerEliman, arrondir, coiffer } from './eliman.js';

// Vanilles et barbe procédurales (eliman.js) : en veille. Elles seront remplacées par la vraie tête 3D d'Eliman (.glb).
const STYLISE = false;

export function preparer(tampon) {
  const donnees = lireCorps(tampon), tri = trianguler(donnees.corps.faces);
  let eliman = null; // le mannequin homme a les traits d'Eliman (voir eliman.js), calculés au premier besoin
  return ({ sexe, carrure, vetements }) => {
    const forme = former(donnees, sexe, carrure);
    let positions = forme.corps, normes, cheveux = null;
    if (STYLISE && sexe === 'homme') {
      if (!eliman) { const base = former(donnees, 'homme', 'M').corps; eliman = preparerEliman(base, normales(base, tri), tri); }
      positions = forme.corps.slice();
      arrondir(eliman, positions, normales(positions, tri), forme.echelle);
      normes = normales(positions, tri);
      cheveux = coiffer(eliman, positions, normes, tri, { tete: forme.articulations.tete, echelle: forme.echelle });
    } else normes = normales(positions, tri);
    let visibles = peauVisible(donnees, tri, vetements.map((v) => v.type)), nTete = 0;
    // Homme : les triangles de la tête MakeHuman sont rangés à la fin. La scène les masque
    // quand la tête 3D d'Eliman est chargée (et les garde si elle ne se charge pas).
    if (sexe === 'homme') [visibles, nTete] = rangerTete(visibles, positions, forme);
    return {
      sexe, cheveux,
      corps: { positions, normales: normes, tri: visibles, nTete },
      vetements: vetements.map((v) => ({ zone: PATRONS[v.type].zone, ...coudre(donnees, forme, v.type, v) })),
      articulations: forme.articulations, mesures: forme.mesures, echelle: forme.echelle,
    };
  };
}

// Au-dessus de cette ligne (juste sous le menton, nuque un peu plus bas), la tête d'Eliman remplace celle du mannequin.
export const COUPE_TETE = { avant: 0.22, arriere: 0.55 }; // en unités au-dessus de l'articulation du cou, × échelle
function rangerTete(tri, p, { articulations: { cou }, echelle }) {
  const garde = [], tete = [];
  const dessus = (i) => {
    const z = p[i * 3 + 2], t = Math.min(1, Math.max(0, (z - cou[2] + 0.4) / 1.0)); // 0 derrière, 1 devant
    return p[i * 3 + 1] > cou[1] + (COUPE_TETE.arriere + (COUPE_TETE.avant - COUPE_TETE.arriere) * t) * echelle;
  };
  for (let i = 0; i < tri.length; i += 3) (dessus(tri[i]) && dessus(tri[i + 1]) && dessus(tri[i + 2]) ? tete : garde).push(tri[i], tri[i + 1], tri[i + 2]);
  return [Uint32Array.from([...garde, ...tete]), tete.length / 3];
}

if (typeof WorkerGlobalScope !== 'undefined') {
  let pret = null;
  self.onmessage = async ({ data: { id, url, demande } }) => {
    try {
      pret ??= fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(preparer);
      const r = (await pret)(demande), t = [];
      const ramasser = (o) => { for (const v of Object.values(o)) if (ArrayBuffer.isView(v)) t.push(v.buffer); };
      ramasser(r.corps); if (r.cheveux) { ramasser(r.cheveux); ramasser(r.cheveux.yeux); }
      for (const v of r.vetements) { ramasser(v); v.bords.forEach(ramasser); }
      self.postMessage({ id, resultat: r }, t);
    } catch (e) { pret = null; self.postMessage({ id, erreur: String(e) }); }
  };
}
