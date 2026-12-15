/* UN INTITULÉ ABRÉGÉ SE COUPE ENTRE DEUX MOTS (V10.1 P1-2, 15/12/2026). Mesuré : sur téléphone, aucun intitulé de projet
 * n'est coupé (liste et recherche : texte entier). Sur ordinateur, la carte budget de Ma commune le coupait à deux lignes
 * par le navigateur, au milieu d'un mot. Ici : une coupe à la fin d'un mot, marquée « … », jamais au milieu. */
import test from "node:test";
import assert from "node:assert/strict";
import { extraitIntitule } from "../packages/core/src/index.js";

const LONG = "Accompagnement des familles et des jeunes dans les quartiers prioritaires de la politique de la ville et mise en place du coaching scolaire renforce";

test("court : rendu tel quel, sans « … »", () => {
  assert.equal(extraitIntitule("Equipement numerique des ecoles QPV", 80), "Equipement numerique des ecoles QPV");
});
test("long : coupé à la fin d'un mot, « … » ajouté, jamais plus long que la limite (toutes les limites de 20 à 140)", () => {
  for (let max = 20; max <= 140; max++) {
    const r = extraitIntitule(LONG, max);
    assert.ok(r.endsWith("…") && r.length <= max, `${max} : ${r}`);
    const sans = r.slice(0, -1);
    assert.ok(LONG.startsWith(sans) && /\s/.test(LONG[sans.length]), `${max} : coupé au milieu d'un mot : « ${r} »`);
  }
});
test("pas de ponctuation orpheline avant « … »", () => {
  assert.doesNotMatch(extraitIntitule("Travaux de voirie, de reseaux et d'eclairage public dans le centre bourg historique", 40), /[,;:]\s*…$/);
});
test("un seul mot plus long que la limite : coupé, mais marqué", () => {
  assert.ok(extraitIntitule("Anticonstitutionnellementissime", 10).endsWith("…"));
});
