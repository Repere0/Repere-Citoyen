/* LA DÉSYNCHRONISATION, JOUÉE EN PETIT (porteur, 25/12/2026 : « sinon on découvrira le comportement en réel »).
 * Le vrai build-web.mjs, puis les vraies commandes de cloudflare.yml, sur un dépôt miniature. Remplacés : Netlify (fetch), l'export Expo (npx) et le
 * cache de GitHub (une copie de dossier). Ce que ce contrôle NE prouve PAS : le cache de GitHub et l'envoi à Cloudflare, qui n'existent qu'en ligne. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FICHIERS } from "../scripts/miroir-donnees.mjs";

const APP = join(dirname(fileURLToPath(import.meta.url)), ".."), MONO = join(APP, "..", ".."), YML = readFileSync(join(MONO, "..", ".github", "workflows", "cloudflare.yml"), "utf8");
const sha = t => createHash("sha256").update(t).digest("hex"), QUAND = "2026-12-25T15:08:05.660Z";
/* Le texte exact de l'étape, tel que GitHub le lancerait. */
function etape(nom, evenement) {
  const i = YML.indexOf(`- name: ${nom}`); assert.ok(i > 0, `étape introuvable : ${nom}`);
  const lignes = YML.slice(YML.indexOf("run: |\n", i) + 7).split("\n"), n = lignes.findIndex(l => l.trim() && !l.startsWith("          "));
  return lignes.slice(0, n).join("\n").replaceAll("${{ github.event_name }}", evenement);
}
function depot() {
  const r = mkdtempSync(join(tmpdir(), "desynchro-")), app = join(r, "mono", "apps", "mobile"), ecrire = (f, t) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, t); };
  cpSync(join(APP, "scripts"), join(app, "scripts"), { recursive: true }); cpSync(join(APP, "package.json"), join(app, "package.json"));
  for (const d of ["scripts", "packages"]) symlinkSync(join(MONO, d), join(r, "mono", d)); for (const x of ["node_modules", "src"]) symlinkSync(join(APP, x), join(app, x));
  const index = JSON.stringify({ sources: { elus: { maires_maj: "2026-12-01" } } }); ecrire(join(r, "mono", "data", "index.json"), index);
  const servis = Object.fromEntries([...new Set(FICHIERS)].map(f => [f, `{"f":"${f}"}`])); servis["index.json"] = index;
  ecrire(join(r, "data", "empreintes-publication.json"), JSON.stringify({ v: 1, algorithme: "sha256", genere_le: QUAND, fichiers: Object.fromEntries(Object.entries(servis).map(([f, t]) => [f, sha(t)])) }));
  ecrire(join(r, "bin", "npx"), "#!/bin/sh\nmkdir -p dist && echo nouvelle > dist/index.html\n"); spawnSync("chmod", ["+x", join(r, "bin", "npx")]);
  const lancer = (cas, change = {}) => {
    ecrire(join(r, "netlify.mjs"), `const S = ${JSON.stringify({ ...servis, ...change })};
globalThis.fetch = async u => { ${cas === "panne" ? 'throw new Error("reseau coupe");' : ""} const f = String(u).split("/data/")[1].split("?")[0]; return f in S ? new Response(S[f], { headers: { "content-type": "application/json" } }) : new Response("", { status: 404 }); };`);
    return spawnSync(process.execPath, ["--import", join(r, "netlify.mjs"), "scripts/build-web.mjs"], { cwd: app, encoding: "utf8", env: { ...process.env, CI: "1", PATH: join(r, "bin") + ":" + process.env.PATH } });
  };
  const shell = (nom, evenement) => spawnSync("bash", ["-e", "-c", etape(nom, evenement)], { cwd: app, encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: join(r, "sortie") } });
  /* La version cohérente gardée au déploiement précédent. */
  const ok = JSON.stringify({ v: 1, collecte: QUAND, statut: "ok" });
  const cache = join(r, "cache"); ecrire(join(cache, "index.html"), "ancienne\n"); ecrire(join(cache, "data", "publication.json"), ok);
  ecrire(join(cache, "data", "empreintes.json"), JSON.stringify({ v: 1, fichiers: { "publication.json": sha(ok), "deputes.json": "x" } }));
  return { r, app, cache, lancer, shell, dist: join(app, "dist"), temoin: join(app, ".desynchro"), sortie: () => (existsSync(join(r, "sortie")) ? readFileSync(join(r, "sortie"), "utf8") : "") };
}
const BLOQUEE = "Construction bloquee par un desaccord ?", MARQUER = "La marquer « desynchro »", AUTRE = FICHIERS.find(f => f !== "index.json");

test("Netlify et Git diffèrent après une collecte : bloqué, puis l'ancienne version est remise, marquée, et rien d'autre n'y change", () => {
  const d = depot(), b = d.lancer("desaccord", { [AUTRE]: '{"autre":"collecte"}' });
  assert.equal(b.status, 1, b.stderr); assert.match(b.stderr, /Rien n'est deploye/); assert.ok(existsSync(d.temoin), "le témoin est posé");
  assert.equal(d.shell(BLOQUEE, "workflow_run").status, 0); assert.match(d.sortie(), /oui=1/); assert.ok(!existsSync(d.dist), "la version bloquée est effacée");
  cpSync(d.cache, d.dist, { recursive: true }); const m = d.shell(MARQUER, "workflow_run"); assert.equal(m.status, 0, m.stderr);
  assert.equal(readFileSync(join(d.dist, "index.html"), "utf8"), "ancienne\n");
  const t = readFileSync(join(d.dist, "data", "publication.json"), "utf8"), e = JSON.parse(readFileSync(join(d.dist, "data", "empreintes.json"), "utf8"));
  assert.equal(JSON.parse(t).statut, "desynchro"); assert.equal(e.fichiers["publication.json"], sha(t)); assert.equal(e.fichiers["deputes.json"], "x");
  rmSync(d.r, { recursive: true });
});
test("même désaccord pendant un push : bloqué, sans rien annoncer au lecteur", () => {
  const d = depot(); d.lancer("desaccord", { [AUTRE]: "{}" });
  assert.equal(d.shell(BLOQUEE, "push").status, 1); assert.doesNotMatch(d.sortie(), /oui=1/); rmSync(d.r, { recursive: true });
});
test("aucune version gardée : l'étape échoue, le site en ligne reste tel quel", () => {
  const d = depot(); d.lancer("desaccord", { [AUTRE]: "{}" }); assert.equal(d.shell(BLOQUEE, "workflow_run").status, 0);
  assert.equal(d.shell(MARQUER, "workflow_run").status, 1); rmSync(d.r, { recursive: true });
});
test("Netlify injoignable n'est pas une désynchronisation : bloqué, mais jamais annoncé comme un désaccord", () => {
  const d = depot(); writeFileSync(join(d.r, "mono", "data", "index.json"), '{"local":1}'); const b = d.lancer("panne");
  assert.equal(b.status, 1); assert.ok(!existsSync(d.temoin), "aucun témoin : " + b.stderr.slice(0, 300));
  assert.equal(d.shell(BLOQUEE, "workflow_run").status, 1); rmSync(d.r, { recursive: true });
});
