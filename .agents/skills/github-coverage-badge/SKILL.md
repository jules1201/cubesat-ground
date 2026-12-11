---
name: github-coverage-badge
description: >-
  Configures test coverage measurement in GitHub Actions, generates a self-hosted
  SVG badge without third-party services, publishes it to the gh-pages branch,
  and embeds it in README.md using ?raw=true. Use when adding or updating a
  self-hosted test coverage badge on GitHub.
---

# Badge de couverture autonome sur GitHub (sans service tiers)

Cette skill met en place la mesure de couverture en CI, la génération locale d'un badge SVG et sa publication sur une branche dédiée `gh-pages` (sans Codecov, Coveralls, Shields.io ni Gist, et sans polluer l'historique de `main`).

## Principes directeurs

1. **Aucun service tiers** : la couverture est calculée et transformée en SVG directement dans le runner CI.
2. **Historique `main` propre** : ne jamais commiter le badge sur `main` ; publier les fichiers générés sur la branche `gh-pages` uniquement lors des runs sur `main`.
3. **Compatibilité dépôts publics et privés** : référencer le badge dans `README.md` via l'URL brute GitHub avec `?raw=true` pour éviter l'expiration des jetons temporaires.
4. **Permissions minimales** : conserver `contents: read` au niveau du workflow et n'élever `contents: write` que sur le job dédié à la publication sur `gh-pages`.

## Procédure étape par étape

### 1. Mesurer la couverture au format LCOV

Configurer le lanceur de tests pour produire un fichier `coverage/lcov.info` limité au code applicatif :

- **Node.js 22+ (`node --test`)** — créer `coverage/` avant d'écrire `lcov.info` (sinon `ENOENT`) et filtrer les sources :
  ```json
  "test:coverage": "node -e \"import('node:fs').then((fs) => fs.mkdirSync('coverage', { recursive: true }))\" && node --test --experimental-test-coverage --test-coverage-include=\"src/**/*.js\" --test-reporter=spec --test-reporter-destination=stdout --test-reporter=lcov --test-reporter-destination=coverage/lcov.info tests/unit/*.test.js"
  ```
- **Autres écosystèmes** : produire un rapport `lcov.info` équivalent (ex. `pytest --cov=src --cov-report=lcov:coverage/lcov.info`, Vitest/Jest `--coverage --coverageReporters=lcov`).

### 2. Générer le badge SVG localement

Copier le script autonome sans dépendance [generate-coverage-badge.mjs](./scripts/generate-coverage-badge.mjs) vers `.github/scripts/generate-coverage-badge.mjs` dans le dépôt cible :

```bash
node .github/scripts/generate-coverage-badge.mjs coverage/lcov.info coverage-report/badges/coverage.svg coverage-report/index.html
```

- Arguments : `<lcovPath> <outputSvgPath> [outputHtmlPath] [badgeLabel]` (libellé par défaut : `couverture`).
- Écrit également un résumé Markdown dans `$GITHUB_STEP_SUMMARY` si la variable est définie.
- Si l'application déployée n'utilise pas npm ou si `package-lock.json` est verrouillé, privilégier ce script Node natif plutôt qu'ajouter des dépendances dans `package.json`.

### 3. Configurer le workflow GitHub Actions

Dans `.github/workflows/*.yml` :

1. Conserver `contents: read` au niveau racine du workflow et `persist-credentials: false` sur `actions/checkout` (indispensable pour éviter les conflits d'authentification avec `github-pages-deploy-action`).
2. Dans le job de test (`test-and-verify` ou équivalent) :
   - Exécuter la commande de couverture (`npm run test:coverage`) ;
   - Générer le badge (`node .github/scripts/generate-coverage-badge.mjs ...`) ;
   - Publier le dossier `coverage-report/` en artefact (`actions/upload-artifact@v7`).
3. Ajouter un job dédié `publish-coverage-badge` :
   ```yaml
   publish-coverage-badge:
     needs: test-and-verify
     if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
     runs-on: ubuntu-latest
     timeout-minutes: 5
     permissions:
       contents: write
     concurrency:
       group: "gh-pages-badge"
       cancel-in-progress: false
     steps:
       - uses: actions/checkout@v7
         with:
           persist-credentials: false

       - uses: actions/download-artifact@v7
         with:
           name: coverage-report
           path: coverage-report

       - uses: JamesIves/github-pages-deploy-action@v4
         with:
           branch: gh-pages
           folder: coverage-report
   ```
4. **Coexistence avec GitHub Pages (`actions/deploy-pages`)** : si le dépôt déploie déjà une application statique via `actions/deploy-pages` (source « GitHub Actions »), la publication du badge sur la branche `gh-pages` n'interfère pas avec le site déployé.

### 4. Ignorer les sorties locales et intégrer le badge dans `README.md`

1. Ajouter `coverage`, `coverage-report/` et `*.lcov` dans `.gitignore`.
2. Insérer le badge en tête de `README.md` en remplaçant `<OWNER>`, `<REPO>` et `<WORKFLOW>` :
   ```markdown
   [![Couverture des tests](https://github.com/<OWNER>/<REPO>/raw/gh-pages/badges/coverage.svg?raw=true)](https://github.com/<OWNER>/<REPO>/actions/workflows/<WORKFLOW>.yml)
   ```

## Validation

- Vérifier que `package.json` et le YAML du workflow sont syntaxiquement valides.
- Vérifier qu'aucune dépendance tierce n'a été ajoutée au code applicatif (`src/`) ni à `package-lock.json` si non souhaité.
- Exécuter localement la commande de couverture puis le script de génération si Node.js est disponible, et confirmer la création de `coverage-report/badges/coverage.svg`.
- Après le premier `push` sur `main`, contrôler que la branche `gh-pages` contient `badges/coverage.svg` et que le badge s'affiche dans `README.md`.
