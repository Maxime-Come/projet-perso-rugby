# Specs de deploiement

## Objectif

Transformer l'app Vite actuelle en une URL partageable, consultable depuis n'importe
quel navigateur, avec une experience confortable sur mobile et lisible sur ordinateur.

L'app doit pouvoir etre consultee par d'autres personnes sur leurs propres appareils,
avec des sessions independantes.

## Contraintes

- URL gratuite au depart.
- Architecture legere et simple.
- Maximum cible : environ 40 connexions simultanees.
- Acces protege par un mot de passe unique partage.
- Mot de passe modifiable facilement par un seul administrateur, sans redeployer.
- App non referencee par les moteurs de recherche.

## Decision cible

Stack recommandee :

```text
GitHub
  -> Cloudflare Workers Static Assets
  -> Cloudflare KV
  -> URL gratuite workers.dev
  -> mot de passe partage
```

## Pourquoi cette architecture

L'app est une app statique Vite : apres build, elle produit des fichiers HTML, CSS et
JavaScript. Elle n'a pas besoin d'un serveur Node permanent, d'une base de donnees, ni
de websockets.

Cloudflare Workers Static Assets permet de servir les fichiers statiques tout en
ajoutant une petite logique de controle d'acces avant de les exposer.

Cloudflare KV permet de stocker le hash du mot de passe cote Cloudflare. Le mot de
passe pourra donc etre modifie depuis le dashboard Cloudflare sans redeployer le code.

## Parcours utilisateur

```text
Utilisateur ouvre l'URL
  -> Cloudflare Worker
  -> si pas authentifie : page mot de passe
  -> si mot de passe correct : cookie de session
  -> app Vite servie normalement
```

## Protection d'acces

Mode retenu :

- un seul mot de passe partage
- pas de comptes individuels
- pas d'email obligatoire
- session conservee par cookie

Le mot de passe ne doit pas etre stocke en clair dans le code.

Stockage cible :

```text
Cloudflare KV
  PASSWORD_HASH = hash HMAC-SHA256 sale du mot de passe
```

Le Worker compare le mot de passe soumis au hash stocke dans KV.

Pour rester compatible avec le plan gratuit Cloudflare Workers, le hash de mot de
passe utilise HMAC-SHA256 avec un sel aleatoire plutot qu'un KDF couteux type PBKDF2.

## Administration

Version initiale :

- l'administrateur modifie le mot de passe via Cloudflare Dashboard
- pas de redeploiement necessaire

Evolution possible plus tard :

- creer une page `/admin`
- proteger cette page avec un secret administrateur distinct
- permettre de changer le mot de passe depuis l'app

Cette evolution n'est pas prioritaire pour la premiere mise en production.

## Non-indexation

L'app doit etre non referencee autant que possible :

- ajouter un `robots.txt` qui bloque les moteurs
- ajouter des headers `X-Robots-Tag: noindex, nofollow`

Important : la non-indexation n'est pas une vraie securite. La vraie protection vient
du mot de passe.

## Capacite

La cible de 40 connexions simultanees est tres faible pour une app statique servie par
Cloudflare.

Chaque utilisateur charge les assets, puis l'app tourne principalement dans son
navigateur. Il n'y a pas de connexion persistante au serveur.

## URL

URL gratuite cible :

```text
https://combi-rugby-rochc.mcome.workers.dev
```

Un domaine personnalise pourra etre ajoute plus tard si besoin.

## Plan d'implementation

1. Ajouter la configuration Cloudflare Worker. Fait : `wrangler.jsonc`.
2. Adapter le build pour produire les assets Vite dans `dist/`. Deja couvert par Vite.
3. Ajouter un Worker qui :
   - sert la page de login si l'utilisateur n'est pas authentifie
   - verifie le mot de passe soumis
   - cree un cookie de session
   - sert les assets statiques si la session est valide
   Fait : `worker/index.js`.
4. Ajouter les headers de non-indexation. Fait dans le Worker.
5. Ajouter un `robots.txt`. Fait : `public/robots.txt`.
6. Configurer Cloudflare KV pour stocker `PASSWORD_HASH`. A faire cote Cloudflare.
7. Documenter les commandes de deploiement. Fait : `DEPLOYMENT.md`.
8. Tester localement. A faire apres configuration Wrangler/KV.
9. Deployer sur l'URL gratuite Cloudflare. A faire apres configuration Cloudflare.

## Points a confirmer avant implementation

- Mot de passe initial a definir hors code, au moment de la configuration Cloudflare.

## Decisions confirmees

- Nom public souhaite pour le projet Cloudflare : `combi-rugby-rochc.mcome`.
- Duree de session : 15 minutes sans activite.
- Politique en cas de mauvais mot de passe : message simple, sans blocage temporaire.
- Mot de passe initial : a definir plus tard, hors code.
