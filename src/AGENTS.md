# Règles du code applicatif (`src/`)

Ce dossier est déployé directement en tant que site statique sur GitHub Pages (voir `.github/workflows/ci-cd.yml`) et servi localement par `http-server`.

## Contraintes techniques

- **ES Modules navigateur uniquement** : utiliser des imports relatifs avec l'extension `.js` explicite (ex. `import { parseTelemetryFrame } from "./telemetry.js";`). Aucun bundler n'est utilisé.
- **Zéro dépendance Node ou npm** : ne pas importer de modules `node:*` ni de paquets de `node_modules/` dans `src/`.
- **Chemins relatifs dans `index.html`** : conserver des références relatives (`./styles.css`, `./app.js`) afin que l'application fonctionne aussi bien à la racine (`http://127.0.0.1:4173/`) que sous un sous-chemin GitHub Pages.

## Architecture et séparation des responsabilités

- **`src/telemetry.js` (Domaine pur)** :
  - Contient les fonctions pures de décodage et de calcul (`parseTelemetryFrame`, `evaluatePassWindow`).
  - Ne doit jamais accéder au DOM (`document`, `window`), afin d'être testable directement avec `node --test`.
  - Maintenir la rétrocompatibilité des formats `v1` (`SAT1|BAT:85|TEMP:21|MODE:NOMINAL`) et `v2` (`V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD`).
- **`src/app.js` (Contrôleur DOM)** :
  - Centralise la liaison DOM dans `initApp(doc = document)` avec la garde `if (typeof document !== "undefined")`.
  - Éviter d'injecter du HTML non échappé provenant de saisies utilisateur (privilégier `textContent` ou la création explicite d'éléments DOM lors de nouvelles évolutions).

## Contrat DOM pour les tests d'acceptation

Les tests Playwright (`tests/e2e/station.spec.js`) s'appuient notamment sur :
- `#elevation-input` et `#pass-status` (`role="status"`)
- `#telemetry-form`, `#telemetry-input`, `#feedback` (`role="status"`), `#telemetry-rows`

Ne pas renommer ces identifiants ni modifier les libellés clés sans mettre à jour les tests d'acceptation en amont selon le cycle ATDD.
