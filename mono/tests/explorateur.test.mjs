// Explorateur (porteur, 09/12/2026, lot 3 de la V2) : série des comptes publiés et recherche documentaire sans IA.
import { test } from "node:test";
import assert from "node:assert/strict";
import { serieBudget, rechercheDocumentaire, extrait, AGREGAT_MEDIANE } from "../packages/core/src/index.js";

/* [population, m0, hab0, m1, hab1, ...] : recettes (0), dépenses totales (1), dette (2). */
const fiche = { comptes: { "2021": [100, 1, 10, 2, 20, 3, 30], "2024": [100, 1, 11, 2, 22, null, null], "2025": [100, 1, 12, null, null, 4, 40] } };
/* V10.1 P1-4 (15/12/2026, décision du porteur) : la médiane est celle de la strate (100 habitants : moins de 500). */
const strate = { cle: "0-499", libelle: "de moins de 500 habitants" };
const idf = { exercices: { "2021": { mediane: 999, n: 1250, strates: { "0-499": { mediane: 19, n: 270, total: 270 } } },
  "2024": { mediane: 999, n: 1250, strates: { "0-499": { mediane: 25, n: 271, total: 271 } } } } };

test("série : les exercices publiés seulement, jamais une année inventée ; la médiane DE LA STRATE, pour les dépenses totales seulement", () => {
  assert.deepEqual(serieBudget(fiche, AGREGAT_MEDIANE, idf, "77001"), [
    { an: "2021", commune: 20, mediane: 19, n: 270, strate: { ...strate } },
    { an: "2024", commune: 22, mediane: 25, n: 271, strate: { ...strate } },
  ]);
  /* Sans médiane de strate publiée : null, jamais un repli sur la médiane brute de la région (999). */
  const sansStrates = { exercices: { "2021": { mediane: 999, n: 1250 } } };
  assert.equal(serieBudget(fiche, AGREGAT_MEDIANE, sansStrates, "77001")[0].mediane, null);
  /* La dette : pas de médiane pré-calculée, et 2024 n'est pas publiée. */
  assert.deepEqual(serieBudget(fiche, 2, idf).map(p => [p.an, p.commune, p.mediane]), [["2021", 30, null], ["2025", 40, null]]);
  assert.deepEqual(serieBudget(null, 1, idf), []);
});

const deliberations = [
  { id: "a", date: "2025-03-10", sujet: "Vote du budget primitif 2025", matiere: null, lien_source: "https://exemple.fr/a.pdf" },
  { id: "b", date: "2024-06-02", sujet: "Modification du plan local d'urbanisme", matiere: null, lien_source: null },
  { id: "c", date: "2025-01-15", sujet: "Création de postes d'agents à l'école", matiere: null, lien_source: null },
];
const scrutins = [{ n: "4012", d: "2025-02-01", t: "Projet de loi de finances pour 2025 (vote solennel sur l'ensemble du budget)" }];

test("recherche : chaque mot tapé commence un mot du texte, sans accents ; date décroissante ; votes et délibérations", () => {
  const r = rechercheDocumentaire({ saisie: "budg", deliberations, scrutins });
  assert.deepEqual(r.resultats.map(x => [x.sorte, x.cle]), [["deliberation", "a"], ["vote", "4012"]]);
  assert.equal(r.resultats[0].lien, "https://exemple.fr/a.pdf");
  assert.equal(rechercheDocumentaire({ saisie: "ecole", deliberations, scrutins }).total, 1);
  assert.equal(rechercheDocumentaire({ saisie: "dget", deliberations, scrutins }).total, 0);
});

test("tolérance (porteur, 10/12/2026) : casse, accents, pluriel, faute de frappe ; jamais le milieu d'un mot", () => {
  const d = [{ id: "x", date: "2025-01-01", sujet: "Décision modificative BUDGÉTAIRE n° 2" }, { id: "y", date: "2025-01-02", sujet: "Vote des budgets annexes" }];
  for (const saisie of ["budget", "BUDGET", "Budgét", "budjet", "budgetaire"]) {
    assert.ok(rechercheDocumentaire({ saisie, deliberations: d }).total >= 1, saisie);
  }
  assert.equal(rechercheDocumentaire({ saisie: "budget", deliberations: d }).total, 2);
  assert.equal(rechercheDocumentaire({ saisie: "dget", deliberations: d }).total, 0);
});

test("équivalence écrite : « budget » trouve aussi la loi de finances (l'Assemblée n'écrit pas « budget »), et le dit", () => {
  const sc = [{ n: "1", d: "2025-10-20", t: "l'ensemble du projet de loi de finances pour 2026" }, { n: "2", d: "2025-10-21", t: "la motion de rejet" }];
  const r = rechercheDocumentaire({ saisie: "budget", scrutins: sc });
  assert.deepEqual(r.resultats.map(x => x.cle), ["1"]);
  assert.deepEqual(r.equivalences, [["budget", "finances"]]);
  assert.equal(rechercheDocumentaire({ saisie: "motion", scrutins: sc }).equivalences.length, 0);
});

test("filtres : l'année, puis le thème (règle fixe des délibérations)", () => {
  assert.equal(rechercheDocumentaire({ saisie: "budget", annee: "2024", deliberations, scrutins }).total, 0);
  assert.deepEqual(rechercheDocumentaire({ saisie: "plan", theme: "urbanisme", deliberations, scrutins }).resultats.map(x => x.cle), ["b"]);
  assert.equal(rechercheDocumentaire({ saisie: "plan", theme: "budget", deliberations, scrutins }).total, 0);
});

test("une saisie vide ou d'une lettre ne liste rien (jamais tout le paquet)", () => {
  assert.equal(rechercheDocumentaire({ saisie: "", deliberations, scrutins }).total, 0);
  assert.equal(rechercheDocumentaire({ saisie: "b", deliberations, scrutins }).total, 0);
});

test("extrait : le texte publié, coupé autour du mot trouvé, la coupe signalée", () => {
  assert.equal(extrait("Court", "court"), "Court");
  const long = "Préambule ".repeat(40) + "convention de mutualisation " + "suite ".repeat(40);
  const e = extrait(long, "mutualisation");
  assert.ok(e.length <= 186 && e.startsWith("… ") && e.endsWith(" …") && /mutualisation/.test(e), e);
});
