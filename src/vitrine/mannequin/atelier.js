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
    return {
      sexe, cheveux,
      corps: { positions, normales: normes, tri: peauVisible(donnees, tri, vetements.map((v) => v.type)) },
      vetements: vetements.map((v) => ({ zone: PATRONS[v.type].zone, ...coudre(donnees, forme, v.type, v) })),
      articulations: forme.articulations, mesures: forme.mesures, echelle: forme.echelle,
    };
  };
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
