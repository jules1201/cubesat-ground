---
name: atdd-feature-cycle
description: >-
  Guides end-to-end feature development and bug fixes using double-loop
  Acceptance Test-Driven Development (ATDD) with Playwright acceptance tests
  and Node.js native unit tests. Use when the user asks to implement a feature,
  user story, acceptance criterion, or bug fix in ATDD.
---

# Cycle ATDD (Double boucle Acceptation + TDD)

Ce workflow applique l'**Acceptance Test-Driven Development (ATDD)** sur la stack du projet (`@playwright/test` + `node --test` + Vanilla JS ES Modules).

## Prérequis de lecture

Avant de modifier les tests ou l'interface, utiliser le gabarit de spécification :
[Gabarit Given / When / Then](./references/atdd-template.md).

## Étapes du cycle

### 1. Formaliser les critères d'acceptation (Discover / Specify)
- Décomposer la demande en un ou plusieurs scénarios *Étant donné / Quand / Alors* (*Given / When / Then*).
- Identifier ce qui relève :
  - de l'interface observable (Playwright dans `tests/e2e/`),
  - de la logique métier pure (tests unitaires dans `tests/unit/` et `src/telemetry.js`).

### 2. Boucle externe — Red (Test d'acceptation Playwright)
- Ajouter ou adapter le scénario d'acceptation dans `tests/e2e/station.spec.js` (ou un nouveau fichier `tests/e2e/*.spec.js`).
- Exécuter uniquement les tests E2E :
  ```bash
  npm run test:e2e
  ```
- **Validation** : vérifier que le nouveau test échoue pour la raison attendue (fonctionnalité absente ou comportement erroné), et non à cause d'une erreur de syntaxe ou de sélecteur cassé.

### 3. Boucle interne — TDD (Logique métier dans `src/telemetry.js`)
Si le critère implique du décodage, de la validation ou du calcul :
1. **Red** : écrire le test unitaire dans `tests/unit/telemetry.test.js` avec `node:test` et `node:assert/strict`, puis exécuter :
   ```bash
   npm run test:unit
   ```
2. **Green** : implémenter le strict minimum dans `src/telemetry.js` (sans dépendance DOM) et relancer `npm run test:unit` jusqu'au vert.
3. **Refactor** : simplifier la logique tout en conservant `npm run test:unit` vert.

### 4. Boucle externe — Green (Raccordement UI dans `src/`)
- Mettre à jour `src/index.html`, `src/styles.css` et `src/app.js` (`initApp`).
- Exécuter les tests d'acceptation :
  ```bash
  npm run test:e2e
  ```
- **Validation** : tous les scénarios Playwright passent sans contourner ni affaiblir les assertions initiales.

### 5. Refactor & Vérification globale
- Nettoyer le code (lisibilité, séparation DOM / domaine, libellés en français, chemins relatifs).
- Lancer la suite complète :
  ```bash
  npm test
  ```
- **Critère de fin** : `npm run test:unit` et `npm run test:e2e` réussissent tous les deux avec code de sortie `0`.
