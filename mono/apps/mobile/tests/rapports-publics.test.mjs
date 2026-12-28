/* LES RAPPORTS PUBLICS, CÔTÉ LECTEUR (28/12/2026). Ici et non dans mono/tests : ce fichier de l'application a besoin de ses dépendances, que la
 * chaîne de collecte (outils/pipeline.sh) n'installe pas. */
import test from "node:test";
import assert from "node:assert/strict";
import { lireRapports } from "../../../scripts/collecte-rapports-publics.mjs";
import { ligneAttribution, editeursPour, filtrerRapports, dateRapport, typeLisible } from "../src/lib/rapports-publics.ts";

const N = "https://www.vie-publique.fr/rapport/", JOUR = "2026-12-28";
const r = (id, plus = {}) => ({ titre: `Rapport ${id}`, url: `${N}${id}?egn-publisher=dila_vp`, editeur: "Cour des comptes", type_rapport: ["rapport _activite"], date_diffusion: "2026-05-04", date_remise: "2026-05-01",
  auteur_moral: ["Cour des comptes"], auteur_physique: ["Camille Exemple"], thematique: ["Logement"], pagination: "120", presentation: "Texte long.", sommaire: "I. Partie", url_document: null, ...plus });

test("le type se lit en clair ; une date de remise est dite telle", () => {
  assert.equal(typeLisible(lireRapports([r("1-a")], { jour: JOUR }).entrees[0].k[0]), "Rapport d'activité");
  assert.equal(dateRapport(lireRapports([r("1", { date_diffusion: "0003-05-30", date_remise: "2023-05-30" })], { jour: JOUR }).entrees[0]), "remis le 30 mai 2023");
});
test("attribution de la DILA : producteur, licence, nom et date du fichier, adresse longue ; la recherche ignore les accents", () => {
  assert.equal(ligneAttribution({ producteur: "Vie-publique.fr/DILA", licence: "Licence Ouverte 2.0", url: "https://echanges.dila.gouv.fr/x.json", fichier: "x.json", maj: "2026-12-27" }),
    "Source : Vie-publique.fr/DILA — Licence Ouverte 2.0 · fichier x.json du 27 décembre 2026 · https://echanges.dila.gouv.fr/x.json");
  const { entrees } = lireRapports([r("1", { titre: "Évaluation de l'école" }), r("2")], { jour: JOUR });
  assert.equal(filtrerRapports(entrees, { q: "ecole evaluation" }).length, 0); assert.equal(filtrerRapports(entrees, { q: "evaluation de l'ecole" }).length, 1);
  assert.equal(filtrerRapports(entrees, { q: "de l\u2019école" }).length, 1, "l'apostrophe d'un iPhone");
  const variantes = [{ ...entrees[0], e: "Cour des Comptes" }, { ...entrees[1], e: "Cour des comptes" }];
  assert.equal(editeursPour(variantes, "cour").length, 1); assert.equal(filtrerRapports(variantes, { editeur: "Cour des comptes" }).length, 2, "un seul éditeur, tous ses rapports");
  assert.equal(filtrerRapports(entrees, { origine: "senat" }).length, 0);
});
