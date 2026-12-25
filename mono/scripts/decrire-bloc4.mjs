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
  for (const k of Object.keys(l[0])) { const v = l.map(x => x[k]).filter(x => x != null && liste(x).length); const d = compte(v, x => (typeof x === "object" && !Array.isArray(x) ? JSON.stringify(x) : x)); console.log(`REGION champ ${k} | remplis ${v.length} | distincts ${d.length} | ${d.length <= 30 ? d.map(([a, n]) => `${a.slice(0, 60)} (${n})`).join(" ; ") : "ex. " + (d[0]?.[0] || "").slice(0, 140)}`); }
} catch (e) { console.log("REGION ECHEC", e.message); }
try {
  const x = await lire("https://www.data.gouv.fr/api/1/datasets/r/9b67fc04-6f4e-48e0-85ae-4a85ca3341c5");
  const d = await lire("https://www.data.gouv.fr/api/1/datasets/repertoire-des-debats-et-consultations-publics-vie-publique-fr/", "json");
  console.log("VIEPUB meta", JSON.stringify({ licence: d.license, maj: d.last_update, frequence: d.frequency }), "taille", x.length);
  console.log("VIEPUB balises", JSON.stringify(compte([...x.matchAll(/<([a-zA-Z][\w:.-]*)/g)].map(m => m[1]), v => v)));
  console.log("VIEPUB debut", x.slice(0, 2500).replace(/\s+/g, " "));
  console.log("VIEPUB titres", [...x.matchAll(/<title>([\s\S]*?)<\/title>/g)].map(m => net(m[1].replace(/<!\[CDATA\[|\]\]>/g, ""))).join(" | "));
  console.log("VIEPUB dates", [...x.matchAll(/<pubDate>([\s\S]*?)<\/pubDate>/g)].map(m => m[1].trim()).join(" | "));
} catch (e) { console.log("VIEPUB ECHEC", e.message); }
