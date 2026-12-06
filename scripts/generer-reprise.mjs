#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const run = (args) => {
  try {
    return execFileSync("gh", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  } catch {
    throw new Error(`gh ${args[0]} a échoué. Vérifiez gh auth status et l'accès au dépôt.`);
  }
};
const parisDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const requestedDate = process.argv.find((arg) => arg.startsWith("--date="))?.slice(7) ?? parisDate;
if (!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) throw new Error("Date invalide; format attendu : AAAA-MM-JJ.");

const repo = JSON.parse(run(["repo", "view", "--json", "nameWithOwner,defaultBranchRef"]));
const main = repo.defaultBranchRef.name;
const branches = run(["api", "--paginate", `repos/${repo.nameWithOwner}/branches?per_page=100`, "--jq", ".[].name"]).split(/\r?\n/).filter(Boolean);
const pullRequests = JSON.parse(run(["pr", "list", "-R", repo.nameWithOwner, "--state", "open", "--limit", "100", "--json", "number,title,url,headRefName,baseRefName,isDraft"]));
const currentBranch = execFileSync("git", ["branch", "--show-current"], { cwd: root, encoding: "utf8" }).trim() || main;
const merged = JSON.parse(run(["pr", "list", "-R", repo.nameWithOwner, "--state", "merged", "--limit", "200", "--json", "number,title,mergedAt,url"]));
merged.sort((a, b) => Date.parse(b.mergedAt) - Date.parse(a.mergedAt));
const lastPr = merged[0] ? `[#${merged[0].number} — ${merged[0].title}](${merged[0].url}) (${merged[0].mergedAt.slice(0, 10)})` : "Aucune PR fusionnée trouvée.";
const issues = JSON.parse(run(["issue", "list", "-R", repo.nameWithOwner, "--state", "open", "--limit", "1000", "--json", "number,title,url,labels,updatedAt"]));
const priority = (issue) => {
  const labels = issue.labels.map((label) => label.name.toLowerCase());
  return labels.find((label) => /^p[0-3]$/.test(label)) ?? "p3";
};
const markdownText = (value) => String(value).replace(/[\r\n]+/g, " ").replace(/([\\\\`*_{}\\[\\]()#+.!|>])/g, "\\\\$1");
issues.sort((a, b) => priority(a).localeCompare(priority(b)) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
const issueTasks = issues.slice(0, 3).map((issue) => `- [ ] ${priority(issue).toUpperCase()} — [#${issue.number} ${markdownText(issue.title)}](${issue.url})`);
const specDir = join(root, "docs/obsidian/02-Specs");
const specs = existsSync(specDir) ? readdirSync(specDir).filter((name) => name.endsWith(".md") && !name.startsWith("_")).map((name) => {
  const text = readFileSync(join(specDir, name), "utf8");
  const status = text.match(/^statut:\\s*["']?([^\\r\\n"']+)/m)?.[1]?.trim() ?? "en cours";
  return { name, status, title: text.match(/^#\\s+(.+)$/m)?.[1] ?? name };
}).filter((spec) => !["livrée", "livree", "abandonnée", "abandonnee"].includes(spec.status.toLowerCase())) : [];
const journalPath = join(root, "docs/obsidian/04-Journal", `${requestedDate}.md`);
const journal = existsSync(journalPath) ? readFileSync(journalPath, "utf8").replace(/<!-- sync-github:debut -->[\\s\\S]*?<!-- sync-github:fin -->/g, "").trim() : "Aucune note de journal pour cette date.";
const nextSteps = [...journal.matchAll(/^[-*]\\s+(?:\\[ \\]\\s*)?(.+)$/gm)].map((match) => match[1]).filter((line) => /prochaine étape|todo|à faire|priorit/i.test(line));
const invariantFiles = ["CLAUDE.md", "AGENTS.md"].filter((file) => existsSync(join(root, file))).map((file) => readFileSync(join(root, file), "utf8"));
const invariants = invariantFiles.map((body) => body.match(/<!-- INVARIANTS:DEBUT -->([\\s\\S]*?)<!-- INVARIANTS:FIN -->/i)?.[1]?.trim()).find(Boolean) ?? "Consulter CLAUDE.md et les ADR de docs/adr/ avant tout changement. Ne jamais exposer de données personnelles ou secrets.";
const templatePath = join(root, "docs/obsidian/00-Meta/Templates/Template-Reprise.md");
let output = readFileSync(templatePath, "utf8");
const priorities = [...issueTasks, ...nextSteps.slice(0, 3 - issueTasks.length).map((task) => `- [ ] ${markdownText(task)}`)];
while (priorities.length < 3) priorities.push("- [ ] Priorité à documenter par le mainteneur.");
const replacements = {
  "{{DATE}}": requestedDate, "{{BRANCHE}}": currentBranch, "{{MAIN}}": main, "{{DERNIERE_PR}}": lastPr,
  "{{BRANCHES}}": branches.map((name) => `- \`${name}\``).join("\n") || "Aucune branche trouvée.",
  "{{PR_OUVERTES}}": pullRequests.length ? pullRequests.map((pr) => `- [#${pr.number} — ${markdownText(pr.title)}](${pr.url}) (${pr.headRefName} → ${pr.baseRefName}${pr.isDraft ? ", brouillon" : ""})`).join("\n") : "Aucune PR ouverte.",
  "{{INVARIANTS}}": invariants,
  "{{PRIORITES}}": priorities.slice(0, 3).join("\n"),
  "{{SPECS}}": specs.length ? specs.map((spec) => `- [[${spec.name.replace(/\\.md$/, "")}]] — ${markdownText(spec.title)} (${spec.status})`).join("\n") : "Aucune spec en cours.",
  "{{JOURNAL}}": journal || "Aucun contenu manuel."
};
for (const [needle, value] of Object.entries(replacements)) output = output.replaceAll(needle, value);
const archive = join(root, "docs/obsidian/00-Meta/Handovers", `Repere_Reprise_${requestedDate}.md`);
mkdirSync(join(root, "docs/obsidian/00-Meta/Handovers"), { recursive: true });
writeFileSync(archive, output, "utf8");
console.log(`Reprise générée pour ${requestedDate} dans docs/obsidian/00-Meta/Handovers/.`);
