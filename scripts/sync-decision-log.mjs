#!/usr/bin/env node
/* LE JOURNAL DES DÉCISIONS (porteur, 08/12/2026) : une note par PR fusionnée sur main, dans
 * docs/obsidian/06-Decisions/AAAA-MM-JJ-<numéro>.md (date de fusion, heure de Paris).
 * Lancé par .github/workflows/sync-obsidian.yml (chaque jour à 18 h, heure d'hiver, et à chaque push sur main).
 * Une note déjà écrite n'est JAMAIS réécrite : le porteur peut la compléter à la main.
 * Aucune dépendance : gh (déjà sur les runners GitHub), node:child_process.
 * Usage : node scripts/sync-decision-log.mjs [--limite 5] [--depot owner/name] */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DOSSIER = "docs/obsidian/06-Decisions";
const jourParis = iso => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
const dateLongue = iso => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "long" }).format(new Date(iso));
/* Une chaîne YAML sûre : entre guillemets, antislash et guillemets échappés, sans retour à la ligne. */
export const yaml = s => JSON.stringify(String(s ?? "").replace(/[\r\n]+/g, " "));

export function noteDePR(pr) {
  if (!pr || !pr.mergedAt || !Number.isInteger(pr.number)) return null;
  const jour = jourParis(pr.mergedAt);
  const auteur = pr.author?.login || "inconnu";
  const titre = String(pr.title || "").replace(/[\r\n]+/g, " ");
  const contenu = [
    "---", "type: PR", "statut: fusionnée", `numero: ${pr.number}`, `date: ${jour}`, `auteur: ${yaml(auteur)}`,
    `lien: ${yaml(pr.url)}`, `titre: ${yaml(titre)}`, "genere: true", "tags: [decision, pr]", "---", "",
    `# PR #${pr.number} — ${titre}`, "",
    `- Fusionnée le ${dateLongue(pr.mergedAt)}`, `- Auteur : ${auteur}`, `- Sur GitHub : ${pr.url}`, "",
    "> [!note] Note générée par scripts/sync-decision-log.mjs. Elle n'est jamais réécrite : complétez-la librement",
    "> (pourquoi, alternatives écartées, lien vers la spec ou l'ADR).", "",
  ].join("\n");
  return { fichier: `${jour}-${pr.number}.md`, contenu };
}

/* Écrit les notes absentes ; renvoie les noms des fichiers créés. */
export function ecrireNotes(dossier, notes) {
  fs.mkdirSync(dossier, { recursive: true });
  const crees = [];
  for (const n of notes) {
    if (!n) continue;
    const f = path.join(dossier, n.fichier);
    if (fs.existsSync(f)) continue;
    fs.writeFileSync(f, n.contenu, "utf8");
    crees.push(n.fichier);
  }
  return crees;
}

function main() {
  const a = process.argv.slice(2);
  const val = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const limite = Number(val("--limite", "5"));
  const depot = val("--depot", process.env.DEPOT || "");
  const args = ["pr", "list", "--state", "merged", "--base", "main", "--limit", String(limite), "--json", "number,title,mergedAt,author,url"];
  if (depot) args.push("--repo", depot);
  const prs = JSON.parse(execFileSync("gh", args, { encoding: "utf8" }));
  const crees = ecrireNotes(DOSSIER, prs.map(noteDePR));
  console.log(crees.length ? `Journal des décisions : ${crees.join(", ")}` : "Journal des décisions : rien de nouveau.");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
