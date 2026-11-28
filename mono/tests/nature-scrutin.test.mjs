/* NATURE D'UN SCRUTIN (28/11/2026, retour du testeur William A. : « trier les votes par type »).
 * La source (Assemblée nationale, typeVote) ne dit que le type de SCRUTIN (ordinaire, solennel, motion de censure),
 * pas ce qui est voté. La nature se lit dans le début du titre officiel, que l'Assemblée rédige toujours de la même
 * façon. Un titre qui ne suit aucun modèle connu va dans « Autres », jamais dans une catégorie devinée. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { natureDuScrutin, NATURES_SCRUTIN } from "../packages/core/src/index.js";

const cas = [
  ["l'ensemble du projet de loi visant à offrir des réponses immédiates aux phénomènes troublant l'ordre public (première lecture).", "texte"],
  ["l'ensemble de la proposition de loi pour une montagne vivante et souveraine (texte de la commission mixte paritaire).", "texte"],
  ["la première partie du projet de loi de finances pour 2027 (première lecture).", "texte"],
  ["la proposition de loi organique visant à adapter l'autorité judiciaire (première lecture).", "texte"],
  ["l'article 3 du projet de loi relatif à la simplification (première lecture).", "article"],
  ["l'article premier de la proposition de loi visant à protéger les mineurs.", "article"],
  ["l'amendement n° 1234 de M. Jean Dupont après l'article 5 du projet de loi de finances pour 2027 (première lecture).", "amendement"],
  ["les amendements identiques n° 12 de Mme Durand et n° 45 de M. Martin à l'article 2 du projet de loi.", "amendement"],
  ["Le sous-amendement n° 2 de Mme Perrine Goulet à l'amendement n° 1 du Gouvernement de rétablissement de l'article 3.", "sous-amendement"],
  ["les sous-amendements identiques n° 7 et n° 8 à l'amendement n° 3 du Gouvernement.", "sous-amendement"],
  ["la motion de rejet préalable déposée par M. Jean Dupont sur le projet de loi relatif à l'énergie.", "motion"],
  ["la motion de censure déposée en application de l'article 49, alinéa 3, de la Constitution.", "motion"],
  ["la déclaration du Gouvernement suivie d'un débat, en application de l'article 50-1 de la Constitution.", "autre"],
  ["la proposition de résolution européenne relative à l'agriculture.", "autre"],
  ["", "autre"],
];

test("nature d'un scrutin — lue dans le début du titre officiel", () => {
  for (const [titre, attendu] of cas) assert.equal(natureDuScrutin(titre), attendu, titre);
});

test("nature d'un scrutin — des catégories fixes, « Tous » d'abord, « Autres » en dernier, aucune vide de libellé", () => {
  assert.deepEqual(NATURES_SCRUTIN.map(n => n.cle), ["tous", "texte", "article", "amendement", "sous-amendement", "motion", "autre"]);
  for (const n of NATURES_SCRUTIN) assert.ok(n.libelle && n.libelle.length <= 20, n.cle);
  assert.ok(Object.isFrozen(NATURES_SCRUTIN));
});
