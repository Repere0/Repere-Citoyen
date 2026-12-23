/* CodeQL #13 à #20 (ticket 186, 23/12/2026) : les petits serveurs locaux ne lisent jamais hors de leur dossier. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fichierServi } from "../scripts/chemin-servi.mjs";

const base = fs.mkdtempSync(path.join(os.tmpdir(), "repere-"));
const racine = path.join(base, "dist");
fs.mkdirSync(path.join(racine, "data"), { recursive: true }); fs.mkdirSync(racine + "-voisin");
for (const f of ["dist/index.html", "dist/data/a b.json", "dist-voisin/secret.txt", "secret.txt"]) fs.writeFileSync(path.join(base, f), "x");
test.after(() => fs.rmSync(base, { recursive: true, force: true }));

test("un fichier du dossier est rendu, paramètres et espaces compris", () => {
  assert.equal(fichierServi(racine, "/"), path.join(racine, "index.html"));
  assert.equal(fichierServi(racine, "/data/a%20b.json?v=2"), path.join(racine, "data", "a b.json"));
});
test("jamais hors du dossier : remontée, dossier voisin au nom proche, octet nul, adresse mal formée, dossier, absent", () => {
  for (const u of ["/../secret.txt", "/%2e%2e/secret.txt", "/../dist-voisin/secret.txt", "/index.html%00.png", "/%E0%A4%A", "/data", "/absent.json"]) assert.equal(fichierServi(racine, u), null, u);
});
test("les cinq serveurs passent par cette fonction, aucun ne recompose un chemin", () => {
  for (const f of ["scripts/serveur-statique.mjs", "tests/beta_idf.mjs", "tests/poids.mjs", "tests/runtime.test.mjs", "audit_mobile_communes.mjs"]) {
    const s = fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
    assert.match(s, /fichierServi\(/, f); assert.doesNotMatch(s, /decodeURIComponent\(\s*(req|q)\.url/, f);
  }
});
