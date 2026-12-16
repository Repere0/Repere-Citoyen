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

/* DEUXIÈME PASSE (16/12/2026) : la forme des fichiers légers, pour concevoir le schéma sans rien deviner. Pour chaque
   CSV : l'en-tête et deux lignes (lus par une requête bornée aux premiers 6 Ko) ; pour chaque flux : le premier
   élément ; pour l'agenda ICS : le premier événement de catégorie « Commission ». */
const ECHANTILLONS = [
  "https://data.senat.fr/data/dosleg/dossiers-legislatifs.csv",
  "https://data.senat.fr/data/dosleg/ppl.csv",
  "https://data.senat.fr/data/dosleg/rapports.csv",
  "https://data.senat.fr/data/dosleg/orgdos2sen.csv",
  "https://data.senat.fr/data/questions/questions-depuis-un-an.csv",
  "https://data.senat.fr/data/questions/qg.csv",
  "https://data.senat.fr/data/senateurs/ODSEN_GENERAL.csv",
  "https://data.senat.fr/data/senateurs/ODSEN_ELUSEN.csv",
  "https://data.senat.fr/data/senateurs/ODSEN_CUR_COMS.csv",
  "https://data.senat.fr/data/senateurs/ODSEN_CUR_OFFDEL.csv",
  "https://data.senat.fr/data/senateurs/ODSEN_OEP.csv",
  "https://www.senat.fr/rss/rapports.rss",
  "https://www.senat.fr/rss/textes.rss",
  "https://www.senat.fr/akomantoso/depots.xml",
];
for (const url of ECHANTILLONS) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Range: "bytes=0-30000" }, signal: AbortSignal.timeout(60000) });
    const buf = Buffer.from(await r.arrayBuffer());
    const t = (/iso-8859|latin/i.test(r.headers.get("content-type") || "") ? buf.toString("latin1") : buf.toString("utf8"));
    console.log(`\nÉCHANTILLON ${url} : HTTP ${r.status}, ${r.headers.get("content-type")}`);
    if (/\.csv$/.test(url)) { const l = t.split(/\r?\n/); const i = l.findIndex(x => !x.startsWith("%")); console.log(l.slice(i < 0 ? 0 : i, (i < 0 ? 0 : i) + 3).map(x => "  | " + x.slice(0, 900)).join("\n")); }
    else console.log("  | " + t.replace(/\s+/g, " ").slice(0, 1400));
  } catch (e) { console.log(`ÉCHANTILLON ${url} : ERREUR ${e.message}`); }
}
try {
  const r = await fetch("https://www.senat.fr/aglae/Global/ical.ics", { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(60000) });
  const t = await r.text();
  const ev = t.split("BEGIN:VEVENT").slice(1);
  const cats = {}; for (const e of ev) { const c = (e.match(/CATEGORIES:([^\r\n]*)/) || [])[1] || "?"; cats[c] = (cats[c] || 0) + 1; }
  console.log(`\nAGENDA ICS : ${ev.length} événements ; catégories ${JSON.stringify(cats)}`);
  const com = ev.find(e => /CATEGORIES:[^\r\n]*Commission/i.test(e));
  if (com) console.log("  | " + com.replace(/\r?\n/g, " ⏎ ").slice(0, 1200));
} catch (e) { console.log("AGENDA ICS : ERREUR " + e.message); }
