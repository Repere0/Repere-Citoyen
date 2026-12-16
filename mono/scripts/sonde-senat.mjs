#!/usr/bin/env node
/* SONDE DES SOURCES DU SÉNAT (porteur, 16/12/2026, 15 h 48 : « vérifier les sources/licences Sénat … valider par un
 * essai sur runner avant branchement »).
 *
 * LECTURE SEULE. N'écrit rien dans le dépôt, ne publie rien : elle imprime, pour chaque page de présentation des
 * données du Sénat, les liens de téléchargement qu'elle porte (zip, csv, xml, json, sql, rss, ics), leur taille et
 * leur type annoncés (requête HEAD), puis les flux RSS que senat.fr déclare, et robots.txt. Le conteneur de
 * développement ne joint pas senat.fr : seule cette sonde, sur le runner GitHub, dit ce qui existe vraiment.
 *
 * Usage : node scripts/sonde-senat.mjs */
const UA = "Repere/sonde (application civique ; donnees publiques ; lecture seule)";
const PAGES = [
  "https://data.senat.fr/",
  "https://data.senat.fr/licence/",
  "https://data.senat.fr/dosleg/",
  "https://data.senat.fr/la-base-comptes-rendus/",
  "https://data.senat.fr/la-base-questions/",
  "https://data.senat.fr/les-senateurs/",
  "https://data.senat.fr/ameli/",
  "https://data.senat.fr/les-donnees-dispositifs-des-textes-monalisa/",
  "https://www.senat.fr/rss/index.html",
  "https://www.senat.fr/rss.html",
  "https://www.senat.fr/commission/enquete/index.html",
  "https://www.senat.fr/compte-rendu-commissions/index.html",
  "https://www.senat.fr/mentions-legales.html",
];
const LIEN = /href="([^"]+\.(?:zip|csv|xml|json|sql|gz|rss|ics|rdf)(?:\?[^"]*)?)"|href="([^"]*rss[^"]*)"/gi;

async function lire(url, methode = "GET") {
  const r = await fetch(url, { method: methode, headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(60000) });
  return { statut: r.status, type: r.headers.get("content-type") || "", taille: r.headers.get("content-length"), modifie: r.headers.get("last-modified"),
    texte: methode === "GET" ? await r.text() : "" };
}

const vus = new Set();
for (const page of PAGES) {
  let p;
  try { p = await lire(page); } catch (e) { console.log(`PAGE ${page} : ERREUR ${e.message}`); continue; }
  console.log(`\nPAGE ${page} : HTTP ${p.statut}, ${p.texte.length} caractères`);
  if (/licence|mentions/.test(page)) {
    for (const m of p.texte.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").match(/[^.]{0,160}(licence|droit d'auteur|réutilis)[^.]{0,200}\./gi) || []) console.log(`  « ${m.trim().slice(0, 360)} »`);
  }
  for (const m of p.texte.matchAll(LIEN)) {
    const brut = m[1] || m[2];
    let url; try { url = new URL(brut, page).href; } catch { continue; }
    if (vus.has(url)) continue; vus.add(url);
    try {
      const h = await lire(url, "HEAD");
      console.log(`  LIEN ${url} : HTTP ${h.statut}, ${h.type}, ${h.taille ? Math.round(h.taille / 1024) + " Ko" : "taille non dite"}${h.modifie ? ", modifié " + h.modifie : ""}`);
    } catch (e) { console.log(`  LIEN ${url} : ERREUR ${e.message}`); }
  }
}
try {
  const r = await lire("https://www.senat.fr/robots.txt");
  console.log(`\nROBOTS https://www.senat.fr/robots.txt : HTTP ${r.statut}\n${r.texte.slice(0, 1500)}`);
} catch (e) { console.log("ROBOTS : ERREUR " + e.message); }
