#!/usr/bin/env node
/* EXTRAIRE UN EXPOSÉ DES MOTIFS OFFICIEL DE L'ASSEMBLÉE NATIONALE.
 * Produit un JSON source (jamais un résumé) que generer_resumes.mjs peut lire
 * directement avec --liste. Le modèle ne valide ni ne publie jamais un texte. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exposeDesMotifs, pdfEnTexte } from "./textes-officiels.mjs";

function uidDepuisUrl(url) {
  let u;
  try { u = new URL(url); } catch { throw new Error("URL PDF invalide"); }
  if (u.protocol !== "https:" || !["assemblee-nationale.fr", "www.assemblee-nationale.fr"].includes(u.hostname)) {
    throw new Error("Le PDF doit provenir du domaine officiel de l'Assemblée nationale");
  }
  if (!u.pathname.toLowerCase().endsWith(".pdf")) throw new Error("L'URL ne désigne pas un PDF");
  return path.posix.parse(u.pathname).name;
}

export async function extraireLoiPdf({ id, url, sortie, fetchImpl = fetch, pdftotext } = {}) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,120}$/.test(id)) throw new Error("identifiant invalide");
  const uid = uidDepuisUrl(url);
  if (!sortie) throw new Error("chemin de sortie JSON requis");
  const brut = await pdfEnTexte(uid, { fetchImpl, ...(pdftotext ? { pdftotext } : {}) });
  const texte = exposeDesMotifs(brut);
  if (!texte) throw new Error("aucun exposé des motifs suffisamment lisible dans le PDF");
  const resultat = {
    id,
    texte,
    url,
    document_uid: uid,
    type: "exposé des motifs",
    source: "Assemblée nationale",
  };
  fs.mkdirSync(path.dirname(path.resolve(sortie)), { recursive: true });
  fs.writeFileSync(sortie, JSON.stringify(resultat, null, 2) + "\n", "utf8");
  return resultat;
}

async function main() {
  const args = process.argv.slice(2);
  const valeur = nom => { const i = args.indexOf(nom); return i >= 0 ? args[i + 1] : null; };
  const id = valeur("--id"), url = valeur("--url"), sortie = valeur("--sortie");
  if (!id || !url || !sortie) {
    console.error("usage : node scripts/extraction-lois.mjs --id IDENTIFIANT --url URL_PDF_ASSEMBLEE --sortie texte.json");
    process.exit(2);
  }
  const doc = await extraireLoiPdf({ id, url, sortie });
  console.log(`Exposé extrait : ${doc.id} → ${sortie} (${doc.texte.length} caractères)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch(e => { console.error("extraction-lois : " + e.message); process.exit(1); });
}
