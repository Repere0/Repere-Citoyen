/* LES RANGS DES ÉLUS (30/12/2026) : « 9ème Vice-président » s'affiche « 9e vice-président », dans l'annuaire et dans « Qui décide »
 * (core, chaineDecision). Seul le rang change. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rangFonction } from "../../../packages/core/src/langue.js";
test("ordinaux — le rang à la française, la fonction intacte", () => {
  assert.equal(rangFonction("9ème Vice-président du conseil départemental"), "9e vice-président du conseil départemental");
  assert.equal(rangFonction("12ème Vice-présidente"), "12e vice-présidente");
  assert.equal(rangFonction("1er Vice-président"), "1er vice-président");
  assert.equal(rangFonction("Président du conseil régional"), "Président du conseil régional");
  assert.equal(rangFonction("Maire"), "Maire");
  assert.equal(rangFonction(undefined), "");
});
test("ordinaux — appliqué aux conseillers départementaux de l'annuaire et de la chaîne de décision", () => {
  const v = readFileSync(new URL("../../../packages/core/src/visuels.js", import.meta.url), "utf8");
  assert.equal((v.match(/rangFonction\((td\.tete|elus\[0\]|e)\.fonction\)/g) || []).length, 3);
  assert.match(readFileSync(new URL("../src/lib/annuaire.ts", import.meta.url), "utf8"), /rangFonction\(f\)/);
});
