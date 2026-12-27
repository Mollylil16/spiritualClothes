// La scène 3D : lumière, corps, vêtements, rotation. React ne s'en occupe pas (voir Mannequin.jsx).
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Group, Mesh, BufferGeometry, BufferAttribute,
  MeshPhysicalMaterial, ShadowMaterial, CircleGeometry, TorusGeometry, CylinderGeometry, MeshStandardMaterial, Color, Vector3, PCFShadowMap,
  ACESFilmicToneMapping, CanvasTexture, SRGBColorSpace, DoubleSide,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { R } from '../../lib/chemin.js';

const PEAU = '#4A2D1F', PEAU_HOMME = '#45261A'; // l'homme : brun foncé chaud, comme Eliman
// Tête 3D d'Eliman (reconstruite d'une photo, outils/eliman/) posée sur le mannequin homme.
// Repère du fichier : origine au bout du nez, 1 = taille de la tête TripoSR ; TETE donne l'échelle et le décalage
// par rapport à l'articulation « tete » du corps (unités du corps, multipliées par l'échelle de la carrure).
export const TETE = { url: '/3d/tete-eliman.glb', echelle: 3.07, decalage: [0, 0, -0.04], eclat: 0 };
const REVEAL = 1500; // durée, en ms, du vêtement qui descend au ralenti
const doux = (t) => 1 - (1 - t) ** 3;

export const CADRAGES = { corps: { y: 9.0, hauteur: 20.4 }, haut: { y: 12.4, hauteur: 11.6 } };

// Où s'accrochent les boutons, à partir des articulations du corps.
const POINTS = {
  poitrine: (a) => [a.epaule[0] * 0.42, a.epaule[1] - 1.5, 1.6],
  epaule: (a) => [-a.epaule[0] * 1.12, a.epaule[1] + 0.35, 0.3],
  bras: (a) => [-a.coude[0] - 0.35, a.coude[1] + 0.1, 0.5], // bras gauche, du côté de son étiquette
};

