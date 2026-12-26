/* L'INDEX DES QUESTIONS ÉCRITES, DÉCOUPÉ (porteur, 22/12/2026 : 1,1 Mo compressé d'un coup, mesuré par poids-donnees). La tête
   porte les plus récentes ; les tranches portent tout. Réunies, elles redonnent l'index entier, sans perte ni doublon. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import * as client from "../packages/data-utils/src/client.js";
const FIX = path.resolve("tests/fixtures/questions-ecrites");
const produire = (...o) => { const s = fs.mkdtempSync(path.join(os.tmpdir(), "qt-")); execFileSync("node", ["scripts/collecte-questions-ecrites.mjs", s, path.join(FIX, "json"), path.join(FIX, "acteur"), ...o], { stdio: "pipe" }); return s; };
const lire = (s, f) => JSON.parse(fs.readFileSync(path.join(s, f), "utf8"));

test("découpage : la tête a les 5 dernières, les tranches redonnent les 12, dans l'ordre, sans doublon", () => {
  const entier = lire(produire(), "questions-ecrites-index.json");
  assert.equal(entier.tranches, undefined, "12 questions : rien à découper, l'index reste entier");
  const s = produire("--recentes=5", "--tranche=5"), tete = lire(s, "questions-ecrites-index.json");
  assert.equal(tete.total, 12); assert.equal(tete.tranches, 3);
  assert.deepEqual(tete.questions, entier.questions.slice(-5));
  const t = [0, 1, 2].flatMap(i => lire(s, `questions-ecrites-tranches/${String(i).padStart(4, "0")}.json`).questions);
  assert.deepEqual(t, entier.questions);
});

test("lecture : la tête seule à l'arrivée ; tout, sur demande ; une tranche manquante n'est jamais prise pour une absence", async () => {
  const s = produire("--recentes=5", "--tranche=5"); const vus = []; let panne = false;
  const avant = globalThis.fetch;
  globalThis.fetch = async u => { const p = new URL(String(u)).pathname.replace(/^\/data\//, ""); vus.push(p); const f = path.join(s, p);
    if ((panne && p.endsWith("0001.json")) || !fs.existsSync(f)) return new Response("", { status: 404 }); return new Response(fs.readFileSync(f), { status: 200, headers: { "content-type": "application/json" } }); };
  try {
    client.configurerBase("https://essai.invalid/data"); client.nouvelleSessionPourTest();
    const tete = await client.chargerQuestionsEcritesIndex({ complet: false });
    assert.equal(tete.donnees.questions.length, 5); assert.ok(!vus.some(v => v.includes("tranches")), "aucune tranche demandée à l'arrivée");
    panne = true;
    const rate = await client.chargerQuestionsEcritesIndex();
    assert.equal(rate.donnees, null); assert.notEqual(rate.etat, client.ETATS.SERVI);
    panne = false;
    const tout = await client.chargerQuestionsEcritesIndex();
    assert.equal(tout.donnees.questions.length, 12); assert.equal(tout.donnees.total, 12);
  } finally { globalThis.fetch = avant; }
});

test("adresse d'une tranche : jamais une valeur devinée", () => {
  assert.match(client.adresseQuestionsEcritesTranche(2), /\/questions-ecrites-tranches\/0002\.json$/);
  for (const x of [null, "", -1, 1.5]) assert.throws(() => client.adresseQuestionsEcritesTranche(x), /invalide/);
});

test("les dernières questions de chaque député : vingt fichiers, cinq au plus par personne, les plus récentes d'abord, aucun total", async () => {
  const { fichierQuestions, questionsRecentes, chronologieDepute } = await import("../packages/core/src/questions.js");
  const s = produire(), index = lire(s, "questions-ecrites-index.json"), dir = path.join(s, "questions-recentes");
  assert.equal(fs.readdirSync(dir).length, 20);
  const lus = fs.readdirSync(dir).sort().map(f => lire(s, "questions-recentes/" + f));
  lus.forEach((x, i) => { assert.ok(x.source.licence && x.source.releve_le); for (const [ref, l] of Object.entries(x.deputes)) { assert.equal(fichierQuestions(ref), i); assert.ok(l.length <= 5); assert.deepEqual(l.map(q => q.d), l.map(q => q.d).sort().reverse()); } });
  assert.deepEqual(Object.keys(Object.assign({}, ...lus.map(x => x.deputes))).sort(), [...new Set(index.questions.map(q => q.auteur.ref).filter(Boolean))].sort(), "personne ne manque");
  assert.ok(!/total/.test(JSON.stringify(lus.map(x => x.deputes))), "aucun compte publié");
  assert.equal(questionsRecentes(Array.from({ length: 9 }, (_, i) => ({ uid: "q" + i, n: String(i), d: "2026-12-0" + (i + 1), auteur: { ref: "PA7" } })))[7].PA7.map(q => q.n).join(), "8,7,6,5,4");
  assert.equal(fichierQuestions("X1"), null);
  const c = chronologieDepute({ votes: [{ sc: { d: "2026-12-16" } }], questions: [{ d: "2026-12-16" }, { d: "2026-12-20" }, { d: "2027-01-01" }], jour: "2026-12-25" });
  assert.deepEqual(c.map(x => x.sorte + x.d), ["question2026-12-20", "vote2026-12-16", "question2026-12-16"]);
  for (const x of [null, -1, 1.5]) assert.throws(() => client.adresseQuestionsRecentes(x), /invalide/);
});
