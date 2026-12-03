import { test } from "node:test";
import assert from "node:assert/strict";
import { normaliserTexte, creerIndex, rechercher, convertirEnCSV, exporterFinances, exporterVotes, genererCitationPresse } from "../packages/core/src/index.js";

const sources = [{ type: "commune", id: "77288", titre: "Melun", description: "Budget municipal", comptes: {} },
  { type: "elu", id: "elu-1", titre: "Élue de Melun", commune: "Melun", nom: "Nom public", email: "secret@example.fr" },
  { type: "vote", id: "scrutin-1", titre: "Vote sur le budget de Melun", description: "Scrutin public", communes: ["Melun"], groupe: "LFI" }];

test("recherche — normalise accents, casse et espaces", () => {
  assert.equal(normaliserTexte("  IMPÔTS   locaux "), "impots locaux");
});

test("recherche globale — Melun retrouve sa commune, son élue et les votes qui la citent", () => {
  const index = creerIndex(sources);
  assert.deepEqual(new Set(rechercher("Melun", index).map(x => x.type)), new Set(["commune", "elu", "vote"]));
  assert.ok(rechercher("Melun", index).every(x => typeof x.id === "string" && typeof x.titre === "string" && x.score > 0));
});

test("recherche — accents et faute de frappe mineure", () => {
  const index = creerIndex([{ type: "commune", id: "1", titre: "Budget des impôts locaux" }]);
  assert.equal(rechercher("impot", index).length, 1);
  assert.equal(rechercher("impos", index).length, 1);
});

test("recherche — un groupe politique est cherchable sans exposer de champs privés", () => {
  const index = creerIndex(sources);
  assert.equal(rechercher("Vote LFI", index).some(x => x.id === "scrutin-1"), true);
  assert.equal(rechercher("secret@example.fr", index).length, 0);
});

test("CSV — BOM UTF-8, virgules, guillemets, accents et retours ligne", () => {
  const csv = convertirEnCSV([{ titre: 'Élodie, dite "L"', description: "ligne 1\nligne 2" }], ["titre", "description"]);
  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.equal(csv.slice(1), 'titre,description\r\n"Élodie, dite ""L""","ligne 1\r\nligne 2"');
});

test("export finances — colonnes en liste blanche et source par ligne", () => {
  const csv = exporterFinances("77288", [{ id: "77288", nom: "Melun", comptes: { "2025": [40000, 100000000, 2500] },
    source: { producteur_affiche: "OFGL", licence: "Licence ouverte", url: "https://data.ofgl.fr/", releve_le: "2026-12-03" }, email: "secret@example.fr" }]);
  assert.match(csv, /OFGL/);
  assert.match(csv, /2026-12-03/);
  assert.doesNotMatch(csv, /secret@example\.fr/);
  assert.match(csv, /montant_euros/);
});

test("export votes — totaux par groupe uniquement, sans données personnelles", () => {
  const csv = exporterVotes("42", [{ n: "42", d: "2026-12-02", t: "Budget", s: "adopté",
    source: { producteur: "Assemblée nationale", licence: "Licence ouverte", url: "https://assemblee-nationale.fr", releve_le: "2026-12-03" },
    groupes: [{ nom: "Groupe LFI", pour: 12, contre: 2, abstentions: null, positions: [{ nom: "Personne publique", email: "secret@example.fr" }] }] }]);
  assert.match(csv, /Groupe LFI/);
  assert.match(csv, /12,2,/);
  assert.doesNotMatch(csv, /Personne publique|secret@example\.fr/);
});

test("citation presse — source et date du relevé obligatoires", () => {
  const citation = genererCitationPresse({ commune: "Melun", depenseParHabitant: 2495, annee: 2025,
    source: { producteur_affiche: "OFGL", releve_le: "2026-12-03" } });
  assert.match(citation, /Melun/);
  assert.match(citation, /2.?495 €/);
  assert.match(citation, /OFGL, relevé du 3 décembre 2026/);
  assert.throws(() => genererCitationPresse({ commune: "Melun", depenseParHabitant: 2495, annee: 2025, source: {} }), TypeError);
});
