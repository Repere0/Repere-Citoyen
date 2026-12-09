/* INSEE (porteur, 09/12/2026, lot 2 de la V2). En-têtes RÉELS relevés par l'essai du runner le 09/12/2026. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { extraire } from "../scripts/collecte-insee.mjs";

test("chômage au sens du recensement : dernière année, communes d'Île-de-France seulement, France entière (FR_TOT)", () => {
  const r = extraire(fs.readFileSync("tests/fixtures/insee/communes.csv", "utf8"), fs.readFileSync("tests/fixtures/insee/france.csv", "utf8"), new Set(["77288", "75056", "77001"]));
  assert.equal(r.annee, "2023");
  assert.deepEqual(r.france, { taux: 11.4, territoire: "France entière (hors Mayotte)" });
  assert.deepEqual(r.communes, { "77288": 15.2, "75056": 10.8 }, "Abergement hors IDF écarté ; une valeur vide n'est jamais un zéro");
});
