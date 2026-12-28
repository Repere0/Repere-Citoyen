#!/usr/bin/env node
/* LES RAPPORTS PUBLICS DE VIE-PUBLIQUE.FR (porteur, 28/12/2026) : le catalogue de la DILA, sans choix ni commentaire.
 *
 * Usage : node scripts/collecte-rapports-publics.mjs ./data [fichier vp_rapports.json déjà téléchargé]
 * Écrit data/rapports-publics/index.json (source, date du fichier, années) et un fichier par année, demandé à l'ouverture de l'année.
 *
 * Structure relevée sur le fichier du 27/12/2026 : 19 777 rapports, 83 Mo, dont l'essentiel est du texte (présentation, sommaire). Repère ne
 *   reprend que les métadonnées et le lien vers la notice : ni présentation, ni sommaire, ni noms des auteurs personnes physiques.
 * DATES : quelques dates de diffusion sont impossibles (« 0003 », « 2109 »). La date de remise les remplace, et l'écran dit « remis le ». Sans
 *   aucune date possible, le rapport est écarté et le journal le compte.
 * SÉNAT : un rapport déjà dans « Travaux du Sénat » n'est pas répété. Le rapprochement se fait par le numéro officiel (« r25-949 »), présent dans
 *   l'adresse des deux côtés, jamais par un titre ressemblant.
 * Licence fermée, structure changée ou moins de 15 000 rapports : rien n'est écrit. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FICHE = "https://www.data.gouv.fr/api/1/datasets/metadonnees-des-rapports-publics-vie-publique-fr/";
export const FICHIER = "https://echanges.dila.gouv.fr/OPENDATA/RAPPORTS_PUBLICS/vp_rapports.json";
const NOTICE = "https://www.vie-publique.fr/rapport/";
export const MINIMUM = 15000;
/* Avant 1995, la source ne porte que quelques rapports par an : un seul fichier, « 1994 et avant ». */
export const PREMIERE = 1994;

const net = s => String(s ?? "").replace(/[\u2018\u2019]/g, "'").replace(/[ \t\r\n]+/g, " ").trim();
const liste = v => (Array.isArray(v) ? v : v ? [v] : []).map(net).filter(Boolean);

