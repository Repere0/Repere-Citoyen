/* LA CASCADE DU BUDGET (V10.1, infographie 1, 15/12/2026). Ce que la commune encaisse, ce qu'elle dépense (salaires,
 * investissement, autres), et l'écart de l'année. Tout en euros par habitant, tels que l'OFGL les publie ; « autres » et
 * l'écart sont des calculs de Repère. Un agrégat manquant : pas de cascade (jamais une marche inventée). */
import test from "node:test";
import assert from "node:assert/strict";
import { cascadeBudget } from "../packages/core/src/index.js";

/* [population, rec m, rec hab, dep m, dep hab, dette m, dette hab, inv m, inv hab, sal m, sal hab] — Melun 2025 (relevé). */
const melun = [43919, 0, 2431, 0, 2495, 0, 2336, 0, 777, 0, 1123];

test("les marches : recettes, salaires, investissement, autres, et l'écart", () => {
  const c = cascadeBudget(melun);
  assert.deepEqual(c.etapes.map(e => [e.cle, e.valeur]), [["recettes", 2431], ["salaires", 1123], ["investissement", 777], ["autres", 595]]);
  assert.equal(c.depenses, 2495);
  assert.equal(c.ecart, -64);
});
test("les marches de dépense se posent bout à bout, de la recette vers la dépense", () => {
  const c = cascadeBudget(melun);
  const [, s, i, a] = c.etapes;
  assert.deepEqual([s.de, s.a], [2431, 1308]);
  assert.deepEqual([i.de, i.a], [1308, 531]);
  assert.deepEqual([a.de, a.a], [531, -64]);
});
test("un agrégat absent : pas de cascade", () => {
  assert.equal(cascadeBudget([43919, 0, 2431, 0, 2495, 0, 2336, 0, null, 0, 1123]), null);
  assert.equal(cascadeBudget(null), null);
});
test("salaires + investissement au-delà des dépenses publiées : incohérent, pas de cascade", () => {
  assert.equal(cascadeBudget([1000, 0, 2000, 0, 1500, 0, 0, 0, 900, 0, 900]), null);
});
