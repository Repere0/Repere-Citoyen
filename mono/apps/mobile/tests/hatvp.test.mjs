/* ADR 0047 : les quatre cas de la ligne HATVP, et ses mots. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { adresseHatvpDe, etatHatvp } from "../src/lib/hatvp.ts";
const f = { v: 1, genere_le: "2026-12-28", source: { producteur: "P", licence: "L", url: "u", maj: "2026-12-23" }, deputes: { PA1: "a-b-1" } };
test("page, absent, indisponible, autre", () => {
  assert.deepEqual(etatHatvp(f, "deputes", "PA1"), { etat: "page", page: "a-b-1" });
  assert.deepEqual(etatHatvp(f, "deputes", "PA2"), { etat: "absent", maj: "2026-12-23" });
  assert.equal(etatHatvp(f, "deputes", "constructor").etat, "absent");
  for (const [x, m, id] of [[null, "deputes", "PA1"], [f, "senateurs", "1X"], [f, "deputes", null]]) assert.equal(etatHatvp(x, m, id).etat, "indisponible", "pas cherché n'est pas « non trouvé »");
  assert.equal(etatHatvp({ ...f, deputes: { PA3: "" } }, "deputes", "PA3").etat, "indisponible", "un rapprochement refusé n'est pas « non trouvé »");
  assert.equal(etatHatvp(f, null).etat, "autre");
  assert.equal(adresseHatvpDe("echaniz-iñaki-2"), "https://www.hatvp.fr/fiche-nominative/?declarant=echaniz-i%C3%B1aki-2");
});
test("jamais « non déclaré », ni le statut d'une déclaration ; les trois fiches ont la même ligne", () => {
  const ui = fs.readFileSync(new URL("../src/ui/hatvp.tsx", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(ui, /non déclaré|déclaration : (oui|non)|n'a pas déclaré|couleurs\./i);
  assert.match(ui, /Non trouvé dans la liste/);
  for (const e of ["elu", "senateur", "annuaire-fiche"]) assert.equal(fs.readFileSync(new URL(`../src/app/${e}.tsx`, import.meta.url), "utf8").split("<LigneHatvp ").length, 2, e);
});
