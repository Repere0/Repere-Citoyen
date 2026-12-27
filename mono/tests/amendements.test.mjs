/* AMENDEMENTS DE L'ASSEMBLÉE NATIONALE (porteur, 15/12/2026, phase 1.2 du V8). Écrit AVANT le code.
 * L'échantillon (tests/fixtures/amendements) suit le schéma publié par l'Assemblée (amendement AMANR5L17…,
 * relu le 15/12/2026 sur assemblee-nationale.fr/dyn/opendata/…xml) ; un fichier illisible y est exprès.
 * Propriétés gardées :
 *   1. un amendement se lit sans rien inventer : champ absent (xsi:nil) = null, jamais une chaîne vide ; exposé sans HTML ;
 *   2. le lien officiel suit le schéma des pages de l'Assemblée (/dyn/17/amendements/<texte>/<organe>/<numéro>) ;
 *   3. la publication est découpée PAR DÉPARTEMENT (invariant 2 : aucune adresse ne dit le député consulté) ; chaque
 *      député du département y figure, avec ses amendements comptés depuis les fichiers bruts (contrôle indépendant) ;
 *   4. aucun taux, aucun score : le sort de chaque amendement est écrit, jamais agrégé (invariants 3 et 6) ;
 *   5. sous le minimum demandé (--minimum), rien n'est écrit : la publication garde le relevé de la veille. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { lireAmendement, lireAmendements } from "../scripts/amendements-an.mjs";

const FIX = path.resolve("tests/fixtures/amendements");
const ACTEURS = path.resolve("tests/fixtures/questions-ecrites/acteur");
const brut = (uid) => {
  for (const d of fs.readdirSync(path.join(FIX, "json"), { recursive: true })) if (String(d).endsWith(uid + ".json")) return JSON.parse(fs.readFileSync(path.join(FIX, "json", d), "utf8")).amendement;
  throw new Error("absent " + uid);
};
function collecter(...plus) {
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "am-"));
  const r = spawnSync("node", ["scripts/collecte-amendements.mjs", sortie, path.join(FIX, "json"), ACTEURS, path.join(FIX, "deputes.json"), ...plus], { encoding: "utf8" });
  return { sortie, code: r.status, err: r.stderr };
}

test("lireAmendement : numéro, date, texte, article, auteur, cosignataires, sort, exposé sans HTML, lien officiel", () => {
  const a = lireAmendement(brut("AMANR5L17PO59048B2247P0D1N000001"), new Map([["PA900001", "Anne Durand"]]));
  assert.equal(a.uid, "AMANR5L17PO59048B2247P0D1N000001");
  assert.equal(a.n, "CF1");
  assert.equal(a.d, "2026-01-05");
  assert.equal(a.texte, "2247");
  assert.equal(a.article, "ART. 2");
  assert.deepEqual(a.auteur, { ref: "PA900001", nom: "Anne Durand", type: "Député" });
  assert.equal(a.cosignataires, 2);
  assert.equal(a.sort, "Adopté");
  assert.equal(a.objet, "Cet amendement vise à renforcer les moyens des communes rurales.");
  assert.equal(a.url, "https://www.assemblee-nationale.fr/dyn/17/amendements/2247/CION_FIN/CF1");
});

test("lireAmendement : champ absent (xsi:nil) = null, jamais une chaîne vide ni un objet", () => {
  const sansSort = lireAmendement(brut("AMANR5L17PO717460B1906AP0D1N000010"), new Map());
  assert.equal(sansSort.sort, null);
  assert.equal(sansSort.auteur.nom, null);
  assert.equal(sansSort.texte, "1906A");
  assert.equal(sansSort.url, "https://www.assemblee-nationale.fr/dyn/17/amendements/1906A/AN/10");
  const sansExpose = lireAmendement(brut("AMANR5L17PO59048B2247P0D1N000003"), new Map());
  assert.equal(sansExpose.objet, null);
  assert.equal(sansExpose.cosignataires, 0);
  const gouv = lireAmendement(brut("AMANR5L17PO717460B1906AP0D1N000012"), new Map());
  assert.deepEqual(gouv.auteur, { ref: null, nom: null, type: "Gouvernement" });
});

test("collecte-amendements.mjs : un index, un fichier par département, chaque député compté depuis les fichiers bruts", () => {
  const { sortie, code, err } = collecter();
  assert.equal(code, 0, err);
  const index = JSON.parse(fs.readFileSync(path.join(sortie, "amendements-index.json"), "utf8"));
  assert.equal(index.total, 6, "6 amendements lisibles, le fichier illisible écarté");
  assert.equal(index.source.licence, "Licence Ouverte 2.0");
  assert.match(index.source.releve_le, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(index.departements.sort(), ["75", "77", "91"]);
  /* Contrôle indépendant : relire les fichiers bruts et compter par auteur. */
  const compte = new Map();
  for (const d of fs.readdirSync(path.join(FIX, "json"), { recursive: true })) {
    if (!String(d).endsWith(".json")) continue;
    let a; try { a = JSON.parse(fs.readFileSync(path.join(FIX, "json", d), "utf8")).amendement; } catch { continue; }
    const r = a.signataires.auteur.acteurRef; if (typeof r === "string") compte.set(r, (compte.get(r) || 0) + 1);
  }
  const deputes = JSON.parse(fs.readFileSync(path.join(FIX, "deputes.json"), "utf8")).deputes;
  for (const [cle, dep] of Object.entries(deputes)) {
    const f = JSON.parse(fs.readFileSync(path.join(sortie, "amendements", cle.split("-")[0] + ".json"), "utf8"));
    const e = f.deputes[dep.acteurRef];
    assert.ok(e, `${dep.acteurRef} absent du fichier ${cle.split("-")[0]}`);
    assert.equal(e.total, compte.get(dep.acteurRef) || 0, `${dep.acteurRef} : total`);
    assert.ok(e.recents.every(x => x.auteur === undefined || x.auteur.ref === dep.acteurRef), `${dep.acteurRef} : un amendement d'un autre`);
    assert.deepEqual(e.recents.map(x => x.d), [...e.recents.map(x => x.d)].sort().reverse(), `${dep.acteurRef} : pas du plus récent au plus ancien`);
  }
});

