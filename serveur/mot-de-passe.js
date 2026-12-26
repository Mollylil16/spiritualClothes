// Mot de passe oublié : arrête le site, lance « npm run mot-de-passe », puis relance le site.
import readline from 'node:readline/promises';
import { base } from './base.js';
import { definirCompte } from './auth.js';
const r = readline.createInterface({ input: process.stdin, output: process.stdout });
console.log('Arrête d’abord le site s’il tourne, sinon il écrasera ce changement.');
const id = (await r.question(`Identifiant [${base.admin?.identifiant || ''}] : `)) || base.admin?.identifiant;
const mdp = await r.question('Nouveau mot de passe (10 caractères ou plus) : ');
r.close();
try { await definirCompte(id, mdp); console.log('C’est changé. Tu peux relancer le site.'); } catch (e) { console.error(e.message); process.exit(1); }
