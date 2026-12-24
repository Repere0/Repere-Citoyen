/* L'ÉTAT PUBLIÉ DE CHAQUE FAMILLE (24/12/2026, P0) : délai dépassé = bloqué, et aucun fichier servi hors du registre. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { REGISTRE, SANS_DELAI, etatDonnees, resume } from "../scripts/etat-donnees.mjs";
import { statutFamille } from "../packages/core/src/etat-donnees.js";

const J = "2026-12-24", S = { producteur: "P", licence: "L", url: "https://x.fr", releve_le: J };
const elus = { ...S, maj: "2026-08-11", maires_maj: "2026-11-20", maires_releves_le: J, locaux: { intercos_maj: "2026-11-20", releve_le: J } };
const INDEX = (e = elus) => ({ sources: { elus: e, comptes: S, projets: S, communes: S, circonscriptions: { ...S, releve_le: null }, deputes: S, scrutins: S } });
const base = (change = {}) => { const F = { "index.json": INDEX(), ...change };
  return etatDonnees({ aujourdhui: J, volume: () => ({ fichiers: 1, octets: 10 }), journal: { execute_le: `${J}T05:00:00Z`, sources: [{ cle: "circos_min", ok: true }] },
    lire: f => { if (F[f] === null) throw Object.assign(new Error("x"), { code: "ENOENT" }); if (F[f] instanceof Error) throw F[f]; return F[f] || { source: S }; } }); };
const de = (e, cle) => e.familles.find(f => f.cle === cle);

test("chaque famille du registre a un délai et un état ; tout relevé du jour : tout est à temps", () => {
  const e = base();
  assert.equal(e.familles.length, REGISTRE.length); assert.equal(new Set(REGISTRE.map(r => r.cle)).size, REGISTRE.length);
  for (const r of REGISTRE) assert.ok(Number.isInteger(r.delai) && r.delai > 0, r.cle);
  assert.deepEqual(e.familles.filter(f => f.statut !== "ok").map(f => [f.cle, f.raisons]), []);
});

test("délai dépassé d'un jour : bloqué ; le dernier jour du délai : encore à temps", () => {
  for (const [releve, statut] of [["2026-12-10", "ok"], ["2026-12-09", "bloqué"]]) {
    const f = de(base({ "deliberations/meta.json": { source: { ...S, releve_le: releve } } }), "deliberations");
    assert.equal(f.statut, statut, `${releve} : ${f.raisons}`);
  }
  assert.match(de(base({ "deliberations/meta.json": { source: { ...S, releve_le: "2026-12-09" } } }), "deliberations").raisons[0], /15 jours, pour 14/);
});

test("absente, illisible ou sans date : bloqué, avec sa raison ; provenance incomplète : dégradé", () => {
  assert.match(de(base({ "agenda-an.json": null }), "agenda-an").raisons[0], /absente de cette publication/);
  assert.match(de(base({ "agenda-an.json": new SyntaxError("x") }), "agenda-an").raisons[0], /illisible/);
  assert.equal(de(base({ "agenda-an.json": { source: { producteur: "P", licence: "L", url: "u" } } }), "agenda-an").statut, "bloqué");
  const f = de(base({ "agenda-an.json": { source: { ...S, licence: null } } }), "agenda-an");
  assert.deepEqual([f.statut, f.raisons], ["dégradé", ["non écrit dans le fichier : licence"]]);
});

test("date d'en-tête HTTP (Sénat) lue ; l'édition de la source et le relevé ne se confondent pas", () => {
  const f = de(base({ "senat/travaux/index.json": { genere_le: J, sources: { a: { producteur: "Sénat", licence: "L", url: "u", maj: "Tue, 22 Dec 2026 05:12:00 GMT" } } } }), "travaux-senat");
  assert.deepEqual([f.source, f.releve, f.statut], ["2026-12-22", J, "ok"]);
});

test("le cas de l'Essonne (23/12/2026) : un département de la bêta resté en août bloque, malgré un relevé du jour", () => {
  const garde = l => de(base({ "index.json": INDEX({ ...elus, locaux: { ...elus.locaux, ...l } }) }), "elus-locaux");
  const e = garde({ departements_gardes: { 91: { nom: "Essonne", raison: "canton" } } });
  assert.equal(e.statut, "bloqué"); assert.match(e.raisons.join(), /Essonne : version du 11 août 2026 gardée/);
  assert.equal(garde({ departements_gardes_ailleurs: 10 }).statut, "dégradé");
});

test("l'état se recalcule au jour de lecture : un fichier gardé un mois ne se dit pas à temps (invariant 9)", () => {
  const f = de(base(), "scrutins");
  assert.equal(statutFamille(f, J).statut, "ok"); assert.equal(statutFamille(f, "2027-01-24").statut, "bloqué");
});

test("tout fichier servi est au registre, ou écarté avec sa raison", () => {
  const client = fs.readFileSync("packages/data-utils/src/client.js", "utf8");
  const servis = [...new Set([...client.matchAll(/\$\{BASE_DONNEES\}\/([A-Za-z0-9_${}./-]*)/g)].map(m => m[1]))];
  assert.ok(servis.length > 30);
  const connus = [...REGISTRE.flatMap(r => r.ou), ...Object.keys(SANS_DELAI)];
  assert.deepEqual(servis.filter(s => !connus.some(c => (c.endsWith("/") ? s.startsWith(c) : s === c))), []);
});

test("en ligne de commande : le fichier est écrit, une famille bloquée avertit et rend 3 ; la chaîne le lance avant de construire", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "etat-")); fs.writeFileSync(path.join(d, "index.json"), JSON.stringify(INDEX()));
  const r = spawnSync("node", ["scripts/etat-donnees.mjs", d, J], { encoding: "utf8", env: { ...process.env, GITHUB_STEP_SUMMARY: "" } });
  assert.equal(r.status, 3); assert.match(r.stdout, /::warning title=Donnée en retard ou absente::Agenda de l'Assemblée : absente/);
  const e = JSON.parse(fs.readFileSync(path.join(d, "etat-donnees.json"), "utf8"));
  assert.equal(e.genere_le, J); assert.ok(e.familles.every(f => ["ok", "dégradé", "bloqué"].includes(f.statut) && f.volume));
  assert.match(resume(e), /\| Famille \| Statut \|/);
  const chaine = fs.readFileSync("../outils/pipeline.sh", "utf8");
  assert.ok(chaine.indexOf("etat-donnees.mjs") > chaine.indexOf("collecte-rss-mairies.mjs") && chaine.indexOf("etat-donnees.mjs") < chaine.indexOf("  pnpm build\n"), "après les collectes, avant la construction");
});

test("plusieurs sources (délibérations) : l'adresse est sur chaque ligne, son absence d'en-tête n'est pas un défaut ; ailleurs, si", () => {
  const sans = { source: { ...S, url: null } };
  assert.deepEqual(de(base({ "deliberations/meta.json": sans }), "deliberations").raisons, []);
  assert.match(de(base({ "senateurs.json": sans }), "senateurs").raisons[0], /adresse de la source/);
});
