/* LA PREMIÈRE LIGNE D'UN RENDEZ-VOUS SE COMPREND EN 3 SECONDES (porteur, 22/12/2026, garde de la PR #169).
 * Mesuré à 390 px : « Discussion de la proposition de loi visant à mettre fin au… » coupait le sujet. Une règle fixe
 * retire les mots de procédure et RECOPIE le sujet ; elle n'écrit rien. La nature du texte (« Proposition de loi »)
 * reste devant : sans elle, un objectif annoncé par ses auteurs se lirait comme un fait. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { titreEnClair } from "../packages/core/src/index.js";

test("le sujet d'une loi vient juste après sa nature", () => {
  for (const [officiel, clair] of [
    ["Discussion de la proposition de loi visant à mettre fin au devoir conjugal", "Proposition de loi : mettre fin au devoir conjugal"],
    ["Suite de la discussion du projet de loi relatif à la protection des enfants.", "Projet de loi : protection des enfants"],
    ["Discussion, après engagement de la procédure accélérée, du projet de loi relatif au logement", "Projet de loi : logement"],
    ["Discussion de la proposition de loi organique visant à protéger les maires", "Proposition de loi organique : protéger les maires"],
    ["Discussion de la proposition de loi tendant à l'interdiction des démarches abusives", "Proposition de loi : interdiction des démarches abusives"],
  ]) assert.equal(titreEnClair(officiel), clair);
});

/* Trouvé par la CI du 22/12 sur les données du jour : ces formes étaient ignorées, ou leur phrase cassée (« moderniser et
   à rééquilibrer »). Le nom de la loi est alors recopié tel quel, sans raccourci. */
test("toute autre forme : le nom entier du texte est recopié, la phrase reste correcte", () => {
  for (const [officiel, clair] of [
    ["Discussion de la proposition de loi visant à moderniser et à rééquilibrer le fonctionnement du titre-restaurant", "Proposition de loi visant à moderniser et à rééquilibrer le fonctionnement du titre-restaurant"],
    ["Discussion du projet de loi visant la relance et la décentralisation du logement", "Projet de loi visant la relance et la décentralisation du logement"],
    ["Discussion du projet de loi portant diverses dispositions", "Projet de loi portant diverses dispositions"],
    ["Discussion de la proposition de loi visant à ce que chacun vote", "Proposition de loi visant à ce que chacun vote"],
    ["Discussion de la proposition de loi visant à la fois à informer et à protéger", "Proposition de loi visant à la fois à informer et à protéger"],
    ["Discussion du projet de loi de finances rectificative pour 2026", "Projet de loi de finances rectificative pour 2026"],
  ]) assert.equal(titreEnClair(officiel), clair);
});

/* Vérifié le 22/12/2026 (porteur : « neutres et exacts ») : un texte en discussion est un PROJET, jamais un budget
   adopté ; la loi de financement de la sécurité sociale n'a pas de portée budgétaire (vie-publique.fr), donc pas « budget ». */
test("les deux textes financiers portent un nom courant exact, la mission est recopiée", () => {
  assert.equal(titreEnClair("Suite de la discussion du projet de loi de finances pour 2027"), "Projet de budget de l'État pour 2027");
  assert.equal(titreEnClair("Discussion du projet de loi de financement de la sécurité sociale pour 2027"), "Projet de financement de la Sécurité sociale pour 2027");
  assert.equal(titreEnClair("PLF pour 2027 – Examen des amendements de séance sur la mission « Écologie, développement et mobilité durables » (et articles 81 et 82)"),
    "Projet de budget de l'État pour 2027 : Écologie, développement et mobilité durables");
});

test("hors règle : rien, le titre officiel reste seul (jamais deviné)", () => {
  for (const t of ["Questions au Gouvernement", "", null, "Audition de M. le ministre sur la proposition de loi visant à X",
    "Discussion de la proposition de loi X ; Suite de la discussion du projet de loi relatif à Y"]) assert.equal(titreEnClair(t), null, String(t));
});

test("sur les vrais intitulés publiés, le sujet est une recopie mot pour mot de la fin du titre officiel", () => {
  const lois = JSON.parse(fs.readFileSync(new URL("../data/scrutins.json", import.meta.url), "utf8")).scrutins
    .map(x => x.t.replace(/^l'ensemble (de la|du) /, "").replace(/ \((texte|première|nouvelle|lecture).*$/, "").replace(/\.$/, ""));
  for (const l of lois) {
    const officiel = (l.startsWith("projet") ? "Discussion du " : "Discussion de la ") + l, clair = titreEnClair(officiel);
    assert.ok(clair, `aucune ligne en clair pour « ${officiel} »`);
    const coupe = clair.indexOf(" : ");
    assert.ok(officiel.endsWith(coupe > 0 ? clair.slice(coupe + 3) : clair.charAt(0).toLowerCase() + clair.slice(1)), clair);
  }
});
