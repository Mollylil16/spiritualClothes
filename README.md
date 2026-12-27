# SpiritualClothes

Boutique en ligne en React, avec mannequin 3D, essayage par taille et dashboard pour le gérant.

## Voir le site tout de suite

Il faut [Node.js](https://nodejs.org) 22.22 ou plus récent. Dans ce dossier :

```
npm start
```

- La boutique : http://localhost:3000
- Le dashboard : http://localhost:3000/dashboard

La première fois, le dashboard demande un **code d'installation** : il est écrit dans le terminal. Tu choisis ensuite l'identifiant et le mot de passe. Il n'y a pas de mot de passe par défaut.

## Continuer le travail en React

```
npm install
npm run dev
```

Même adresse, avec rechargement automatique quand tu modifies `src/`. Si tu modifies `serveur/` ou `config/`, relance la commande. Quand c'est bon : `npm run build`, puis `npm start`.

Pour voir le site sur ton téléphone (même wifi) : copie `.env.exemple` en `.env`, active la ligne `HOTE=0.0.0.0`, relance, puis ouvre `http://ADRESSE-IP-DE-TON-ORDI:3000`.

## Mettre les images, le logo et les prix

Tout se fait dans le dashboard, sans toucher au code. La page **Aperçu** liste ce qu'il reste à faire avant le lancement.

| Quoi | Où |
|---|---|
| Logo, couleurs, WhatsApp, textes, fond de l'accueil | Dashboard > Réglages |
| Photos des habits, stock, tailles, couleurs | Dashboard > Articles, clique sur un article |
| Prix | Dashboard > Articles, directement dans la liste |
| Dessin de l'habit sur le mannequin (PNG transparent) | Dashboard > Articles > Essayage 3D |
| Zones et tarifs de livraison, livreurs | Dashboard > Livraisons |
| Promotions et codes | Dashboard > Promotions |
| Bandeau, publicité, pop-up, affiche pour WhatsApp et stories | Dashboard > Annonces |

Dans le code, deux fichiers seulement :

- `config/marque.js` : nom de la marque, couleurs, guide des tailles, formes 3D.
- `config/catalogue-exemple.js` : articles et prix d'exemple, utilisés au tout premier lancement.

**Tout ce qui porte « Exemple » est inventé** : articles, prix, stocks, clients, commandes, tarifs de livraison, mesures. Le bouton « Effacer les exemples » de l'Aperçu enlève les articles, clients, commandes, promotions et annonces d'exemple. Un article que tu as modifié n'est plus un exemple, il reste.

## Ce qui est prêt et ce qui ne l'est pas

Prêt : catalogue, panier, commande, suivi client, stock, promotions, annonces, clients, livraisons, exports pour Excel, sauvegarde.

Pas prêt pour vendre en ligne tant que ce n'est pas fait :

1. **Paiement en ligne : aucun.** Le client paie à la livraison. « Mobile Money » peut être activé dans Réglages, mais c'est une consigne écrite, réglée à la main. Pour encaisser sur le site, il faut un compte marchand au nom de la marque, puis brancher l'opérateur.
2. **Hébergement : rien n'est en ligne.** Le site tourne sur ton ordinateur seulement.
3. **HTTPS obligatoire** avant de recevoir de vrais clients : leurs noms, téléphones et adresses passent par le site.
4. **Retours, conditions de vente, données personnelles** : les textes sont vides, à écrire dans Réglages. Vérifie aussi ce que la loi ivoirienne sur les données personnelles demande à la marque.
5. **Alertes** : le dashboard sonne et affiche les nouvelles commandes quand il est ouvert. Il n'envoie ni SMS ni e-mail. Si le numéro WhatsApp est rempli, le client peut y envoyer sa commande en un clic.

### Sécurité du dashboard

Mot de passe haché (scrypt), session de 14 jours, essais limités, demandes venant d'un autre site refusées. Il y a **un seul compte**, sans double vérification. Choisis une longue phrase et ne la partage pas. Mot de passe oublié : arrête le site, puis `npm run mot-de-passe`.

## Site de présentation (GitHub Pages)

Pour montrer la boutique sans serveur : `npm start` dans un terminal, puis `npm run demo` dans un autre. Le dossier `docs/` contient alors la vitrine avec le catalogue du moment (articles, prix, photos, zones de livraison), servie à l'adresse https://mollylil16.github.io/spiritualClothes/ une fois poussée sur GitHub (Pages : branche `main`, dossier `/docs`).

- Pas de dashboard ni de codes promo. Les prix sont calculés comme sur le vrai site.
- Une commande reste dans le navigateur du client ; la page de suivi lui propose de l'envoyer sur WhatsApp (il faut le numéro dans Réglages, avant l'export).
- Après chaque changement dans le dashboard (prix, photos, stock), refaire `npm run demo` puis pousser `docs/`.

