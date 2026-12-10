/* DÉLIBÉRATIONS D'ÎLE-DE-FRANCE (porteur, 09/12/2026) — le collecteur. Portails OUVERTS seulement :
 *   - data.gouv.fr : les jeux du registre, et ceux que l'API trouve au schéma « scdl/deliberations » dont la zone est
 *     en Île-de-France ;
 *   - Opendatasoft : sur chaque portail du registre, TOUT le catalogue parcouru, et les jeux qui portent les colonnes
 *     SCDL (delib_objet, delib_date, delib_id), lus par l'API Explore v2.1.
 * AUCUNE page de mairie n'est lue (D28, ADR 0005) : une commune sans portail ouvert est « non couverte ».
 * Sorties (un fichier par département, invariant 2) : <sortie>/<dep>.json, <sortie>/meta.json (compteurs par source),
 * <sortie>/journal.json (erreurs). Idempotent : clé SIRET + numéro ; relancé, il réécrit le même résultat.
 * Une source en panne est notée et n'arrête pas les autres. Usage :
 *   node scripts/collecte-deliberations.mjs <sortie> [registre] [decoupage-idf.json] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { colonnesScdl, communesIdf, lireCsv, normaliserLigne, rattacher, versDecision } from "./deliberations/scdl.mjs";

const DEPS_IDF = ["75", "77", "78", "91", "92", "93", "94", "95"];

async function lireReseau(url) {
  const r = await fetch(url, { headers: { "User-Agent": "Repere (collecte des deliberations ; repere0@protonmail.com)" }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return /json/.test(r.headers.get("content-type") || "") ? r.json() : r.text();
}

async function lignesOpendatasoft(domaine, lire) {
  /* Tout le catalogue, page par page : la recherche par mot-clé de l'API manquait des jeux (0 sur data.grandparissud.fr,
     qui publie pourtant ses délibérations, essai du 09/12/2026). Un jeu est retenu à ses colonnes, jamais à son titre. */
  const jeux = [], candidats = [];
  let vus = 0;
  for (let offset = 0, total = Infinity; offset < total && offset < 2000; offset += 100) {
    const cat = await lire(`https://${domaine}/api/explore/v2.1/catalog/datasets?limit=100&offset=${offset}`);
    total = Number(cat.total_count ?? 0);
    vus += (cat.results || []).length;
    for (const j of cat.results || []) {
      if (colonnesScdl((j.fields || []).map(f => f.name))) jeux.push(j);
      /* Diagnostic : un jeu dont le nom évoque une délibération mais sans les colonnes SCDL, avec ses colonnes réelles. */
      else if (/d[ée]lib/i.test(j.dataset_id + " " + (j.metas?.default?.title || "")) && candidats.length < 3)
        candidats.push({ id: j.dataset_id, colonnes: (j.fields || []).map(f => f.name).slice(0, 12) });
    }
    if (!(cat.results || []).length) break;
  }
  /* Un jeu à la fois : un export en erreur n'emporte plus le portail entier (le 09/12/2026, un jeu fédéré en 404 faisait
     perdre leurs propres délibérations à Lisses, Bondoufle, Cesson et Nandy). Un jeu FÉDÉRÉ (rediffusé d'un autre
     portail) est lu sur son portail d'origine, que le catalogue donne (source_domain_address, source_dataset). */
  const res = [], enErreur = [];
  for (const j of jeux) {
    const m = j.metas?.default || {};
    /* Fédéré sans adresse d'origine, mais avec un domaine parent (Grand Paris Sud : parent_domain « grandparissud »,
       journal de l'essai du 09/12/2026) : le jeu se lit chez le parent, sous le même identifiant. */
    const origine = m.source_domain_address && m.source_dataset ? { domaine: String(m.source_domain_address).replace(/^https?:\/\//, "").replace(/\/.*$/, ""), id: m.source_dataset }
      : m.federated && m.parent_domain && /^[a-z0-9-]+$/.test(String(m.parent_domain)) ? { domaine: `${m.parent_domain}.opendatasoft.com`, id: j.dataset_id }
      : { domaine, id: j.dataset_id };
    /* Trois voies documentées de l'API, dans l'ordre : l'export v2.1, les enregistrements v2.1 (par pages), le
       téléchargement v1. La première qui répond est gardée ; sinon, le jeu est noté avec ses métadonnées de fédération. */
    const base = `https://${origine.domaine}/api`;
    const voies = [
      async () => lire(`${base}/explore/v2.1/catalog/datasets/${origine.id}/exports/json`),
      async () => { const out = []; for (let o = 0; o < 10000; o += 100) { const p = await lire(`${base}/explore/v2.1/catalog/datasets/${origine.id}/records?limit=100&offset=${o}`); out.push(...(p.results || [])); if ((p.results || []).length < 100) break; } return out; },
      async () => { const p = await lire(`${base}/records/1.0/download/?dataset=${encodeURIComponent(origine.id)}&format=json`); return Array.isArray(p) ? p.map(x => x.fields || x) : []; },
    ];
    let lu = null; const essais = [];
    for (const voie of voies) { try { lu = await voie(); break; } catch (e) { essais.push(String(e.message || e).slice(0, 120)); } }
    if (lu) res.push({ lignes: Array.isArray(lu) ? lu : [], page: `https://${origine.domaine}/explore/dataset/${origine.id}/`, jeu: j.dataset_id });
    else enErreur.push({ jeu: j.dataset_id, erreur: essais.join(" ; "), federation: Object.fromEntries(Object.entries(m).filter(([k]) => /source|federat|domain|uid/i.test(k))), uid: j.dataset_uid || null });
  }
  res.enErreur = enErreur;
  res.diagnostic = { jeux_du_catalogue: vus, non_scdl: candidats };
  return res;
}

async function lignesDatagouv(jeu, lire) {
  const d = await lire(`https://www.data.gouv.fr/api/1/datasets/${jeu}/`);
  const res = [];
  for (const r of (d.resources || []).filter(r => /csv/i.test(r.format || "") && (!r.schema?.name || r.schema.name === "scdl/deliberations"))) {
    const lignes = lireCsv(await lire(r.url));
    if (lignes.length && colonnesScdl(Object.keys(lignes[0]))) res.push({ lignes, page: d.page || `https://www.data.gouv.fr/datasets/${jeu}/` });
  }
  return res;
}

/* La découverte sur data.gouv.fr : jeux au schéma SCDL dont une zone est une commune ou un département d'Île-de-France. */
async function decouvrir(lire, epcisIdf, max = 20) {
  const trouves = [];
  for (let p = 1; p <= max; p++) {
    const page = await lire(`https://www.data.gouv.fr/api/1/datasets/?schema=scdl%2Fdeliberations&page_size=100&page=${p}`);
    for (const d of page.data || []) {
      const zones = (d.spatial?.zones || []).map(z => String(z.id || z));
      /* Une zone d'intercommunalité d'Île-de-France (fr:epci:<SIREN>) compte aussi (porteur, 09/12/2026). */
      const epciZone = zones.map(z => /^fr:epci:(\d{9})/.exec(z)?.[1]).filter(z => z && epcisIdf.has(z));
      if (!epciZone.length && !zones.some(z => DEPS_IDF.some(dep => z.startsWith(`fr:departement:${dep}`) || z.startsWith(`fr:commune:${dep}`)))) continue;
      const communesZone = zones.map(z => /^fr:commune:(\d[\dAB]\d{3})/.exec(z)?.[1]).filter(Boolean);
      trouves.push({ jeu: d.slug || d.id, insee: communesZone.length === 1 ? communesZone[0] : null, epci: !communesZone.length && epciZone.length === 1 ? epciZone[0] : null });
    }
    if (!page.next_page) break;
  }
  return trouves;
}

export async function collecter({ registre, communes, lire = lireReseau, sortie, jour, decouvrirDatagouv = true }) {
  const sources = [...registre.sources];
  const erreurs = [];
  if (decouvrirDatagouv) {
    try { for (const t of await decouvrir(lire, communes.epciDep)) if (!sources.some(s => s.jeu === t.jeu)) sources.push({ type: "datagouv", jeu: t.jeu, insee: t.insee, epci: t.epci, decouvert: true }); }
    catch (e) { erreurs.push({ source: "data.gouv.fr (découverte)", erreur: String(e.message || e) }); }
  }
  const parDep = new Map(DEPS_IDF.map(d => [d, new Map()]));
  const parSource = [];
  for (const s of sources) {
    const nom = s.type === "opendatasoft" ? s.domaine : s.jeu;
    try {
      const paquets = s.type === "opendatasoft" ? await lignesOpendatasoft(s.domaine, lire) : await lignesDatagouv(s.jeu, lire);
      /* Chaque rejet est compté avec sa raison et un exemple : on corrige le rattachement sur pièce, sans deviner. */
      let gardees = 0;
      const rejets = { non_rattachee: 0, incomplete: 0, doublon: 0 }, exemples = { non_rattachee: [], colonnes: null };
      const jeuxEpci = Object.fromEntries(Object.entries(registre.jeux_epci || {}).filter(([k]) => !k.startsWith("_")));
      for (const { lignes, page, jeu } of paquets) for (const brute of lignes) {
        const l = normaliserLigne(brute);
        if (!exemples.colonnes) exemples.colonnes = Object.keys(l).sort();
        const lieu = rattacher(l, communes, s.insee || null, (jeu && jeuxEpci[jeu]) || s.epci || null);
        if (!lieu) { rejets.non_rattachee++; const n = String(l.coll_nom ?? "(vide)"); if (exemples.non_rattachee.length < 3 && !exemples.non_rattachee.includes(n)) exemples.non_rattachee.push(n); continue; }
        const d = versDecision(l, { insee: lieu.insee, epci: lieu.epci, source: page });
        if (!d) { rejets.incomplete++; if (!exemples.incomplete) exemples.incomplete = { delib_id: l.delib_id ?? null, delib_date: l.delib_date ?? null, objet: l.delib_objet ? "présent" : "absent" }; continue; }
        const deps = lieu.deps || [lieu.dep];
        if (parDep.get(deps[0]).has(d.id)) { rejets.doublon++; continue; }
        for (const dep of deps) parDep.get(dep).set(d.id, d);
        gardees++;
      }
      parSource.push({ source: nom, type: s.type, jeux: paquets.length, decisions: gardees, rejets, exemples, ...(paquets.diagnostic ? { catalogue: paquets.diagnostic } : {}), ...(paquets.enErreur?.length ? { jeux_en_erreur: paquets.enErreur } : {}), ...(s.decouvert ? { decouvert: true } : {}) });
    } catch (e) {
      erreurs.push({ source: nom, erreur: String(e.message || e) });
      parSource.push({ source: nom, type: s.type, jeux: 0, decisions: 0, erreur: String(e.message || e) });
    }
  }
  fs.mkdirSync(sortie, { recursive: true });
  const SOURCE = { producteur: "Collectivités d'Île-de-France, via data.gouv.fr et leurs portails Opendatasoft",
    schema: "https://schema.data.gouv.fr/scdl/deliberations/", licence: "celle de chaque jeu (lien « jeu » de chaque décision)" };
  const toutes = new Set();
  for (const [dep, m] of parDep) {
    const decisions = [...m.values()].sort((a, b) => b.date.localeCompare(a.date) || a.numero.localeCompare(b.numero));
    decisions.forEach(d => d.insee && toutes.add(d.insee));
    /* Les intercommunalités présentes dans ce paquet : leur nom et leurs communes, pour que l'écran d'une commune sans
       délibérations ouvertes montre celles de son intercommunalité, en le disant (porteur, 09/12/2026). */
    const epci = {};
    for (const x of decisions) if (x.epci && !epci[x.epci]) epci[x.epci] = { nom: communes.epciNom?.get(x.epci) || null, communes: communes.epciCommunes?.get(x.epci) || [] };
    fs.writeFileSync(path.join(sortie, `${dep}.json`), JSON.stringify({ v: 1, maj: jour, source: SOURCE, decisions, epci }));
  }
  const communesCouvertes = [...toutes].sort();
  const epcisCouverts = [...new Set([...parDep.values()].flatMap(m => [...m.values()].map(d => d.epci).filter(Boolean)))].sort();
  fs.writeFileSync(path.join(sortie, "meta.json"), JSON.stringify({ v: 1, maj: jour, source: SOURCE, communes: communesCouvertes, epci: epcisCouverts, par_source: parSource }, null, 1));
  fs.writeFileSync(path.join(sortie, "journal.json"), JSON.stringify({ v: 1, maj: jour, erreurs }, null, 1));
  return { communes: communesCouvertes, epci: epcisCouverts, parSource, erreurs };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const ici = path.dirname(fileURLToPath(import.meta.url));
  const sortie = process.argv[2] || path.join(ici, "deliberations-sortie");
  const registre = JSON.parse(fs.readFileSync(process.argv[3] || path.join(ici, "deliberations/sources-idf.json"), "utf8"));
  const communes = communesIdf(JSON.parse(fs.readFileSync(process.argv[4] || path.join(ici, "decoupage-idf.json"), "utf8")));
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const b = await collecter({ registre, communes, sortie, jour });
  for (const s of b.parSource) console.log(`${s.erreur ? "ECHEC" : "ok   "} ${s.source} : ${s.jeux} jeu(x), ${s.decisions} décision(s)${s.erreur ? " — " + s.erreur : ""}`
    + (s.rejets && (s.rejets.non_rattachee || s.rejets.incomplete) ? ` | rejets ${JSON.stringify(s.rejets)} exemples ${JSON.stringify(s.exemples)}` : "")
    + (s.catalogue && !s.jeux ? ` | catalogue ${JSON.stringify(s.catalogue)}` : "")
    + (s.jeux_en_erreur ? ` | jeux en erreur ${JSON.stringify(s.jeux_en_erreur)}` : ""));
  console.log(`délibérations : ${b.communes.length} commune(s) d'Île-de-France couverte(s) : ${b.communes.join(", ")}`);
  console.log(`intercommunalités : ${b.epci.length} (${b.epci.join(", ")})`);
  const min = Number(process.env.COMMUNES_MIN || 0);
  if (b.communes.length < min) { console.error(`moins de ${min} communes couvertes`); process.exit(1); }
}
