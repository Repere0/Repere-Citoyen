#!/usr/bin/env node
/* LE SUIVI DES TESTEURS (porteur, 09/12/2026) : une note par testeur dans docs/obsidian/03-Retours/Testeurs/,
 * nommée Tnn-Nom.md, à partir de docs/obsidian/00-Meta/testeurs.json (rempli à la main par le porteur).
 * Le fichier source est dans le coffre, pas dans data/ : data/ est le contenu publié par l'application.
 * Le dépôt est public : n'y mettre que des profils fictifs ou pseudonymes, jamais une opinion politique réelle
 * (donnée sensible, RGPD art. 9).
 * Le frontmatter est réécrit à chaque passage ; le texte sous le frontmatter, complété à la main, est gardé.
 * Usage : node scripts/sync-testeurs.mjs [source.json] [dossier] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { yaml } from "./sync-decision-log.mjs";

export const SOURCE = "docs/obsidian/00-Meta/testeurs.json";
export const DOSSIER = "docs/obsidian/03-Retours/Testeurs";
const nomFichier = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[\/\\]/).filter(x => x && x !== "." && x !== "..").join("-").replace(/[^A-Za-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");

export function noteDeTesteur(t) {
  if (!t || !/^T\d{2}$/.test(String(t.id || "")) || !String(t.nom || "").trim()) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(t.date_debut || "")) ? t.date_debut : "null";
  const entete = ["---", "type: testeur", `id: ${yaml(t.id)}`, `nom: ${yaml(t.nom)}`, `appareil: ${yaml(t.appareil || "")}`,
    `niveau_politique: ${yaml(t.niveau_politique || "")}`, `date_debut: ${date}`, `statut: ${yaml(t.statut || "actif")}`,
    "tags: [testeur]", "---", ""].join("\n");
  const corps = [`# ${t.id} — ${t.nom}`, "",
    "> [!note] Frontmatter généré par scripts/sync-testeurs.mjs depuis 00-Meta/testeurs.json. Le texte ci-dessous est à vous.", "",
    "## Retours", "", "```dataview", "LIST FROM \"03-Retours\" WHERE contains(file.name, \"" + t.id + "\")", "```", ""].join("\n");
  return { fichier: `${t.id}-${nomFichier(t.nom)}.md`, entete, corps, contenu: entete + corps };
}

export function ecrireTesteurs(liste, dossier = DOSSIER) {
  fs.mkdirSync(dossier, { recursive: true });
  let n = 0;
  for (const t of liste || []) {
    const note = noteDeTesteur(t);
    if (!note) { console.warn(`::warning::testeur ignoré (identifiant Tnn et nom obligatoires) : ${JSON.stringify(t)}`); continue; }
    const f = path.join(dossier, note.fichier);
    const ancien = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
    const corps = ancien && /^---\n[\s\S]*?\n---\n/.test(ancien) ? ancien.replace(/^---\n[\s\S]*?\n---\n/, "") : note.corps;
    fs.writeFileSync(f, note.entete + corps); n++;
  }
  return n;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const source = process.argv[2] || SOURCE;
  const liste = fs.existsSync(source) ? JSON.parse(fs.readFileSync(source, "utf8")).testeurs : [];
  console.log(`testeurs : ${ecrireTesteurs(liste, process.argv[3] || DOSSIER)} note(s) à jour`);
}
