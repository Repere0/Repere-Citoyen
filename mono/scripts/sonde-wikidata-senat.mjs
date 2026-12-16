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
/* La forme des valeurs de P1808 (le matricule 19591F n'y est pas tel quel) : cinq exemples, et ceux qui contiennent 19591. */
const ex = await q(`SELECT ?iLabel ?v WHERE { ?i wdt:P1808 ?v . FILTER(CONTAINS(LCASE(STR(?v)), "19591")) SERVICE wikibase:label { bd:serviceParam wikibase:language "fr". } } LIMIT 10`);
console.log("P1808 contenant 19591 : " + ex.map(x => `${x.iLabel.value} = ${x.v.value}`).join(" ; "));
const ech = await q(`SELECT ?v WHERE { ?i wdt:P1808 ?v } LIMIT 5`);
console.log("P1808, exemples : " + ech.map(x => x.v.value).join(" ; "));
const p18 = await q(`SELECT (COUNT(DISTINCT ?i) AS ?n) WHERE { ?i wdt:P1808 ?v ; wdt:P18 ?img ; p:P39 ?st . ?st ps:P39 wd:Q14828018 . FILTER NOT EXISTS { ?st pq:P582 ?fin } }`);
console.log("sénateurs (Q14828018) sans date de fin, avec P1808 et une image P18 : " + p18[0]?.n?.value);
