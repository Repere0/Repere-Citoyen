/* PARIS EN 17 UNITÉS (porteur, 24/12/2026) : Paris Centre (1er à 4e), puis 5e à 20e. Budgets votés, conseils, adresses. */
import test from "node:test";
import assert from "node:assert/strict";
import * as core from "../packages/core/src/index.js";
import { budgetsParUnite, uniteDuLibelle } from "../scripts/collecte-paris-budgets.mjs";
import { conseilsParSecteur, lireCsv } from "../scripts/collecte-paris-arrondissements.mjs";

test("17 unités ; les 1er à 4e mènent à Paris Centre", () => {
  assert.equal(core.UNITES_PARIS.length, 17);
  assert.deepEqual([1, 2, 4, 5, 20].map(core.uniteParis), [1, 1, 1, 5, 20]); assert.equal(core.uniteParis(21), null);
  assert.deepEqual([1, 5, 20].map(core.slugUnite), ["paris-centre", "paris-5", "paris-20"]);
  assert.deepEqual([1, 11].map(core.nomUnite), ["Paris Centre", "Paris 11e"]);
});
test("l'adresse après le « # » : paris-centre, paris-11, paris-11e, paris-3 ; jamais une devinette", () => {
  assert.deepEqual(["#paris-centre", "#paris-11", "paris-11e", "#paris-3", "#paris-1er"].map(core.uniteDeLAncre), [1, 11, 11, 1, 1]);
  for (const h of ["#paris", "#paris-75", "#paris-0", "#paris-21", "#melun", "", null, "#paris-11/2024"]) assert.equal(core.uniteDeLAncre(h), null, String(h));
});
const L = (a, total, plus = {}) => ({ exercice_comptable: "2023-01-01T00:00:00+00:00", arrondissement: a, section_budgetaire_i_f: "Fonctionnement", type_du_vote: "Budget Primitif", total, ...plus });
const TOUS = ["Mairie Paris Centre", ...Array.from({ length: 16 }, (_, i) => `Mairie ${i + 5}ème`)];
test("libellés réels du portail", () => { assert.deepEqual(["Mairie Paris Centre", "Mairie 5ème", "Mairie 20ème", "Mairie 1er", "Autre"].map(uniteDuLibelle), [1, 5, 20, null, null]); });
test("la dernière année complète, budget primitif seul ; une année à 16 unités est écartée", () => {
  const an = (y, l) => l.map(x => ({ ...x, exercice_comptable: `${y}-01-01T00:00:00+00:00` }));
  const r = budgetsParUnite([...TOUS.map(a => L(a, 100)), L("Mairie 5ème", 7, { section_budgetaire_i_f: "Investissement" }), L("Mairie 5ème", 999, { type_du_vote: "Budget Suppl." }),
    ...an(2024, TOUS.slice(1).map(a => L(a, 500))), ...an(2022, TOUS.map(a => L(a, 50)))]);
  assert.equal(r.exercice, 2023); assert.deepEqual(r.unites["5"], { fonctionnement: 100, investissement: 7, total: 107 }); assert.equal(Object.keys(r.unites).length, 17);
  assert.deepEqual(r.ecartees, [2024]); assert.equal(budgetsParUnite([L("Mairie 5ème", 1)]), null);
});
test("conseils : par secteur, ordre alphabétique, fonction accordée, Conseil de Paris par nom ET date de naissance ; la date n'est pas gardée", () => {
  const T = "Libellé du secteur;Nom de l'élu;Prénom de l'élu;Date de naissance;Libellé de la fonction";
  const c = lireCsv([T, ...Array.from({ length: 16 }, (_, i) => `Paris ${i + 5}Eme Secteur;MAIRE${i + 5};A;01/01/1960;Maire d'arrondissement`),
    "Paris 1Er Secteur;ZED;Bea;02/02/1970;", "Paris 1Er Secteur;ABEL;Cy;03/03/1980;Maire d'arrondissement", "Lyon 5Eme Secteur;X;Y;01/01/1990;"].join("\n"));
  const cp = lireCsv(["Code de la commune;Nom de l'élu;Prénom de l'élu;Date de naissance", "75056;ZED;Bea;02/02/1970", "75056;ABEL;Cy;09/09/1999", "77288;MAIRE5;A;01/01/1960"].join("\n"));
  const r = conseilsParSecteur(c, cp);
  assert.deepEqual(r.par["1"], [{ nom: "Cy ABEL", fonction: "Maire d'arrondissement" }, { nom: "Bea ZED", fonction: "Conseiller(ère) d'arrondissement", conseil_de_paris: true }]);
  assert.equal(Object.keys(r.par).length, 17); assert.ok(!/19[6-9]0/.test(JSON.stringify(r.par)));
  assert.equal(conseilsParSecteur(lireCsv(T + "\nParis 5Eme Secteur;A;B;01/01/1960;"), cp).par, null, "moins de 17 secteurs : rien");
});
test("couverture d'une unité : trois familles, jamais les projets ; un budget de 2023 lu en 2026 est partiel et le dit", () => {
  const u = { nom: "Paris 11e", maire: 1, conseil: 33, budget: 2023 }, c = core.couvertureArrondissement(u, "2026-12-24");
  assert.deepEqual(c.familles.map(f => [f.cle, f.statut]), [["elus", "complète"], ["budget", "partielle"], ["deliberations", "indisponible"]]);
  assert.match(c.familles[1].raison, /dernier budget voté en données ouvertes : 2023/); assert.match(c.familles[2].raison, /PDF/); assert.equal(c.statut, "partielle");
  assert.equal(core.couvertureArrondissement({ ...u, budget: 2026 }, "2026-12-24").familles[1].statut, "complète");
  assert.match(core.couvertureArrondissement({ ...u, budget: null }, "2026-12-24").familles[1].raison, /non publiée/);
  assert.equal(core.couvertureArrondissement({ ...u, maire: 0 }, "2026-12-24").statut, "anomalie");
});
