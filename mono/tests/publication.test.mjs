/* LA DERNIÈRE COLLECTE ET LA DÉSYNCHRONISATION (porteur, 25/12/2026). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { etatPublication } from "../packages/core/src/publication.js";
import { ecrirePublication, estDesynchro, noterDesynchro } from "../apps/mobile/scripts/publication.mjs";

const QUAND = "2026-12-25T15:08:05.660Z", a = h => new Date(Date.parse(QUAND) + h * 36e5);
test("jusqu'à 24 h : la date et l'heure de Paris, sans alerte ; au-delà : alerte", () => {
  const e = etatPublication({ collecte: QUAND, statut: "ok" }, a(24));
  assert.equal(e.alerte, false); assert.equal(e.titre, "Dernière collecte réussie : vendredi 25 décembre 2026 à 16 h 08");
  const v = etatPublication({ collecte: QUAND, statut: "ok" }, a(24.1));
  assert.equal(v.code, "ancienne"); assert.equal(v.alerte, true); assert.match(v.corps, /plus de 24 heures/);
});
test("désynchronisation : dite même si la collecte est récente ; date absente : impossible à vérifier, jamais « récente »", () => {
  const d = etatPublication({ collecte: QUAND, statut: "desynchro" }, a(1));
  assert.equal(d.code, "desynchro"); assert.match(d.corps, /mise en ligne suivante est bloquée/);
  for (const p of [null, {}, { collecte: "hier" }]) assert.equal(etatPublication(p, a(1)).code, "inconnue");
});
test("remise en ligne : exige le témoin, ne change que l'état, et garde le manifeste servi exact", () => {
  const app = mkdtempSync(join(tmpdir(), "pub-")), dist = join(app, "dist"); mkdirSync(join(dist, "data"), { recursive: true });
  ecrirePublication(dist, { genere_le: QUAND }); writeFileSync(join(dist, "data", "empreintes.json"), JSON.stringify({ v: 1, fichiers: { "a.json": "x" } }));
  const lancer = () => spawnSync(process.execPath, [fileURLToPath(new URL("../apps/mobile/scripts/publication.mjs", import.meta.url)), "--desynchro", "dist"], { cwd: app });
  assert.equal(lancer().status, 1, "sans témoin, rien n'est remis en ligne");
  noterDesynchro(app); assert.ok(estDesynchro(app)); assert.equal(lancer().status, 0); assert.ok(!estDesynchro(app));
  const t = readFileSync(join(dist, "data", "publication.json"), "utf8"), m = JSON.parse(readFileSync(join(dist, "data", "empreintes.json"), "utf8"));
  assert.equal(JSON.parse(t).statut, "desynchro"); assert.equal(JSON.parse(t).collecte, QUAND);
  assert.equal(m.fichiers["publication.json"], createHash("sha256").update(t).digest("hex")); assert.equal(m.fichiers["a.json"], "x");
});
test("la collecte ne publie jamais sur Netlify sans l'enregistrement dans Git", () => {
  const y = readFileSync(new URL("../../.github/workflows/collecte.yml", import.meta.url), "utf8"), i = y.indexOf("- name: Publier sur Netlify");
  assert.match(y.slice(i, y.indexOf("run: |", i)), /\n        if: .*steps\.commit\.outcome == 'success'/);
  assert.ok(y.indexOf("- name: Committer ce qui a change") < i);
});
test("la remise à Cloudflare suit l'enregistrement, et c'est elle, pas Netlify, qui décide du rouge (28/12/2026)", () => {
  const y = readFileSync(new URL("../../.github/workflows/collecte.yml", import.meta.url), "utf8"), i = y.indexOf("- name: Remettre les donnees a Cloudflare");
  assert.ok(y.indexOf("- name: Committer ce qui a change") < i && i > 0);
  const bloc = y.slice(i, y.indexOf("- name: Publier sur Netlify"));
  assert.match(bloc, /if: env\.HORS_MAIN != 'true' && steps\.commit\.outcome == 'success'/); assert.match(bloc, /name: donnees-collecte\n\s+path: site_engendre\/data\n\s+if-no-files-found: error/);
  assert.match(y, /if: steps\.remise\.outcome == 'failure' \|\| steps\.commit\.outcome == 'failure'\n\s+run: exit 1/);
});
test("Cloudflare : une version bloquée n'est jamais gardée comme cohérente, et le job finit rouge", () => {
  const y = readFileSync(new URL("../../.github/workflows/cloudflare.yml", import.meta.url), "utf8");
  assert.match(y, /Garder cette version coherente\n        if: .*steps\.construire\.outcome == 'success'/);
  assert.match(y, /Rouge si la nouvelle version est bloquee\n        if: steps\.construire\.outcome == 'failure'\n[\s\S]*exit 1/);
});
