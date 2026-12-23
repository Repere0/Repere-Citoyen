#!/usr/bin/env node
/* LES SITES DE L'ÉTAT (porteur, 22/12/2026) : quelques sites utiles, pris dans la liste du Service d'information du
 * Gouvernement (« audience-liste-sites », data.gouv.fr, Licence Ouverte 2.0). Écrit data/sites-etat.json.
 *
 * UN DOUTE EXCLUT. 743 lignes le 22/12/2026, dont 440 non visibles, des domaines dormants, des vitrines. N'entre que ce qui
 * est dans UTILES (choix éditorial, validé par le porteur à la fusion), visible, décrit PAR LA SOURCE (aucune description
 * écrite par Repère), et dont l'adresse répond en https sans quitter .gouv.fr. Les audiences ne sont ni lues ni reprises
 * (invariant 3). Moins de 5 sites, licence ou colonne inattendue : rien n'est écrit.
 * Usage : node scripts/collecte-sites-etat.mjs ./data */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const SLUG = "observatoire-de-lecosysteme-numerique-de-letat-sites-internet";
export const MINIMUM = 5;
/* Aucun de ceux d'Outils (outils-citoyens.json) : le test le garde. */
export const UTILES = [
  "alternance.emploi.gouv.fr", "baignades.sante.gouv.fr", "bloctel.gouv.fr", "cadastre.gouv.fr", "cartes.gouv.fr",
  "data.gouv.fr", "devenirenseignant.gouv.fr", "france-services.gouv.fr", "france-visas.gouv.fr", "georisques.gouv.fr",
  "histovec.interieur.gouv.fr", "inserjeunes.education.gouv.fr", "jeveuxaider.gouv.fr", "maprimerenov.gouv.fr",
  "maprocuration.gouv.fr", "masecurite.interieur.gouv.fr", "monmaster.gouv.fr", "monparcourshandicap.gouv.fr",
  "pour-les-personnes-agees.gouv.fr", "prix-carburants.gouv.fr", "prix.conso.gouv.fr", "rappel.conso.gouv.fr",
  "rdv-prefecture.interieur.gouv.fr", "registre-coproprietes.gouv.fr", "securite-routiere.gouv.fr",
  "service-civique.gouv.fr", "servicesalapersonne.gouv.fr", "signal.conso.gouv.fr", "tarifs-bancaires.gouv.fr",
  "vigicrues.gouv.fr"];
const COLONNES = ["label_site", "description", "visibility", "parked", "deleted"];

export function lireCsv(texte) {
  const t = texte.replace(/^\uFEFF/, ""), l1 = t.split("\n")[0], sep = [";", ",", "\t"].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
  const L = [[""]]; let q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], l = L[L.length - 1];
    if (q) { if (c === '"' && t[i + 1] === '"') { l[l.length - 1] += '"'; i++; } else if (c === '"') q = false; else l[l.length - 1] += c; }
    else if (c === '"') q = true; else if (c === sep) l.push(""); else if (c === "\n") L.push([""]); else if (c !== "\r") l[l.length - 1] += c;
  }
  return L.filter(l => l.some(Boolean));
}

export function trier(lignes) {
  const tete = lignes[0], rang = Object.fromEntries(COLONNES.map(c => [c, tete.indexOf(c)]));
  for (const c of COLONNES) if (rang[c] < 0) throw new Error(`colonne « ${c} » absente ; reçues : ${tete.join(" | ")}`);
  const gardes = [], ecartes = {};
  for (const l of lignes.slice(1)) {
    const v = c => String(l[rang[c]] ?? "").replace(/\s+/g, " ").trim(), site = v("label_site");
    const raison = !UTILES.includes(site) ? "hors de la liste d'utilité" : v("deleted") === "True" ? "supprimé" : v("parked") === "True" ? "domaine dormant"
      : v("visibility") !== "True" ? "non visible" : !v("description") || /^non disponible$/i.test(v("description")) ? "sans description publiée" : null;
    if (raison) ecartes[raison] = (ecartes[raison] || 0) + 1;
    else gardes.push({ site, description: v("description"), url: `https://${site}` });
  }
  const vus = new Set(lignes.slice(1).map(l => String(l[rang.label_site] ?? "").trim()));
  gardes.sort((a, b) => a.site.localeCompare(b.site, "fr"));
  return { gardes, ecartes, absents: UTILES.filter(u => !vus.has(u)) };
}

