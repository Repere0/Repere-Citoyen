#!/usr/bin/env node
/* LES RAPPORTS DONT UN DÉPUTÉ EST RAPPORTEUR (porteur, 26/12/2026 : comme au Sénat). Lit l'archive « Dossiers législatifs » de l'Assemblée, déjà
 * téléchargée chaque jour par la collecte (outils/collecte.py), et le nom des commissions dans l'archive des acteurs (AMO30).
 * Mesuré sur l'archive réelle le 26/12/2026 (sonde) : 636 rapports, 27 avis et 219 rapports d'information de la 17e législature.
 *
 * Gardé : nature, date de dépôt, titre publié, commission, identifiant des rapporteurs EN EXERCICE, adresse officielle. Seuls les documents de
 * l'Assemblée (identifiant « ANR5L17B ») : l'archive porte aussi des rapports du Sénat et des législatures passées.
 * JAMAIS un nombre par député, ni une présence (invariants 3 et 8). Un seul fichier pour toute la France : son adresse ne dit pas quel député est lu.
 * REFUSER PLUTÔT QU'ÉCRASER : moins de RAPPORTS_MIN rapports, et rien n'est écrit.
 * Usage : node scripts/rapports-deputes.mjs <archive des dossiers> <archive AMO30> [./data] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RAPPORTS_MIN = 500;
const LEGISLATURE = "17", SITE = "https://www.assemblee-nationale.fr/dyn";
const liste = x => (Array.isArray(x) ? x : x ? [x] : []);

export function nature(c) {
  const t = c?.type?.code, s = c?.sousType?.code;
  if (t === "AVIS") return "Avis";
  if (t === "RINF") return "Rapport d'information";
  if (t !== "RAPP") return null;
  return s === "ENQU" ? "Rapport de commission d'enquête" : s === "OFFPARL" ? "Rapport d'office parlementaire" : "Rapport";
}
/* « rapport d'information … , par la commission… (n°4). » : le titre tel que publié, espaces réduits, majuscule en tête. */
export const titrePublie = t => { const x = String(t || "").replace(/\s+/g, " ").replace(/ ,/g, ",").trim(); return x ? x[0].toUpperCase() + x.slice(1) : null; };

export function versRapport(doc, enExercice, organes) {
  const uid = String(doc?.uid || ""), quoi = nature(doc?.classification), date = String(doc?.cycleDeVie?.chrono?.dateDepot || "").slice(0, 10);
  const titre = titrePublie(doc?.titres?.titrePrincipal);
  if (!quoi || !new RegExp(`^(RAPP|AVIS|RINF)ANR5L${LEGISLATURE}B\\d+$`).test(uid) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !titre) return null;
  const auteurs = liste(doc.auteurs?.auteur);
  /* Rapporteurs seulement : un document peut aussi nommer un président de commission ou de mission. */
  const refs = [...new Set(auteurs.filter(a => /^rapporteur/i.test(a?.acteur?.qualite || "")).map(a => a.acteur.acteurRef).filter(r => enExercice.has(r)))].sort();
  if (!refs.length) return null;
  /* Une commission mixte paritaire porte dans son nom le titre entier du texte, déjà écrit au-dessous. */
  const organe = (auteurs.map(a => a?.organe?.organeRef).map(r => organes.get(r)).find(Boolean) || "").replace(/^(Commission mixte paritaire)\b.*$/s, "$1") || null;
  /* La page du dossier d'abord : elle répondait pour les 68 rapports essayés le 26/12/2026, quand le PDF manquait pour des rapports récents. */
  const dossier = /^DLR5L\d+N\d+$/.test(doc.dossierRef || "") ? doc.dossierRef : null;
  const direct = !dossier;
  return { uid, nature: quoi, date, titre, organe, rapporteurs: refs, document: direct, url: direct ? `${SITE}/opendata/${uid}.pdf` : `${SITE}/${LEGISLATURE}/dossiers/${dossier}` };
}

const lire = f => JSON.parse(fs.readFileSync(f, "utf8"));
const jsons = d => fs.readdirSync(d).filter(f => f.endsWith(".json")).map(f => path.join(d, f));
const dossierDe = (racine, nom) => [path.join(racine, "json", nom), path.join(racine, nom)].find(d => fs.existsSync(d)) || path.join(racine, nom);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [archive, amo, sortie = "./data"] = process.argv.slice(2);
  if (!archive || !amo) { console.error("usage : node scripts/rapports-deputes.mjs <archive des dossiers> <archive AMO30> [sortie]"); process.exit(2); }
  const base = lire(path.join(path.dirname(fileURLToPath(import.meta.url)), "deputes.json"));
  const enExercice = new Set(Object.values(base.deputes).map(d => d.acteurRef).filter(Boolean));
  const organes = new Map();
  for (const f of jsons(dossierDe(amo, "organe"))) { const o = lire(f).organe; if (o?.uid && o.libelle) organes.set(o.uid, String(o.libelle).trim()); }
  const rapports = [];
  for (const f of jsons(dossierDe(archive, "document"))) {
    if (!/^(RAPP|AVIS|RINF)/.test(path.basename(f))) continue;
    const r = versRapport(lire(f).document, enExercice, organes);
    if (r) rapports.push(r);
  }
  rapports.sort((a, b) => b.date.localeCompare(a.date) || a.uid.localeCompare(b.uid));
  console.log(`rapports-deputes.json : ${rapports.length} rapports, ${rapports.filter(r => !r.organe).length} sans nom de commission, ${organes.size} organes lus`);
  if (rapports.length < Number(process.env.RAPPORTS_MIN || RAPPORTS_MIN)) { console.error(`rapports des députés : ${rapports.length} lus, moins que ${RAPPORTS_MIN}. Rien n'est écrit.`); process.exit(1); }
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  fs.mkdirSync(sortie, { recursive: true });
  fs.writeFileSync(path.join(sortie, "rapports-deputes.json"), JSON.stringify({ v: 1, genere_le: jour, source: { producteur: "Assemblée nationale", licence: "Licence Ouverte 2.0",
    url: "https://data.assemblee-nationale.fr/travaux-parlementaires/dossiers-legislatifs", legislature: LEGISLATURE, releve_le: jour }, rapports }));
}
