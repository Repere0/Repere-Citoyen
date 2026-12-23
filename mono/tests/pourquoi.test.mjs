/* « En quoi ça me concerne » (porteur, 23/12/2026) : tables fermées, neutres, muettes quand rien ne correspond. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cestQuoi, sujetDe } from "../packages/core/src/pourquoi.js";
test("la réunion est dite d'après le titre, sinon la catégorie publiée ; sinon rien", () => {
  assert.match(cestQuoi({ titre: 'Table ronde "Facturation électronique : premiers retours"', categorie: "Délégation" }), /plusieurs invités/);
  assert.match(cestQuoi({ titre: "Travaux des commissions semaine de contrôle", categorie: "Séance publique" }), /vérifie ce que fait le Gouvernement/);
  assert.match(cestQuoi({ titre: "Suite de la discussion du projet de loi de finances", categorie: "Séance publique" }), /peut encore changer/);
  assert.match(cestQuoi({ titre: "Questions au Gouvernement" }), /ministres/);
  assert.match(cestQuoi({ titre: "Réunion", categorie: "Commission des lois" }), /avant la séance/);
  for (const x of [null, {}, { titre: "Réunion" }]) assert.equal(cestQuoi(x), null);
});
test("le sujet : un seul thème, ce qu'il couvre ; aucun mot trouvé, aucun sujet", () => {
  assert.deepEqual(sujetDe({ titre: "Table ronde Mise en œuvre de l'EVAR-S (Enseignement à la vie affective)" }).theme, "Éducation");
  assert.equal(sujetDe({ titre: "Réunion du bureau" }), null);
});
test("aucun mot de jugement, de promesse ni d'effet supposé dans les phrases", () => {
  const s = fs.readFileSync("packages/core/src/pourquoi.js", "utf8").split("const REUNIONS")[1];
  for (const m of ["important", "enfin", "grave", "bonne nouvelle", "menace", "votre portefeuille", "vous allez", "historique", "scandale", "meilleur", "pire"]) assert.ok(!s.toLowerCase().includes(m), m);
});
