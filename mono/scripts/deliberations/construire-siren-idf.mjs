/* LE SIREN DE CHAQUE COMMUNE D'ÎLE-DE-FRANCE (porteur, 15/12/2026, V8 1.5) : rattacher une délibération à sa commune par
 * le SIREN de sa colonne coll_siret, exact, plutôt que par le nom (homonymes : Saint-Denis 93 et Saint-Denis de La
 * Réunion). Lu dans le paquet officiel @etalab/decoupage-administratif (6.0.0, Licence Ouverte), champ « siren ».
 * Fichier de collecte seulement, jamais servi à l'application.
 * Usage : node scripts/deliberations/construire-siren-idf.mjs <dossier data du paquet> <sortie> */
import fs from "node:fs";
import path from "node:path";

const [, , dossier, sortie] = process.argv;
if (!dossier || !sortie) { console.error("usage : construire-siren-idf.mjs <dossier data> <sortie>"); process.exit(2); }
const IDF = ["75", "77", "78", "91", "92", "93", "94", "95"];
const communes = JSON.parse(fs.readFileSync(path.join(dossier, "communes.json"), "utf8"))
  .filter(c => IDF.includes(c.departement) && c.type === "commune-actuelle" && /^\d{9}$/.test(String(c.siren || "")))
  .sort((a, b) => a.code.localeCompare(b.code));
const parSiren = {};
for (const c of communes) parSiren[c.siren] = c.code;
fs.writeFileSync(sortie, JSON.stringify({ v: 1, source: { producteur: "Etalab, DGCL, Insee (@etalab/decoupage-administratif 6.0.0)", licence: "Licence Ouverte" }, communes: parSiren }, null, 0) + "\n");
console.log(`${Object.keys(parSiren).length} communes, SIREN → code Insee`);
