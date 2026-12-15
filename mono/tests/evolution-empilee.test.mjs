/* INFOGRAPHIE 2 : L'ÉVOLUTION DU BUDGET (V10.1, 15/12/2026). Pour chaque exercice publié, les dépenses par habitant
 * empilées (salaires, investissement, autres) et la médiane de la strate de la commune pour cet exercice. Seuls les
 * exercices publiés : une année absente reste absente, et la liste des années manquantes est rendue (pas de continuité
 * inventée entre 2021 et 2024). */
import test from "node:test";
import assert from "node:assert/strict";
import { evolutionEmpilee } from "../packages/core/src/index.js";

/* [pop, rec m, rec h, dep m, dep h, dette m, dette h, inv m, inv h, sal m, sal h] */
const fiche = { comptes: {
  "2021": [40249, 0, 2000, 0, 2082, 0, 0, 0, 600, 0, 950],
  "2024": [42614, 0, 2300, 0, 2372, 0, 0, 0, 700, 0, 1080],
  "2025": [43919, 0, 2431, 0, 2495, 0, 0, 0, 777, 0, 1123],
} };
const strate = m => ({ "20000-49999": { mediane: m, n: 131, total: 131 } });
const region = { exercices: { "2021": { mediane: 1182, strates: strate(1595) }, "2024": { mediane: 1376, strates: strate(1855) }, "2025": { mediane: 1407, strates: strate(1891) } } };

test("une barre par exercice publié, empilée, avec la médiane de sa strate", () => {
  const e = evolutionEmpilee(fiche, region, "77288");
  assert.deepEqual(e.barres.map(b => [b.an, b.salaires, b.investissement, b.autres, b.total, b.mediane]), [
    ["2021", 950, 600, 532, 2082, 1595], ["2024", 1080, 700, 592, 2372, 1855], ["2025", 1123, 777, 595, 2495, 1891]]);
});
test("les années absentes entre deux exercices sont dites", () => {
  assert.deepEqual(evolutionEmpilee(fiche, region, "77288").absentes, ["2022", "2023"]);
});
test("un exercice incomplet n'a pas de barre ; moins de deux barres : rien", () => {
  const f = { comptes: { "2024": [100, 0, 1, 0, 10, 0, 0, 0, null, 0, 5], "2025": [100, 0, 1, 0, 10, 0, 0, 0, 2, 0, 5] } };
  assert.equal(evolutionEmpilee(f, null, "1"), null);
});
test("sans médiane de strate : la barre reste, la médiane est null (jamais la médiane brute)", () => {
  const e = evolutionEmpilee(fiche, { exercices: { "2021": { mediane: 1182 } } }, "77288");
  assert.equal(e.barres[0].mediane, null);
});

test("un exercice publié mais incomplet est nommé, pas tu (Melun 2021 : frais de personnel non publiés)", () => {
  const f = { comptes: { ...fiche.comptes, "2021": [40249, 0, 2067, 0, 2082, 0, 2395, 0, 539, null, null] } };
  const e = evolutionEmpilee(f, region, "77288");
  assert.deepEqual(e.barres.map(b => b.an), ["2024", "2025"]);
  assert.deepEqual(e.incomplets, ["2021"]);
  assert.deepEqual(e.absentes, []);
});
