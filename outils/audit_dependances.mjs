/* AUDIT DES DÉPENDANCES (porteur, 28/12/2026). Lit le rapport JSON de `npm audit` ou de `pnpm audit`, l'écrit dans le résumé du
 * run, et ne sort en erreur que pour une faille CRITIQUE : les autres sont signalées (les deux « élevées » connues au
 * 28/12/2026, ws et http-cache-semantics, sont dans des outils de développement). Un rapport illisible (registre muet) n'est
 * jamais « aucune faille » : c'est « non vérifié », en avertissement. Aucune dépendance ajoutée.
 * Usage : node outils/audit_dependances.mjs <nom> <rapport.json> [<nom> <rapport.json> ...] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const NIVEAUX = ["critical", "high", "moderate", "low"], FR = { critical: "critiques", high: "élevées", moderate: "modérées", low: "faibles" };

export function lire(texte) {
  let j; try { j = JSON.parse(texte); } catch { return null; }
  const v = j?.metadata?.vulnerabilities;
  if (!v || !NIVEAUX.every(n => Number.isInteger(v[n]))) return null;
  /* npm : `vulnerabilities` par paquet ; pnpm : `advisories` par avis. */
  const liste = j.vulnerabilities ? Object.values(j.vulnerabilities).map(x => [x.name, x.severity]) : Object.values(j.advisories || {}).map(x => [x.module_name, x.severity]);
  return { compte: Object.fromEntries(NIVEAUX.map(n => [n, v[n]])), graves: [...new Set(liste.filter(([, s]) => s === "critical" || s === "high").map(([n, s]) => `${n} (${s === "critical" ? "critique" : "élevée"})`))].sort() };
}
export function bilan(rapports) {
  const lignes = ["### Audit des dépendances", "", `| Projet | ${NIVEAUX.map(n => FR[n]).join(" | ")} | Paquets graves |`, "|---|---|---|---|---|---|"], alertes = [];
  let critique = false;
  for (const { nom, texte } of rapports) {
    const r = lire(texte);
    if (!r) { lignes.push(`| ${nom} | ? | ? | ? | ? | non vérifié : rapport illisible |`); alertes.push(`::warning title=Audit des dépendances::${nom} : non vérifié, rapport illisible`); continue; }
    lignes.push(`| ${nom} | ${NIVEAUX.map(n => r.compte[n]).join(" | ")} | ${r.graves.join(", ")} |`);
    if (r.compte.critical) { critique = true; alertes.push(`::error title=Faille critique::${nom} : ${r.graves.join(", ")}`); }
    else if (r.compte.high) alertes.push(`::warning title=Failles élevées::${nom} : ${r.graves.join(", ")}`);
  }
  return { texte: lignes.join("\n"), alertes, critique };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const a = process.argv.slice(2), rapports = [];
  if (!a.length || a.length % 2) { console.error("usage : audit_dependances.mjs <nom> <rapport.json> ..."); process.exit(2); }
  for (let i = 0; i < a.length; i += 2) rapports.push({ nom: a[i], texte: fs.existsSync(a[i + 1]) ? fs.readFileSync(a[i + 1], "utf8") : "" });
  const b = bilan(rapports);
  console.log(b.texte); for (const l of b.alertes) console.log(l);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${b.texte}\n`);
  if (b.critique) process.exitCode = 1;
}
