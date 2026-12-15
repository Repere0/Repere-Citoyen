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
export const MIN_DECOUVERTE = 20;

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
  const res = [];
  for (const j of jeux) {
    const lignes = await lire(`https://${domaine}/api/explore/v2.1/catalog/datasets/${j.dataset_id}/exports/json`);
    res.push({ lignes: Array.isArray(lignes) ? lignes : [], page: `https://${domaine}/explore/dataset/${j.dataset_id}/` });
  }
  res.diagnostic = { jeux_du_catalogue: vus, non_scdl: candidats };
  return res;
}

async function lignesHub(id, lire) {
  const lignes = await lire(`https://${HUB}/api/explore/v2.1/catalog/datasets/${encodeURIComponent(id).replace(/%40/g, "@")}/exports/json`);
  return [{ lignes: Array.isArray(lignes) ? lignes : [], page: `https://${HUB}/explore/dataset/${id}/` }];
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
/* 15/12/2026 (V8 1.5) : aussi les jeux SANS zone (beaucoup n'en déclarent pas), au plus `maxSansZone`, rattachés par
   SIREN seul. Un jeu dont la zone est hors d'Île-de-France n'est jamais lu. */
async function decouvrir(lire, max = 20, maxSansZone = 200) {
  const trouves = [];
  let sansZone = 0;
  for (let p = 1; p <= max; p++) {
    const page = await lire(`https://www.data.gouv.fr/api/1/datasets/?schema=scdl%2Fdeliberations&page_size=100&page=${p}`);
    for (const d of page.data || []) {
      const zones = (d.spatial?.zones || []).map(z => String(z.id || z));
      if (!zones.length) {
        const jeu = d.slug || d.id;
        if (sansZone < maxSansZone && !trouves.some(t => t.jeu === jeu)) { trouves.push({ jeu, insee: null, sansZone: true }); sansZone++; }
        continue;
      }
      if (!zones.some(z => DEPS_IDF.some(dep => z.startsWith(`fr:departement:${dep}`) || z.startsWith(`fr:commune:${dep}`)))) continue;
      const communesZone = zones.map(z => /^fr:commune:(\d[\dAB]\d{3})/.exec(z)?.[1]).filter(Boolean);
      trouves.push({ jeu: d.slug || d.id, insee: communesZone.length === 1 ? communesZone[0] : null });
    }
    if (!page.next_page) break;
  }
  return trouves;
}

/* 15/12/2026 (porteur : « chercher d'autres sources ») : recherche PLEIN TEXTE sur data.gouv.fr, sans filtre de schéma
   (des communes publient sans l'étiquette SCDL, ex. Les Lilas). Jamais un jeu sans licence déclarée (règle du porteur :
   aucune source sans licence vérifiée) ni un jeu dont la zone est hors d'Île-de-France ; les autres sont rattachés par
   SIREN seul ; au plus `max` jeux. Seules les ressources aux colonnes SCDL sont lues (lignesDatagouv). */
const LICENCES_REFUSEES = new Set(["notspecified", "other-closed", ""]);
async function decouvrirTexte(lire, max = 200, pages = 10) {
  const trouves = [];
  for (let p = 1; p <= pages && trouves.length < max; p++) {
    const page = await lire(`https://www.data.gouv.fr/api/1/datasets/?q=${encodeURIComponent("délibérations")}&page_size=100&page=${p}`);
    for (const d of page.data || []) {
      if (trouves.length >= max) break;
      const licence = String(d.license || "");
      if (LICENCES_REFUSEES.has(licence)) continue;
      const zones = (d.spatial?.zones || []).map(z => String(z.id || z));
      if (zones.length && !zones.some(z => DEPS_IDF.some(dep => z.startsWith(`fr:departement:${dep}`) || z.startsWith(`fr:commune:${dep}`)))) continue;
      trouves.push({ jeu: d.slug || d.id, licence });
    }
    if (!page.next_page) break;
  }
  return trouves;
}

/* 15/12/2026 (V8 1.5) : le catalogue FÉDÉRÉ d'Opendatasoft (data.opendatasoft.com), recherche plein texte, jeux retenus à
   leurs colonnes SCDL, au plus `max`. Chaque jeu est lu à l'adresse du catalogue fédéré ; rattaché par SIREN seul. */
const HUB = "data.opendatasoft.com";
async function decouvrirHub(lire, max = 200) {
  const jeux = [];
  const q = encodeURIComponent('"délibérations"');
  for (let offset = 0, total = Infinity; offset < total && offset < 2000 && jeux.length < max; offset += 100) {
    const cat = await lire(`https://${HUB}/api/explore/v2.1/catalog/datasets?where=${q}&limit=100&offset=${offset}`);
    total = Number(cat.total_count ?? 0);
    for (const j of cat.results || []) if (jeux.length < max && colonnesScdl((j.fields || []).map(f => f.name))) jeux.push(j.dataset_id);
    if (!(cat.results || []).length) break;
  }
  return jeux;
}

export async function collecter({ registre, communes, lire = lireReseau, sortie, jour, decouvrirDatagouv = true, decouvrirHub: hub = false, decouvrirTexte: texte = false, maxDecouvertes = 200 }) {
  const sources = [...registre.sources];
  const erreurs = [];
  if (decouvrirDatagouv) {
    try {
      for (const t of await decouvrir(lire, 20, maxDecouvertes)) if (!sources.some(s => s.jeu === t.jeu))
        sources.push({ type: "datagouv", jeu: t.jeu, insee: t.insee, decouvert: t.sansZone ? "sans-zone" : true });
    } catch (e) { erreurs.push({ source: "data.gouv.fr (découverte)", erreur: String(e.message || e) }); }
  }
  if (texte) {
    try { for (const t of await decouvrirTexte(lire, maxDecouvertes)) if (!sources.some(s => s.jeu === t.jeu)) sources.push({ type: "datagouv", jeu: t.jeu, decouvert: "texte", licence: t.licence }); }
    catch (e) { erreurs.push({ source: "data.gouv.fr (recherche plein texte)", erreur: String(e.message || e) }); }
  }
  if (hub) {
    try { for (const id of await decouvrirHub(lire, maxDecouvertes)) sources.push({ type: "hub", id, decouvert: "hub" }); }
    catch (e) { erreurs.push({ source: `${HUB} (découverte)`, erreur: String(e.message || e) }); }
  }
  const parDep = new Map(DEPS_IDF.map(d => [d, new Map()]));
  const parSource = [];
  for (const s of sources) {
    const nom = s.type === "opendatasoft" ? s.domaine : s.type === "hub" ? `${HUB}/${s.id}` : s.jeu;
    /* Découverte hors registre et hors zone francilienne : le nom ne rattache jamais, le SIREN seul. */
    const sirenSeul = s.decouvert === "sans-zone" || s.decouvert === "hub" || s.decouvert === "texte";
    try {
      const paquets = s.type === "opendatasoft" ? await lignesOpendatasoft(s.domaine, lire)
        : s.type === "hub" ? await lignesHub(s.id, lire)
        : await lignesDatagouv(s.jeu, lire);
      /* Chaque rejet est compté avec sa raison et un exemple : on corrige le rattachement sur pièce, sans deviner. */
      let gardees = 0; const communesSource = new Set(); const attente = new Map();
      const rejets = { non_rattachee: 0, incomplete: 0, doublon: 0 }, exemples = { non_rattachee: [], colonnes: null };
      for (const { lignes, page } of paquets) for (const brute of lignes) {
        const l = normaliserLigne(brute);
        if (!exemples.colonnes) exemples.colonnes = Object.keys(l).sort();
        const lieu = rattacher(l, communes, s.insee || null, { sirenSeul });
        if (!lieu) { rejets.non_rattachee++; const n = String(l.coll_nom ?? "(vide)"); if (exemples.non_rattachee.length < 3 && !exemples.non_rattachee.includes(n)) exemples.non_rattachee.push(n); continue; }
        const d = versDecision(l, { insee: lieu.insee, epci: lieu.epci, source: page });
        if (!d) { rejets.incomplete++; if (!exemples.incomplete) exemples.incomplete = { delib_id: l.delib_id ?? null, delib_date: l.delib_date ?? null, objet: l.delib_objet ? "présent" : "absent" }; continue; }
        if (parDep.get(lieu.dep).has(d.id)) { rejets.doublon++; continue; }
        /* Source découverte : mise en attente par commune, retenue seulement au-dessus du seuil (voir plus bas). */
        if (sirenSeul) { const k = lieu.insee || "epci:" + lieu.epci; (attente.get(k) || attente.set(k, []).get(k)).push([lieu, d]); continue; }
        parDep.get(lieu.dep).set(d.id, d); gardees++; if (lieu.insee) communesSource.add(lieu.insee);
      }
      /* 15/12/2026 : une source découverte (hors registre vérifié à la main) ne fait entrer une commune qu'avec au moins
         MIN_DECOUVERTE décisions. Mesuré dans la source : le jeu du GIP RECIA porte 7 lignes « VILLE DE PARIS » au SIRET de
         Paris, lignes de test et décisions d'autres communes ; nom et SIREN concordent, seul le volume les distingue. */
      for (const [, liste] of attente) {
        if (liste.length < MIN_DECOUVERTE) { rejets.trop_peu = (rejets.trop_peu || 0) + liste.length; continue; }
        for (const [lieu, d] of liste) {
          if (parDep.get(lieu.dep).has(d.id)) { rejets.doublon++; continue; }
          parDep.get(lieu.dep).set(d.id, d); gardees++; if (lieu.insee) communesSource.add(lieu.insee);
        }
      }
      parSource.push({ source: nom, type: s.type, jeux: paquets.length, decisions: gardees, communes: [...communesSource].sort(), rejets, exemples, ...(paquets.diagnostic ? { catalogue: paquets.diagnostic } : {}), ...(s.decouvert ? { decouvert: s.decouvert } : {}), ...(s.licence ? { licence: s.licence } : {}) });
    } catch (e) {
      erreurs.push({ source: nom, erreur: String(e.message || e) });
      parSource.push({ source: nom, type: s.type, jeux: 0, decisions: 0, erreur: String(e.message || e), ...(s.decouvert ? { decouvert: s.decouvert } : {}), ...(s.licence ? { licence: s.licence } : {}) });
    }
  }
  fs.mkdirSync(sortie, { recursive: true });
  const SOURCE = { producteur: "Collectivités d'Île-de-France, via data.gouv.fr et leurs portails Opendatasoft",
    schema: "https://schema.data.gouv.fr/scdl/deliberations/", licence: "celle de chaque jeu (lien « jeu » de chaque décision)" };
  const toutes = new Set();
  for (const [dep, m] of parDep) {
    const decisions = [...m.values()].sort((a, b) => b.date.localeCompare(a.date) || a.numero.localeCompare(b.numero));
    decisions.forEach(d => d.insee && toutes.add(d.insee));
    fs.writeFileSync(path.join(sortie, `${dep}.json`), JSON.stringify({ v: 1, maj: jour, source: SOURCE, decisions }));
  }
  const communesCouvertes = [...toutes].sort();
  fs.writeFileSync(path.join(sortie, "meta.json"), JSON.stringify({ v: 1, maj: jour, source: SOURCE, communes: communesCouvertes, par_source: parSource }, null, 1));
  fs.writeFileSync(path.join(sortie, "journal.json"), JSON.stringify({ v: 1, maj: jour, erreurs }, null, 1));
  return { communes: communesCouvertes, parSource, erreurs };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const ici = path.dirname(fileURLToPath(import.meta.url));
  const sortie = process.argv[2] || path.join(ici, "deliberations-sortie");
  const registre = JSON.parse(fs.readFileSync(process.argv[3] || path.join(ici, "deliberations/sources-idf.json"), "utf8"));
  const communes = communesIdf(JSON.parse(fs.readFileSync(process.argv[4] || path.join(ici, "decoupage-idf.json"), "utf8")),
    JSON.parse(fs.readFileSync(path.join(ici, "deliberations/siren-idf.json"), "utf8")));
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const b = await collecter({ registre, communes, sortie, jour, decouvrirHub: true, decouvrirTexte: true });
  for (const s of b.parSource) console.log(`${s.erreur ? "ECHEC" : "ok   "} ${s.source} : ${s.jeux} jeu(x), ${s.decisions} décision(s)${s.communes && s.communes.length ? " [" + s.communes.join(" ") + "]" : ""}${s.erreur ? " — " + s.erreur : ""}`
    + (s.rejets && (s.rejets.non_rattachee || s.rejets.incomplete) ? ` | rejets ${JSON.stringify(s.rejets)} exemples ${JSON.stringify(s.exemples)}` : "")
    + (s.catalogue && !s.jeux ? ` | catalogue ${JSON.stringify(s.catalogue)}` : ""));
  console.log(`délibérations : ${b.communes.length} commune(s) d'Île-de-France couverte(s) : ${b.communes.join(", ")}`);
  const min = Number(process.env.COMMUNES_MIN || 0);
  /* 15/12/2026 : le nombre est écrit sur la sortie d'erreur AVANT la sortie en échec (la dernière ligne de console.log
     était perdue quand le processus s'arrêtait : l'essai réel n'a pas pu dire combien de communes il couvrait). */
  if (b.communes.length < min) { console.error(`${b.communes.length} communes couvertes (${b.communes.join(", ")}), moins que le minimum de ${min}`); process.exitCode = 1; }
}
