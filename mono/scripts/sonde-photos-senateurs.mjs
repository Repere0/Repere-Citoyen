#!/usr/bin/env node
/* SONDE (lecture seule, runner) : combien de sénateurs en fonction auraient une photo Wikimedia sous licence libre,
   avec la règle de collecte-photos-elus.mjs (P1808 + nom, licence lue sur Commons, auteur présent). Rien n'est écrit.
   Usage : node scripts/sonde-photos-senateurs.mjs <senateurs.json> */
import fs from "node:fs";
import { rapprocherSenateurs, appeler, LICENCE_OK } from "./collecte-photos-elus.mjs";
const UA = "Repere/sonde (application civique ; lecture seule)";
const liste = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).senateurs;
const q = `SELECT ?p ?v ?img ?label WHERE { ?p wdt:P1808 ?v ; wdt:P18 ?img . FILTER(STRSTARTS(STR(?v), "senateur/")) OPTIONAL { ?p rdfs:label ?label FILTER(LANG(?label) = "fr") } }`;
const r = await appeler("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q), { headers: { "user-agent": UA, accept: "application/sparql-results+json" } });
const rs = (await r.json()).results.bindings;
const ret = rapprocherSenateurs(liste, rs.map(b => ({ p: b.p.value, v: b.v.value, img: b.img.value, label: b.label ? b.label.value : "" })));
console.log(`sénateurs : ${liste.length} ; items P1808 avec image : ${rs.length} ; rapprochés (matricule + nom, item unique) : ${ret.length}`);
let libres = 0, refus = {};
for (let i = 0; i < ret.length; i += 40) {
  const lot = ret.slice(i, i + 40);
  const titres = lot.map(c => "File:" + decodeURIComponent(String(c.image).split("/").pop()).replace(/_/g, " ")).join("|");
  const j = await (await appeler(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata&titles=${encodeURIComponent(titres)}`, { headers: { "user-agent": UA } })).json();
  for (const pg of Object.values(j.query?.pages || {})) {
    const md = pg.imageinfo?.[0]?.extmetadata; const l = String(md?.LicenseShortName?.value || "").split(/[<>]/).filter((_, i) => i % 2 === 0).join("").trim(); const a = md?.Artist?.value;
    if (LICENCE_OK.test(l) && a) libres++; else refus[l || "(aucune)"] = (refus[l || "(aucune)"] || 0) + 1;
  }
}
console.log(`licence libre et auteur présent : ${libres} ; refusées par licence : ${JSON.stringify(refus)}`);
