/* INTEGRITE DES DONNEES PUBLIEES (01/12/2026, mega-patch securite, lot A).
 *
 * Trois couches, une seule regle : un fichier de donnees dont l'empreinte SHA-256 ne correspond pas au manifeste
 * n'est jamais affiche.
 *   1. la collecte ecrit le manifeste ET le commite dans Git (ancre hors Netlify) ;
 *   2. le build Cloudflare refuse un fichier de Netlify qui differe du manifeste de Git (miroir.test.mjs) ;
 *   3. le client (site et telephone) refuse un fichier qui differe du manifeste servi a cote (ci-dessous).
 * Limite ecrite : la couche 3 ne protege PAS contre un attaquant qui controle l'origine (il reecrit les deux) ;
 * elle attrape une copie corrompue, un deploiement partiel, un fichier d'une autre generation. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sha256Hex } from "../packages/data-utils/src/empreinte.js";
import { manifeste, ecarts } from "../scripts/empreintes.mjs";

const reference = t => createHash("sha256").update(Buffer.from(t, "utf8")).digest("hex");

test("sha256 en JS pur (telephone sans crypto.subtle) = node:crypto, y compris accents et tailles limites", async () => {
  const cas = ["", "a", "abc", "é", "Assemblée nationale — « vote »", "x".repeat(55), "x".repeat(56), "x".repeat(64), "x".repeat(1000)];
  for (let i = 0; i < 20; i++) cas.push(randomBytes(1 + i * 37).toString("base64"));
  for (const t of cas) assert.equal(await sha256Hex(t, { pur: true }), reference(t), JSON.stringify(t.slice(0, 20)));
  assert.equal(await sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("manifeste : chaque fichier du dossier, chemin relatif, sans lui-meme", () => {
  const d = mkdtempSync(join(tmpdir(), "emp-"));
  mkdirSync(join(d, "departments"));
  writeFileSync(join(d, "index.json"), '{"a":1}');
  writeFileSync(join(d, "departments", "77.json"), '{"d":"77"}');
  writeFileSync(join(d, "empreintes.json"), "{}");
  const m = manifeste(d, { maintenant: "2026-12-01T05:00:00Z" });
  assert.equal(m.v, 1); assert.equal(m.algorithme, "sha256");
  assert.deepEqual(Object.keys(m.fichiers).sort(), ["departments/77.json", "index.json"]);
  assert.equal(m.fichiers["departments/77.json"], reference('{"d":"77"}'));
});

test("ecarts : un octet change, un fichier hors manifeste, tout est signale ; un fichier conforme passe", () => {
  const m = { v: 1, algorithme: "sha256", fichiers: { "a.json": reference("{}") } };
  assert.deepEqual(ecarts(m, { "a.json": "{}" }), []);
  assert.equal(ecarts(m, { "a.json": "{ }" })[0].raison, "empreinte differente");
  assert.equal(ecarts(m, { "b.json": "{}" })[0].raison, "absent du manifeste");
});

/* 01/12/2026, trouve par l'epreuve de la PR #50 : le site construit par la chaine n'avait pas encore son manifeste
   quand le banc le parcourait ; le client le demandait, 404, et runtime.test.mjs refusait l'erreur de console. Le
   build du site ecrit donc son propre manifeste (la collecte le recalcule ensuite sur le meme dossier). */
test("le build du site ecrit dist/data/empreintes.json, apres la copie des donnees et avant l'empreinte du service worker", async () => {
  const { readFileSync } = await import("node:fs");
  const build = JSON.parse(readFileSync(new URL("../apps/web/package.json", import.meta.url), "utf8")).scripts.build;
  const i = build.indexOf("copier-donnees.mjs"), j = build.indexOf("empreintes.mjs dist/data dist/data/empreintes.json"), k = build.indexOf("empreinte-sw.mjs");
  assert.ok(i >= 0 && j > i && k > j, build);
});
