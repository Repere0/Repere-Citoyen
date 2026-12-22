/* LIGHTHOUSE EN PRODUCTION (issue #190, porteur, 22/12/2026) : cinq passes par page, médiane et étendue. Lecture seule.
 * Le conteneur de travail ne joint pas repere-enq.pages.dev, et une passe seule varie trop (27 à 67 en local).
 * Usage (runner GitHub) : node scripts/mesure-lighthouse.mjs mobile|ordinateur [passes] */
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const BASE = "https://repere-enq.pages.dev";
export const PAGES = [["Accueil", "/"], ["Ma commune", "/chez-vous"], ["Calendrier", "/a-venir"], ["Assemblée", "/scrutins"], ["Outils", "/outils"]];
const NOTES = [["performance", "Performance"], ["accessibility", "Accessibilité"], ["best-practices", "Bonnes pratiques"], ["seo", "Référencement"]];
const TEMPS = [["first-contentful-paint", "Premier affichage", 1000, "s"], ["largest-contentful-paint", "Plus grand élément", 1000, "s"], ["total-blocking-time", "Blocage", 1, "ms"], ["cumulative-layout-shift", "Décalage", 1, ""], ["total-byte-weight", "Poids", 1024, "Ko"]];

export const mediane = l => { const t = [...l].sort((a, b) => a - b), m = t.length >> 1; return !t.length ? null : t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
const nombre = (x, u) => (u === "s" ? x.toFixed(1) : u === "" ? x.toFixed(3) : String(Math.round(x)));
/* « médiane (min à max) » ; une passe sans valeur est comptée comme manquante, jamais comme un zéro. */
export function dire(l, u = "ms") {
  const v = l.filter(x => typeof x === "number" && Number.isFinite(x));
  if (!v.length) return "non mesuré";
  return `${nombre(mediane(v), u)} (${nombre(Math.min(...v), u)} à ${nombre(Math.max(...v), u)})${v.length < l.length ? ` sur ${v.length}` : ""}`;
}
export function ligne(nom, rapports) {
  return `| ${nom} | ${NOTES.map(([k]) => dire(rapports.map(r => (typeof r?.categories?.[k]?.score === "number" ? r.categories[k].score * 100 : null)))).join(" | ")} | ${TEMPS.map(([k, , d, u]) => dire(rapports.map(r => (typeof r?.audits?.[k]?.numericValue === "number" ? r.audits[k].numericValue / d : null)), u)).join(" | ")} |`;
}
export const entete = () => { const c = ["Page", ...NOTES.map(x => x[1]), ...TEMPS.map(x => (x[3] ? `${x[1]} (${x[3]})` : x[1]))]; return `| ${c.join(" | ")} |\n|${c.map(() => "---").join("|")}|`; };

function main() {
  const [format = "mobile", n = "5"] = process.argv.slice(2);
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "lh-"));
  const sortie = [`### ${format}, ${n} passes, ${new Date().toISOString()}`, "", entete()];
  let faites = 0;
  for (const [nom, chemin] of PAGES) {
    const rapports = [];
    for (let i = 0; i < Number(n); i++) {
      const f = path.join(dossier, `${i}.json`); fs.rmSync(f, { force: true });
      const r = spawnSync("lighthouse", [BASE + chemin, "--quiet", "--output=json", `--output-path=${f}`, "--only-categories=performance,accessibility,best-practices,seo", "--chrome-flags=--headless=new", ...(format === "ordinateur" ? ["--preset=desktop"] : [])], { encoding: "utf8", timeout: 180000 });
      let j = null; try { j = JSON.parse(fs.readFileSync(f, "utf8")); } catch { console.log(`${nom} passe ${i + 1} : échec ${String(r.stderr || r.error || "").slice(0, 300)}`); }
      if (j?.runtimeError) { console.log(`${nom} passe ${i + 1} : ${j.runtimeError.message}`); j = null; }
      if (j) { faites++; const rates = Object.values(j.audits).filter(a => a.score === 0 && ["binary"].includes(a.scoreDisplayMode)).map(a => a.id); console.log(`${nom} passe ${i + 1} : ${Math.round(j.categories.performance.score * 100)} ; ratés : ${rates.join(", ") || "aucun"}`); }
      rapports.push(j);
    }
    sortie.push(ligne(nom, rapports));
  }
  console.log("\n" + sortie.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, sortie.join("\n") + "\n\n");
  if (!faites) { console.error("Aucune passe n'a abouti : rien n'est mesuré."); process.exit(1); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
