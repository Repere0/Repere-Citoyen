/* RAPPORTS DES DÉPUTÉS (26/12/2026) : formes relevées dans l'archive réelle par la sonde du jour. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { nature, versRapport } from "../scripts/rapports-deputes.mjs";

const DEPUTES = JSON.parse(fs.readFileSync(new URL("../scripts/deputes.json", import.meta.url), "utf8")).deputes;
const [A, B] = Object.values(DEPUTES).map(d => d.acteurRef);
const doc = (uid, type, plus = {}) => ({ uid, classification: { type: { code: type }, sousType: null }, cycleDeVie: { chrono: { dateDepot: "2026-12-09T00:00:00.000+01:00" } },
  titres: { titrePrincipal: "rapport  sur la proposition de loi , modifiée" }, dossierRef: "DLR5L17N54629",
  auteurs: { auteur: [{ acteur: { acteurRef: A, qualite: "rapporteur" } }, { organe: { organeRef: "PO59048" } }] }, ...plus });
const ORG = new Map([["PO59048", "Commission des finances"]]), REFS = new Set([A, B]);

test("un rapport : nature, date, titre publié, commission, rapporteur en exercice, adresse officielle", () => {
  assert.deepEqual(versRapport(doc("RAPPANR5L17B3615", "RAPP"), REFS, ORG), { uid: "RAPPANR5L17B3615", nature: "Rapport", date: "2026-12-09",
    titre: "Rapport sur la proposition de loi, modifiée", organe: "Commission des finances", rapporteurs: [A], document: false, url: "https://www.assemblee-nationale.fr/dyn/17/dossiers/DLR5L17N54629" });
  assert.equal(versRapport(doc("RINFANR5L17B3608", "RINF", { dossierRef: null }), REFS, ORG).url, "https://www.assemblee-nationale.fr/dyn/opendata/RINFANR5L17B3608.pdf");
  assert.equal(versRapport(doc("RAPPANR5L17B0004", "RAPP"), REFS, new Map([["PO59048", "Commission mixte paritaire chargée de proposer un texte"]])).organe, "Commission mixte paritaire");
  assert.equal(nature({ type: { code: "RAPP" }, sousType: { code: "ENQU" } }), "Rapport de commission d'enquête");
});
test("écartés : Sénat, législature passée, texte de loi, élu sorti, président qui n'est pas rapporteur, auteur seul en objet", () => {
  assert.equal(versRapport(doc("RAPPSNR5S499B0100", "RAPP"), REFS, ORG), null);
  assert.equal(versRapport(doc("RAPPANR5L16B2704", "RAPP"), REFS, ORG), null);
  assert.equal(versRapport(doc("PIONANR5L17B0001", "PION"), REFS, ORG), null);
  assert.equal(versRapport(doc("RAPPANR5L17B0001", "RAPP"), new Set([B]), ORG), null);
  assert.equal(versRapport(doc("RINFANR5L17B0002", "RINF", { auteurs: { auteur: { acteur: { acteurRef: A, qualite: "président" } } } }), REFS, ORG), null);
  assert.deepEqual(versRapport(doc("AVISANR5L17B0003", "AVIS", { auteurs: { auteur: { acteur: { acteurRef: A, qualite: "rapporteur pour avis" } } } }), REFS, ORG).rapporteurs, [A]);
});
test("la chaîne : fichier daté et sourcé, le plus récent d'abord, aucun nombre par député ; archive trop petite : rien n'est écrit", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "rap-")), ecrire = (f, x) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), JSON.stringify(x)); };
  ecrire("dos/json/document/RAPPANR5L17B0010.json", { document: { ...doc("RAPPANR5L17B0010", "RAPP"), cycleDeVie: { chrono: { dateDepot: "2025-01-02" } } } });
  ecrire("dos/json/document/RAPPANR5L17B0011.json", { document: doc("RAPPANR5L17B0011", "RAPP") });
  ecrire("amo/json/organe/PO59048.json", { organe: { uid: "PO59048", libelle: "Commission des finances" } });
  const lancer = min => execFileSync("node", ["scripts/rapports-deputes.mjs", `${d}/dos`, `${d}/amo`, `${d}/out`], { stdio: "pipe", env: { ...process.env, RAPPORTS_MIN: min } });
  assert.throws(() => lancer("500")); assert.equal(fs.existsSync(`${d}/out/rapports-deputes.json`), false);
  lancer("1"); const f = JSON.parse(fs.readFileSync(`${d}/out/rapports-deputes.json`, "utf8"));
  assert.deepEqual(f.rapports.map(r => r.uid), ["RAPPANR5L17B0011", "RAPPANR5L17B0010"]);
  assert.ok(f.source.producteur && f.source.licence && f.source.url && /^\d{4}-\d{2}-\d{2}$/.test(f.source.releve_le));
  assert.deepEqual(Object.keys(f).sort(), ["genere_le", "rapports", "source", "v"]);
});
