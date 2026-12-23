#!/usr/bin/env node
/* ESSAI DE LA RECHERCHE DOCUMENTAIRE SUR LES DONNÉES PUBLIÉES (porteur, 10/12/2026). Le conteneur de développement ne
 * joint pas le dépôt public des données ; le runner, si. Lecture seule : rien n'est publié.
 * Usage : node scripts/essai-recherche.mjs [base] [mot] */
import { deliberationsCommune, rechercheDocumentaire } from "../packages/core/src/index.js";
const BASE = process.argv[2] || "https://repereapp.netlify.app/data";
const MOT = process.argv[3] || "budget";
const lire = async f => { const r = await fetch(`${BASE}/${f}`); return r.ok ? r.json() : null; };
const index = await lire("scrutins-index.json");
const catalogue = await lire("scrutins.json");
/* 23/12/2026 : l'index ne porte plus que les derniers ; les tranches portent tout. */
const scrutins = index && index.tranches
  ? (await Promise.all(Array.from({ length: index.tranches }, (_, i) => lire(`scrutins-tranches/${String(i).padStart(4, "0")}.json`)))).flatMap(t => (t && t.scrutins) || [])
  : (index && index.scrutins) || [];
console.log(`scrutins-index.json : ${index ? scrutins.length + " scrutins" : "absent"} ; scrutins.json : ${catalogue ? (catalogue.scrutins || []).length : "absent"}`);
console.log(`« ${MOT} » dans les scrutins de l'index : ${rechercheDocumentaire({ saisie: MOT, scrutins, max: 1e6 }).total}`);
for (const ex of rechercheDocumentaire({ saisie: MOT, scrutins, max: 3 }).resultats) console.log("  exemple : " + ex.d + " " + ex.extrait.slice(0, 120));
const communes = { "75": ["75056"], "77": ["77373", "77067", "77326"], "91": ["91228", "91086", "91340"], "92": ["92040"], "93": ["93061"], "94": ["94016", "94076"] };
let echec = 0;
for (const [dep, codes] of Object.entries(communes)) {
  const paquet = await lire(`deliberations/${dep}.json`);
  for (const c of codes) {
    const delib = paquet ? deliberationsCommune(paquet, c) : [];
    const r = rechercheDocumentaire({ saisie: MOT, deliberations: delib, scrutins, max: 1e6 });
    const nDelib = r.resultats.filter(x => x.sorte === "deliberation").length;
    console.log(`${c} : paquet ${dep} ${paquet ? "présent" : "ABSENT"}, ${delib.length} délibération(s) ; « ${MOT} » : ${nDelib} délibération(s), ${r.total - nDelib} vote(s)`);
    if (paquet && delib.length > 100 && nDelib === 0) echec++;
  }
}
if (echec) { console.log(`ECHEC : ${echec} commune(s) avec plus de 100 délibérations et aucune sur « ${MOT} »`); process.exit(1); }
