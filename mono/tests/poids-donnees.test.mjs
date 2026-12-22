/* La mesure du poids de la collecte (22/12/2026) : chaque fichier compté une fois, dans sa famille ; le lourd se signale. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { mesurer, tableau, famille, SEUIL_GZ } from "../scripts/poids-donnees.mjs";

test("poids : familles, total et plus lourd exacts ; un fichier au-dessus du seuil est signalé", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "poids-"));
  const e = (f, c) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), c); };
  e("index.json", "{}"); e("projets/77.json", "[1]"); e("projets/75.json", "[1,2,3]"); e("senat/travaux/index.json", "{}"); e("senat/photos/a.json", "{}");
  e("gros/x.json", randomBytes(SEUIL_GZ + 1000)); e("note.txt", "hors");
  const L = mesurer(d);
  assert.deepEqual(L.map(x => x.famille).sort(), ["gros/", "index.json", "projets/", "senat/photos/", "senat/travaux/"]);
  assert.equal(L.reduce((a, x) => a + x.n, 0), 6);
  const p = L.find(x => x.famille === "projets/"); assert.equal(p.brut, 10); assert.equal(p.max.f, "projets/75.json");
  const t = tableau(L); assert.match(t, /\| gros\/ .*\(lourd\)/); assert.doesNotMatch(t, /projets.*\(lourd\)/); assert.match(t, /\*\*Total\*\* \| 6 /);
  assert.equal(famille("senat/travaux/questions/2026-12.json"), "senat/travaux/");
});
