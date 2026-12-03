import { test } from "node:test";
import assert from "node:assert/strict";
import { genererCSV, genererJSON, exporterBudgets, exporterVotes, exporterElus, genererCitation } from "../packages/core/src/index.js";

test("export CSV — échappe virgules, guillemets, retours ligne et conserve les accents", () => {
  assert.equal(genererCSV([{ nom: 'Élodie, dite "L"', note: "ligne 1\nligne 2" }]),
    'nom,note\r\n"Élodie, dite ""L""","ligne 1\nligne 2"');
});

test("export CSV — colonnes stables sur tableau vide et valeurs absentes", () => {
  assert.equal(genererCSV([], { colonnes: ["nom", "montant"] }), "nom,montant");
  assert.equal(genererCSV([{ nom: "Melun", montant: null }]), "nom,montant\r\nMelun,");
});

test("export CSV — refuse les entrées mal formées", () => {
  assert.throws(() => genererCSV({}), TypeError);
  assert.throws(() => genererCSV([], { separateur: "\r" }), TypeError);
});

test("export JSON — préserve les accents et refuse undefined", () => {
  assert.equal(genererJSON({ commune: "Évry-Courcouronnes" }), '{\n  "commune": "Évry-Courcouronnes"\n}');
  assert.throws(() => genererJSON(undefined), TypeError);
});

test("export budgets — transforme tous les exercices et garde les montants publiés", () => {
  const commune = { nom: "Melun", insee: "77288", comptes: { "2025": [40000, 100000000, 2500, 90000000, 2250] } };
  assert.deepEqual(exporterBudgets(commune, { agregats: ["Recettes", "Dépenses"] }), [
    { commune: "Melun", code_insee: "77288", exercice: "2025", population: 40000, nature: "Recettes", montant_euros: 100000000, montant_par_habitant_euros: 2500 },
    { commune: "Melun", code_insee: "77288", exercice: "2025", population: 40000, nature: "Dépenses", montant_euros: 90000000, montant_par_habitant_euros: 2250 },
  ]);
});

test("export votes — sélectionne le groupe et ne remplace pas un décompte absent par zéro", () => {
  assert.deepEqual(exporterVotes("Groupe A", [{ n: "42", d: "2026-01-02", t: "Texte", s: "adopté", groupes: [
    { nom: "Groupe A", pour: 12, contre: null, abstentions: 1 }, { nom: "Groupe B", pour: 2 },
  ] }]), [{ groupe: "Groupe A", numero_scrutin: "42", date: "2026-01-02", intitule: "Texte", resultat: "adopté", pour: 12, contre: "", abstentions: 1, source: "" }]);
});

test("export élus — conserve l'identité et la source fournies", () => {
  assert.deepEqual(exporterElus({ nom: "Melun", elus: [{ prenom: "Zoé", nom: "Martin", mandat: "Maire", url: "https://exemple.fr" }] }),
    [{ commune: "Melun", nom: "Martin", prenom: "Zoé", fonction: "Maire", groupe: "", source: "https://exemple.fr" }]);
});

test("citation presse — exige les métadonnées et cite la date consultée", () => {
  assert.equal(genererCitation({ commune: "Melun", montantParHabitant: 2495, annee: 2025, source: { producteur_affiche: "OFGL" }, consulteLe: "2026-12-03" }),
    "Selon les données de Repère, la commune de Melun a dépensé 2 495 € par habitant en 2025 (Source : OFGL, consulté le 3 décembre 2026).");
  assert.throws(() => genererCitation({ commune: "Melun", montantParHabitant: 2495, annee: 2025 }), TypeError);
});
