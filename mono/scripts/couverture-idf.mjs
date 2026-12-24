#!/usr/bin/env node
/* LA COUVERTURE DE CHAQUE COMMUNE D'ÎLE-DE-FRANCE (porteur, 24/12/2026, Bloc 3).
 * Relit les fichiers publiés et écrit data/couverture-idf.json : pour chaque commune, le maire, les exercices, le nombre de projets, et
 * pour les délibérations leur nombre, la première, la dernière et le plus long silence des douze derniers mois. Aucun statut n'est écrit : la
 * règle (packages/core/src/couverture.js) est refaite à l'écran. Un seul fichier pour la région : aucune adresse ne dit une commune.
 * Usage : node scripts/couverture-idf.mjs ./data [AAAA-MM-JJ] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { couvertureCommune } from "../packages/core/src/couverture.js";
import { nomUnite, UNITES_PARIS } from "../packages/core/src/paris.js";

const DEPARTEMENTS = ["75", "77", "78", "91", "92", "93", "94", "95"];
const ecartMax = (dates, auj) => {
  const debut = new Date(Date.parse(auj) - 365 * 864e5).toISOString().slice(0, 10);
  /* Une date plus ancienne compte pour le premier jour de l'année regardée, pas pour des années de silence. */
  const l = [...new Set(dates.map(d => (d < debut ? debut : d)))].sort();
  let max = 0; for (let i = 1; i < l.length; i++) max = Math.max(max, Math.round((Date.parse(l[i]) - Date.parse(l[i - 1])) / 864e5));
  return max;
};
export function construireCouverture({ lire, departements = DEPARTEMENTS, aujourdhui }) {
  const essai = f => { try { return lire(f); } catch { return null; } };
  const out = {}, absents = [];
  for (const d of departements) {
    const paquet = essai(`departments/${d}.json`);
    if (!paquet) { absents.push(d); continue; }
    const projets = essai(`projets/${d}.json`)?.communes || null, dates = {};
    for (const x of essai(`deliberations/${d}.json`)?.decisions || []) if (x.insee && /^\d{4}-\d\d-\d\d/.test(x.date || "")) (dates[x.insee] ||= []).push(x.date.slice(0, 10));
    const noms = { ...Object.fromEntries(Object.entries(paquet.communes).map(([k, c]) => [k, c.nom])), ...paquet.manquantes };
    out[d] = Object.fromEntries(Object.keys(noms).sort().map(k => {
      const c = paquet.communes[k], l = (dates[k] || []).sort();
      return [k, { nom: noms[k], maire: c?.maire?.nom ? 1 : 0, exercices: Object.keys(c?.comptes || {}).map(Number).sort((a, b) => a - b),
        projets: projets ? (projets[k] || []).length : null, delib: l.length ? { n: l.length, de: l[0], a: l[l.length - 1], ecart: ecartMax(l, aujourdhui) } : null }];
    }));
  }
  /* Les 17 unités de Paris (24/12/2026) : à part, une commune et ses arrondissements ne s'additionnent pas. */
  const pa = essai("paris-arrondissements.json"), pb = essai("paris-budgets.json");
  const paris = pa || pb ? Object.fromEntries(UNITES_PARIS.map(u => [u, { nom: nomUnite(u), maire: pa?.maires?.par_arrondissement?.[u] ? 1 : 0, conseil: pa?.conseils?.par_unite?.[u]?.length || 0, budget: pb?.unites?.[u] ? pb.exercice : null }])) : null;
  const exercice = Math.max(0, ...Object.values(out).flatMap(c => Object.values(c).flatMap(u => u.exercices))) || null;
  return { v: 1, genere_le: aujourdhui, exercice, departements: out, absents, paris };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const d = process.argv[2] || "./data", aujourdhui = process.argv[3] || new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const o = construireCouverture({ lire: f => JSON.parse(fs.readFileSync(path.join(d, f), "utf8")), aujourdhui });
  const n = Object.values(o.departements).reduce((a, c) => a + Object.keys(c).length, 0);
  if (n < 1000) { console.error(`::warning::couverture : ${n} communes lues, fichier non ecrit`); process.exit(1); }
  fs.writeFileSync(path.join(d, "couverture-idf.json"), JSON.stringify(o));
  const lignes = Object.entries(o.departements).map(([dep, c]) => {
    const s = Object.values(c).map(u => couvertureCommune(u, o.exercice, aujourdhui)), k = i => s.filter(x => x.familles[i].statut === "complète").length;
    return `| ${dep} | ${s.length} | ${[0, 1, 2, 3].map(k).join(" | ")} | ${s.filter(x => x.familles[3].statut === "partielle").length} | ${s.filter(x => x.statut === "complète").length} |`;
  });
  const t = [`### Couverture des communes (${aujourdhui})`, "", "| Dép. | Communes | Élus | Budget | Projets | Délibérations complètes | Délibérations partielles | Tout complet |", "|---|---|---|---|---|---|---|---|", ...lignes].join("\n");
  console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${t}\n`);
}
