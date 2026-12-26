// Connexion au dashboard : mot de passe haché (scrypt), session dans un cookie illisible par la page.
import crypto from 'node:crypto';
import { base, sauver } from './base.js';
import { Erreur, texte } from './validation.js';

const DUREE = 14 * 864e5, COOKIE = 'session';
const hacher = (mdp, sel) => new Promise((ok, non) => crypto.scrypt(mdp.normalize('NFKC'), sel, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, h) => (e ? non(e) : ok(h))));
const empreinte = (j) => crypto.createHash('sha256').update(j).digest('hex');

// Affiché seulement dans le terminal : sans lui, personne d'autre ne peut créer le compte à ta place.
export const codeInstallation = crypto.randomBytes(5).toString('hex').toUpperCase();

export function verifierMotDePasse(mdp) {
  if (typeof mdp !== 'string' || mdp.length < 10) throw new Erreur('Choisis un mot de passe d’au moins 10 caractères.');
  if (mdp.length > 200) throw new Erreur('Mot de passe trop long.');
  if (/^(.)\1+$|motdepasse|password|123456|azerty/i.test(mdp)) throw new Erreur('Ce mot de passe se devine trop vite. Essaie une phrase de plusieurs mots.');
}
export async function definirCompte(identifiant, mdp) {
  const id = texte(identifiant, 80).toLowerCase();
  if (id.length < 3) throw new Erreur('Choisis un identifiant d’au moins 3 lettres.');
  verifierMotDePasse(mdp);
  const sel = crypto.randomBytes(16).toString('hex');
  base.admin = { identifiant: id, sel, hache: (await hacher(mdp, sel)).toString('hex') };
  base.sessions = [];
  sauver();
}
export async function motDePasseBon(identifiant, mdp) {
  const a = base.admin, sel = a?.sel || '00', h = await hacher(String(mdp ?? '').slice(0, 200), sel);
  const memeId = !!a && texte(identifiant, 80).toLowerCase() === a.identifiant;
  return !!a && crypto.timingSafeEqual(h, Buffer.from(a.hache, 'hex')) && memeId;
}
export function ouvrirSession(req, res) {
  const jeton = crypto.randomBytes(32).toString('base64url');
  base.sessions = [...base.sessions.filter((s) => s.fin > Date.now()), { empreinte: empreinte(jeton), fin: Date.now() + DUREE }].slice(-10);
  sauver();
  res.setHeader('Set-Cookie', `${COOKIE}=${jeton}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DUREE / 1000}${req.https ? '; Secure' : ''}`);
}
const jetonDe = (req) => /(?:^|;\s*)session=([\w-]{43})/.exec(req.headers.cookie || '')?.[1];
export function connecte(req) {
  const j = jetonDe(req);
  if (!j) return false;
  const e = empreinte(j);
  return base.sessions.some((s) => s.empreinte === e && s.fin > Date.now());
}
export function fermerSession(req, res) {
  const j = jetonDe(req);
  if (j) { base.sessions = base.sessions.filter((s) => s.empreinte !== empreinte(j)); sauver(); }
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
}

// Freine les essais répétés : `max` actions par `minutes`, par adresse.
const compteurs = new Map();
export function freiner(req, nom, max, minutes) {
  const k = `${nom}|${req.ip}`, t = Date.now(), l = (compteurs.get(k) || []).filter((x) => x > t - minutes * 6e4);
  if (l.length >= max) throw new Erreur('Trop d’essais. Patientez quelques minutes.', 429);
  l.push(t); compteurs.set(k, l);
  if (compteurs.size > 5000) compteurs.clear();
}
export const relacher = (req, nom) => compteurs.delete(`${nom}|${req.ip}`);
