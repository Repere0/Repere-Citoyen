/* La collecte remet ses données à Cloudflare sans Netlify (28/12/2026, docs/collecte-cloudflare.md). Ce que ce contrôle NE prouve PAS : le dépôt et la
 * lecture réels d'un artefact, qui n'existent que sur GitHub. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE_DOSSIER, choisir, lecteurDossier, NOM_ARTEFACT } from "../scripts/artefact-collecte.mjs";
import { FICHIERS, miroir, verdictMiroir } from "../scripts/miroir-donnees.mjs";

const sha = t => createHash("sha256").update(t).digest("hex"), tmp = () => mkdtempSync(join(tmpdir(), "artefact-"));
const LE = Date.parse("2027-01-04T00:00:00Z");
const a = (id, quand, plus = {}, run = {}) => ({ id, name: NOM_ARTEFACT, size_in_bytes: 1, created_at: quand, workflow_run: { head_branch: "main", repository_id: 1, head_repository_id: 1, ...run }, ...plus });

test("l'artefact choisi : le plus récent de main, dans ce dépôt, encore gardé", () => {
  assert.equal(choisir([a(1, "2027-01-02T00:00:00Z"), a(2, "2027-01-03T00:00:00Z")], LE).id, 2);
  assert.equal(choisir([a(1, "2027-01-02T00:00:00Z"), a(2, "2027-01-03T00:00:00Z", {}, { head_repository_id: 9 }), a(3, "2027-01-03T00:00:00Z", {}, { head_branch: "autre" }),
    a(5, "2027-01-03T00:00:00Z", { name: "collectes-essai" })], LE).id, 1);
  assert.equal(choisir([a(4, "2026-09-01T00:00:00Z")], LE), null, "plus de 90 jours : GitHub l'a effacé"); assert.equal(choisir([]), null);
});
test("les données d'un dossier passent par la même vérification que celles de Netlify", async () => {
  const src = tmp(), manifeste = { v: 1, algorithme: "sha256", fichiers: {} };
  for (const f of FICHIERS) { mkdirSync(join(src, f, ".."), { recursive: true }); writeFileSync(join(src, f), "{}"); manifeste.fichiers[f] = sha("{}"); }
  const lire = () => miroir(tmp(), { base: BASE_DOSSIER, fetchFn: lecteurDossier(src), manifeste, attente: 0 });
  const bon = await lire(); assert.equal(bon.copies.length, FICHIERS.length); assert.equal(verdictMiroir(bon).bloquant, false);
  writeFileSync(join(src, FICHIERS[0]), '{"change":1}'); const mauvais = await lire();
  assert.equal(verdictMiroir(mauvais).bloquant, true); assert.ok(!mauvais.copies.includes(FICHIERS[0]));
});
test("un chemin qui sort du dossier n'est jamais lu", async () => {
  const d = tmp(); mkdirSync(join(d, "data")); writeFileSync(join(d, "secret.json"), "{}");
  assert.equal((await lecteurDossier(join(d, "data"))(BASE_DOSSIER + "/../secret.json")).status, 404);
});
test("le script : prend l'archive, dit « absent » sans artefact, échoue si l'API échoue", () => {
  const d = tmp(), bin = join(d, "bin"); mkdirSync(bin); writeFileSync(join(d, "index.json"), "{}");
  assert.equal(spawnSync("zip", ["-q", "a.zip", "index.json"], { cwd: d }).status, 0);
  const lancer = (liste, sortie) => {
    writeFileSync(join(d, "liste.json"), JSON.stringify({ artifacts: liste }));
    writeFileSync(join(bin, "gh"), sortie || `#!/bin/sh\ncase "$2" in */zip) cat "${d}/a.zip";; *) cat "${d}/liste.json";; esac\n`); chmodSync(join(bin, "gh"), 0o755);
    return spawnSync(process.execPath, [fileURLToPath(new URL("../scripts/artefact-collecte.mjs", import.meta.url)), join(d, "sortie")], { encoding: "utf8", env: { ...process.env, PATH: bin + ":" + process.env.PATH, GITHUB_REPOSITORY: "x/y" } });
  };
  assert.equal(lancer([]).stdout.trim(), "absent"); assert.ok(!existsSync(join(d, "sortie")));
  assert.equal(lancer([], "#!/bin/sh\nexit 1\n").status, 1);
  const r = lancer([a(7, new Date().toISOString())]); assert.equal(r.status, 0, r.stderr); assert.equal(readFileSync(join(d, "sortie", "index.json"), "utf8"), "{}");
});
test("cloudflare.yml prend l'artefact avant de construire, sans nouveau secret", () => {
  const y = readFileSync(new URL("../../../../.github/workflows/cloudflare.yml", import.meta.url), "utf8"), i = y.indexOf("- name: Prendre les donnees de la collecte"), j = y.indexOf("- name: Construire (export web");
  assert.ok(i > 0 && i < j); assert.match(y.slice(i, j), /GH_TOKEN: \$\{\{ github\.token \}\}/); assert.doesNotMatch(y.slice(i, j), /secrets\.[A-Z]/); assert.match(y, /^ {2}actions: read$/m);
});
