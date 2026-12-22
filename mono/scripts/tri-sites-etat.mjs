#!/usr/bin/env node
/* TRI DES SITES DE L'ÉTAT (porteur, 22/12/2026) : la liste « audience-liste-sites » du Service d'information du
 * Gouvernement (data.gouv.fr, Licence Ouverte 2.0) mêle sites publics, intranets, sites événementiels et domaines dormants.
 * Lecture seule : le journal dit ce qui serait gardé et pourquoi le reste est écarté. Rien n'est publié : le choix de ce
 * qui entre dans Outils revient au porteur.
 * Usage : node scripts/tri-sites-etat.mjs */
import path from "node:path";
import { fileURLToPath } from "node:url";
const SLUG = "observatoire-de-lecosysteme-numerique-de-letat-sites-internet";
/* Types relevés sur le runner le 22/12/2026. Seuls ceux qui servent un citoyen sont candidats ; un type inconnu est écarté
   sous son nom, jamais deviné. */
export const GARDES = ["site-de-services-de-demarche-ou-teleprocedure-pour-les-citoyens", "site-dinformations-legales", "site-open-data", "site-de-consultation-concertation-democratie-participative", "site-de-recrutement"];
/* La source écrit une quinzaine de colonnes ; celles-ci suffisent. */
const COLONNES = ["label_site", "description", "visibility", "parked", "deleted", "id_type_site"];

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
    const v = c => String(l[rang[c]] ?? "").replace(/\s+/g, " ").trim();
    const raison = v("deleted") === "True" ? "supprimé" : v("parked") === "True" ? "domaine dormant" : v("visibility") !== "True" ? "non visible"
      : /(^|[.-])(intranet|extranet|preprod|recette|test|dev|staging)([.-]|$)/i.test(v("label_site")) ? "adresse interne ou d'essai"
        : !GARDES.includes(v("id_type_site")) ? `type : ${v("id_type_site") || "(vide)"}` : !v("description") ? "sans description" : null;
    if (raison) ecartes[raison] = (ecartes[raison] || 0) + 1;
    else gardes.push({ site: v("label_site"), description: v("description"), type: v("id_type_site") });
  }
  gardes.sort((a, b) => a.type.localeCompare(b.type) || a.site.localeCompare(b.site, "fr"));
  return { gardes, ecartes };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const lire = async u => { const r = await fetch(u, { headers: { "user-agent": "Repere/sonde (application civique ; lecture seule)" } }); if (!r.ok) throw new Error(`HTTP ${r.status} : ${u}`); return r; };
  const j = await (await lire(`https://www.data.gouv.fr/api/1/datasets/${SLUG}/`)).json();
  if (!["lov2", "fr-lo"].includes(j.license)) throw new Error(`licence inattendue : ${j.license}`);
  const r = j.resources.filter(x => /audience-liste-sites/i.test(x.title || "")).sort((a, b) => String(b.last_modified).localeCompare(String(a.last_modified)))[0];
  const L = lireCsv(await (await lire(r.url)).text()), { gardes, ecartes } = trier(L);
  console.log(`TRI ${r.title} : ${L.length - 1} sites, ${gardes.length} candidats`);
  for (const [k, n] of Object.entries(ecartes).sort((a, b) => b[1] - a[1])) console.log(`ÉCARTÉ ${n} : ${k}`);
  for (const g of gardes) console.log(`CANDIDAT ${g.type} | ${g.site} | ${g.description.slice(0, 160)}`);
}
