/* LE SUJET COURT D'UN RENDEZ-VOUS (porteur, 09/12/2026, calendrier simplifié : « l'essentiel visible immédiatement, le
 * titre officiel derrière un bouton »). Une RÈGLE FIXE, jamais une réécriture : on coupe, on abrège deux sigles
 * officiels, on ne rédige rien (CONTEXTE § 10 : pas de résumé écrit par une machine). Écrit avant le code. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { sujetCourt } from "../packages/core/src/index.js";

test("sujetCourt : deux sigles officiels, rien d'autre de réécrit", () => {
  assert.equal(sujetCourt("Examen du projet de loi de finances pour 2027"), "Examen du PLF 2027");
  assert.equal(sujetCourt("Suite de la discussion du projet de loi de financement de la sécurité sociale pour 2027"), "Suite de la discussion du PLFSS 2027");
});
test("sujetCourt : coupe au premier « : », tiret ou parenthèse", () => {
  assert.equal(sujetCourt("Commission des finances : audition de M. le ministre de l'économie"), "Commission des finances");
  assert.equal(sujetCourt("Questions au Gouvernement (séance de 15 heures)"), "Questions au Gouvernement");
  assert.equal(sujetCourt("Proposition de loi visant à protéger les locataires — deuxième lecture"), "Proposition de loi visant à protéger les locataires");
});
test("sujetCourt : huit mots au plus, coupure marquée « … »", () => {
  assert.equal(sujetCourt("Proposition de loi visant à renforcer la sécurité des personnes âgées dans les établissements"), "Proposition de loi visant à renforcer la sécurité…");
});
test("sujetCourt : un titre vide ou absent reste vide ; un titre court ne change pas", () => {
  assert.equal(sujetCourt(""), "");
  assert.equal(sujetCourt(null), "");
  assert.equal(sujetCourt("Séance publique."), "Séance publique");
});
test("sujetCourt : la coupure ne garde jamais un morceau d'un seul mot", () => {
  assert.equal(sujetCourt("Audition : M. Dupont"), "Audition : M. Dupont");
});
