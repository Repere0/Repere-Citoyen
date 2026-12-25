/* DESCRIPTION DES DEUX SOURCES DU BLOC 4 (porteur, 25/12/2026) : aides de la Région Île-de-France, consultations de vie-publique.fr.
 * Lecture seule : écrit au journal ce que contiennent les fichiers. Rien n'est publié, aucun fichier n'est gardé. */
const lire = async (u, type) => { const r = await fetch(u, { headers: { "user-agent": "repere-citoyen (essai)" } }); if (!r.ok) throw new Error(`${r.status} ${u}`); return type === "json" ? r.json() : r.text(); };
const net = s => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const liste = v => (Array.isArray(v) ? v : [v]).map(net).filter(Boolean);
const compte = (l, f) => { const m = new Map(); for (const x of l) for (const v of liste(f(x))) m.set(v, (m.get(v) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };

try {
  const base = "https://data.iledefrance.fr/api/explore/v2.1/catalog/datasets/aides-appels-a-projets";
  const meta = (await lire(base, "json")).metas?.default || {};
  console.log("REGION meta", JSON.stringify({ licence: meta.license, licence_url: meta.license_url, modifie: meta.modified, producteur: meta.publisher, n: meta.records_count }));
  const l = await lire(base + "/exports/json", "json");
  console.log("REGION lignes", l.length);
  console.log("REGION publics", compte(l, x => x.qui_peut_en_beneficier).map(([a, n]) => `${a} (${n})`).join(" ; "));
  const ici = l.filter(x => liste(x.qui_peut_en_beneficier).some(v => /particulier|jeune|étudiant|etudiant|lycéen|apprenti|habitant|demandeur|personne/i.test(v)));
  const jour = d => (d ? String(d).slice(0, 10) : "-"), auj = new Date().toISOString();
  console.log("REGION individus", ici.length, "dont closes", ici.filter(x => x.date_cloture && x.date_cloture < auj).length);
  for (const x of ici) console.log("AIDE", [x.reference_administrative, net(x.nom_de_l_aide_de_la_demarche).slice(0, 110), "P:" + liste(x.qui_peut_en_beneficier).join(", ").slice(0, 160), "D:" + net(x.publicsbeneficiaireprecision).slice(0, 220), jour(x.date_ouverture) + ">" + jour(x.date_cloture), "maj " + jour(x.date)].join(" | "));
} catch (e) { console.log("REGION ECHEC", e.message); }
try {
  const x = await lire("https://www.data.gouv.fr/api/1/datasets/r/9b67fc04-6f4e-48e0-85ae-4a85ca3341c5");
  const d = await lire("https://www.data.gouv.fr/api/1/datasets/repertoire-des-debats-et-consultations-publics-vie-publique-fr/", "json");
  console.log("VIEPUB meta", JSON.stringify({ licence: d.license, maj: d.last_update, frequence: d.frequency }), "taille", x.length);
  for (const m of x.matchAll(/<item>([\s\S]*?)<\/item>/g)) { const b = m[1], t = k => net((b.match(new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`)) || [])[1]);
    console.log("CONSULT", [t("title"), t("autorite-pilote"), t("category"), [...b.matchAll(/datetime="([^"]+)"/g)].map(d => d[1].slice(0, 10)).join(">"), (b.match(/<a href="([^"]+)"/) || [])[1]?.split("/")[2]].join(" | ")); }
} catch (e) { console.log("VIEPUB ECHEC", e.message); }
