---
name: playwright-acceptance-testing
description: >-
  Writes, runs, and debugs Playwright acceptance and end-to-end tests in
  tests/e2e/ against the project's http-server setup. Use when creating ATDD
  acceptance scenarios, debugging E2E failures, or verifying UI interactions.
---

# Tests d'acceptation avec Playwright

Ce guide couvre l'écriture et l'exécution des tests d'acceptation dans `tests/e2e/` avec `@playwright/test`.

## Configuration existante (`playwright.config.js`)

- Répertoire des tests : `./tests/e2e`
- `baseURL` : `http://127.0.0.1:4173`
- Navigateur : Chromium headless (`headless: true`)
- Serveur web géré automatiquement par Playwright : `npx http-server src -p 4173 -c-1` (`reuseExistingServer: !process.env.CI`)

## Contrat DOM de `src/index.html`

- `#elevation-input` : champ numérique d'élévation antenne (`°`)
- `#pass-status` (`role="status"`) : état de la fenêtre de passage (`Passage actif` / `Hors fenêtre`)
- `#telemetry-form` et `#telemetry-input` : saisie et soumission d'une trame brute
- `#feedback` (`role="status"`) : message de confirmation, d'alerte ou d'erreur
- `#telemetry-rows` (`<tbody>`) : lignes archivées du journal télémétrie

## Règles d'écriture ATDD

1. Démarrer chaque test par `await page.goto("/");` (ne pas coder `http://127.0.0.1:4173` en dur).
2. Utiliser des assertions *web-first* (`await expect(...).toBeVisible()`, `toContainText()`, `toHaveCount()`) plutôt que des attentes fixes (`waitForTimeout`).
3. Vérifier à la fois le retour utilisateur (`#feedback` ou `#pass-status`) et l'état du tableau (`#telemetry-rows`), y compris dans les cas d'erreur (aucune ligne archivée).
4. Nommer les tests en français en décrivant le comportement métier observable.

## Commandes d'exécution et diagnostic

- Lancer tous les tests d'acceptation :
  ```bash
  npm run test:e2e
  ```
- Lancer un scénario ciblé par son titre :
  ```bash
  npx playwright test tests/e2e/station.spec.js -g "nom du scénario"
  ```
- Ouvrir le rapport HTML après un échec (`playwright-report/`) :
  ```bash
  npx playwright show-report
  ```
- Installer le navigateur headless si absent (commande alignée sur la CI) :
  ```bash
  npx playwright install --with-deps --only-shell chromium
  ```

## Validation

Après modification d'un scénario ou de l'UI, vérifier que `npm run test:e2e` puis `npm test` terminent avec le code `0`.
