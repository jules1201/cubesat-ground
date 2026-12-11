# Gabarit de critère d'acceptation ATDD

## Format de spécification (à définir avant le code)

```markdown
### Scénario : <Nom court du comportement attendu>
- **Étant donné** <état initial de la station sol / élévation / journal>
- **Quand** <action de l'opérateur : saisie de trame, changement d'élévation, soumission>
- **Alors** <résultat observable dans #pass-status, #feedback ou #telemetry-rows>
```

## Correspondance vers les deux niveaux de tests

| Niveau | Fichier cible | Outil | Ce qu'il vérifie |
| :--- | :--- | :--- | :--- |
| Acceptation (Externe) | `tests/e2e/station.spec.js` | `@playwright/test` | Parcours utilisateur complet dans le navigateur (`#feedback`, `#pass-status`, `#telemetry-rows`) |
| Unitaire (Interne) | `tests/unit/telemetry.test.js` | `node --test` + `node:assert/strict` | Règles pures, format de trame, valeurs limites, erreurs de parsing |

## Exemple de traduction en test Playwright

```js
test("signale une alerte visible quand la batterie passe sous 20 %", async ({ page }) => {
  // Étant donné l'interface de la station sol chargée
  await page.goto("/");

  // Quand l'opérateur soumet une trame avec batterie critique
  await page.fill("#telemetry-input", "SAT1|BAT:15|TEMP:22|MODE:SAFE");
  await page.click('button[type="submit"]');

  // Alors le retour opérateur et le journal affichent l'alerte
  await expect(page.locator("#feedback")).toContainText("Alerte détectée sur SAT1");
  await expect(page.locator("#telemetry-rows")).toContainText("ALERTE");
});
```
