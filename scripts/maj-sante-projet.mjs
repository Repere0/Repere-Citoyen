#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = process.env.GITHUB_REPOSITORY || "Repere0/Repere-Citoyen";
const REPORT = path.join(ROOT, "docs/obsidian/00-Meta/Sante-Projet.md");
const MAX_COLLECTE_OK_H = 36;
const MAX_COLLECTE_ALERTE_H = 48;

function ghJson(args) {
  try {
    return JSON.parse(execFileSync("gh", args, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }));
  } catch {
    return null;
  }
}
function quote(value) {
  return JSON.stringify(value);
}
function formatDate(date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "short",
    timeStyle: "medium",
  }).format(date);
}
function inspectGitHub() {
  const prs = ghJson(["pr", "list", "-R", REPO, "--state", "open", "--limit", "1000", "--json", "number"]);
  const issues = ghJson(["issue", "list", "-R", REPO, "--state", "open", "--limit", "1000", "--json", "number,labels"]);
  const runs = ghJson(["run", "list", "-R", REPO, "--branch", "main", "--limit", "1", "--json", "name,workflowName,status,conclusion,updatedAt,url,event,headBranch"]);
  const counts = Array.isArray(issues) ? { p0: 0, p1: 0 } : null;
  if (counts) {
    for (const issue of issues) {
      const labels = Array.isArray(issue.labels) ? issue.labels.map((label) => String(label.name || "").toLowerCase()) : [];
      if (labels.includes("p0")) counts.p0++;
      if (labels.includes("p1")) counts.p1++;
    }
  }
  return {
    prs: Array.isArray(prs) ? prs.length : null,
    issues: counts,
    ci: Array.isArray(runs) && runs.length ? runs[0] : null,
  };
}
async function inspectProduction() {
  try {
    const response = await fetch("https://repere-enq.pages.dev", {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });
    return { status: response.status, url: response.url };
  } catch {
    return { status: null, url: "https://repere-enq.pages.dev" };
  }
}
function newestJson() {
  const candidates = [
    path.join(ROOT, "mono/data"),
    path.join(ROOT, "mono/apps/mobile/data"),
    path.join(ROOT, "data/departments"),
  ];
  let newest = null;
  const visit = (directory) => {
    let entries;
    try { entries = readdirSync(directory, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (entry.name === "node_modules" || entry.name === ".git" || entry.name.startsWith(".")) continue;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (entry.isFile() && entry.name.toLowerCase().endsWith(".json")) {
        try {
          const mtime = statSync(file).mtime;
          if (!newest || mtime > newest.mtime) newest = { file, mtime };
        } catch { /* un fichier peut disparaître pendant le parcours */ }
      }
    }
  };
  for (const directory of candidates) visit(directory);
  return newest;
}
function indicateurCollecte(last, now) {
  if (!last) return { emoji: "🔴", label: "Aucun JSON trouvé", age: null };
  const age = Math.max(0, (now.getTime() - last.mtime.getTime()) / 3600000);
  if (age <= MAX_COLLECTE_OK_H) return { emoji: "🟢", label: "Récente", age };
  if (age <= MAX_COLLECTE_ALERTE_H) return { emoji: "🟡", label: "À vérifier", age };
  return { emoji: "🔴", label: "En retard", age };
}
function indicateurCi(ci) {
  if (!ci) return { emoji: "⚪", label: "Indisponible", detail: "Aucun run trouvé ou gh non connecté." };
  const workflow = ci.workflowName || ci.name || "CI";
  const date = ci.updatedAt ? formatDate(new Date(ci.updatedAt)) : "date inconnue";
  if (ci.status !== "completed") return { emoji: "🟡", label: "En cours", detail: `${workflow} · ${date}` };
  if (ci.conclusion === "success") return { emoji: "🟢", label: "Réussie", detail: `${workflow} · ${date}` };
  return { emoji: "🔴", label: ci.conclusion || "Échec", detail: `${workflow} · ${date}` };
}

const now = new Date();
const github = inspectGitHub();
const [production, dataFile] = await Promise.all([inspectProduction(), Promise.resolve(newestJson())]);
const collecte = indicateurCollecte(dataFile, now);
const ci = indicateurCi(github.ci);
const issuesTotal = github.issues ? github.issues.p0 + github.issues.p1 : null;
const githubStatus = github.prs === null ? "⚪ gh indisponible"
  : github.prs > 15 ? "🟡 À relire" : "🟢 Suivi";
const pStatus = !github.issues ? "⚪ Indisponible"
  : issuesTotal > 0 ? "🔴 À traiter" : "🟢 Aucun P0/P1";
const siteStatus = production.status === 200 ? "🟢 En ligne" : "🔴 Indisponible";
const collectionPath = dataFile ? path.relative(ROOT, dataFile.file).replaceAll(path.sep, "/") : "—";
const collectionDate = dataFile ? formatDate(dataFile.mtime) : "—";
const collectionAge = collecte.age === null ? "—" : `${collecte.age.toFixed(1)} h`;
const prDetail = github.prs === null ? "gh indisponible ou non authentifié" : `${github.prs} PR ouverte(s)`;
const pDetail = github.issues ? `P0 : ${github.issues.p0} · P1 : ${github.issues.p1}` : "gh indisponible ou non authentifié";
const ciUrl = github.ci?.url ? ` ([run](${github.ci.url}))` : "";
const siteDetail = production.status === null ? "Requête échouée ou délai dépassé"
  : `HTTP ${production.status} — [${production.url}](${production.url})`;
const rows = [
  ["Pull requests ouvertes", githubStatus, prDetail],
  ["Issues prioritaires", pStatus, pDetail],
  ["Dernière CI sur main", `${ci.emoji} ${ci.label}`, ci.detail + ciUrl],
  ["Site de production", siteStatus, siteDetail],
  ["Dernier JSON de collecte", `${collecte.emoji} ${collecte.label}`, `${collectionPath} · ${collectionDate} · ${collectionAge}`],
];
const frontmatter = [
  "---",
  "type: sante-projet",
  `actualise_le: ${quote(formatDate(now))}`,
  `pr_ouvertes: ${github.prs ?? "null"}`,
  `issues_p0: ${github.issues?.p0 ?? "null"}`,
  `issues_p1: ${github.issues?.p1 ?? "null"}`,
  `ci_statut: ${quote(github.ci?.conclusion || github.ci?.status || "indisponible")}`,
  `site_http: ${production.status ?? "null"}`,
  `collecte_fichier: ${quote(collectionPath)}`,
  `collecte_modifiee_le: ${quote(collectionDate)}`,
  `collecte_age_heures: ${collecte.age === null ? "null" : collecte.age.toFixed(1)}`,
  `collecte_statut: ${quote(collecte.label)}`,
  "tags: [meta, sante-projet]",
  "---",
  "",
  "# Santé du projet",
  "",
  `Dernière mise à jour : ${formatDate(now)} (heure de Paris).`,
  "",
  "| Indicateur | État | Détail |",
  "|---|---|---|",
  ...rows.map(([name, state, detail]) => `| ${name} | ${state} | ${String(detail).replaceAll("|", "\\|")} |`),
  "",
  "> [!info] Seuils",
  `> La collecte est 🟢 jusqu'à ${MAX_COLLECTE_OK_H} h, 🟡 jusqu'à ${MAX_COLLECTE_ALERTE_H} h, puis 🔴. Toute réponse autre que HTTP 200 est signalée en alerte.`,
  "> Les issues P0/P1 sont comptées via leurs labels GitHub; seuls les titres, numéros et labels sont lus.",
  "",
].join("\n");
mkdirSync(path.dirname(REPORT), { recursive: true });
writeFileSync(REPORT, frontmatter, "utf8");
console.log(`Santé du projet mise à jour : ${path.relative(ROOT, REPORT)}`);