export function creerScene(canvas, { cadrage = 'corps', contexte, surPoints, calme = false, pixels } = {}) {
  const rendu = new WebGLRenderer({ canvas, context: contexte, alpha: true, antialias: true, powerPreference: 'low-power' });
  rendu.toneMapping = ACESFilmicToneMapping;
  rendu.toneMappingExposure = 0.98;
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(22, 1, 1, 200), pivot = new Group();
  scene.add(pivot);
  scene.add(new HemisphereLight('#FFF4E2', '#8A6142', 1.7));
  const soleil = new DirectionalLight('#FFF1DC', 2.5);
  soleil.position.set(-9, 24, 16); soleil.castShadow = true; soleil.target.position.set(0, 8, 0);
  Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 12, bottom: -11, near: 5, far: 50 });
  soleil.shadow.mapSize.set(1024, 1024); soleil.shadow.bias = -0.0008; soleil.shadow.normalBias = 0.06; soleil.shadow.radius = 4;
  const or = new DirectionalLight('#E9B85E', 2.2);
  or.position.set(12, 14, -13);
  scene.add(soleil, soleil.target, or);

  // Socle
  const socle = new Mesh(new CylinderGeometry(4.3, 4.3, 0.35, 72), new MeshStandardMaterial({ color: '#E9DCC4', roughness: 0.85 }));
  socle.position.y = -0.2; socle.receiveShadow = true;
  const anneau = new Mesh(new TorusGeometry(4.3, 0.045, 10, 96), new MeshStandardMaterial({ color: '#C8973F', metalness: 0.7, roughness: 0.35 }));
  anneau.rotation.x = Math.PI / 2; anneau.position.y = -0.03;
  const sol = new Mesh(new CircleGeometry(12, 48), new ShadowMaterial({ opacity: 0.16 }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = -0.38; sol.receiveShadow = true;
  scene.add(socle, anneau, sol);

  const souffle = { value: 0 }; // la poitrine se soulève doucement, comme une respiration
  const animer = (mat, rideau) => {
    mat.onBeforeCompile = (s) => {
      s.uniforms.uSouffle = souffle;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSouffle;\nvarying float vHaut;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHaut = position.y;\ntransformed += vec3(normal.x * .5, .25, normal.z) * uSouffle * exp(-pow((position.y - 12.7) / 1.9, 2.)) * smoothstep(3.2, 1.8, abs(position.x));');
      if (rideau) {
        s.uniforms.uRideau = rideau.y; s.uniforms.uSens = rideau.sens;
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRideau;\nuniform float uSens;\nvarying float vHaut;')
          .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ((vHaut - uRideau) * uSens < 0.) discard;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.95, .62, .2) * smoothstep(.28, .0, abs(vHaut - uRideau)) * step(0., uSens);');
      }
    };
    mat.customProgramCacheKey = () => (rideau ? 'tissu' : 'peau');
    return mat;
  };

  const geometrie = ({ positions, normales, tri, uv }) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(positions, 3)); g.setAttribute('normal', new BufferAttribute(normales, 3));
    if (uv) g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setIndex(new BufferAttribute(tri, 1));
    return g;
  };
  const jeter = (o) => { o.removeFromParent(); o.traverse((m) => { m.geometry?.dispose(); if (m.material) { m.material.map?.dispose(); m.material.dispose(); } }); };

  const peau = animer(new MeshPhysicalMaterial({ color: PEAU, roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.5 }));
  // Vanilles et barbe du mannequin homme (eliman.js) : noir mat, un seul objet.
  const poil = new MeshStandardMaterial({ color: '#100C0A', roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const oeil = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  let cheveux = null, tete = null, modeleTete = null, derniere = null;
  const chargeTete = new GLTFLoader().loadAsync(R(TETE.url)).then((g) => {
    g.scene.traverse((m) => {
      if (!m.isMesh) return;
      const map = m.material.map;
      m.material.dispose();
      // La photo porte déjà sa lumière : un matériau mat, un peu lumineux, évite de doubler les ombres.
      m.material = new MeshStandardMaterial({ map, roughness: 0.62, metalness: 0, emissiveMap: map, emissive: new Color('#fff'), emissiveIntensity: TETE.eclat });
      m.castShadow = m.receiveShadow = true;
    });
    modeleTete = g.scene;
    if (derniere) poserTete(derniere);
  }).catch(() => { modeleTete = null; });
  function poserTete(resultat) {
    tete?.removeFromParent(); tete = null;
    if (!corps || resultat.sexe !== 'homme' || !modeleTete || !resultat.corps.nTete) return;
    const e = resultat.echelle, a = resultat.articulations.tete;
    corps.geometry.setDrawRange(0, resultat.corps.tri.length - resultat.corps.nTete * 3);
    tete = modeleTete.clone();
    tete.scale.setScalar(TETE.echelle * e);
    tete.position.set(a[0] + TETE.decalage[0] * e, a[1] + TETE.decalage[1] * e, a[2] + TETE.decalage[2] * e);
    tete.visible = corps.visible;
    pivot.add(tete); reveiller();
  }
  let corps = null, ancienCorps = null, habits = {}, partants = [], points = [], ouverture = 0, jeton = 0;

  function poserHabit(v, { couleur, motif, motifDos }, anime) {
    const g = new Group(), rideau = { y: { value: anime ? 18 : -9 }, sens: { value: 1 } };
    const base = { color: new Color(couleur), roughness: 0.92, sheen: 0.55, sheenRoughness: 0.55, sheenColor: new Color(couleur).lerp(new Color('#fff'), 0.5), side: DoubleSide };
    const mat = animer(new MeshPhysicalMaterial(base), rideau), bord = animer(new MeshPhysicalMaterial({ ...base, color: new Color(couleur).multiplyScalar(0.93) }), rideau);
    const ajouter = (geo, m) => { const o = new Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    ajouter(geometrie(v), mat);
    for (const b of v.bords) ajouter(geometrie(b), bord);
    // Un visuel imprimé : devant (uv) ou dans le dos (uvDos).
    const imprimer = (motif, uv) => {
      const t = [];
      for (let i = 0; i < v.tri.length; i += 3) if ([0, 1, 2].every((k) => { const u = uv[v.tri[i + k] * 2], w = uv[v.tri[i + k] * 2 + 1]; return u > -0.1 && u < 1.1 && w > -0.1 && w < 1.1; })) t.push(v.tri[i], v.tri[i + 1], v.tri[i + 2]);
      const img = new Image(), moi = jeton;
      img.onload = () => {
        if (moi !== jeton || !g.parent) return;
        const c = document.createElement('canvas'); c.width = c.height = 1024;
        const e = Math.min(1000 / img.width, 1000 / img.height), l = img.width * e, h = img.height * e;
        c.getContext('2d').drawImage(img, (1024 - l) / 2, (1024 - h) / 2, l, h);
        const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
        const m = animer(new MeshPhysicalMaterial({ map, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), rideau);
        const o = new Mesh(geometrie({ ...v, uv, tri: Uint32Array.from(t) }), m); o.receiveShadow = true; g.add(o); reveiller();
      };
      img.src = motif;
    };
    if (v.zone === 'haut') {
      if (motif) imprimer(motif, v.uv);
      if (motifDos && v.uvDos) imprimer(motifDos, v.uvDos);
    }
    g.userData = { rideau, haut: v.zone === 'haut' ? 17 : 10.5, bas: v.zone === 'haut' ? 7 : 0, debut: anime ? performance.now() : 0 };
    pivot.add(g);
    return g;
  }

  // Un haut imprimé dans le dos : le mannequin se retourne quelques secondes pour le montrer, puis revient de face.
  function montrerDos(premiere) {
    if (calme) return;
    clearTimeout(tour);
    tour = setTimeout(() => { dos = Math.PI; reveiller(); tour = setTimeout(() => { dos = 0; reveiller(); }, 4800); }, premiere ? 1400 : 1900);
  }

  const enleverAncien = () => { ancienCorps?.removeFromParent(); ancienCorps?.geometry.dispose(); ancienCorps = null; };

  /** resultat : sortie de l'atelier. styles : { haut: {cle, couleur, motif}, bas: {…} } */
  function habiller(resultat, styles) {
    jeton++;
    const premiere = !corps, anime = !calme && !premiere;
    // Pendant que l'habit descend, l'ancien corps reste là : les bras ne disparaissent pas d'un coup.
    enleverAncien();
    if (corps) { ancienCorps = corps; if (!anime) enleverAncien(); }
    peau.color.set(resultat.sexe === 'homme' ? PEAU_HOMME : PEAU);
    // Homme : même rendu mat que la tête d'Eliman, pour que le cou et le visage se raccordent.
    peau.clearcoat = resultat.sexe === 'homme' ? 0 : 0.22; peau.roughness = resultat.sexe === 'homme' ? 0.62 : 0.46;
    corps = new Mesh(geometrie(resultat.corps), peau);
    corps.castShadow = corps.receiveShadow = true;
    pivot.add(corps);
    derniere = resultat; poserTete(resultat);
    if (cheveux) { cheveux.removeFromParent(); cheveux.traverse((m) => m.geometry?.dispose()); cheveux = null; }
    if (resultat.cheveux) {
      cheveux = new Mesh(geometrie(resultat.cheveux), poil); cheveux.castShadow = cheveux.receiveShadow = true;
      const y = resultat.cheveux.yeux, g = geometrie(y); g.setAttribute('color', new BufferAttribute(y.couleurs, 3));
      cheveux.add(new Mesh(g, oeil)); pivot.add(cheveux);
    }
    partants.forEach(jeter); partants = [];
    for (const v of resultat.vetements) {
      const ancien = habits[v.zone], neuf = !ancien || ancien.userData.cle !== styles[v.zone].cle;
      if (ancien) {
        if (anime && neuf) { ancien.userData.rideau.sens.value = -1; partants.push(ancien); } else jeter(ancien);
      }
      if (v.zone === 'haut' && neuf && styles.haut.motifDos) montrerDos(premiere);
      habits[v.zone] = poserHabit(v, styles[v.zone], anime && neuf);
      habits[v.zone].userData.cle = styles[v.zone].cle;
      if (anime && neuf && ancien) ancien.userData.suit = habits[v.zone];
    }
    points = Object.entries(POINTS).map(([nom, f]) => ({ nom, p: new Vector3(...f(resultat.articulations)) }));
    reveiller();
  }

  // ---------- mouvement ----------
  let angle = -0.35, vitesse = 0, visee = 0, dos = 0, tour = 0, cadre = { ...(CADRAGES[cadrage] || CADRAGES.corps) }, but = CADRAGES[cadrage] || CADRAGES.corps, saisi = false, retenu = false, visible = true, image = 0, dernier = 0, taille = [0, 0];
  const v = new Vector3();

  function dimensionner() {
    const l = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
    if (l === taille[0] && h === taille[1]) return;
    taille = [l, h];
    rendu.setPixelRatio(pixels || Math.min(globalThis.devicePixelRatio || 1, l < 700 ? 2 : 1.6));
    rendu.setSize(l, h, false);
    camera.aspect = l / h;
  }
  function dessiner(t) {
    const dt = Math.min(0.05, (t - dernier) / 1000 || 0.016); dernier = t;
    dimensionner();
    if (!saisi) {
      vitesse *= Math.exp(-dt * 1.6); // l'élan s'éteint lentement
      angle += vitesse * dt;
      if (!retenu && Math.abs(vitesse) < 0.25) { const cible = Math.round((angle - dos) / (2 * Math.PI)) * 2 * Math.PI + dos + visee + (calme ? 0 : Math.sin(t / 5200) * 0.16); angle += (cible - angle) * (1 - Math.exp(-dt * 1.1)); }
    }
    pivot.rotation.y = angle;
    souffle.value = calme ? 0 : (0.5 - 0.5 * Math.cos(t / 1900)) * 0.13;
    const k = 1 - Math.exp(-dt * 1.8);
    cadre.y += (but.y - cadre.y) * k; cadre.hauteur += (but.hauteur - cadre.hauteur) * k;
    const demi = Math.tan((camera.fov * Math.PI) / 360), besoin = Math.max(cadre.hauteur, 9.6 / Math.max(camera.aspect, 0.2) * (cadre.hauteur / 20.4) ** 0.5);
    camera.position.set(0, cadre.y + 1.1, besoin / 2 / demi); camera.lookAt(0, cadre.y, 0); camera.updateProjectionMatrix();
    let bouge = false;
    for (const g of [...Object.values(habits)]) {
      const u = g.userData; if (!u.debut) continue;
      const p = Math.min(1, (t - u.debut) / REVEAL); bouge = true;
      u.rideau.y.value = u.haut + (u.bas - 0.6 - u.haut) * (0.35 * p + 0.65 * doux(p));
      if (p === 1) { u.debut = 0; u.rideau.y.value = -9; }
    }
    partants = partants.filter((g) => { const s = g.userData.suit; if (s?.userData.debut && s.parent) { g.userData.rideau.y.value = s.userData.rideau.y.value; return true; } jeter(g); return false; });
    if (!bouge) enleverAncien();
    rendu.render(scene, camera);
    if (surPoints && points.length) {
      surPoints(points.map(({ nom, p }) => {
        v.copy(p).applyMatrix4(pivot.matrixWorld); const devant = v.z;
        v.project(camera);
        return { nom, x: ((v.x + 1) / 2) * taille[0], y: ((1 - v.y) / 2) * taille[1], vu: devant > -0.5 && Math.cos(angle) > 0.35 };
      }));
    }
    return bouge || Math.abs(vitesse) > 0.01 || Math.abs(but.hauteur - cadre.hauteur) > 0.02 || saisi || Math.abs(visee - (angle - dos - Math.round((angle - dos) / (2 * Math.PI)) * 2 * Math.PI)) > 0.01;
  }
  function boucle(t) {
    image = 0;
    const encore = dessiner(t);
    if (visible && !document.hidden && (!calme || encore)) image = requestAnimationFrame(boucle);
  }
  function reveiller() { if (!image && visible && typeof requestAnimationFrame !== 'undefined') { dernier = performance.now(); image = requestAnimationFrame(boucle); } }

  return {
    habiller, dessiner, reveiller,
    viser: (x) => { visee = x * 0.75; reveiller(); }, // x : -1 à gauche, 1 à droite
    retenir: (oui) => { retenu = oui; },
    saisir: () => { saisi = true; vitesse = 0; reveiller(); },
    glisser: (dx, dt) => { const d = dx * 0.011; angle += d; vitesse = 0.7 * vitesse + 0.3 * (d / Math.max(dt, 0.008)); vitesse = Math.max(-7, Math.min(7, vitesse)); },
    lacher: () => { saisi = false; reveiller(); },
    tourner: (d) => { vitesse = d; reveiller(); },
    placer: (a) => { angle = a; visee = a; },
    cadrer: (nom) => { but = CADRAGES[nom] || CADRAGES.corps; reveiller(); },
    montrer: (oui) => { visible = oui; if (oui) reveiller(); },
    socle: (oui) => { socle.visible = anneau.visible = sol.visible = oui; }, peau: (oui) => { if (corps) corps.visible = oui; if (cheveux) cheveux.visible = oui; if (tete) tete.visible = oui; },
    detruire: () => { clearTimeout(tour); cancelAnimationFrame(image); visible = false; chargeTete.then(() => modeleTete?.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); })); [...Object.values(habits), ...partants].forEach(jeter); corps?.geometry.dispose(); cheveux?.traverse((m) => m.geometry?.dispose()); peau.dispose(); poil.dispose(); oeil.dispose(); rendu.dispose(); },
  };
}
