/* LE BUDGET DU DÉPARTEMENT ET DE LA RÉGION (28/12/2026) : le même calcul que la commune, et trois pièges propres à ces niveaux. */
import test from "node:test";
import assert from "node:assert/strict";
import { budgetTerritoire } from "../packages/core/src/budget-territoire.js";
const A = [["Recettes totales", ""], ["Dépenses totales", ""], ["Encours de dette", ""], ["Dépenses d'investissement", ""], ["Frais de personnel", ""], ["Impôts et taxes", ""]];
const ex = (pop, hab) => [pop, pop * hab, hab, pop * hab, hab, pop * 500, 500, pop * hab * 0.2, hab * 0.2, pop * hab * 0.1, hab * 0.1, 1, 1];

test("dernière année, montants publiés, part sur 100 € et évolution sur un an", () => {
  const b = budgetTerritoire({ 2024: ex(1e6, 1000), 2025: ex(1.01e6, 1100) }, A, "dept", "77");
  assert.equal(b.an, "2025"); assert.deepEqual([b.hab.depenses, b.hab.investissement, b.hab.dette], [1100, 220, 500]);
  assert.deepEqual(b.repartition, { sal: 10, inv: 20, aut: 70 }); assert.equal(b.tendance, 10);
  assert.deepEqual(b.annees.map(x => x.an), ["2025", "2024"]);
});
test("une année manquante ou un périmètre qui change : aucun pourcentage", () => {
  assert.equal(budgetTerritoire({ 2023: ex(1e6, 1000), 2025: ex(1e6, 1100) }, A, "dept", "77").tendance, null);
  assert.equal(budgetTerritoire({ 2024: ex(1e6, 1000), 2025: ex(2e6, 1100) }, A, "region", "11").tendance, null);
});
test("Paris : les comptes d'avant 2019 sont ceux d'une autre collectivité, ils ne sont pas mis à la suite", () => {
  const c = { 2018: ex(2.2e6, 3000), 2019: ex(2.2e6, 4000), 2020: ex(2.2e6, 4100) };
  const p = budgetTerritoire(c, A, "dept", "75");
  assert.equal(p.paris, true); assert.deepEqual(p.annees.map(x => x.an), ["2020", "2019"]);
  assert.equal(budgetTerritoire(c, A, "region", "75").annees.length, 3, "la région 75 (Nouvelle-Aquitaine) n'est pas Paris");
});
test("sans comptes : rien, jamais un zéro", () => {
  assert.equal(budgetTerritoire(null, A, "dept", "77"), null);
  assert.equal(budgetTerritoire({ 2025: Array(13).fill(null) }, A, "dept", "77"), null);
});
