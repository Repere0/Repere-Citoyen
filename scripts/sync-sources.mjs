#!/usr/bin/env node
/* LE CATALOGUE DES SOURCES, VIVANT (porteur, 09/12/2026) : une note par source dans docs/obsidian/09-Sources/, à
 * partir du tableau de docs/DATA-CATALOG.md (la référence, écrite à la main) et du journal de la collecte du matin
 * (data/journal_collecte.json) : date de dernière collecte, et « En erreur » quand la collecte a échoué.
 * Les notes sont générées (genere: true) et réécrites à chaque passage ; une source retirée du catalogue disparaît.
 * Usage : node scripts/sync-sources.mjs [catalogue.md] [journal.json] [dossier] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { yaml } from "./sync-decision-log.mjs";

export const CATALOGUE = "docs/DATA-CATALOG.md";
export const JOURNAL = "data/journal_collecte.json";
export const DOSSIER = "docs/obsidian/09-Sources";
const CHAMPS = ["source", "producteur", "url", "format", "licence", "frequence", "statut", "cle"];
const nomFichier = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/* Les lignes du premier tableau à huit colonnes dont l'en-tête commence par « Source ». */
export function lireCatalogue(md) {
  const lignes = String(md).split("\n");
  const debut = lignes.findIndex(l => /^\|\s*Source\s*\|/.test(l));
  if (debut < 0) return [];
  const res = [];
  for (const l of lignes.slice(debut + 2)) {
    if (!l.startsWith("|")) break;
    const c = l.split("|").slice(1, -1).map(x => x.trim());
    if (c.length !== CHAMPS.length) continue;
    res.push(Object.fromEntries(CHAMPS.map((k, i) => [k, c[i]])));
  }
  return res;
}

export function noteDeSource(s, journal) {
  const trace = s.cle ? (journal?.sources || []).find(x => x.cle === s.cle) : null;
  const jour = trace && journal?.execute_le ? String(journal.execute_le).slice(0, 10) : null;
  const statut = trace && !trace.ok ? "En erreur" : s.statut;
  const contenu = ["---", "type: source", `source: ${yaml(s.source)}`, `producteur: ${yaml(s.producteur)}`, `url: ${yaml(s.url)}`,
    `format: ${yaml(s.format)}`, `licence: ${yaml(s.licence)}`, `frequence: ${yaml(s.frequence)}`, `statut: ${yaml(statut)}`,
    `cle_collecte: ${yaml(s.cle || "")}`, `derniere_collecte: ${jour && trace?.ok ? jour : "null"}`, "genere: true", "tags: [source]", "---", "",
    `# ${s.source} (${s.producteur})`, "",
    `- Adresse : ${s.url}`, `- Format : ${s.format} · Licence : ${s.licence} · Fréquence : ${s.frequence}`,
    `- Statut : **${statut}**` + (trace && !trace.ok ? ` — collecte du ${jour} : ${trace.erreur || "échec sans message"}` : ""),
    s.cle ? `- Collecte du matin : clé \`${s.cle}\` (outils/collecte.py)` : "- Hors de la collecte du matin (outils/collecte.py)", "",
    "> [!note] Note générée par scripts/sync-sources.mjs depuis docs/DATA-CATALOG.md : modifiez le catalogue, pas cette note.", ""].join("\n");
  return { fichier: `${nomFichier(s.producteur)}-${nomFichier(s.source)}.md`, contenu };
}

export function ecrireSources(sources, journal, dossier = DOSSIER) {
  fs.mkdirSync(dossier, { recursive: true });
  const notes = sources.map(s => noteDeSource(s, journal));
  const gardees = new Set(notes.map(n => n.fichier));
  for (const f of fs.readdirSync(dossier)) if (f.endsWith(".md") && !gardees.has(f)) fs.rmSync(path.join(dossier, f));
  for (const n of notes) fs.writeFileSync(path.join(dossier, n.fichier), n.contenu);
  return notes.length;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [cat = CATALOGUE, jour = JOURNAL, dossier = DOSSIER] = process.argv.slice(2);
  const journal = fs.existsSync(jour) ? JSON.parse(fs.readFileSync(jour, "utf8")) : null;
  console.log(`sources : ${ecrireSources(lireCatalogue(fs.readFileSync(cat, "utf8")), journal, dossier)} note(s)`);
}
