import fs from "node:fs"; import { execSync } from "node:child_process";
const J = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(60000), headers: { "User-Agent": "Repere (sonde)" } }); if (!r.ok) throw new Error(r.status + " " + u); return r.json(); };
const RAC = process.env.GITHUB_WORKSPACE + "/mono/scripts/";
const dec = JSON.parse(fs.readFileSync(RAC + "decoupage-idf.json")), siren = JSON.parse(fs.readFileSync(RAC + "deliberations/siren-idf.json")).communes;
const cle = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const cn = s => cle(s).replace(/^(ville|commune|mairie|communaute d agglomeration|communaute de communes|ca|cc|ept|agglomeration) (de la |de l |du |des |d |de )?/, "");
const noms = new Map(); for (const c of dec.communes) { noms.set(cn(c.nom), c.nom); for (const e of [c.epci, c.ept]) if (e) noms.set(cn(e.nom), e.nom); }
const IDF = /^fr:(departement|commune):(75|77|78|91|92|93|94|95)|^fr:region:11/;
try {
  const vus = new Map();
  for (const q of ["q=" + encodeURIComponent("délibérations"), "q=" + encodeURIComponent("délibération conseil municipal"), "q=" + encodeURIComponent("actes conseil communautaire"), "q=" + encodeURIComponent("procès-verbal conseil municipal"), "schema=scdl%2Fdeliberations"]) {
    let n = 0, tot = 0; for (let p = 1; p <= 40; p++) { const r = await J(`https://www.data.gouv.fr/api/1/datasets/?${q}&page_size=100&page=${p}`); tot = r.total; for (const d of r.data) { vus.set(d.id, d); n++; } if (!r.next_page) break; }
    console.log("S1 requete", q, "lus", n, "sur", tot);
  }
  const org = new Map(); let gardes = [];
  for (const d of vus.values()) {
    const z = (d.spatial?.zones || []).map(x => String(x.id || x)), o = d.organization, nom = o?.name || (d.owner ? "personne" : "?");
    const parZone = z.some(x => IDF.test(x)), parNom = noms.has(cn(nom));
    if (!(parZone || parNom)) continue; if (!/d[ée]lib|conseil|actes/i.test(d.title + " " + (d.description || "").slice(0, 300))) continue;
    gardes.push({ d, nom, z });
  }
  console.log("S1 jeux distincts", vus.size, "franciliens", gardes.length);
  for (const { d, nom, z } of gardes) {
    const f = {}; const res = Array.isArray(d.resources) ? d.resources : []; for (const r of res) f[r.format || "?"] = (f[r.format || "?"] || 0) + 1;
    let col = ""; const c = res.find(r => /csv|json/i.test(r.format || "")); if (c) try { const t = await (await fetch(c.url, { signal: AbortSignal.timeout(20000), headers: { Range: "bytes=0-1500" } })).text(); col = t.split("\n")[0].slice(0, 160); } catch (e) { col = "illisible"; }
    console.log("S1 jeu |", nom, "|", d.title.slice(0, 80), "|", d.slug, "| lic", d.license, "| maj", String(d.last_update || d.last_modified).slice(0, 10), "|", JSON.stringify(f), "| res", d.resources?.total ?? res.length, "|", z.slice(0, 2).join(","), "|", col);
  }
} catch (e) { console.log("S1 erreur", e.message); }
try {
  execSync("curl -sSfL -o /tmp/d.zip https://data.assemblee-nationale.fr/static/openData/repository/17/loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip && rm -rf /tmp/dl && mkdir /tmp/dl && cd /tmp/dl && unzip -q ../d.zip", { stdio: "pipe" });
  const D = "/tmp/dl/json/document"; const fic = fs.readdirSync(D); const types = {}; let ex = null; const qual = {}; let rap = 0, avecActeur = 0; const auteurs = new Set();
  for (const f of fic) { const x = JSON.parse(fs.readFileSync(D + "/" + f)).document; const t = (x.classification?.type?.code || "?") + "/" + (x.classification?.sousType?.code || "-"); types[t] = (types[t] || 0) + 1;
    if (!/^RAPP|^AVIS|^RINF/.test(x.classification?.type?.code || "")) continue; rap++; let a = x.auteurs?.auteur; a = Array.isArray(a) ? a : a ? [a] : []; let ok = 0; for (const y of a) { const q = y.acteur?.qualite; if (y.acteur) { qual[q] = (qual[q] || 0) + 1; ok++; auteurs.add(y.acteur.acteurRef); } } if (ok) avecActeur++; if (ok && !ex) ex = x; }
  console.log("S2 documents", fic.length, "rapports", rap, "avec acteur", avecActeur, "acteurs distincts", auteurs.size); console.log("S2 types", JSON.stringify(types)); console.log("S2 qualites", JSON.stringify(qual)); console.log("S2 exemple", JSON.stringify(ex).slice(0, 2500));
} catch (e) { console.log("S2 erreur", e.message); }
try {
  for (const q of ["banatic", "compétences groupements intercommunalité", "répertoire national des élus"]) { const r = await J(`https://www.data.gouv.fr/api/1/datasets/?q=${encodeURIComponent(q)}&page_size=6`); for (const d of r.data) console.log("S3 jeu |", q, "|", d.organization?.name, "|", d.title.slice(0, 90), "|", d.slug, "|", d.license, "|", String(d.last_update).slice(0, 10)); }
  for (const s of ["base-nationale-sur-les-intercommunalites", "base-nationale-sur-lintercommunalite-banatic"]) try { const d = await J(`https://www.data.gouv.fr/api/1/datasets/${s}/`); for (const r of d.resources.slice(0, 25)) console.log("S3 res |", s, "|", r.title, "|", r.format, "|", r.filesize, "|", r.last_modified, "|", r.url); } catch (e) { console.log("S3", e.message); }
  for (const u of ["https://www.banatic.interieur.gouv.fr/", "https://www.banatic.interieur.gouv.fr/api/export/pregenere/telecharger/France", "https://www.banatic.interieur.gouv.fr/export"]) try { const r = await fetch(u, { signal: AbortSignal.timeout(30000) }); console.log("S3 http", u, r.status, r.headers.get("content-type"), r.headers.get("content-length")); } catch (e) { console.log("S3 http", u, e.message); }
} catch (e) { console.log("S3 erreur", e.message); }
