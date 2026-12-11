# Règles des tests (`tests/`) — Approche ATDD

La suite de tests reflète la double boucle **ATDD** du projet :
1. **`tests/e2e/*.spec.js` (Boucle externe — Acceptation)** : spécifications exécutables Playwright pilotées par les parcours opérateur.
2. **`tests/unit/*.test.js` (Boucle interne — Unitaire)** : tests rapides Node.js couvrant la logique métier pure et les cas limites.

## Tests d'acceptation Playwright (`tests/e2e/`)

- **Outil** : `@playwright/test` (`test`, `expect`).
- **Configuration (`playwright.config.js`)** : `baseURL` sur `http://127.0.0.1:4173`, `webServer` démarrant automatiquement `npx http-server src -p 4173 -c-1` (`reuseExistingServer: !process.env.CI`).
- **Bonnes pratiques ATDD** :
  - Écrire le test d'acceptation **avant** l'implémentation de la fonctionnalité.
  - Utiliser `await page.goto("/")` (jamais d'URL codée en dur).
  - Privilégier les assertions *web-first* (`await expect(locator).toBeVisible()`, `toContainText()`, `toHaveCount()`) et proscrire `page.waitForTimeout(...)`.
  - Structurer mentalement chaque scénario en *Étant donné / Quand / Alors* et vérifier les résultats visibles (statut de passage, `#feedback`, lignes de `#telemetry-rows`).

## Tests unitaires Node.js (`tests/unit/`)

- **Outil** : exclusivement `node:test` et `node:assert/strict` (aucun framework tiers comme Jest ou Vitest).
- **Périmètre** : importer uniquement des modules purs (`../../src/telemetry.js`) sans dépendance navigateur.
- **Couverture des cas limites** : inclure systématiquement les bornes numériques (`BAT` à `19`/`20`, `TEMP` à `45`/`46`, élévation à `14`/`15`), les trames vides, tronquées ou mal formées.

## Conventions de nommage

- Nommer chaque test en français de façon descriptive et orientée comportement (ex. `test("rejette une trame v1 tronquée sans champ TEMP", ...)`).
