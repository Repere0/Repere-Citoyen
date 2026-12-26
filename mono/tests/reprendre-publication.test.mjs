/* La dernière version publiée, gardée quand une source échoue (26/12/2026). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FAMILLES, reprendre } from "../scripts/reprendre-publication.mjs";
import { sha256 } from "../scripts/empreintes.mjs";
import { REGISTRE } from "../scripts/etat-donnees.mjs";

const F = { "questions-ecrites-index.json": JSON.stringify({ v: 1, source: { releve_le: "2026-12-25" } }), "questions-ecrites/0000.json": "{}", "questions-recentes/0001.json": "[1]", "deputes.json": "autre" };
const M = { fichiers: Object.fromEntries(Object.entries(F).map(([c, t]) => [c, sha256(Buffer.from(t))])) };
const lire = async c => Buffer.from(F[c]);
const dossier = () => fs.mkdtempSync(path.join(os.tmpdir(), "repr-"));

test("toute la famille est reprise, avec sa date, et rien d'autre", async () => {
  const d = dossier(), r = await reprendre({ famille: "questions-ecrites", sortie: d, manifeste: M, lire });
  assert.deepEqual(r, { fichiers: 3, releve: "2026-12-25" });
  assert.equal(fs.readFileSync(path.join(d, "questions-recentes/0001.json"), "utf8"), "[1]"); assert.equal(fs.existsSync(path.join(d, "deputes.json")), false);
});
test("un fichier différent du manifeste, ou une famille absente : rien n'est écrit", async () => {
  const d = dossier();
  await assert.rejects(reprendre({ famille: "questions-ecrites", sortie: d, manifeste: M, lire: async c => Buffer.from(c.includes("0000") ? "{ }" : F[c]) }), /0000\.json ; rien/);
  await assert.rejects(reprendre({ famille: "scrutins", sortie: d, manifeste: M, lire }), /rien à reprendre/);
  assert.deepEqual(fs.readdirSync(d), []);
});
test("chaque famille reprise est suivie par l'état des données, et la chaîne reprend chacune", () => {
  const suivis = REGISTRE.flatMap(f => f.ou), chaine = fs.readFileSync(new URL("../../outils/pipeline.sh", import.meta.url), "utf8");
  for (const [nom, ou] of Object.entries(FAMILLES)) { for (const o of ou) assert.ok(suivis.includes(o), `${o} n'est pas au registre`); assert.match(chaine, new RegExp(`garder ${nom} `), `${nom} n'est pas reprise par la chaîne`); }
});