test("aucun taux ni score : aucune clé agrégée sur le sort des amendements", () => {
  const { sortie } = collecter();
  for (const f of fs.readdirSync(path.join(sortie, "amendements"))) {
    const texte = fs.readFileSync(path.join(sortie, "amendements", f), "utf8");
    const cles = [...texte.matchAll(/"([^"]+)":/g)].map(m => m[1]);
    const interdites = cles.filter(c => /taux|score|rang|adoptes|reussite|classement|pourcent/i.test(c));
    assert.deepEqual([...new Set(interdites)], [], `${f} : clé agrégée`);
  }
});

test("sous le minimum demandé, rien n'est écrit et le script échoue (la veille reste publiée)", () => {
  const { sortie, code, err } = collecter("--minimum", "500");
  assert.notEqual(code, 0);
  assert.match(err, /6 amendements.*500/);
  assert.equal(fs.existsSync(path.join(sortie, "amendements-index.json")), false);
  assert.equal(fs.existsSync(path.join(sortie, "amendements")), false);
});

test("volume réel : 160 000 fichiers dans un sous-dossier se listent sans dépasser la pile (mesure du 15/12/2026 : 159 838)", () => {
  /* Le job de mesure est tombé sur « Maximum call stack size exceeded » : push(...tableau) de 159 838 chemins.
     Fichiers vides : comptés illisibles, jamais lus comme des amendements. */
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), "am-gros-"));
  try {
  for (let i = 0; i < 160; i++) {
    const d = path.join(racine, "json", "t" + i); fs.mkdirSync(d, { recursive: true });
    for (let j = 0; j < 1000; j++) fs.writeFileSync(path.join(d, j + ".json"), "");
  }
  const r = lireAmendements(racine, new Map());
  assert.equal(r.amendements.length, 0);
  assert.equal(r.illisibles, 160000);
  } finally { fs.rmSync(racine, { recursive: true, force: true }); } /* 27/12/2026 : le dossier restait, 160 000 fichiers par passage */
});
