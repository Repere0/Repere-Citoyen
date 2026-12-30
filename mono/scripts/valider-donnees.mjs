#!/usr/bin/env node
/* AUCUNE DONNÉE MALFORMÉE N'EST PUBLIÉE (porteur, 28/12/2026, P0). Si un producteur renomme un champ, la collecte écrivait des lignes vides
 * et le tableau des données le voyait APRÈS la mise en ligne. Ce contrôle passe avant la construction du site.
 *
 * Famille refusée : la dernière version publiée est reprise, avec sa date de relevé (reprendre-publication.mjs), et l'écran « Couverture des
 * données » le dit. Fichiers communs à tout le site, ou reprise impossible : la chaîne s'arrête, le site d'hier reste en ligne.
 *
 * UNE LIGNE FAUSSE N'EST PAS UNE SOURCE CASSÉE : jusqu'à 2 % de lignes hors format, on avertit ; au-delà, la famille est refusée. Un champ
 * renommé touche toutes les lignes. L'enveloppe (source, dates, sommaire), elle, ne tolère aucun écart.
 *
 * Usage : node scripts/valider-donnees.mjs ./data [rapport.json] [--sans-reprise]
 * Sortie : 0 conforme ; 3 famille(s) reprise(s) ; 1 publication à arrêter. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SCHEMAS } from "./schemas-donnees.mjs";
import { lecteur, reprendre } from "./reprendre-publication.mjs";

export const TOLERANCE = 0.02;

/* ---- Le jugement d'une famille. `fichiers` : { chemin: () => objet }. */
export function juger(schema, fichiers) {
  const refus = [], avertissements = [], compte = Object.fromEntries(Object.keys(schema.volumes).map(k => [k, { total: 0, fausses: 0, exemples: [] }]));
  const c = { compte, ecart: (o, m) => refus.push(`${o} : ${m}`) };
  const chemins = Object.keys(fichiers);
  for (const f of chemins) {
    const motif = schema.motifs.find(([m]) => m.test(f));
    if (!motif) { refus.push(`${f} : fichier sans schéma`); continue; }
    let o; try { o = fichiers[f](); } catch (e) { refus.push(`${f} : illisible (${e.message.slice(0, 60)})`); continue; }
    motif[1](o, f, c);
  }
  for (const [nom, n] of Object.entries(compte)) {
    if (!n.fausses) continue;
    const phrase = `${nom} : ${n.fausses} ligne(s) hors format sur ${n.total}, dont ${n.exemples[0]}`;
    (n.fausses / n.total > TOLERANCE ? refus : avertissements).push(phrase);
  }
  if (schema.volumes.fichiers) compte.fichiers.total = chemins.length;
  for (const [nom, [min, max]] of Object.entries(schema.volumes)) {
    const n = compte[nom].total;
    if (n < min || n > max) refus.push(`${nom} : ${n}, attendu entre ${min} et ${max}`);
  }
  return { refus, avertissements, volumes: Object.fromEntries(Object.entries(compte).map(([k, n]) => [k, n.total])) };
}

export function lister(dossier) {
  const out = [], parcourir = r => { for (const x of fs.readdirSync(path.join(dossier, r), { withFileTypes: true })) { const c = r ? `${r}/${x.name}` : x.name; if (x.isDirectory()) parcourir(c); else if (c.endsWith(".json")) out.push(c); } };
  parcourir(""); return out;
}
const dansFamille = (ou, c) => ou.some(o => (o.endsWith("/") ? c.startsWith(o) : c === o));

export function jugerDossier(schemas, dossier, cles = Object.keys(schemas)) {
  const tous = lister(dossier);
  return Object.fromEntries(cles.map(cle => {
    const s = schemas[cle], miens = tous.filter(c => dansFamille(s.ou, c));
    /* Une famille absente n'est pas malformée : la collecte l'a déjà dit, et l'état des données la montre absente. */
    if (!miens.length) return [cle, { absente: true, refus: s.obligatoire ? ["absente"] : [], avertissements: [], volumes: {} }];
    return [cle, juger(s, Object.fromEntries(miens.map(c => [c, () => JSON.parse(fs.readFileSync(path.join(dossier, c), "utf8"))])))];
  }));
}

/* `reprendre(cle, ou)` remet la dernière version publiée dans le dossier, ou lève. Rend { code, familles } ; `familles` va à l'état des données. */
export async function garder({ schemas, dossier, reprendre }) {
  const familles = jugerDossier(schemas, dossier);
  let code = 0;
  for (const [cle, r] of Object.entries(familles)) {
    if (!r.refus.length) continue;
    r.schema_fail = true;
    if (schemas[cle].arret || !reprendre) { r.arret = schemas[cle].arret ? "fichiers communs à tout le site" : "reprise non demandée"; code = 1; continue; }
    try {
      r.reprise = await reprendre(cle, schemas[cle].ou);
      /* La version reprise passe le même contrôle : on ne remplace pas un défaut par un autre. */
      const [relu] = Object.values(jugerDossier(schemas, dossier, [cle]));
      if (relu.refus.length) throw new Error(`la version précédente ne passe pas non plus (${relu.refus[0]})`);
      if (!code) code = 3;
    } catch (e) { r.arret = e.message; delete r.reprise; code = 1; }
  }
  return { code, familles };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), sans = args.includes("--sans-reprise"), [dossier = "./data", rapport] = args.filter(a => !a.startsWith("--"));
  const manifeste = () => JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../data/empreintes-publication.json"), "utf8"));
  const { code, familles } = await garder({ schemas: SCHEMAS, dossier,
    reprendre: sans ? null : async (famille, ou) => { const m = manifeste(); return reprendre({ famille, ou, sortie: dossier, manifeste: m, lire: lecteur() }); } });
  for (const [cle, r] of Object.entries(familles)) {
    const nom = SCHEMAS[cle].nom;
    console.log(`${r.refus.length ? "REFUSÉE " : r.absente ? "absente " : "conforme"} ${nom} : ${Object.entries(r.volumes).map(([k, n]) => `${n} ${k}`).join(", ")}`);
    for (const a of r.avertissements) console.log(`::warning title=Lignes hors format::${nom} : ${a}`);
    if (!r.refus.length) continue;
    r.refus.slice(0, 5).forEach(x => console.log(`   ${x}`));
    if (r.refus.length > 5) console.log(`   et ${r.refus.length - 5} autre(s) écart(s)`);
    console.log(r.arret ? `::error title=Schéma non respecté::${nom} : ${r.refus[0]}. Publication arrêtée (${r.arret})`
      : `::warning title=Schéma non respecté::${nom} : ${r.refus[0]}. Version du ${r.reprise.releve} gardée`);
  }
  if (rapport) fs.writeFileSync(rapport, JSON.stringify(Object.fromEntries(Object.entries(familles).filter(([, r]) => r.schema_fail).map(([k, r]) => [k, { raison: r.refus[0], releve: r.reprise?.releve || null }]))));
  process.exitCode = code;
}
