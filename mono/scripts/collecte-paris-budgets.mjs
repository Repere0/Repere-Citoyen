#!/usr/bin/env node
/* LES BUDGETS D'ARRONDISSEMENT VOTÉS (« états spéciaux »), Ville de Paris, sous ODbL — 24/12/2026, ADR 0036.
 *
 * Lu sur le runner le 24/12/2026 : le portail opendata.paris.fr va jusqu'à l'exercice 2023, la copie de data.gouv.fr s'arrête en 2021. On lit
 * donc le portail. Le jeu ne porte que des dépenses, par section et par type de vote. On garde le BUDGET PRIMITIF seul (le budget supplémentaire
 * n'est pas publié pour tous les exercices), et la dernière année où les 17 unités sont présentes.
 * Les sommes sont une base dérivée : ce fichier est seul, sous ODbL, avec sa méthode ; il n'est mêlé à aucune autre donnée.
 * Rien de lu ou année incomplète : rien n'est écrit, la version précédente reste avec son année.
 * Usage : node scripts/collecte-paris-budgets.mjs ./data */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { UNITES_PARIS } from "../packages/core/src/paris.js";

const JEU = "budgets-votes-etats-speciaux-darrondissements-m57-ville", API = `https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/${JEU}`;
export const uniteDuLibelle = l => {
  if (/^Mairie Paris Centre$/i.test(l)) return 1;
  const m = /^Mairie (\d{1,2})ème$/i.exec(l || ""), n = m ? Number(m[1]) : 0;
  return n >= 5 && n <= 20 ? n : null;
};
export function budgetsParUnite(lignes) {
  const an = {};
  for (const l of lignes) {
    const u = uniteDuLibelle(l.arrondissement), a = Number(String(l.exercice_comptable).slice(0, 4)), s = { Fonctionnement: "fonctionnement", Investissement: "investissement" }[l.section_budgetaire_i_f];
    if (!u || !a || !s || l.type_du_vote !== "Budget Primitif" || !Number.isFinite(l.total)) continue;
    const x = ((an[a] ||= {})[u] ||= { fonctionnement: 0, investissement: 0, total: 0 }); x[s] += l.total; x.total += l.total;
  }
  const annees = Object.keys(an).map(Number).sort((a, b) => b - a), complete = annees.find(a => UNITES_PARIS.every(u => an[a][u]?.total > 0));
  if (!complete) return null;
  const arrondi = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]));
  return { exercice: complete, unites: Object.fromEntries(Object.entries(an[complete]).map(([u, o]) => [u, arrondi(o)])), ecartees: annees.filter(a => a > complete) };
}
async function main() {
  const lire = async u => { const r = await fetch(u, { headers: { "user-agent": "Repere/collecte-paris-budgets (application civique, donnees publiques)" }, signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`${r.status} ${u.slice(0, 120)}`); return r.json(); };
  const champs = "exercice_comptable, arrondissement, section_budgetaire_i_f, type_du_vote";
  const meta = (await lire(API)).metas?.default || {};
  if (!/odbl|open database/i.test(meta.license || "")) throw new Error(`licence changee : « ${meta.license} », relire l'ADR 0036 avant de publier`);
  const { results } = await lire(`${API}/records?${new URLSearchParams({ select: `${champs}, sum(budgets_votes_pmt) as total`, group_by: champs, limit: "5000" })}`);
  const r = budgetsParUnite(results || []);
  if (!r) throw new Error(`aucun exercice complet sur ${results?.length ?? 0} lignes`);
  const jour = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(process.argv[2] || "./data", "paris-budgets.json"), JSON.stringify({ v: 1, releve_le: jour,
    source: { producteur: "Ville de Paris", portail: "Open Data Paris", licence: "ODbL", licence_url: "https://opendatacommons.org/licenses/odbl/1-0/", url: `https://opendata.paris.fr/explore/dataset/${JEU}/`, releve_le: jour, /* pas de « maj » : le portail annonce le 25/11/2021 alors que le jeu porte l'exercice 2023 */
      methode: "Somme, par arrondissement et par section, des crédits votés au budget primitif. Ce fichier est une base dérivée, publiée sous ODbL." }, ...r }));
  console.log(`paris-budgets.json : exercice ${r.exercice}, 17 unites, ${Object.values(r.unites).reduce((a, x) => a + x.total, 0)} euros, source modifiee le ${meta.modified}${r.ecartees.length ? `, exercices incomplets ecartes : ${r.ecartees}` : ""}`);
  console.log(Object.entries(r.unites).map(([u, x]) => `${u}:${x.fonctionnement}+${x.investissement}`).join(" "));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main().catch(e => { console.error("::warning::paris-budgets : " + e.message); process.exit(1); });
