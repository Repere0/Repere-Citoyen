// Garde : le build web complete dist/data avec les fichiers publics absents, sans jamais casser le build.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { miroir, FICHIERS, verdictMiroir } from "../scripts/miroir-donnees.mjs";

const faux = serveur => async url => {
  const chemin = url.split("/data/")[1];
  if (chemin in serveur) { const v = serveur[chemin]; return { ok: true, status: 200, text: async () => v }; }
  return { ok: false, status: 404, text: async () => "" };
};
const dossier = () => { const d = mkdtempSync(join(tmpdir(), "miroir-")); mkdirSync(join(d, "departments")); writeFileSync(join(d, "departments", "77.json"), "{}"); return d; };

test("copie les fichiers absents, les lots jusqu'au premier 404, et ne touche pas à l'existant", async () => {
  const d = dossier(); writeFileSync(join(d, "agenda-an.json"), '{"local":1}');
  const serveur = { "scrutins-index.json": '{"a":1}', "agenda-an.json": '{"distant":1}', "photos-elus/77.json": "{}",
    "scrutins-details/0000.json": "[]", "scrutins-details/0001.json": "[]", "questions-gouvernement/0000.json": "[]" };
  const b = await miroir(d, { fetchFn: faux(serveur) });
  assert.ok(existsSync(join(d, "scrutins-index.json")));
  assert.ok(existsSync(join(d, "scrutins-details/0001.json")) && !existsSync(join(d, "scrutins-details/0002.json")));
  assert.equal(readFileSync(join(d, "agenda-an.json"), "utf8"), '{"local":1}');
  assert.ok(b.manquants.some(m => m.startsWith("deputes-groupes.json")));
});

test("réseau coupé ou page HTML servie en 200 : pas d'exception, pas de fichier invalide posé", async () => {
  const d = dossier();
  const b1 = await miroir(d, { fetchFn: async () => { throw new Error("offline"); } });
  assert.equal(b1.copies.length, 0); assert.ok(b1.manquants.length >= FICHIERS.length);
  const b2 = await miroir(d, { fetchFn: async () => ({ ok: true, status: 200, text: async () => "<html>" }) });
  assert.equal(b2.copies.length, 0); assert.ok(!existsSync(join(d, "scrutins-index.json")));
});

test("verdict (23/11/2026) : Netlify injoignable bloque le build de production, un fichier absent non", async () => {
  const coupe = await miroir(dossier(), { fetchFn: async () => { throw new Error("offline"); } });
  assert.equal(verdictMiroir(coupe).bloquant, true, "réseau coupé : l'application partirait vide");
  const tout = Object.fromEntries(FICHIERS.map(f => [f, "{}"]));
  delete tout["agenda-an.json"];
  const unSeul = await miroir(dossier(), { fetchFn: faux(tout) });
  assert.equal(verdictMiroir(unSeul).bloquant, false, "un seul fichier absent : doctrine du vide, le build continue");
  assert.deepEqual(verdictMiroir(unSeul).manquent, ["agenda-an.json"]);
});

/* INTEGRITE (01/12/2026, mega-patch securite, lot A). Le manifeste vient de Git (data/empreintes-publication.json,
   commite par le bot de collecte) : un jeton Netlify vole ne suffit plus a faire servir un vote falsifie. */
import { createHash } from "node:crypto";
const h = t => createHash("sha256").update(Buffer.from(t, "utf8")).digest("hex");

test("integrite : un fichier dont l'empreinte differe du manifeste de Git n'est jamais copie, et bloque le build", async () => {
  const d = dossier();
  const serveur = { "scrutins-index.json": '{"vrai":1}', "agenda-an.json": '{"falsifie":1}', "senateurs.json": "[]" };
  const m = { v: 1, algorithme: "sha256", fichiers: { "scrutins-index.json": h('{"vrai":1}'), "agenda-an.json": h('{"vrai":2}') } };
  const b = await miroir(d, { fetchFn: faux(serveur), manifeste: m });
  assert.ok(existsSync(join(d, "scrutins-index.json")), "le fichier conforme est copie");
  assert.ok(!existsSync(join(d, "agenda-an.json")), "le fichier falsifie n'est pas copie");
  assert.ok(!existsSync(join(d, "senateurs.json")), "un fichier absent du manifeste n'est pas copie");
  assert.deepEqual(b.alteres.map(a => a.chemin).sort(), ["agenda-an.json", "senateurs.json"]);
  assert.equal(verdictMiroir(b).bloquant, true, "un seul fichier altere suffit a bloquer la production");
});

test("integrite : tout conforme, rien d'altere, le verdict ne bloque pas pour l'integrite", async () => {
  const tout = Object.fromEntries(FICHIERS.map(f => [f, "{}"]));
  const m = { v: 1, algorithme: "sha256", fichiers: Object.fromEntries(FICHIERS.map(f => [f, h("{}")])) };
  const b = await miroir(dossier(), { fetchFn: faux(tout), manifeste: m });
  assert.equal(b.alteres.length, 0);
  assert.equal(verdictMiroir(b).bloquant, false);
});

test("integrite : le manifeste de Git est lu tel quel ; absent = null ; mal forme = erreur (jamais ignore)", async () => {
  const { chargerManifeste } = await import("../scripts/miroir-donnees.mjs");
  const d = mkdtempSync(join(tmpdir(), "manif-"));
  assert.equal(chargerManifeste(join(d, "absent.json")), null);
  writeFileSync(join(d, "ok.json"), JSON.stringify({ v: 1, algorithme: "sha256", fichiers: { "a.json": "0".repeat(64) } }));
  assert.equal(chargerManifeste(join(d, "ok.json")).fichiers["a.json"], "0".repeat(64));
  writeFileSync(join(d, "md5.json"), JSON.stringify({ v: 1, algorithme: "md5", fichiers: {} }));
  assert.throws(() => chargerManifeste(join(d, "md5.json")), /manifeste/);
  writeFileSync(join(d, "casse.json"), "{");
  assert.throws(() => chargerManifeste(join(d, "casse.json")), /manifeste/);
  writeFileSync(join(d, "vide.json"), JSON.stringify({ v: 1, algorithme: "sha256", fichiers: {} }));
  assert.throws(() => chargerManifeste(join(d, "vide.json")), /manifeste/);
});
