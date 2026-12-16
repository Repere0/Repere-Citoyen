#!/usr/bin/env node
/* SONDE : QUELLE PROPRIÉTÉ WIKIDATA PORTE L'IDENTIFIANT DU SÉNAT ? (16/12/2026, chantier Sénat, photos D27)
 * Lecture seule, sur le runner. Liste les propriétés d'identifiant externe dont le libellé français parle du Sénat,
 * puis, pour chacune, combien d'items la portent et si un matricule connu (Xavier Iacovelli, 19591F, lu dans
 * l'échantillon de senateurs.json du 13/11/2026) y est rattaché, sous quelle forme (casse). Rien n'est écrit. */
const SPARQL = "https://query.wikidata.org/sparql";
const UA = "Repere/sonde (application civique ; lecture seule)";
const q = async requete => (await (await fetch(SPARQL + "?format=json&query=" + encodeURIComponent(requete), { headers: { "User-Agent": UA, Accept: "application/sparql-results+json" } })).json()).results.bindings;
const props = await q(`SELECT ?p ?l WHERE { ?p wikibase:propertyType wikibase:ExternalId ; rdfs:label ?l . FILTER(LANG(?l) = "fr" && CONTAINS(LCASE(?l), "sénat")) }`);
for (const p of props) {
  const id = p.p.value.split("/").pop();
  const n = await q(`SELECT (COUNT(?i) AS ?n) WHERE { ?i wdt:${id} ?v }`);
  const ex = await q(`SELECT ?i ?iLabel ?v WHERE { ?i wdt:${id} ?v . FILTER(LCASE(STR(?v)) = "19591f") SERVICE wikibase:label { bd:serviceParam wikibase:language "fr". } }`);
  console.log(`${id} « ${p.l.value} » : ${n[0]?.n?.value} items ; 19591F -> ${ex.map(x => `${x.iLabel.value} (${x.v.value})`).join(", ") || "aucun"}`);
}
