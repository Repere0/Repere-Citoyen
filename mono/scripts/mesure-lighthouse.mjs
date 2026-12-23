/* LIGHTHOUSE EN PRODUCTION (issue #190, porteur, 22/12/2026) : cinq passes par page, médiane et étendue. Lecture seule.
 * Le conteneur de travail ne joint pas repere-enq.pages.dev, et une passe seule varie trop (27 à 67 en local).
 * Usage (runner GitHub) : node scripts/mesure-lighthouse.mjs mobile|ordinateur [passes] [vide|commune]
 * LIGHTHOUSE_DOSSIER : dossier où `lighthouse` est installé. LIGHTHOUSE_BASE et LIGHTHOUSE_PAGES : essai local. */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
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

/* La cause, en clair : ce qui occupe le fil principal, le code non utilisé, l'élément le plus grand et ce qui bouge. */
export function causes(r) {
  const lignes = (k, f, n = 5) => (r?.audits?.[k]?.details?.items || []).slice(0, n).map(f);
  const court = u => String(u || "?").replace(/^https?:\/\/[^/]+/, "").replace(/-[0-9a-f]{32}/, "").split("/").pop() || "/";
  const lcp = (r?.audits?.["lcp-breakdown-insight"]?.details?.items || []).flatMap(x => (x.type === "node" ? [x.snippet] : x.items || [])).map(x => (typeof x === "string" ? x.slice(0, 160) : `${x.label || x.subpart || "?"} ${Math.round(x.duration || 0)} ms`));
  return [
    `fil principal : ${lignes("mainthread-work-breakdown", x => `${x.groupLabel} ${Math.round(x.duration)} ms`).join(", ")}`,
    `scripts : ${lignes("bootup-time", x => `${court(x.url)} ${Math.round(x.total)} ms`).join(", ")}`,
    `tâches longues : ${lignes("long-tasks", x => `${court(x.url)} ${Math.round(x.duration)} ms à ${Math.round(x.startTime)}`, 8).join(", ")}`,
    `code non utilisé : ${lignes("unused-javascript", x => `${court(x.url)} ${Math.round(x.wastedBytes / 1024)} Ko`).join(", ")}`,
    `plus gros fichiers : ${lignes("total-byte-weight", x => `${court(x.url)} ${Math.round(x.totalBytes / 1024)} Ko`, 8).join(", ")}`,
    `plus grand élément : ${lcp.join(" ; ")}`,
    `décalages : ${lignes("layout-shifts", x => `${(x.score || 0).toFixed(3)} ${String(x.node?.snippet || "").slice(0, 120)}`).join(" ; ")}`,
  ];
}
/* Le plus grand élément de CETTE passe : son heure simulée, son heure observée, son texte. La médiane d'une page peut changer
   parce que l'élément change, et la première passe seule ne le dit pas (accueil, 23/12/2026 : 0,8 s puis 6,0 s). */
export function plusGrand(r) {
  const s = v => (typeof v === "number" ? `${(v / 1000).toFixed(1)} s` : "?");
  const n = (r?.audits?.["lcp-breakdown-insight"]?.details?.items || []).find(x => x.type === "node");
  return `${s(r?.audits?.["largest-contentful-paint"]?.numericValue)} (observé ${s(r?.audits?.metrics?.details?.items?.[0]?.observedLargestContentfulPaint)}) « ${String(n?.nodeLabel || n?.snippet || "?").replace(/\s+/g, " ").slice(0, 90)} »`;
}
/* Une commune choisie : posée dans le stockage local AVANT la mesure, comme le fait l'accueil ; jamais dans une adresse. */
export const COMMUNE = { d: "77", c: "77288" };

async function main() {
  const [format = "mobile", n = "5", qui = "vide"] = process.argv.slice(2);
  const base = process.env.LIGHTHOUSE_BASE || BASE;
  const outil = createRequire(path.join(process.env.LIGHTHOUSE_DOSSIER || process.cwd(), "x.js"));
  const charger = async nom => import(pathToFileURL(outil.resolve(nom)).href);
  const { default: lighthouse, desktopConfig } = await charger("lighthouse");
  const puppeteer = (await charger("puppeteer-core")).default;
  const choix = process.env.LIGHTHOUSE_PAGES ? PAGES.filter(([, c]) => process.env.LIGHTHOUSE_PAGES.split(",").includes(c)) : PAGES;
  const sortie = [`### ${format}, ${qui === "commune" ? "commune choisie" : "appareil vide"}, ${n} passes, ${new Date().toISOString()}`, "", entete()];
  let faites = 0;
  for (const [nom, chemin] of choix) {
    const rapports = [];
    for (let i = 0; i < Number(n); i++) {
      let nav, j = null;
      try {
        nav = await puppeteer.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }), headless: true, args: process.env.LIGHTHOUSE_SANS_BAC ? ["--no-sandbox"] : [] });
        if (qui === "commune") {
          /* manifest.json : même origine, sans charger l'application ; le cache reste celui d'une première visite. */
          const p = await nav.newPage(); await p.goto(base + "/manifest.json");
          for (const kv of [["repere.departement", JSON.stringify(COMMUNE)], ["repere.profil", JSON.stringify({ prenomRepondu: true })]]) await p.evaluate(([k, v]) => localStorage.setItem(k, v), kv);
          await p.close();
        }
        const r = await lighthouse(base + chemin, { port: Number(new URL(nav.wsEndpoint()).port), logLevel: "error", onlyCategories: NOTES.map(x => x[0]), disableStorageReset: qui === "commune" }, format === "ordinateur" ? desktopConfig : undefined);
        j = r?.lhr || null;
        if (j?.runtimeError) { console.log(`${nom} passe ${i + 1} : ${j.runtimeError.message}`); j = null; }
      } catch (e) { console.log(`${nom} passe ${i + 1} : échec ${String(e.message || e).slice(0, 300)}`); }
      finally { await nav?.close().catch(() => {}); }
      if (j) {
        faites++;
        const rates = Object.values(j.audits).filter(a => a.score === 0 && a.scoreDisplayMode === "binary").map(a => a.id);
        console.log(`${nom} passe ${i + 1} : ${Math.round((j.categories.performance.score ?? 0) * 100)} ; ratés : ${rates.join(", ") || "aucun"} ; plus grand élément : ${plusGrand(j)}`);
        if (!rapports.some(Boolean)) for (const l of causes(j)) console.log("   " + l);
      }
      rapports.push(j);
    }
    sortie.push(ligne(nom, rapports));
  }
  console.log("\n" + sortie.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, sortie.join("\n") + "\n\n");
  if (!faites) { console.error("Aucune passe n'a abouti : rien n'est mesuré."); process.exit(1); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