/* L'adresse répond, en https, et n'emmène pas hors de .gouv.fr. */
export async function verifier(sites, ouvrir) {
  const bons = [], exclus = {};
  for (const s of sites) {
    try {
      const r = await ouvrir(s.url), u = new URL(r.url);
      if (!r.ok) exclus[s.site] = `HTTP ${r.status}`;
      else if (u.protocol !== "https:" || !/\.gouv\.fr$/.test(u.hostname)) exclus[s.site] = `arrive sur ${u.origin}`;
      else bons.push(s);
    } catch (e) { exclus[s.site] = e.cause?.code || e.message; }
  }
  return { bons, exclus };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const UA = { "user-agent": "Repere/1.0 (application civique ; donnees publiques)" };
  const lire = async u => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(`HTTP ${r.status} : ${u}`); return r; };
  try {
    const j = await (await lire(`https://www.data.gouv.fr/api/1/datasets/${SLUG}/`)).json();
    if (!["lov2", "fr-lo"].includes(j.license)) throw new Error(`licence inattendue : ${j.license}`);
    const r = j.resources.filter(x => /audience-liste-sites/i.test(x.title || "")).sort((a, b) => String(b.last_modified).localeCompare(String(a.last_modified)))[0];
    if (!r) throw new Error("fichier audience-liste-sites introuvable");
    const L = lireCsv(await (await lire(r.url)).text()), { gardes, ecartes, absents } = trier(L);
    const { bons, exclus } = await verifier(gardes, async u => { const x = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }); await x.body?.cancel(); return x; });
    console.log(`sites de l'État : ${L.length - 1} lignes lues ; écartés au tri : ${JSON.stringify(ecartes)}`);
    /* LISTER=1 (essai seulement) : les sites visibles et decrits par la source, hors de la liste, pour choisir sans deviner. */
    if (process.env.LISTER) for (const l of L.slice(1)) { const v = c => String(l[L[0].indexOf(c)] ?? "").replace(/\s+/g, " ").trim(); if (v("visibility") === "True" && v("parked") !== "True" && v("deleted") !== "True" && v("description") && !/^non disponible$/i.test(v("description")) && !UTILES.includes(v("label_site"))) console.log(`candidat ${v("label_site")} : ${v("description").slice(0, 110)}`); }
    if (absents.length) console.log(`sites de l'État, absents de la source sous ce nom : ${absents.join(", ")}`);
    for (const [s, c] of Object.entries(exclus)) console.log(`sites de l'État, adresse exclue : ${s} (${c})`);
    if (bons.length < MINIMUM) throw new Error(`${bons.length} sites vérifiés, ${MINIMUM} au moins attendus`);
    const c = JSON.stringify({ v: 1, genere_le: new Date().toISOString().slice(0, 10),
      source: { producteur: "Service d'information du Gouvernement (SIG)", licence: "Licence Ouverte 2.0", url: `https://www.data.gouv.fr/datasets/${SLUG}`, maj: String(r.last_modified).slice(0, 10) }, sites: bons });
    fs.mkdirSync(process.argv[2] || "./data", { recursive: true });
    fs.writeFileSync(path.join(process.argv[2] || "./data", "sites-etat.json"), c);
    console.log(`sites de l'État : ${bons.length} publiés (${Buffer.byteLength(c)} octets) : ${bons.map(x => x.site).join(", ")}`);
  } catch (e) { console.error(`sites de l'État : ${e.message} ; rien n'est écrit`); process.exit(1); }
}
