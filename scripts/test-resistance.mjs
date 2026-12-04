#!/usr/bin/env node
/* Banc de résistance des transformateurs de @repere/core.
 * Ne modifie pas mono/packages/core : les fixtures vivent dans un dossier temporaire
 * et sont supprimées à la fin. Les fonctions core reçoivent le JSON déjà décodé;
 * une syntaxe JSON corrompue est interceptée ici et convertie en message de repli.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { comptesAbsents, comptesInsuffisants } from "../mono/packages/core/src/phrases-comptes.js";
import { dernierExercice, evolution, rapports, valeur } from "../mono/packages/core/src/comptes.js";
import { cleNom } from "../mono/packages/core/src/noms.js";
import { dateFr } from "../mono/packages/core/src/format.js";

const temp = mkdtempSync(path.join(os.tmpdir(), "repere-resistance-"));
const agregats = [["Recettes"], ["Dépenses"], ["Dette"], ["Investissement"], ["Salaires"], ["Impôts"]];
let total = 0;
let erreurs = 0;
function cas(nom, action) {
  total++;
  try {
    action();
    console.log(`OK  ${nom}`);
  } catch (error) {
    erreurs++;
    console.error(`ECHEC  ${nom}: ${error.message}`);
  }
}
function ecrire(nom, contenu) {
  const fichier = path.join(temp, nom);
  writeFileSync(fichier, contenu, "utf8");
  return fichier;
}
function lireJson(fichier) {
  try {
    return { ok: true, valeur: JSON.parse(readFileSync(fichier, "utf8")) };
  } catch {
    return { ok: false, erreur: comptesAbsents("Commune fictive") };
  }
}

try {
  const zero = {
    nom: "Commune zéro",
    comptes: {
      "2024": [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      "2025": [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
  };
  const zeroRead = lireJson(ecrire("budget-zero.json", JSON.stringify({ communes: { "00001": zero } })));
  cas("dépenses nulles (zéro n'est pas une exception)", () => {
    assert.equal(zeroRead.ok, true);
    const commune = zeroRead.valeur.communes["00001"];
    assert.equal(valeur(commune.comptes["2025"], 1)?.m, 0);
    assert.equal(dernierExercice(commune, agregats)?.an, "2025");
    assert.ok(Array.isArray(rapports(commune.comptes["2025"])));
    assert.ok(evolution(commune, agregats));
  });

  const nomLong = "Élu".repeat(167);
  const longRead = lireJson(ecrire("nom-extreme.json", JSON.stringify({
    maire: { nom: nomLong },
    comptes: { "2025": [100, 1000, 10, 800, 8, 0, 0, 200, 2, 100, 1, 50, 0] },
  })));
  cas("nom de maire de 501 caractères", () => {
    assert.equal(longRead.ok, true);
    const cle = cleNom(longRead.valeur.maire.nom);
    assert.ok(cle.length > 0);
    assert.equal(longRead.valeur.maire.nom.length, 501);
    assert.ok(dernierExercice({ comptes: longRead.valeur.comptes }, agregats));
  });

  const dateRead = lireJson(ecrire("vote-1850.json", JSON.stringify({
    scrutin: { date: "1850-01-01", resultat: "Pour" },
  })));
  cas("date ancienne conservée sans planter le formateur", () => {
    assert.equal(dateRead.ok, true);
    assert.equal(dateFr(dateRead.valeur.scrutin.date), "1er janvier 1850");
    assert.ok(comptesInsuffisants(1850).corps.length > 0);
  });

  const malformed = lireJson(ecrire("json-corrompu.json", '{"communes":{"00001":{"comptes":}}'));
  cas("JSON syntaxiquement corrompu : message de repli lisible", () => {
    assert.equal(malformed.ok, false);
    assert.match(malformed.erreur.titre, /ne figurent pas/);
    assert.ok(malformed.erreur.corps.length > 20);
    assert.doesNotMatch(malformed.erreur.corps, /undefined|null|SyntaxError/);
  });

  const mauvais = {
    comptes: {
      "1850": [10, 0, 0, 999, 99, 0, 0, 0, 0, 0, 0, 0, 0],
      "2024": [10, 0, 0],
      "2025": "pas un tableau",
      "2026": [10, "NaN", null, -1, {}, 0, 0],
    },
  };
  const mauvaisRead = lireJson(ecrire("comptes-incoherents.json", JSON.stringify(mauvais)));
  cas("années hors période, chaînes, colonnes tronquées et valeurs négatives", () => {
    assert.equal(mauvaisRead.ok, true);
    assert.doesNotThrow(() => dernierExercice(mauvaisRead.valeur, agregats));
    assert.doesNotThrow(() => evolution(mauvaisRead.valeur, agregats));
    assert.doesNotThrow(() => rapports(mauvaisRead.valeur.comptes["2026"]));
    assert.equal(valeur(mauvaisRead.valeur.comptes["2024"], 1), null);
  });

  const valeurs = [null, "NaN", -1, 0, 1, 1e308, {}, [], true];
  for (let i = 0; i < 120; i++) {
    const exercice = Array.from({ length: i % 16 }, (_, j) => valeurs[(i * 7 + j * 3) % valeurs.length]);
    const commune = { comptes: { "2024": exercice, "2025": exercice.slice(), "2026": exercice.slice() } };
    const f = ecrire(`mutation-${String(i).padStart(3, "0")}.json`, JSON.stringify(commune));
    const donnees = lireJson(f).valeur;
    cas(`mutation déterministe ${i + 1}/120`, () => {
      assert.doesNotThrow(() => dernierExercice(donnees, agregats));
      assert.doesNotThrow(() => evolution(donnees, agregats));
      for (const annee of Object.values(donnees.comptes)) {
        assert.doesNotThrow(() => valeur(annee, 1));
        assert.doesNotThrow(() => rapports(annee));
      }
    });
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}

console.log(`\nBilan : ${total - erreurs}/${total} cas réussis.`);
if (erreurs) process.exitCode = 1;