/* Le rangement par origine : un calcul de Repère sur l'éditeur et les auteurs publiés. Un rapport peut en avoir deux (Sénat et Assemblée). */
const FAMILLES = [
  ["an", /^assembl[ée]e nationale/i], ["senat", /^s[ée]nat(?![a-zé])/i], ["cdc", /^cour des comptes/i], ["inspection", /^(inspection|conseil|contr[ôo]le) g[ée]n[ée]rale?(?![a-zé])/i],
  ["gouv", /^(?:france\. )?(minist[èe]re|ministre|premier ministre|pr[ée]sidence de la r[ée]publique|secr[ée]tariat d'[ée]tat)/i],
];
export function familles(noms) {
  const morceaux = noms.flatMap(n => n.split(" : ")), f = FAMILLES.filter(([, re]) => morceaux.some(m => re.test(m))).map(([c]) => c);
  return f.length ? f : ["autres"];
}
/* Le numéro officiel, tome compris : « r19-535-2 » est un autre document que « r19-535 » ; le tome 1 est le rapport lui-même. */
export function numeroSenat(url) {
  const m = /^https?:\/\/(?:www\.)?senat\.fr\/.*\/([rl]\d{2}-\d+)(?:-(\d+))?/.exec(String(url ?? ""));
  return m ? (m[2] && m[2] !== "1" ? `${m[1]}-${m[2]}` : m[1]) : null;
}
const jourPossible = (d, jour) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "") && d >= "1945-01-01" && d <= jour;

export function lireRapports(brut, { jour, dejaSenat = new Set() }) {
  const vus = new Set(), entrees = [], bilan = { sansDate: 0, incomplets: 0, doublons: 0, senat: 0 };
  for (const x of brut) {
    const t = net(x.titre), url = String(x.url ?? "").split("?")[0];
    if (!t || !url.startsWith(NOTICE)) { bilan.incomplets++; continue; }
    if (vus.has(url)) { bilan.doublons++; continue; }
    vus.add(url);
    const remise = !jourPossible(x.date_diffusion, jour), d = remise ? x.date_remise : x.date_diffusion;
    if (!jourPossible(d, jour)) { bilan.sansDate++; continue; }
    if (dejaSenat.has(numeroSenat(x.url_document))) { bilan.senat++; continue; }
    const e = net(x.editeur), o = liste(x.auteur_moral).filter(a => a !== e), k = [...new Set(liste(x.type_rapport).map(v => v.replace(/[\s_]+/g, "_")))], h = liste(x.thematique), p = Number(x.pagination);
    entrees.push({ t, d, ...(remise ? { r: 1 } : {}), ...(e ? { e } : {}), ...(o.length ? { o } : {}), ...(k.length ? { k } : {}), ...(h.length ? { h } : {}),
      ...(Number.isInteger(p) && p > 0 ? { p } : {}), f: familles([e, ...o]), u: url.slice(NOTICE.length) });
  }
  return { entrees: entrees.sort((a, b) => b.d.localeCompare(a.d) || a.t.localeCompare(b.t, "fr")), bilan };
}
/* Un fichier par année ; le nombre écrit est celui des lignes du fichier. */
export function decouper(entrees, { source, jour, senat, sansDate = 0 }) {
  const par = new Map();
  for (const x of entrees) { const an = Math.max(PREMIERE, +x.d.slice(0, 4)); par.set(an, [...(par.get(an) || []), x]); }
  const annees = [...par.keys()].sort((a, b) => b - a), fichiers = {};
  for (const an of annees) fichiers[`rapports-publics/${an}.json`] = { v: 1, annee: an, entrees: par.get(an) };
  fichiers["rapports-publics/index.json"] = { v: 1, genere_le: jour, source, premiere: PREMIERE, deja_senat: senat, sans_date: sansDate, annees };
  return fichiers;
}
/* Les numéros des rapports déjà publiés par Repère dans « Travaux du Sénat » (écrits juste avant par collecte-senat-travaux.mjs). */
export function numerosDuSenat(dossier) {
  const rep = path.join(dossier, "senat/travaux"), s = new Set();
  if (!fs.existsSync(rep)) return s;
  for (const f of fs.readdirSync(rep).filter(n => /^(rapports|enquetes)/.test(n)))
    for (const e of JSON.parse(fs.readFileSync(path.join(rep, f), "utf8")).entrees || []) { const n = numeroSenat(e.url); if (n) s.add(n); }
  return s;
}

const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
async function principal() {
  const [sortie, local] = process.argv.slice(2);
  if (!sortie) throw new Error("usage : collecte-rapports-publics.mjs <dossier> [fichier]");
  const entete = { "user-agent": "Repere/1.0 (application civique)" };
  const fiche = await fetch(FICHE, { headers: entete, signal: AbortSignal.timeout(30000) }).then(r => { if (!r.ok) throw new Error(`fiche data.gouv.fr : HTTP ${r.status}`); return r.json(); });
  if (fiche.license !== "lov2") throw new Error(`licence relevée « ${fiche.license} », Licence Ouverte 2.0 attendue`);
  const res = (fiche.resources || []).find(r => r.url === FICHIER);
  if (!res) throw new Error("le fichier attendu n'est plus dans la fiche data.gouv.fr");
  const brut = local ? JSON.parse(fs.readFileSync(local, "utf8"))
    : await fetch(FICHIER, { headers: entete, signal: AbortSignal.timeout(600000) }).then(r => { if (!r.ok) throw new Error(`fichier : HTTP ${r.status}`); return r.json(); });
  const jour = jourParis(new Date()), dejaSenat = numerosDuSenat(sortie), { entrees, bilan } = lireRapports(brut, { jour, dejaSenat });
  if (!dejaSenat.size) console.log("::warning::rapports publics : aucun rapport de Travaux du Sénat à rapprocher, les doublons restent");
  if (entrees.length < MINIMUM) throw new Error(`${entrees.length} rapports lisibles, ${MINIMUM} au moins attendus`);
  const source = { producteur: "Vie-publique.fr/DILA", licence: "Licence Ouverte 2.0", url: FICHIER, fichier: "vp_rapports.json", maj: jourParis(new Date(res.last_modified)) };
  const fichiers = decouper(entrees, { source, jour, senat: bilan.senat, sansDate: bilan.sansDate });
  fs.rmSync(path.join(sortie, "rapports-publics"), { recursive: true, force: true });
  fs.mkdirSync(path.join(sortie, "rapports-publics"), { recursive: true });
  let poids = 0;
  for (const [f, j] of Object.entries(fichiers)) { const t = JSON.stringify(j); poids = Math.max(poids, Buffer.byteLength(t)); fs.writeFileSync(path.join(sortie, f), t); }
  console.log(`rapports publics : ${entrees.length} sur ${brut.length} (fichier du ${source.maj}), ${Object.keys(fichiers).length - 1} années, plus gros fichier ${Math.round(poids / 1024)} Ko`);
  console.log(`écartés : ${bilan.senat} déjà dans Travaux du Sénat (${dejaSenat.size} numéros connus), ${bilan.sansDate} sans date possible, ${bilan.incomplets} incomplets, ${bilan.doublons} en double`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) principal().catch(e => { console.error("rapports publics : " + e.message); process.exit(1); });
