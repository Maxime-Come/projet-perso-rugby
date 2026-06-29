# Guide des données

Les configurations suivent trois niveaux :

1. un dossier par mode dans `data/modes/`
2. un fichier JSON par combinaison dans le dossier du mode
3. les variantes directement dans le fichier de la combinaison

Exemple :

```text
data/modes/
  combinaisons-offensives-arrieres/
    strike.json
```

Chaque combinaison porte son mode, ses joueurs, son terrain et ses variantes :

```json
{
  "id": "strike",
  "name": "Strike",
  "mode": {
    "id": "combinaisons-offensives-arrieres",
    "name": "Combinaisons offensives - Arrières"
  },
  "players": {},
  "field": {},
  "variants": []
}
```

Pour les combinaisons offensives des arrières, le sens du jeu est de bas en haut.
Les passes à la main doivent donc aller vers l'arrière : sur ce terrain, cela veut dire
que le ballon ne doit pas être passé vers le haut de l'écran.
