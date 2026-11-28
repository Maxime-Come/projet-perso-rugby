# Deploiement Cloudflare

## Prerequis

- Un compte Cloudflare.
- Le repo GitHub connecte ou le CLI Wrangler configure.
- Un namespace KV pour stocker la configuration d'acces.

## Installation locale

```powershell
npm install
```

Wrangler est lance via `npx`, donc il peut etre telecharge a la premiere utilisation.

## Build

```powershell
npm run build
```

## Configuration Cloudflare

1. Creer un namespace KV, par exemple `combi-rugby-auth`.
2. Copier son identifiant dans `wrangler.jsonc`, a la place de :

```text
REPLACE_WITH_AUTH_CONFIG_KV_NAMESPACE_ID
```

3. Creer un secret de session :

```powershell
npx wrangler secret put SESSION_SECRET
```

Mettre une valeur longue et aleatoire.

4. Generer le hash du mot de passe partage :

```powershell
node scripts/hash-password.mjs "mot-de-passe-a-definir"
```

5. Dans Cloudflare KV, creer la cle :

```text
PASSWORD_HASH
```

avec comme valeur la sortie complete du script.

Le hash utilise HMAC-SHA256 avec un sel aleatoire. Ce choix est volontairement
leger pour rester compatible avec la limite CPU du plan gratuit Cloudflare Workers.

Pour changer le mot de passe plus tard, regenerer un hash avec le script et remplacer
la valeur `PASSWORD_HASH` dans KV. Aucun redeploiement n'est necessaire.

## Test local Worker

Pour tester en local, copier `.dev.vars.example` vers `.dev.vars` et remplacer la
valeur de `SESSION_SECRET`.

```powershell
npm run worker:dev
```

## Deploiement

```powershell
npm run deploy
```

URL cible :

```text
https://combi-rugby-rochc.mcome.workers.dev
```

Le `mcome` correspond au sous-domaine workers.dev du compte Cloudflare. Il se configure
cote Cloudflare, pas dans le code.

## Comportement attendu

- Sans session valide : redirection vers `/login`.
- Bon mot de passe : creation d'un cookie de session.
- Session valide : acces a l'app.
- Inactivite de 15 minutes : expiration de session.
- Mauvais mot de passe : message simple, pas de blocage.
- `/robots.txt` bloque l'indexation.
- Les reponses ajoutent `X-Robots-Tag: noindex, nofollow`.
