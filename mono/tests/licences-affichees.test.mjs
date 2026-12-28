/* LA LICENCE ET L'ADRESSE AFFICHÉES SONT CELLES DE LA FICHE OFFICIELLE (porteur, 28/12/2026, « P0 vérité »).
 * Fiches data.gouv.fr relues le 28/12/2026 : Répertoire national des élus, lov2 ; circonscriptions, fr-lo, nouvelle adresse ;
 * annuaire de l'administration, fr-lo (sans numéro de version). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const lire = f => fs.readFileSync(f, "utf8"), app = lire("../app_repere_v18_20.html");
const MORTE = "datasets/circonscriptions-legislatives-table-de-correspondance/";

test("Répertoire national des élus : Licence Ouverte 2.0 partout, plus aucune mention ODbL", () => {
  assert.match(app, /window\.REPERE_RNE = \{"v":1,"meta":\{"licence":"Licence Ouverte 2\.0"/);
  for (const [f, t] of [["app", app], ["Sources.jsx", lire("apps/web/src/routes/Sources.jsx")]]) assert.doesNotMatch(t, /ODbL/, f);
  assert.match(lire("../outils/rne.py"), /"licence": "Licence Ouverte 2\.0"/);
});
test("circonscriptions : l'adresse morte (404) n'est plus écrite nulle part", () => {
  for (const f of ["../outils/circos.py", "../outils/circos.json"]) assert.ok(!lire(f).includes(MORTE), f);
  assert.ok(!app.includes(MORTE)); assert.match(app, /"source_url":"https:\/\/www\.data\.gouv\.fr\/datasets\/circonscriptions-legislatives-table-de-correspondance-des-communes-/);
});
test("annuaire de l'administration : la fiche ne donne pas de version, Repère non plus", () => {
  assert.match(lire("scripts/collecte-sites-mairies.mjs"), /licence: "Licence Ouverte", url: API/);
});
/* 28/12/2026 : la correction de la licence a oublié cette copie. La collecte l'a régénérée, le bot a refusé un chemin hors de sa liste, rien n'a été publié. */
test("le découpage gardé dans Git porte les mêmes sources que le fichier autonome", () => {
  for (const [bloc, f] of [["RNE", "rne"], ["OFGL", "ofgl"]]) {
    const meta = JSON.stringify(JSON.parse(lire(`../site_donnees/${f}/socle.json`)).meta);
    assert.ok(app.includes(`window.REPERE_${bloc} = {"v":1,"meta":${meta}`), `site_donnees/${f}/socle.json : relancer outils/decouper.py`);
  }
});
