// La base de données : un seul fichier JSON, donnees/boutique.json.
// Simple à sauvegarder et suffisant pour une petite boutique (un seul serveur à la fois).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { MARQUE } from '../config/marque.js';
import { creerBoutiqueExemple } from './exemples.js';

export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(RACINE, '.env')); } catch { /* pas de .env : réglages par défaut */ }

export const DONNEES = path.resolve(RACINE, process.env.DOSSIER_DONNEES || 'donnees');
export const MEDIAS = path.join(DONNEES, 'images');
const FICHIER = path.join(DONNEES, 'boutique.json'), SAUVEGARDES = path.join(DONNEES, 'sauvegardes');

export const nouvelId = () => crypto.randomUUID().slice(0, 13);

fs.mkdirSync(MEDIAS, { recursive: true });
fs.mkdirSync(SAUVEGARDES, { recursive: true });

function ouvrir() {
  if (!fs.existsSync(FICHIER)) return null;
  try {
    return JSON.parse(fs.readFileSync(FICHIER, 'utf8'));
  } catch (e) {
    console.error(`\nLe fichier ${FICHIER} est illisible (${e.message}).\nRemets une copie de donnees/sauvegardes à sa place. Rien n'a été effacé.\n`);
    process.exit(1);
  }
}

export const base = ouvrir() ?? creerBoutiqueExemple(nouvelId);

export function sauver() {
  const jour = path.join(SAUVEGARDES, `boutique-${new Date().toISOString().slice(0, 10)}.json`);
  if (fs.existsSync(FICHIER) && !fs.existsSync(jour)) {
    fs.copyFileSync(FICHIER, jour);
    fs.readdirSync(SAUVEGARDES).filter((f) => /^boutique-[\d-]+\.json$/.test(f)).sort().slice(0, -30).forEach((f) => fs.unlinkSync(path.join(SAUVEGARDES, f)));
  }
  // On écrit à côté puis on remplace : une coupure de courant n'abîme pas le fichier.
  fs.writeFileSync(`${FICHIER}.tmp`, JSON.stringify(base, null, 1), { mode: 0o600 });
  fs.renameSync(`${FICHIER}.tmp`, FICHIER);
}
if (!fs.existsSync(FICHIER)) sauver();

const objet = (x) => x && typeof x === 'object' && !Array.isArray(x);
const fusion = (a, b) => {
  const r = { ...a };
  for (const [k, v] of Object.entries(b || {})) r[k] = objet(v) && objet(a[k]) ? fusion(a[k], v) : v;
  return r;
};
/** Réglages complets : config/marque.js, puis ce qui a été changé dans le dashboard. */
export const reglages = () => fusion(MARQUE, base.reglages);

const pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function changerReglages(nouveaux) {
  const difference = (n, d) => {
    const r = {};
    for (const [k, v] of Object.entries(n)) {
      if (objet(v) && objet(d[k])) { const s = difference(v, d[k]); if (Object.keys(s).length) r[k] = s; } else if (!pareil(v, d[k])) r[k] = v;
    }
    return r;
  };
  base.reglages = difference(nouveaux, MARQUE);
}
