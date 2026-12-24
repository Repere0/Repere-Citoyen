#!/usr/bin/env node
/* DÉCRIRE AVANT DE DEVINER (24/12/2026) : les budgets d'arrondissement publiés par la Ville de Paris. Lecture seule, rien n'est écrit.
 * Montre les jeux « états spéciaux » du portail, leur licence, leur date, leurs champs, et les exercices présents. */
const P = "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets";
const lire = async u => { const r = await fetch(u, { headers: { "user-agent": "Repere/sonde (application civique, donnees publiques)" } }); if (!r.ok) throw new Error(`${r.status} ${u.slice(0, 200)} ${(await r.text()).slice(0, 200)}`); return r.json(); };
const q = o => new URLSearchParams(o).toString();
const vus = new Map();
for (const mots of ["etats speciaux", "états spéciaux arrondissement", "budget arrondissement", "conseillers arrondissement", "conseil de paris", "délibérations"]) {
  try { for (const d of (await lire(`${P}?${q({ where: `search("${mots}")`, limit: 40 })}`)).results) vus.set(d.dataset_id, d); } catch (e) { console.log("recherche", mots, e.message); }
}
for (const d of vus.values()) { const m = d.metas?.default || {}; console.log(`JEU ${d.dataset_id} | ${m.title} | ${m.license} | modifié ${m.modified} | traité ${m.data_processed} | ${m.records_count} lignes`); }
for (const d of [...vus.values()].filter(x => /speci|conseiller/i.test(x.dataset_id))) {
  console.log(`\nCHAMPS ${d.dataset_id} : ${d.fields.map(f => `${f.name}(${f.type})`).join(", ")}`);
  try { const r = await lire(`${P}/${d.dataset_id}/records?limit=2`); if (!/conseiller/i.test(d.dataset_id)) console.log(JSON.stringify(r.results)); } catch (e) { console.log(e.message); }
  for (const f of d.fields.filter(x => /exerc|annee|arrond|section|sens|type|mandat/i.test(x.name))) {
    try { const r = await lire(`${P}/${d.dataset_id}/records?${q({ select: `${f.name}, count(*) as n`, group_by: f.name, limit: 60 })}`); console.log(`  ${f.name} : ${r.results.map(x => `${x[f.name]}=${x.n}`).join(" ; ")}`); } catch (e) { console.log(`  ${f.name} : ${e.message}`); }
  }
}