## Mettre en ligne

Il faut un serveur qui tourne en continu et garde ses fichiers (un VPS). Un hébergement de pages statiques ne suffit pas, à cause des commandes et des photos.

1. Copie le dossier sur le serveur, sans `node_modules`, et sans `donnees` si tu veux repartir de zéro.
2. Crée `.env` avec `ADRESSE_DU_SITE=https://ton-domaine` et `DERRIERE_PROXY=1`. Laisse `HOTE` vide : seul le proxy doit atteindre le site.
3. Lance `node serveur/index.js` avec systemd ou pm2, pour qu'il redémarre tout seul. **Un seul processus**, pas de mode cluster.
4. Mets Caddy devant, il s'occupe du certificat HTTPS :

```
ton-domaine {
  reverse_proxy 127.0.0.1:3000
}
```

5. Ouvre `/dashboard` tout de suite et crée le compte.
6. Sauvegarde le dossier `donnees` chaque jour, ailleurs que sur le serveur. Il contient les commandes, les clients et les photos, donc garde-le privé. Le site garde aussi une copie par jour dans `donnees/sauvegardes`, pendant 30 jours.

## Le mannequin 3D

- `src/vitrine/mannequin/Mannequin.jsx` : la souris, le doigt, les boutons sur le corps.
- `scene.js` : lumières, couleurs, rotation, respiration, habit qui descend au ralenti.
- `vetements.js` : les patrons (longueur, manches, col). Une ligne dans `PATRONS` donne un nouvel habit.
- `corps.js` : les carrures S à XXL, homme et femme.
- `public/3d/tete-eliman.glb` (branche `tete-eliman`) : la tête d'Eliman posée sur le mannequin homme, reconstruite en local d'une photo (TripoSR + photo projetée de face). Réglages : `TETE` dans `scene.js` (échelle, décalage), `COUPE_TETE` dans `atelier.js` (où la tête du mannequin s'arrête). Si le fichier ne se charge pas, la tête neutre reste. Scripts de fabrication : `outils/eliman/scripts/` (dossier privé, non versionné).
- `public/3d/mannequin.bin` : le corps. `outils/mannequin/generer.py` le refabrique, inutile sauf pour changer la pose.

L'essayage compare le tour du vêtement (guide des tailles) au tour du mannequin. C'est une idée de la coupe, pas une garantie, et le site le dit au client. **Il ne vaut que si le guide contient les vraies mesures.**

## Les dossiers

```
config/      nom, couleurs, catalogue d'exemple
src/vitrine/     la boutique          src/dashboard/   le dashboard
src/styles/      les styles           src/lib/         prix, panier, essayage
serveur/     API, promotions, sécurité, enregistrement
donnees/     créé au premier lancement : commandes, clients, photos
dist/        version compilée, servie par npm start
```

## Licences

Corps du mannequin : MakeHuman, CC0 (usage commercial permis). Polices Anybody et Instrument Sans : SIL Open Font License, textes dans `public/polices`. React, React Router, three.js et Vite : MIT.
