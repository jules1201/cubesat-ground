---
name: node-unit-testing
description: >-
  Writes and runs native Node.js unit tests using node:test and
  node:assert/strict in tests/unit/. Use when developing or refactoring pure
  domain logic in src/telemetry.js, adding boundary tests, or checking coverage.
---

# Tests unitaires natifs Node.js (`node --test`)

Ce projet utilise exclusivement le test runner intégré à Node.js (`node --test`) et `node:assert/strict` (ES Modules, Node.js `>=22`).

## Structure d'un test unitaire

Importer uniquement les fonctions pures depuis `../../src/telemetry.js` sans aucune dépendance au DOM :

```js
import test from "node:test";
import assert from "node:assert/strict";
import { parseTelemetryFrame, evaluatePassWindow } from "../../src/telemetry.js";

test("décrit le comportement attendu en français", () => {
  const res = parseTelemetryFrame("SAT1|BAT:85|TEMP:21|MODE:NOMINAL");
  assert.equal(res.valid, true);
});
```

## Liste de contrôle des cas limites (Domaine CubeSat)

Lors de l'ajout ou de la modification de règles dans `src/telemetry.js`, couvrir systématiquement :
- **Formats supportés** : trames `v1` (`SAT1|BAT:..|TEMP:..|MODE:..`) et `v2` (`V2|SAT1|BAT:..|TEMP:..|SOLAR:1|MODE:..`).
- **Bornes d'alerte batterie** : `BAT:19` (`alert: true`) vs `BAT:20` (`alert: false`).
- **Bornes d'alerte température** : `TEMP:45` (`alert: false`) vs `TEMP:46` (`alert: true`).
- **Bornes de fenêtre de passage** : `evaluatePassWindow(14, 15)` (`visible: false`) vs `evaluatePassWindow(15, 15)` (`visible: true`), et valeur non numérique (`throws`).
- **Entrées invalides ou tronquées** : chaîne vide / espaces, absence de `|`, champ sans `:`, champ obligatoire manquant (`BAT` ou `TEMP`), valeurs non numériques (`NaN`).

## Commandes

- Exécuter toute la suite unitaire :
  ```bash
  npm run test:unit
  ```
- Filtrer un test précis par motif de nom :
  ```bash
  node --test --test-name-pattern="tronquée" tests/unit/telemetry.test.js
  ```
- Vérifier la couverture unitaire native (Node 22+) :
  ```bash
  node --test --experimental-test-coverage tests/unit/*.test.js
  ```

## Validation

Vérifier que `npm run test:unit` affiche tous les tests attendus au vert avant de passer à l'intégration UI dans la boucle ATDD.
