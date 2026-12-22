/* Le tri des sites de l'État (22/12/2026) : chaque ligne est gardée ou écartée avec sa raison ; aucune ne disparaît. */
import test from "node:test";
import assert from "node:assert/strict";
import { lireCsv, trier } from "../scripts/tri-sites-etat.mjs";
const T = "label_site,visibility,description,id_type_site,deleted,parked";
const D = "site-de-services-de-demarche-ou-teleprocedure-pour-les-citoyens";
test("tri : dormant, intranet, invisible, hors sujet et sans description sont écartés sous leur raison", () => {
  const L = lireCsv([T, `ants.gouv.fr,True,"Titres, permis",${D},False,False`, `vieux.gouv.fr,True,x,${D},False,True`, `cache.gouv.fr,False,x,${D},False,False`,
    `intranet.x.gouv.fr,True,x,${D},False,False`, "oise.gouv.fr,True,x,site-vitrine-institutionnelle,False,False", `muet.gouv.fr,True,,${D},False,False`].join("\n"));
  const { gardes, ecartes } = trier(L);
  assert.deepEqual(gardes, [{ site: "ants.gouv.fr", description: "Titres, permis", type: D }]);
  assert.deepEqual(ecartes, { "domaine dormant": 1, "non visible": 1, "adresse interne ou d'essai": 1, "type : site-vitrine-institutionnelle": 1, "sans description": 1 });
  assert.equal(gardes.length + Object.values(ecartes).reduce((a, b) => a + b, 0), L.length - 1);
});
test("une colonne renommée arrête le tri en la nommant", () => { assert.throws(() => trier(lireCsv("site,visibility\na,True")), /label_site/); });
