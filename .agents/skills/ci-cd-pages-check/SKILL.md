---
name: ci-cd-pages-check
description: >-
  Validates changes against the GitHub Actions CI/CD workflow and static GitHub
  Pages deployment constraints. Use when editing .github/workflows/ci-cd.yml,
  package.json scripts, or verifying deployment readiness before pushing.
---

# Vérification CI/CD et déploiement GitHub Pages

Ce projet utilise [.github/workflows/ci-cd.yml](../../../.github/workflows/ci-cd.yml) pour vérifier chaque `push`/`pull_request` vers `main` et déployer `src/` sur GitHub Pages.

## Architecture du pipeline

1. **Job `test-and-verify`** (`ubuntu-latest`, Node `24`) :
   - `npm ci`
   - `npm run test:unit`
   - `npx playwright install --with-deps --only-shell chromium`
   - `npm run test:e2e`
   - Upload de `playwright-report/` en artefact (`retention-days: 7`) uniquement si `failure()`.
2. **Job `deploy-pages`** (`needs: test-and-verify`, uniquement après succès sur `main`) :
   - Empaquette uniquement le dossier `src` (`actions/upload-pages-artifact@v5` avec `path: "src"`).
   - Déploie vers l'environnement `github-pages`.

## Contraintes à vérifier avant commit / PR

1. **Déploiement statique autonome (`src/`)** :
   - Aucun fichier hors de `src/` n'est publié sur GitHub Pages.
   - Tous les liens dans `src/index.html` et imports dans `src/*.js` doivent rester relatifs (`./styles.css`, `./app.js`, `./telemetry.js`).
   - Aucune dépendance à `node_modules` ou à un outil de build dans `src/`.
2. **Permissions minimales dans le workflow** :
   - Conserver `contents: read` au niveau du workflow.
   - N'élever `pages: write` et `id-token: write` que sur le job `deploy-pages`.
3. **Validation locale obligatoire** :
   ```bash
   npm test
   ```
   Si `package-lock.json` ou `package.json` a changé, vérifier que `npm ci` reste cohérent.
4. **Propreté du dépôt** : ne pas commiter `playwright-report/` ni `test-results/`.
