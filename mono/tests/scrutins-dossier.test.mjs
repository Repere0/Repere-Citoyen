/* Le lot détaillé d'un scrutin porte le dossier que l'Assemblée lui rattache (24/12/2026) ; sans dossier, aucun champ. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
test("scrutins-details : intitulé et référence du dossier, ou rien", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "scr-")), sortie = path.join(base, "mono/data"), entree = path.join(base, "brut");
  fs.mkdirSync(sortie, { recursive: true }); fs.mkdirSync(entree);
  const sc = (numero, objet) => ({ scrutin: { uid: "V" + numero, numero, dateScrutin: "2026-12-14", titre: "essai", objet } });
  fs.writeFileSync(path.join(entree, "1.json"), JSON.stringify(sc("1", { dossierLegislatif: { libelle: " Un texte ", dossierRef: "DLR5L17N54445" } })));
  fs.writeFileSync(path.join(entree, "2.json"), JSON.stringify(sc("2", { dossierLegislatif: null })));
  execFileSync("node", [path.resolve(import.meta.dirname, "../scripts/scrutins-details.mjs"), sortie, entree], { stdio: "pipe" });
  const [a, b] = JSON.parse(fs.readFileSync(path.join(sortie, "scrutins-details/0000.json"), "utf8")).scrutins;
  assert.equal(a.dl, "Un texte"); assert.equal(a.dr, "DLR5L17N54445");
  assert.ok(!("dl" in b) && !("dr" in b));
});
