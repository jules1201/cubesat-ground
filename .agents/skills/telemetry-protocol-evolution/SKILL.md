---
name: telemetry-protocol-evolution
description: >-
  Evolves telemetry frame parsing (v1, v2, or new versions), alert rules, and
  operator journal display across src/telemetry.js, src/app.js, and
  src/index.html. Use when adding frame fields, validation rules, or versions.
---

# Évolution du protocole de télémétrie

Ce guide encadre toute modification des formats de trames (`v1`, `v2` ou futurs), des règles de validation et des seuils d'alerte.

## Formats et règles actuels (`src/telemetry.js`)

- **Format `v1`** : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL`
- **Format `v2`** : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD`
- **Seuils d'alerte** : `alert: true` si batterie `< 20`, température `> 45`, ou valeur numérique invalide.
- **Contrat de retour de `parseTelemetryFrame`** :
  - Invalide : `{ valid: false, error: "..." }`
  - Valide : `{ valid: true, version, satId, battery, temp, solarActive, mode, alert, raw }`

## Procédure d'évolution en ATDD

1. **Test d'acceptation (Red)** : ajouter dans `tests/e2e/station.spec.js` le scénario utilisateur illustrant la nouvelle trame, la nouvelle alerte ou le rejet attendu dans `#feedback` / `#telemetry-rows`. Lancer `npm run test:e2e`.
2. **Tests unitaires (Red → Green)** :
   - Ajouter dans `tests/unit/telemetry.test.js` les cas nominaux, de rejet et de valeurs limites pour la nouvelle règle.
   - Mettre à jour `parseTelemetryFrame` dans `src/telemetry.js` en préservant :
     - la rétrocompatibilité des trames `v1` et `v2` existantes,
     - l'absence totale d'accès au DOM dans `src/telemetry.js`.
   - Vérifier `npm run test:unit`.
3. **Raccordement UI (Green)** :
   - Si de nouveaux champs doivent être affichés, mettre à jour les colonnes `<thead>` de `src/index.html` et le rendu dans `src/app.js`.
   - Éviter d'injecter du contenu saisi par l'utilisateur sans échappement.
4. **Non-régression complète** : exécuter `npm test` pour valider les tests unitaires et Playwright ensemble.
