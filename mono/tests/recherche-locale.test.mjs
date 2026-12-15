/* LA RECHERCHE « CHEZ MOI » (V10 P0-2, 15/12/2026) : « école Melun » doit trouver les projets aidés de Melun.
 * Le test central échouait : la recherche demandait que TOUS les mots soient dans un même élément, et aucun
 * intitulé de projet ne contient le nom de sa commune. Le nom de la commune choisie désigne le lieu, pas le sujet. */
import test from "node:test";
import assert from "node:assert/strict";
import { motsDuSujet, projetsCommune, saisieDuSujet } from "../packages/core/src/index.js";

/* Intitulés tels que publiés par la DGCL (sans accents), relevé du 15/12/2026, Melun (77288). */
const paquet = { communes: {
  "77288": [
    { annee: 2024, dispositif: "DPV", intitule: "Mise en accessibilite de l'ecole maternelle Capucin", subvention: 73336, cout: 91670 },
    { annee: 2025, dispositif: "DPV", intitule: "Securisation et modernisation des espaces publics", subvention: 355705, cout: 444631 },
    { annee: 2025, dispositif: "DPV", intitule: "Equipement numerique des ecoles QPV", subvention: 117450, cout: 146813 },
  ],
  "77284": [{ annee: 2025, dispositif: "DETR", intitule: "Renovation de l'ecole", subvention: 1000 }],
} };

test("le nom de la commune choisie sort des mots du sujet", () => {
  assert.deepEqual(motsDuSujet("école Melun", "Melun"), ["ecole"]);
  assert.deepEqual(motsDuSujet("ecole a Saint-Denis", "Saint-Denis"), ["ecole", "a"]);
  assert.deepEqual(motsDuSujet("Melun", "Melun"), []);
  /* Le nom tapé en partie reste un mot du sujet : à Saint-Cyr-l'École, « école » cherche les écoles. */
  assert.deepEqual(motsDuSujet("école", "Saint-Cyr-l'École"), ["ecole"]);
  assert.deepEqual(motsDuSujet("ecole saint cyr l ecole", "Saint-Cyr-l'École"), []);
  /* Sans commune choisie, rien n'est retiré. */
  assert.deepEqual(motsDuSujet("école Melun", null), ["ecole", "melun"]);
});

test("« école Melun » trouve les projets d'école de Melun, et eux seuls", () => {
  const r = projetsCommune(paquet, "77288", { saisie: "école Melun", nomCommune: "Melun" });
  assert.deepEqual(r.map(p => p.intitule), ["Equipement numerique des ecoles QPV", "Mise en accessibilite de l'ecole maternelle Capucin"]);
});

test("jamais les projets d'une autre commune, jamais toute la liste pour le seul nom de la commune", () => {
  assert.equal(projetsCommune(paquet, "77288", { saisie: "Melun", nomCommune: "Melun" }).length, 0);
  assert.ok(projetsCommune(paquet, "77288", { saisie: "ecole", nomCommune: "Melun" }).every(p => !/^Renovation/.test(p.intitule)));
  assert.equal(projetsCommune(paquet, "99999", { saisie: "ecole", nomCommune: "X" }).length, 0);
  assert.equal(projetsCommune(null, "77288", { saisie: "ecole", nomCommune: "Melun" }).length, 0);
});

test("plusieurs mots : chacun au début d'un mot de l'intitulé", () => {
  assert.deepEqual(projetsCommune(paquet, "77288", { saisie: "numérique école", nomCommune: "Melun" }).map(p => p.annee), [2025]);
  assert.equal(projetsCommune(paquet, "77288", { saisie: "cole", nomCommune: "Melun" }).length, 0);
});

test("le sujet recopié garde les accents du lecteur, sans le nom de la commune", () => {
  assert.equal(saisieDuSujet("école Melun", "Melun"), "école");
  assert.equal(saisieDuSujet("  Melun   école  numérique ", "Melun"), "école numérique");
  assert.equal(saisieDuSujet("école", "Saint-Cyr-l'École"), "école");
});
