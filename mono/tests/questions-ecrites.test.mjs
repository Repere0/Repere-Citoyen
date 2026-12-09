/* QUESTIONS ÉCRITES (porteur, 09/12/2026). Écrit AVANT le code.
 * Lecture des fichiers de l'Assemblée (échantillon au schéma des archives « questions »), découpage en lots, filtre. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { filtrerQuestions } from "../packages/core/src/index.js";
import { lireQuestion } from "../scripts/questions-an.mjs";

const FIX = path.resolve("tests/fixtures/questions-ecrites");

test("lireQuestion : auteur, ministère, date de publication, texte de la question et de la réponse", () => {
  const d = JSON.parse(fs.readFileSync(path.join(FIX, "json/question/QANR5L17QE1001.json"), "utf8")).question;
  const q = lireQuestion(d, new Map([["PA900002", "Bruno Martin"]]));
  assert.equal(q.uid, "QANR5L17QE1001");
  assert.equal(q.n, "1001");
  assert.equal(q.auteur.nom, "Bruno Martin");
  assert.equal(q.ministere, "Ministère de l'éducation nationale");
  assert.equal(q.ministereCourt, "Éducation nationale");
  assert.equal(q.d, "2026-02-02");
  assert.match(q.question, /fermetures de classes/);
  assert.match(q.reponse, /Le Gouvernement répond/);
  assert.equal(q.rubrique, "enseignement");
  assert.equal(q.analyse, "Fermetures de classes en zone rurale");
  assert.equal(q.url, "https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE1001");
});

test("lireQuestion : sans réponse publiée, la réponse vaut null (jamais une chaîne vide)", () => {
  const d = JSON.parse(fs.readFileSync(path.join(FIX, "json/question/QANR5L17QE1003.json"), "utf8")).question;
  assert.equal(lireQuestion(d, new Map()).reponse, null);
  assert.equal(lireQuestion(d, new Map()).auteur.nom, null);
});

test("collecte-questions-ecrites.mjs : au moins 10 questions lues, en lots, avec un index et sa source", () => {
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "qe-"));
  execFileSync("node", ["scripts/collecte-questions-ecrites.mjs", sortie, path.join(FIX, "json"), path.join(FIX, "acteur")], { stdio: "pipe" });
  const index = JSON.parse(fs.readFileSync(path.join(sortie, "questions-ecrites-index.json"), "utf8"));
  assert.equal(index.total, 12);
  assert.ok(index.questions.length >= 10);
  assert.ok(index.source.producteur_affiche && index.source.licence && index.source.url && index.source.releve_le);
  const q = index.questions.find(x => x.uid === "QANR5L17QE1001");
  assert.deepEqual(Object.keys(q).sort(), ["analyse", "auteur", "d", "lot", "ministere", "n", "rep", "rubrique", "uid"]);
  assert.equal(q.rep, true);
  assert.equal(q.ministere, "Éducation nationale", "dans la liste, le nom court du ministère");
  const lot = JSON.parse(fs.readFileSync(path.join(sortie, "questions-ecrites", "0000.json"), "utf8"));
  assert.equal(lot.questions.length, 12);
  assert.ok(lot.questions.every(x => "question" in x && "reponse" in x));
  assert.equal(lot.source.releve_le, index.source.releve_le);
});

test("collecte-questions-ecrites.mjs : une archive vide échoue (ne remplace jamais un relevé par du vide)", () => {
  const vide = fs.mkdtempSync(path.join(os.tmpdir(), "qe-vide-"));
  assert.throws(() => execFileSync("node", ["scripts/collecte-questions-ecrites.mjs", vide, vide, vide], { stdio: "pipe" }));
  assert.equal(fs.existsSync(path.join(vide, "questions-ecrites-index.json")), false);
});

test("filtrerQuestions : par député, par ministère, par mot-clé, sans accents ni casse", () => {
  const liste = [
    { uid: "1", n: "1", auteur: { nom: "Anne Durand" }, ministere: "Santé", rubrique: "santé", analyse: "Déserts médicaux" },
    { uid: "2", n: "2", auteur: { nom: "Bruno Martin" }, ministere: "Transports", rubrique: "transports ferroviaires", analyse: "Retards du RER D" },
    { uid: "3", n: "3", auteur: { nom: "Anne Durand" }, ministere: "Intérieur", rubrique: "sécurité publique", analyse: "Effectifs de police" },
  ];
  assert.deepEqual(filtrerQuestions(liste, "durand").map(x => x.uid), ["3", "1"]);
  assert.deepEqual(filtrerQuestions(liste, "interieur").map(x => x.uid), ["3"]);
  assert.deepEqual(filtrerQuestions(liste, "deserts medicaux").map(x => x.uid), ["1"]);
  assert.deepEqual(filtrerQuestions(liste, "rer").map(x => x.uid), ["2"]);
  assert.deepEqual(filtrerQuestions(liste, "durand police").map(x => x.uid), ["3"]);
  assert.deepEqual(filtrerQuestions(liste, "").map(x => x.uid), ["3", "2", "1"], "sans saisie : les plus récentes d'abord (ordre du fichier, inversé)");
  assert.equal(filtrerQuestions(liste, "", 2).length, 2);
});

test("adresses : l'index et les lots des questions écrites ; un lot absent ne devient jamais 0000", async () => {
  const c = await import("../packages/data-utils/src/client.js");
  assert.match(c.adresseQuestionsEcritesIndex(), /\/questions-ecrites-index\.json$/);
  assert.match(c.adresseQuestionEcriteLot(3), /\/questions-ecrites\/0003\.json$/);
  for (const absent of [null, "", "   ", -1, 1.5]) assert.throws(() => c.adresseQuestionEcriteLot(absent), /invalide/);
  assert.equal(typeof c.chargerQuestionsEcritesIndex, "function");
  assert.equal(typeof c.chargerQuestionEcriteLot, "function");
});

test("texteSansBalises : aucune balise ne survit, même imbriquée ; « &amp;lt; » n'est décodé qu'une fois", async () => {
  const { texteSansBalises } = await import("../packages/core/src/index.js");
  assert.equal(texteSansBalises("<p>Bonjour&nbsp;Madame</p><br/>la ministre"), "Bonjour Madame\n\nla ministre");
  assert.doesNotMatch(texteSansBalises("<scr<script>ipt>alert(1)</script>"), /<script/i);
  assert.equal(texteSansBalises("A &amp;lt; B"), "A &lt; B");
  assert.equal(texteSansBalises("l&#39;Assemblée &quot;nationale&quot; &amp; le S&eacute;nat"), "l'Assemblée \"nationale\" & le S&eacute;nat");
  assert.equal(texteSansBalises(""), null);
  assert.equal(texteSansBalises(null), null);
});
