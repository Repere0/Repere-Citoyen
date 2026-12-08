#!/usr/bin/env node
/* LE WIKI PUBLIC DES TESTEURS (porteur, 08/12/2026) : un site statique Vitepress, construit à partir du coffre
 * docs/obsidian, avec SEULEMENT les notes de 02-Specs et 03-Retours dont le frontmatter dit « public: true ».
 * Tout le reste (ADR, journal, retours non marqués) n'est jamais copié. L'accueil vient de 00-Meta/Wiki-Accueil.md.
 * Ce script prépare le dossier source ; .github/workflows/deploy-wiki.yml le compile (vitepress, version exacte)
 * et le publie sur Cloudflare Pages.
 * Usage : node scripts/wiki/preparer-wiki.mjs [coffre=docs/obsidian] [sortie=build/wiki] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DOSSIERS_PUBLIABLES = ["02-Specs", "03-Retours"];
const ACCUEIL = "00-Meta/Wiki-Accueil.md";

/* Le frontmatter doit contenir exactement « public: true » : rien n'est publié par défaut. */
const estPublique = texte => { const m = texte.match(/^---\n([\s\S]*?)\n---/); return !!m && /^public:\s*true\s*$/m.test(m[1]); };

export function notesPubliques(coffre) {
  const out = [];
  const parcourir = rel => {
    const abs = path.join(coffre, rel);
    if (!fs.existsSync(abs)) return;
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const r = path.posix.join(rel, e.name);
      if (e.isDirectory()) parcourir(r);
      else if (e.name.endsWith(".md") && estPublique(fs.readFileSync(path.join(coffre, r), "utf8"))) out.push(r);
    }
  };
  DOSSIERS_PUBLIABLES.forEach(parcourir);
  return out;
}

/* Les liens Obsidian [[note]] et [[note|texte]] deviennent du texte : une cible non publiée ne doit pas casser le site. */
const sansWikiliens = s => s.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1");

export function preparerWiki(coffre, sortie) {
  fs.rmSync(sortie, { recursive: true, force: true });
  fs.mkdirSync(path.join(sortie, ".vitepress"), { recursive: true });
  const notes = notesPubliques(coffre);
  for (const r of notes) {
    fs.mkdirSync(path.dirname(path.join(sortie, r)), { recursive: true });
    fs.writeFileSync(path.join(sortie, r), sansWikiliens(fs.readFileSync(path.join(coffre, r), "utf8")));
  }
  const accueil = path.join(coffre, ACCUEIL);
  fs.writeFileSync(path.join(sortie, "index.md"), fs.existsSync(accueil) ? sansWikiliens(fs.readFileSync(accueil, "utf8")) : "# Wiki Repère\n");
  const titre = r => path.basename(r, ".md");
  const section = d => ({ text: d === "02-Specs" ? "Spécifications" : "Retours des testeurs",
    items: notes.filter(r => r.startsWith(d + "/")).sort().map(r => ({ text: titre(r), link: "/" + r.replace(/\.md$/, "") })) });
  const config = {
    lang: "fr-FR", title: "Repère — wiki des testeurs", description: "Spécifications et retours publics de la bêta de Repère.",
    cleanUrls: true,
    themeConfig: { sidebar: DOSSIERS_PUBLIABLES.map(section).filter(s => s.items.length), search: { provider: "local" },
      footer: { message: "Notes publiées depuis le coffre Obsidian de Repère (public: true seulement)." } },
  };
  fs.writeFileSync(path.join(sortie, ".vitepress/config.mjs"), `export default ${JSON.stringify(config, null, 2)};\n`);
  return notes;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [coffre = "docs/obsidian", sortie = "build/wiki"] = process.argv.slice(2);
  const notes = preparerWiki(coffre, sortie);
  console.log(`Wiki : ${notes.length} note(s) publique(s) préparée(s) dans ${sortie}`);
}
