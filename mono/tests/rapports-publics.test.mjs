/* LES RAPPORTS PUBLICS (28/12/2026) : ce que la collecte garde, écarte et rapproche. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { decouper, familles, lireRapports, numeroSenat, numerosDuSenat } from "../scripts/collecte-rapports-publics.mjs";
import { ligneAttribution, editeursPour, filtrerRapports, dateRapport, typeLisible } from "../apps/mobile/src/lib/rapports-publics.ts";

const N = "https://www.vie-publique.fr/rapport/", JOUR = "2026-12-28";
const r = (id, plus = {}) => ({ titre: `Rapport ${id}`, url: `${N}${id}?egn-publisher=dila_vp`, editeur: "Cour des comptes", type_rapport: ["rapport _activite"], date_diffusion: "2026-05-04", date_remise: "2026-05-01",
  auteur_moral: ["Cour des comptes"], auteur_physique: ["Camille Exemple"], thematique: ["Logement"], pagination: "120", presentation: "Texte long.", sommaire: "I. Partie", url_document: null, ...plus });

test("seules les métadonnées sont gardées : ni texte du rapport, ni nom de personne, ni traceur dans l'adresse", () => {
  const { entrees: [x] } = lireRapports([r("1-a")], { jour: JOUR });
  assert.deepEqual(x, { t: "Rapport 1-a", d: "2026-05-04", e: "Cour des comptes", k: ["rapport_activite"], h: ["Logement"], p: 120, f: ["cdc"], u: "1-a" });
  assert.equal(typeLisible(x.k[0]), "Rapport d'activité");
});
test("une date impossible laisse la place à la date de remise, dite telle ; sans date possible, le rapport est écarté et compté", () => {
  const { entrees, bilan } = lireRapports([r("1", { date_diffusion: "0003-05-30", date_remise: "2023-05-30" }), r("2", { date_diffusion: "2109-02-12", date_remise: null }), r("3", { date_diffusion: null, date_remise: null })], { jour: JOUR });
  assert.equal(entrees.length, 1); assert.equal(bilan.sansDate, 2);
  assert.equal(dateRapport(entrees[0]), "remis le 30 mai 2023");
});
test("Sénat : le rapprochement se fait par le numéro officiel, jamais par le titre", () => {
  const doc = n => ({ url_document: `https://www.senat.fr/notice-rapport/2025/${n}-notice.html`, editeur: "Sénat ", auteur_moral: ["Sénat. Commission des finances"] });
  const { entrees, bilan } = lireRapports([r("1", doc("r25-949")), r("2", doc("r25-94")), r("3", { ...doc("r25-943-1"), titre: "Rapport 1" })], { jour: JOUR, dejaSenat: new Set(["r25-949"]) });
  assert.deepEqual(entrees.map(x => x.u), ["3", "2"]); assert.equal(bilan.senat, 1);
  assert.equal(numeroSenat("https://www.senat.fr/notice-rapport/2025/r25-943-1-notice.html"), numeroSenat("http://www.senat.fr/rap/r25-943/r25-943.html"));
  assert.equal(numeroSenat("https://www.senat.fr/notice-rapport/2019/r19-535-2-notice.html"), "r19-535-2", "un autre tome n'est pas un doublon");
  assert.equal(numeroSenat("https://ailleurs.example/r25-943.html"), null);
});
test("les numéros déjà connus sont lus dans les fichiers des travaux du Sénat, commissions d'enquête comprises", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "rap-")); assert.equal(numerosDuSenat(d).size, 0, "sans travaux : aucun");
  fs.mkdirSync(path.join(d, "senat/travaux"), { recursive: true });
  const e = (f, u) => fs.writeFileSync(path.join(d, "senat/travaux", f), JSON.stringify({ entrees: [{ url: u }] }));
  e("rapports-2026.json", "https://www.senat.fr/rap/r25-100/r25-100.html"); e("enquetes.json", "https://www.senat.fr/notice-rapport/2025/r25-632-1-notice.html"); e("textes-2026.json", "https://www.senat.fr/rap/l25-1/l25-1.html");
  assert.deepEqual([...numerosDuSenat(d)].sort(), ["r25-100", "r25-632"]);
});
test("origines : d'après l'éditeur et les auteurs publiés ; deux institutions, deux origines", () => {
  assert.deepEqual(familles(["Sénat : Assemblée nationale"]), ["an", "senat"]);
  assert.deepEqual(familles(["Ministère de la justice", "Inspection générale de la justice"]), ["inspection", "gouv"]);
  assert.deepEqual(familles(["Banque de France"]), ["autres"]);
  assert.deepEqual(familles(["Conseil général des ponts et chaussées"]), ["inspection"]); assert.deepEqual(familles(["FRANCE. Ministère de l'équipement"]), ["gouv"]);
});
test("un fichier par année, les années anciennes ensemble, l'ordre du plus récent au plus ancien", () => {
  const { entrees } = lireRapports([r("1", { date_diffusion: "1967-01-01" }), r("2", { date_diffusion: "1994-03-01" }), r("3"), r("4", { date_diffusion: "2026-11-01" }), r("4")], { jour: JOUR });
  const f = decouper(entrees, { source: {}, jour: JOUR, senat: 0 });
  assert.deepEqual(f["rapports-publics/index.json"].annees, [2026, 1994]);
  assert.deepEqual(f["rapports-publics/2026.json"].entrees.map(x => x.u), ["4", "3"]);
  assert.deepEqual(f["rapports-publics/1994.json"].entrees.map(x => x.u), ["2", "1"]);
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
