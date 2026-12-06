#!/usr/bin/env node
/* Extrait l'exposé des motifs des premières pages de PDF, puis éprouve le
   pipeline de résumé existant en simulation hors ligne (--mock --essai). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { exposeDesMotifs } from "../mono/scripts/textes-officiels.mjs";
import { genererLot } from "../mono/scripts/generer_resumes.mjs";
import { controlerResume } from "../mono/scripts/resumes-clairs.mjs";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const usage = "Usage : node scripts/extraction-lois.mjs DOSSIER_PDF [--pages N]";
const args = process.argv.slice(2);
const repertoire = args.find(a => !a.startsWith("--"));
if (!repertoire) { console.error(usage); process.exit(2); }
const pagesArg = args.indexOf("--pages");
const pages = pagesArg >= 0 ? Number(args[pagesArg + 1]) : 8;
if (!Number.isInteger(pages) || pages < 1 || pages > 30) throw new Error("--pages doit être un entier entre 1 et 30.");
const dossier = path.resolve(repertoire);
if (!fs.existsSync(dossier) || !fs.statSync(dossier).isDirectory()) throw new Error(`Dossier PDF introuvable : ${dossier}`);
const pdfs = fs.readdirSync(dossier).filter(n => n.toLowerCase().endsWith(".pdf")).sort();
if (!pdfs.length) throw new Error(`Aucun PDF trouvé dans ${dossier}`);
const temporaire = fs.mkdtempSync(path.join(os.tmpdir(), "repere-lois-"));
const lots = [];
const erreurs = [];
for (const [i, nom] of pdfs.entries()) {
  const fichier = path.join(dossier, nom);
  try {
    const brut = execFileSync("pdftotext", ["-enc", "UTF-8", "-f", "1", "-l", String(pages), "-layout", fichier, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    const expose = exposeDesMotifs(brut);
    if (!expose) { erreurs.push(`${nom} : exposé des motifs introuvable dans les ${pages} premières pages`); continue; }
    const texte = path.join(temporaire, `loi-${i + 1}.txt`);
    fs.writeFileSync(texte, expose + "\n", "utf8");
    lots.push({ dossier: `PDF-${i + 1}`, texte, titre: path.basename(nom, path.extname(nom)), url: "https://www.assemblee-nationale.fr/" });
  } catch (e) {
    erreurs.push(`${nom} : ${e.message}`);
  }
}
if (!lots.length) {
  console.error(erreurs.join("\n") || "Aucun exposé exploitable.");
  fs.rmSync(temporaire, { recursive: true, force: true });
  process.exit(1);
}
/* Même fonction de contrôle que le pipeline de production ; aucun appel Mistral,
   aucune clé et aucun brouillon ne sont nécessaires à cette simulation. */
const simulation = await genererLot(lots, { mock: true, essai: true });
for (const ligne of simulation) {
  const source = fs.readFileSync(lots.find(l => l.dossier === ligne.dossier).texte, "utf8");
  const controle = controlerResume(ligne.resume || "", source, { type: "loi" });
  if (ligne.ok && !controle.ok) ligne.ok = false;
  console.log(`${ligne.ok ? "SIMULATION OK" : "REFUSÉ"} — ${ligne.titre || ligne.dossier}${ligne.erreurs.length ? " : " + ligne.erreurs.join(" ; ") : ""}`);
}
for (const erreur of erreurs) console.error(`PDF écarté — ${erreur}`);
const ok = simulation.length > 0 && simulation.every(l => l.ok);
fs.rmSync(temporaire, { recursive: true, force: true });
if (!ok) process.exitCode = 1;
