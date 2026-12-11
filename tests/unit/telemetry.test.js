import test from "node:test";
import assert from "node:assert/strict";
import { parseTelemetryFrame, evaluatePassWindow } from "../../src/telemetry.js";

test("parse une trame v1 nominale", () => {
  const res = parseTelemetryFrame("SAT1|BAT:85|TEMP:21|MODE:NOMINAL");
  assert.equal(res.valid, true);
  assert.equal(res.version, "v1");
  assert.equal(res.satId, "SAT1");
  assert.equal(res.battery, 85);
  assert.equal(res.temp, 21);
  assert.equal(res.alert, false);
});

test("parse une trame v2 avec champ SOLAR", () => {
  const res = parseTelemetryFrame("V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD");
  assert.equal(res.valid, true);
  assert.equal(res.version, "v2");
  assert.equal(res.solarActive, true);
  assert.equal(res.alert, false);
});

test("déclenche une alerte si batterie faible", () => {
  const res = parseTelemetryFrame("SAT1|BAT:15|TEMP:22|MODE:SAFE");
  assert.equal(res.valid, true);
  assert.equal(res.alert, true);
});

test("rejette une trame vide", () => {
  const res = parseTelemetryFrame("   ");
  assert.equal(res.valid, false);
});

test("rejette une trame sans |", () => {
  const res = parseTelemetryFrame("FOO");
  assert.equal(res.valid, false);
});

test("évalue correctement la fenêtre de passage", () => {
  assert.equal(evaluatePassWindow(20, 15).visible, true);
  assert.equal(evaluatePassWindow(10, 15).visible, false);
});

test("rejette une trame v1 tronquée sans champ TEMP", () => {
  const res = parseTelemetryFrame("SAT1|BAT:80|MODE:NOMINAL");
  assert.equal(res.valid, false);
});

test("rejette une trame non textuelle", () => {
  assert.equal(parseTelemetryFrame(null).valid, false);
  assert.equal(parseTelemetryFrame(123).valid, false);
});

test("rejette une trame sans identifiant satellite", () => {
  assert.equal(parseTelemetryFrame("|BAT:80|TEMP:20").valid, false);
  assert.equal(parseTelemetryFrame("V2").valid, false);
  assert.equal(parseTelemetryFrame("V2||BAT:80|TEMP:20").valid, false);
});

test("rejette une trame v2 sans données", () => {
  const res = parseTelemetryFrame("V2|SAT1");
  assert.equal(res.valid, false);
});

test("rejette un champ sans séparateur ou sans clé", () => {
  const noColon = parseTelemetryFrame("SAT1|CHAMP_INVALIDE|TEMP:20");
  assert.equal(noColon.valid, false);
  assert.match(noColon.error, /^Champ mal formé :/);

  const emptyKey = parseTelemetryFrame("SAT1|:80|TEMP:20");
  assert.equal(emptyKey.valid, false);
  assert.match(emptyKey.error, /^Champ mal formé :/);
});

test("rejette une trame sans champ BAT", () => {
  const res = parseTelemetryFrame("SAT1|TEMP:22|MODE:NOMINAL");
  assert.equal(res.valid, false);
});

test("rejette des valeurs BAT ou TEMP vides ou non numériques", () => {
  for (const frame of [
    "SAT1|BAT:|TEMP:22",
    "SAT1|BAT:80|TEMP:   ",
    "SAT1|BAT:abc|TEMP:22",
    "SAT1|BAT:80|TEMP:xyz",
    "SAT1|BAT:Infinity|TEMP:22",
  ]) {
    const res = parseTelemetryFrame(frame);
    assert.equal(res.valid, false);
    assert.equal(res.error, "Valeurs BAT ou TEMP invalides");
  }
});

test("respecte les bornes d'alerte batterie (19 vs 20) et température (45 vs 46)", () => {
  assert.equal(parseTelemetryFrame("SAT1|BAT:19|TEMP:20|MODE:NOMINAL").alert, true);
  assert.equal(parseTelemetryFrame("SAT1|BAT:20|TEMP:20|MODE:NOMINAL").alert, false);
  assert.equal(parseTelemetryFrame("SAT1|BAT:80|TEMP:45|MODE:NOMINAL").alert, false);
  assert.equal(parseTelemetryFrame("SAT1|BAT:80|TEMP:46|MODE:NOMINAL").alert, true);
});

test("gère les champs optionnels SOLAR et MODE par défaut", () => {
  const v2Res = parseTelemetryFrame("V2|SAT1|BAT:70|TEMP:25|SOLAR:0");
  assert.equal(v2Res.valid, true);
  assert.equal(v2Res.version, "v2");
  assert.equal(v2Res.solarActive, false);
  assert.equal(v2Res.mode, "UNKNOWN");

  const v1Res = parseTelemetryFrame("  SAT1|BAT:0|TEMP:-5  ");
  assert.equal(v1Res.valid, true);
  assert.equal(v1Res.version, "v1");
  assert.equal(v1Res.battery, 0);
  assert.equal(v1Res.temp, -5);
  assert.equal(v1Res.solarActive, null);
  assert.equal(v1Res.mode, "UNKNOWN");
  assert.equal(v1Res.alert, true);
  assert.equal(v1Res.raw, "SAT1|BAT:0|TEMP:-5");
});

test("évalue les bornes de fenêtre de passage avec le seuil par défaut", () => {
  assert.deepEqual(evaluatePassWindow(14), {
    visible: false,
    elevationDeg: 14,
    minElevationDeg: 15,
  });
  assert.deepEqual(evaluatePassWindow(15), {
    visible: true,
    elevationDeg: 15,
    minElevationDeg: 15,
  });
});

test("lève une erreur si l'élévation est invalide", () => {
  assert.throws(() => evaluatePassWindow("20"), { message: "Élévation invalide" });
  assert.throws(() => evaluatePassWindow(Number.NaN), { message: "Élévation invalide" });
});
