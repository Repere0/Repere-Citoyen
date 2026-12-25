/* SECURITE DES WORKFLOWS GITHUB (01/12/2026, mega-patch securite, lots A et B).
 *
 * Lit chaque .github/workflows/*.yml (et mono/ci/*.yml, s'il en existe : copies a poser a la main) et refuse :
 *   - `pull_request_target` (le code d'une PR d'un fork s'executerait avec les secrets) ;
 *   - un secret pose au niveau du JOB (env: du job) : il serait lisible par chaque etape, `npm ci` et ses scripts
 *     d'installation compris. Un secret ne va qu'a l'etape qui le consomme ;
 *   - un `actions/checkout` sans `persist-credentials: false` (le jeton resterait dans .git/config) ;
 *   - un outil lance par `npx` sans version exacte (netlify-cli, wrangler) quand il recoit un jeton.
 * Garde par lignes, a dessein : les workflows ont une forme connue, et aucun analyseur YAML n'est une dependance
 * directe de mono/. Chaque regle est prouvee sur un workflow fautif en memoire (tests du bas). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const dossiers = [join(RACINE, ".github", "workflows"), join(RACINE, "mono", "ci")].filter(existsSync);
const workflows = dossiers.flatMap(d => readdirSync(d).filter(f => /\.ya?ml$/.test(f)).map(f => ({ nom: `${d.split("/").slice(-2).join("/")}/${f}`, texte: readFileSync(join(d, f), "utf8") })));

const sansCommentaire = l => l.replace(/\s+#.*$/, "").replace(/^\s*#.*$/, "");
const indent = l => l.match(/^ */)[0].length;

export function fautes(texte) {
  const out = [];
  const lignes = texte.split("\n").map(sansCommentaire);
  /* 1. pull_request_target */
  lignes.forEach((l, i) => { if (/\bpull_request_target\b/.test(l)) out.push(`l.${i + 1} : pull_request_target`); });
  /* 2. secrets au niveau du job : un « env: » indente de 4 sous « jobs: » (clé du job a 2 espaces) */
  let dansJobs = false;
  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i];
    if (/^jobs:\s*$/.test(l)) { dansJobs = true; continue; }
    if (/^\S/.test(l)) dansJobs = false;
    if (dansJobs && /^ {4}env:\s*$/.test(l)) {
      for (let j = i + 1; j < lignes.length && (lignes[j].trim() === "" || indent(lignes[j]) > 4); j++)
        if (/\$\{\{\s*secrets\./.test(lignes[j])) out.push(`l.${j + 1} : secret au niveau du job`);
    }
  }
  /* 3. checkout sans persist-credentials: false */
  for (let i = 0; i < lignes.length; i++) {
    if (!/uses:\s*actions\/checkout@/.test(lignes[i])) continue;
    const base = indent(lignes[i].replace(/- /, "  "));
    let ok = false;
    for (let j = i + 1; j < lignes.length && (lignes[j].trim() === "" || indent(lignes[j]) >= base) && !/^\s*- /.test(lignes[j]); j++)
      if (/persist-credentials:\s*false/.test(lignes[j])) ok = true;
    if (!ok) out.push(`l.${i + 1} : checkout sans persist-credentials: false`);
  }
  /* 4. npx d'un outil qui recoit un jeton : version exacte */
  lignes.forEach((l, i) => {
    const m = l.match(/npx\s+(?:--yes\s+)?(netlify-cli|wrangler)(@[\w.-]+)?/);
    if (m && !/^@\d+\.\d+\.\d+$/.test(m[2] || "")) out.push(`l.${i + 1} : npx ${m[1]} sans version exacte`);
  });
  return out;
}

export function nonEpingles(texte) {
  return texte.split("\n").map(sansCommentaire).flatMap((l, i) => {
    const m = l.match(/uses:\s*([^\s@]+)@(\S+)/);
    return m && !m[1].startsWith("./") && !/^[0-9a-f]{40}$/.test(m[2]) ? [`l.${i + 1} : ${m[1]}@${m[2]}`] : [];
  });
}

test("chaque workflow : ni pull_request_target, ni secret au niveau du job, ni checkout qui garde le jeton, ni npx sans version", () => {
  assert.ok(workflows.length >= 10, "les workflows sont bien lus");
  const toutes = workflows.flatMap(w => fautes(w.texte).map(f => `${w.nom} ${f}`));
  assert.deepEqual(toutes, []);
});

test("la garde attrape chaque faute sur un workflow fautif (preuve qu'elle n'est pas vide)", () => {
  const fautif = [
    "on:", "  pull_request_target:", "jobs:", "  j:", "    runs-on: ubuntu-24.04", "    env:",
    "      JETON: ${{ secrets.NETLIFY_AUTH_TOKEN }}", "    steps:", "      - uses: actions/checkout@v7",
    "      - run: npx --yes netlify-cli deploy", "      - run: npx wrangler@latest pages deploy",
  ].join("\n");
  const f = fautes(fautif).join(" | ");
  for (const attendu of ["pull_request_target", "secret au niveau du job", "checkout sans persist-credentials", "npx netlify-cli sans version", "npx wrangler sans version"])
    assert.ok(f.includes(attendu), `non detecte : ${attendu} (${f})`);
  const sain = [
    "on:", "  push:", "jobs:", "  j:", "    env:", "      HORS_MAIN: ${{ github.ref != 'refs/heads/main' }}", "    steps:",
    "      - uses: actions/checkout@0123456789abcdef0123456789abcdef01234567 # v7", "        with:", "          persist-credentials: false",
    "      - name: deployer", "        env:", "          JETON: ${{ secrets.NETLIFY_AUTH_TOKEN }}", "        run: npx --yes netlify-cli@27.22.0 deploy",
  ].join("\n");
  assert.deepEqual(fautes(sain), []);
  assert.deepEqual(nonEpingles(sain), []);
  assert.equal(nonEpingles(fautif).length, 1);
});

test("lot B : chaque action est epinglee sur un SHA complet (une etiquette @v7 se deplace, un SHA non)", () => {
  const toutes = workflows.flatMap(w => nonEpingles(w.texte).map(f => `${w.nom} ${f}`));
  assert.deepEqual(toutes, []);
});

test("épreuve : une à la fois, et aucune en attente n'est annulée par la suivante (#159)", () => {
  const y = readFileSync(join(RACINE, ".github", "workflows", "epreuve.yml"), "utf8");
  const bloc = /^concurrency:\n((?: .*\n|\s*#.*\n)+)/m.exec(y)[1];
  assert.match(bloc, /^ {2}group: epreuve-sources-publiques$/m, "un seul groupe : les sources publiques ne sont pas sollicitées en parallèle");
  assert.match(bloc, /^ {2}cancel-in-progress: false$/m);
  assert.match(bloc, /^ {2}queue: max$/m, "sans queue: max, GitHub ne garde qu'une épreuve en attente");
});

test("une collecte en attente repart de la tête de la branche, pas du commit qui l'a déclenchée (25/12/2026)", () => {
  const y = readFileSync(new URL("../../.github/workflows/collecte.yml", import.meta.url), "utf8"), i = y.indexOf("actions/checkout@");
  assert.match(y.slice(i, i + 1600), /\n          ref: \$\{\{ github\.ref \}\}\n/);
  assert.match(y, /cancel-in-progress: false/);
});
