#!/usr/bin/env node
/* Banc déterministe de résistance des parseurs partagés. Les fixtures restent
   temporaires : aucun JSON de données du dépôt n'est remplacé. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { valeur, population, rapports, dernierExercice, evolution } from "../mono/packages/core/src/comptes.js";
import { positionsFiables, positionSur, decompte } from "../mono/packages/core/src/votes.js";
import { dateFr, jourFr } from "../mono/packages/core/src/format.js";
import { comptesAbsents } from "../mono/packages/core/src/phrases-comptes.js";
import { mots } from "../mono/packages/core/src/recherche.js";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "repere-fuzz-"));
let cas = 0;
const verifier = (nom, donnees) => {
  const fichier = path.join(tmp, `cas-${++cas}.json`);
  fs.writeFileSync(fichier, JSON.stringify(donnees), "utf8");
  const relu = JSON.parse(fs.readFileSync(fichier, "utf8"));
  assert.doesNotThrow(() => {
    valeur(relu.budget, 0); population(relu.budget); rapports(relu.budget);
    dernierExercice(relu.commune, [["", "Dépenses"]]);
    evolution(relu.commune, [["", "Dépenses"]]);
    positionsFiables(relu.catalogue, relu.positions);
    positionSur(relu.positions, "acteur", "1850");
    decompte(relu.scrutin); dateFr(relu.date); comptesAbsents(relu.maire);
    mots(relu.maire);
  }, nom);
};
try {
  verifier("budget nul et nom de maire vide", { budget: [0, 0, 0], maire: "", commune: null, catalogue: {}, positions: {}, scrutin: { pour: 0, contre: 0, abstentions: 0 }, date: "1850-01-01" });
  verifier("structures absentes", {});
  verifier("tableaux tronqués et nombres extrêmes", { budget: [null, "NaN", Infinity, -1e300], maire: "É".repeat(500), commune: { comptes: { "1800": [0], "9999": [] } }, catalogue: { scrutins: [null, {}] }, positions: { positions: { "1850": null } }, scrutin: { pour: "x".repeat(500), contre: null }, date: "1800-99-99" });
  assert.equal(positionsFiables({ scrutins: [null] }, { positions: {} }), false, "un scrutin mal formé est refusé avec un résultat propre");
  const invalide = path.join(tmp, "corrompu.json");
  fs.writeFileSync(invalide, '{"commune":', "utf8");
  assert.throws(() => JSON.parse(fs.readFileSync(invalide, "utf8")), SyntaxError, "un JSON invalide doit produire une erreur de parsing explicite");
  assert.equal(valeur([10, 0, 0], 0).zero, true, "un zéro publié reste un zéro, il n'est pas assimilé à une absence");
  assert.match(comptesAbsents("").titre, /comptes ne figurent pas/);
  assert.equal(dateFr("1800-99-99"), "1800-99-99", "une date impossible reste explicitement non reformattée");
  assert.equal(jourFr("1800-99-99"), "", "une date impossible ne reçoit pas de jour de semaine inventé");
  console.log(`Résistance validée : ${cas} structures aberrantes et 1 JSON corrompu testés.`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
