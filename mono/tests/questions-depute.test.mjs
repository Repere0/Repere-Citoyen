/* LES QUESTIONS ÉCRITES D'UN DÉPUTÉ, SUR SA FICHE (porteur, 15/12/2026, phase 1.1 du V8). Écrit AVANT le code.
 * Mesuré : les 20 564 questions écrites étaient collectées, mais l'index ne gardait que le NOM de l'auteur. La fiche
 * d'un député ne pouvait pas les retrouver sans comparer des noms (homonymes, accents, particules).
 * Propriétés gardées :
 *   1. chaque entrée de l'index porte l'identifiant de l'Assemblée de son auteur (PA…), celui de la source ;
 *   2. questionsDuDepute ne rend QUE les questions de cet identifiant, des plus récentes aux plus anciennes, et le
 *      total vrai même au-delà de la limite d'affichage ;
 *   3. sans identifiant, ou pour un député sans question, rien d'inventé : une liste vide et un total de 0. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { questionsDuDepute } from "../packages/core/src/index.js";

const FIX = path.resolve("tests/fixtures/questions-ecrites");

function indexDesFixtures() {
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "qed-"));
  execFileSync("node", ["scripts/collecte-questions-ecrites.mjs", sortie, path.join(FIX, "json"), path.join(FIX, "acteur")], { stdio: "pipe" });
  return JSON.parse(fs.readFileSync(path.join(sortie, "questions-ecrites-index.json"), "utf8"));
}

test("l'index porte l'identifiant de l'auteur, relu dans le fichier brut de chaque question", () => {
  const index = indexDesFixtures();
  /* Contrôle indépendant : l'identifiant attendu est relu dans les fichiers de l'Assemblée, pas dans le script. */
  const brut = new Map();
  for (const f of fs.readdirSync(path.join(FIX, "json/question"))) {
    let d; try { d = JSON.parse(fs.readFileSync(path.join(FIX, "json/question", f), "utf8")).question; } catch { continue; } /* l'échantillon contient un fichier illisible, exprès */
    if (!d || !d.uid) continue;
    const r = d.auteur && d.auteur.identite && d.auteur.identite.acteurRef;
    brut.set(String(d.uid), (Array.isArray(r) ? r[0] : r) || null);
  }
  const sansRef = index.questions.filter(q => brut.get(q.uid) && !(q.auteur && q.auteur.ref));
  assert.deepEqual(sansRef.map(q => q.uid), [], "questions sans identifiant d'auteur dans l'index");
  for (const q of index.questions) assert.equal(q.auteur.ref ?? null, brut.get(q.uid) ?? null, `question ${q.uid} : identifiant`);
});

test("questionsDuDepute : les seules questions de ce député, des plus récentes aux plus anciennes, avec le total vrai", () => {
  const index = indexDesFixtures();
  const ref = index.questions.find(q => q.auteur && q.auteur.ref).auteur.ref;
  const attendues = index.questions.filter(q => q.auteur && q.auteur.ref === ref);
  const r = questionsDuDepute(index, ref, 1);
  assert.equal(r.total, attendues.length, "le total compte toutes ses questions");
  assert.equal(r.questions.length, Math.min(1, attendues.length));
  assert.ok(r.questions.every(q => q.auteur.ref === ref), "une question d'un autre député est sortie");
  const toutes = questionsDuDepute(index, ref, 100).questions;
  assert.deepEqual(toutes.map(q => q.d), [...toutes.map(q => q.d)].sort().reverse(), "pas des plus récentes aux plus anciennes");
});

test("questionsDuDepute : sans identifiant ou sans question, une liste vide et 0, jamais une question devinée", () => {
  const index = indexDesFixtures();
  assert.deepEqual(questionsDuDepute(index, undefined, 5), { total: 0, questions: [] });
  assert.deepEqual(questionsDuDepute(index, "PA000000", 5), { total: 0, questions: [] });
  assert.deepEqual(questionsDuDepute(null, "PA900002", 5), { total: 0, questions: [] });
});
