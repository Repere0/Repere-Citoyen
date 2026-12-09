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

test("ligneContexte : population et chômage au sens du recensement, dits comme tels ; rien d'inventé", async () => {
  const { ligneContexte } = await import("../packages/core/src/index.js");
  const insee = { annee: "2023", france: { taux: 11.4, territoire: "France entière (hors Mayotte)" }, communes: { "77288": 14.6 } };
  assert.equal(ligneContexte({ population: 41869, insee, code: "77288" }), "41 869 habitants · 14,6 % de chômage (recensement 2023)");
  assert.equal(ligneContexte({ population: 41869, insee, code: "77288", france: true }), "41 869 habitants · 14,6 % de chômage (recensement 2023 ; France entière : 11,4 %)");
  assert.equal(ligneContexte({ population: 41869, insee: null, code: "77288" }), "41 869 habitants", "sans taux publié : la population seule");
  assert.equal(ligneContexte({ population: null, insee, code: "77288" }), "14,6 % de chômage (recensement 2023)");
  assert.equal(ligneContexte({ population: null, insee, code: "99999" }), null, "rien : aucune ligne, jamais un zéro");
  assert.equal(ligneContexte({ population: 1, insee: null, code: "x" }), "1 habitant");
  /* Forme courte du téléphone (une ligne avec sa source : l'accueil tient en 2 écrans). */
  assert.equal(ligneContexte({ population: 45995, insee, code: "77288", court: true }), "45 995 hab. · chômage 14,6 % (recensement 2023)");
});

test("adresse : un seul fichier pour l'Île-de-France, gardé par le magasin", async () => {
  const c = await import("../packages/data-utils/src/client.js");
  const { estDonneePublique } = await import("../packages/data-utils/src/store.js");
  assert.match(c.adresseInseeIdf(), /\/insee-idf\.json$/);
  assert.equal(typeof c.chargerInseeIdf, "function");
  assert.equal(estDonneePublique("socle:INS", { v: 1, communes: {} }), true);
});
