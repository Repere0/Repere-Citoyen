/* La mesure Lighthouse (#190) : une passe manquante n'est jamais un zéro, et l'étendue est toujours écrite. */
import test from "node:test";
import assert from "node:assert/strict";
import { dire, ligne, mediane, PAGES } from "../scripts/mesure-lighthouse.mjs";
test("médiane et étendue ; une passe manquante se dit", () => {
  assert.equal(mediane([5, 1, 3]), 3); assert.equal(mediane([]), null);
  assert.equal(dire([60, 27, 67]), "60 (27 à 67)");
  assert.equal(dire([60, null, 40]), "50 (40 à 60) sur 2");
  assert.equal(dire([null]), "non mesuré");
  assert.match(ligne("Accueil", [null]), /^\| Accueil \| non mesuré/);
});
test("aucune adresse mesurée ne porte un code de commune (invariant 2)", () => { for (const [, c] of PAGES) assert.doesNotMatch(c, /\d/); });
