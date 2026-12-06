#!/usr/bin/env node
/* Produit docs/coverage.md à partir des paquets publiés dans mono/data.
   N'infère jamais une absence si les fichiers de collecte manquent. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dossier = path.join(racine, "mono", "data");
const sortie = path.join(racine, "docs", "coverage.md");
const fichiers = [];
const parcourir = d => {
  if (!fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) parcourir(p);
    else if (e.isFile() && e.name.endsWith(".json")) fichiers.push(p);
  }
};
parcourir(dossier);
const communes = new Map(), manquantes = new Map(), departements = [];
const objets = v => v && typeof v === "object" && !Array.isArray(v);
const visiter = (v, origine) => {
  if (!objets(v)) return;
  if (objets(v.communes)) {
    const code = String(v.departement ?? v.code ?? path.basename(origine, ".json"));
    let servies = 0;
    for (const [id, commune] of Object.entries(v.communes)) {
      if (!communes.has(id)) communes.set(id, commune?.nom || id);
      servies++;
    }
    const liste = Array.isArray(v.manquantes) ? v.manquantes : Array.isArray(v.communes_manquantes) ? v.communes_manquantes : [];
    for (const x of liste) manquantes.set(typeof x === "string" ? x : x?.code || x?.nom || JSON.stringify(x), typeof x === "string" ? x : x?.nom || x?.code || "entrée inconnue");
    departements.push({ code, servies, manquantes: liste.length });
  }
  for (const [cle, valeur] of Object.entries(v)) if (objets(valeur)) visiter(valeur, origine);
};
for (const fichier of fichiers) {
  try { visiter(JSON.parse(fs.readFileSync(fichier, "utf8")), fichier); }
  catch (e) { console.warn(`JSON ignoré (${path.relative(racine, fichier)}) : ${e.message}`); }
}
let contenu;
if (!fichiers.length) {
  contenu = `# Couverture des données communales\n\nÉtat : **données absentes**. Le dossier \`mono/data/\` ne contient aucun JSON local ; aucune couverture ni liste de communes manquantes n'est déduite. Relancer \`node scripts/generer-couverture.mjs\` après la collecte.\n`;
} else {
  const total = communes.size, manque = manquantes.size;
  const pourcentage = total + manque ? (100 * total / (total + manque)).toFixed(1).replace(".", ",") : "0,0";
  const lignes = departements.sort((a,b) => a.code.localeCompare(b.code)).map(d => `| ${d.code} | ${d.servies} | ${d.manquantes} |`);
  contenu = `# Couverture des données communales\n\nGénéré le ${new Date().toISOString().slice(0,10)} depuis les fichiers JSON locaux de \`mono/data/\`. Une commune n'est comptée qu'une fois à l'échelle nationale.\n\n| Indicateur | Valeur |\n|---|---:|\n| Communes servies | ${total} |\n| Communes explicitement manquantes | ${manque} |\n| Couverture des entrées observées | ${pourcentage} % |\n\n## Détail par paquet\n\n| Paquet | Servies | Manquantes |\n|---|---:|---:|\n${lignes.join("\n") || "| Aucun paquet reconnu | 0 | 0 |"}\n\n## Communes manquantes\n\n${manque ? [...manquantes.values()].sort().map(n => `- ${n}`).join("\n") : "Aucune liste explicite de communes manquantes n'est publiée dans les JSON lus."}\n`;
}
fs.mkdirSync(path.dirname(sortie), { recursive: true });
fs.writeFileSync(sortie, contenu, "utf8");
console.log(`Rapport généré : ${path.relative(racine, sortie)} (${communes.size} communes servies, ${manquantes.size} explicitement manquantes).`);
