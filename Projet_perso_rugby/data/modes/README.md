# Guide des donnees

Les configurations suivent trois niveaux :

1. un dossier par categorie dans `data/modes/`
2. un fichier JSON par combinaison dans le dossier de la categorie
3. les variantes directement dans le fichier de la combinaison

Exemple :

```text
data/modes/
  combinaisons-offensives-arrieres/
    strike.json
```

Chaque combinaison porte sa categorie, ses joueurs, son terrain et ses variantes :

```json
{
  "id": "strike",
  "name": "Strike",
  "mode": {
    "id": "combinaisons-offensives-arrieres",
    "name": "Combinaisons offensives - Arrieres"
  },
  "players": {},
  "field": {},
  "variants": []
}
```

Dans chaque variante, les trajectoires sont organisees par joueur pour faciliter
l'edition manuelle :

```json
{
  "id": "ailier",
  "name": "Ailier",
  "durationMs": 8000,
  "players": {
    "11": [
      { "timeMs": 0, "x": 20, "y": 34 },
      { "timeMs": 2000, "x": 23, "y": 26 },
      { "timeMs": 4000, "x": 24, "y": 22 }
    ],
    "12": [
      { "timeMs": 0, "x": 32.5, "y": 34 },
      { "timeMs": 4000, "x": 30, "y": 26 }
    ]
  },
  "ball": [
    { "timeMs": 0, "x": 15, "y": 15 },
    { "timeMs": 2000, "carrier": "9" },
    { "timeMs": 4000, "carrier": "11" }
  ]
}
```

Un joueur non mobile peut avoir un seul point. Le ballon peut etre pose a une
coordonnee libre avec `x` / `y`, ou attache a un joueur avec `carrier`.

Pour les combinaisons offensives des arrieres, le sens du jeu est de bas en haut.
Les passes a la main doivent donc aller vers l'arriere : sur ce terrain, cela veut
dire que le ballon ne doit pas etre passe vers le haut de l'ecran.
