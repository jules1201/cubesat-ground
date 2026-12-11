# Instructions du projet — Station Sol CubeSat 3U (MVP)

Application web statique (Vanilla JS en ES Modules, HTML5, CSS3) simulant la réception, le décodage et l'archivage de télémétrie d'un CubeSat 3U. Ce dépôt suit une approche **ATDD (Acceptance Test-Driven Development)**.

## Stack et outils du projet

- **Runtime & Modules** : Node.js `>=22` (CI sur Node `24`), `"type": "module"` dans [package.json](package.json).
- **Application (`src/`)** : Vanilla JS / HTML / CSS **sans bundler ni étape de build**. Le dossier `src/` est servi directement par `http-server` et déployé tel quel sur GitHub Pages.
- **Serveur local** : `http-server src -p 4173 -c-1` (`npm start` → `http://127.0.0.1:4173`).
- **Tests unitaires** : test runner natif Node.js (`node --test`) + `node:assert/strict` dans `tests/unit/*.test.js`.
- **Tests d'acceptation / E2E** : Playwright (`@playwright/test`) dans `tests/e2e/*.spec.js`, configuré par [playwright.config.js](playwright.config.js) (Chromium headless).
- **CI/CD** : GitHub Actions ([.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml)) avec deux jobs : `test-and-verify` (`npm run test:unit` puis `npm run test:e2e`) et `deploy-pages` (publication de `src/` sur GitHub Pages sur `push` vers `main`).

## Flux de travail ATDD obligatoire

Pour toute nouvelle fonctionnalité, évolution de protocole ou correction de bug :

1. **Spécifier les critères d'acceptation** : formuler le comportement attendu côté opérateur en *Étant donné / Quand / Alors* (*Given / When / Then*).
2. **Boucle externe — Red (Acceptation Playwright)** : écrire ou mettre à jour le scénario d'acceptation dans `tests/e2e/`, lancer `npm run test:e2e` et vérifier que le test échoue pour la raison attendue.
3. **Boucle interne — TDD (Unitaire `node --test`)** : pour toute logique métier ou de parsing (`src/telemetry.js`), écrire le test unitaire dans `tests/unit/` (`npm run test:unit` → Red), implémenter le minimum dans `src/` (`npm run test:unit` → Green), puis refactoriser.
4. **Boucle externe — Green (Intégration UI)** : raccorder l'interface dans `src/app.js`, `src/index.html` et `src/styles.css`, puis exécuter `npm run test:e2e` jusqu'au passage au vert.
5. **Validation complète** : exécuter `npm test` (`test:unit` + `test:e2e`) avant de conclure.

## Commandes de vérification

| Commande | Rôle |
| :--- | :--- |
| `npm start` | Démarre l'application sur `http://127.0.0.1:4173` |
| `npm run test:unit` | Exécute les tests unitaires (`node --test tests/unit/*.test.js`) |
| `npm run test:e2e` | Exécute les tests d'acceptation Playwright (`playwright test`) |
| `npm test` | Exécute `test:unit` puis `test:e2e` |

## Conventions générales

- **Langue** : rédiger les libellés de l'interface, les messages de retour, les descriptions de tests et les commentaires en **français**, en cohérence avec l'existant.
- **Autonomie de `src/`** : ne jamais introduire d'import de package `node_modules` ni d'API Node.js dans `src/`, sous peine de casser le déploiement statique GitHub Pages.
- **Intégrité des tests** : ne pas supprimer, contourner ou assouplir un test qui échoue pour faire passer la suite ; corriger l'implémentation ou clarifier le critère d'acceptation avec l'utilisateur.
