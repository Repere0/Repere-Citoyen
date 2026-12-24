/* LA COUVERTURE DE CHAQUE COMMUNE D'ÎLE-DE-FRANCE (porteur, 24/12/2026, Bloc 3) : quatre familles, quatre mots, une raison écrite. */
import test from "node:test";
import assert from "node:assert/strict";
import { couvertureCommune, FAMILLES_COUVERTURE, STATUTS_COUVERTURE } from "../packages/core/src/index.js";
import { construireCouverture } from "../scripts/couverture-idf.mjs";

const AUJ = "2026-12-24", complete = { maire: 1, exercices: [2023, 2024, 2025], projets: 4, delib: { n: 40, de: "2024-01-10", a: "2026-12-10", ecart: 70 } };
const lire = u => couvertureCommune({ ...complete, ...u }, 2025, AUJ);
test("tout publié et frais : couverture complète, sans raison", () => {
  const c = lire({}); assert.equal(c.statut, "complète"); assert.deepEqual(c.familles.map(f => f.raison), [null, null, null, null]);
  assert.deepEqual(FAMILLES_COUVERTURE.map(f => f.cle), ["elus", "budget", "projets", "deliberations"]);
});
test("sans délibérations ouvertes : partielle au total, indisponible pour cette famille, jamais masquée", () => {
  const c = lire({ delib: null }); assert.equal(c.statut, "partielle");
  assert.deepEqual([c.familles[3].statut, c.familles[3].raison], ["indisponible", "aucun jeu ouvert trouvé"]);
});
test("délibérations : moins de 12 mois, relevé ancien ou trou de plus de 120 jours, partielle et dite", () => {
  assert.match(lire({ delib: { n: 3, de: "2026-06-01", a: "2026-12-10", ecart: 40 } }).familles[3].raison, /moins de 12 mois/);
  assert.match(lire({ delib: { n: 3, de: "2015-06-01", a: "2021-07-01", ecart: 40 } }).familles[3].raison, /dernière publiée le 1er juillet 2021/);
  assert.match(lire({ delib: { n: 3, de: "2015-06-01", a: "2026-12-10", ecart: 200 } }).familles[3].raison, /200 jours sans/);
});
test("budget : trois exercices à la suite, dont le dernier publié", () => {
  assert.match(lire({ exercices: [2024, 2025] }).familles[1].raison, /2 exercices/);
  assert.match(lire({ exercices: [2021, 2022, 2025] }).familles[1].raison, /manque 2023, 2024/);
  assert.match(lire({ exercices: [2022, 2023, 2024] }).familles[1].raison, /2025 pas encore publié/);
  assert.equal(lire({ exercices: [] }).familles[1].statut, "indisponible");
});
test("absente du répertoire des élus : source en anomalie, et la commune entière avec", () => {
  const c = lire({ maire: 0 }); assert.equal(c.statut, "anomalie"); assert.match(c.familles[0].raison, /Répertoire national des élus/);
  assert.ok(Object.keys(STATUTS_COUVERTURE).includes(c.familles[0].statut));
});
test("aucun projet aidé publié est une réponse complète ; fichier des projets absent, une anomalie", () => {
  assert.equal(lire({ projets: 0 }).familles[2].statut, "complète"); assert.equal(lire({ projets: null }).familles[2].statut, "anomalie");
});
test("le fichier : toutes les communes, celles absentes du répertoire comprises ; l'écart le plus long est mesuré sur un an", () => {
  const f = { "departments/77.json": { communes: { 77288: { nom: "Melun", maire: { nom: "X" }, comptes: { 2024: [], 2025: [] } } }, manquantes: { 77021: "Barbey" } },
    "projets/77.json": { communes: { 77288: [{}, {}], 77021: [{}] } },
    "deliberations/77.json": { decisions: [{ insee: "77288", date: "2026-12-01" }, { insee: "77288", date: "2026-03-01" }, { insee: "77288", date: "2019-01-01" }, { epci: "2", date: "2026-01-01" }] } };
  const lire = n => { if (!f[n]) throw Object.assign(new Error(n), { code: "ENOENT" }); return f[n]; };
  const o = construireCouverture({ lire, departements: ["77", "95"], aujourdhui: AUJ });
  assert.equal(o.paris, null);
  assert.equal(o.exercice, 2025); assert.deepEqual(Object.keys(o.departements), ["77"]); assert.deepEqual(o.absents, ["95"]);
  assert.deepEqual(o.departements["77"]["77288"], { nom: "Melun", maire: 1, exercices: [2024, 2025], projets: 2, delib: { n: 3, de: "2019-01-01", a: "2026-12-01", ecart: 275 } });
  assert.deepEqual(o.departements["77"]["77021"], { nom: "Barbey", maire: 0, exercices: [], projets: 1, delib: null });
});

test("une commune sans maire à la source garde ses comptes et son député (Villecresnes, 24/12/2026)", async () => {
  const { fichesSansMaire } = await import("../scripts/extract-html.js");
  const paquets = new Map([["94", { communes: { 94016: { nom: "Cachan" } } }], ["01", { communes: {} }]]);
  const r = fichesSansMaire({ officiels: { noms: { 94016: "Cachan", 94075: "Villecresnes", 94999: "Sans rien", "01001": "Ailleurs" } }, paquets,
    comptes: { 94075: { ex: { 2025: [1] } }, "01001": { ex: {} } }, circos: { 94075: 3 }, beta: ["94"], interco: () => null });
  assert.deepEqual(r, ["94075"]);
  assert.deepEqual(paquets.get("94").communes["94075"], { nom: "Villecresnes", maire: null, adjoints: null, circo: 3, comptes: { 2025: [1] }, agglo: null, canton: null });
  assert.equal(paquets.get("94").communes["94016"].nom, "Cachan"); assert.ok(!paquets.get("94").communes["94999"] && !paquets.get("01").communes["01001"]);
});
