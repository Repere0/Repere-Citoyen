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
import { lignesDuClasseur } from "./deliberations/classeur.mjs";
import { colonnesScdl, communesIdf, lireCsv, normaliserLigne, rattacher, versDecision } from "./deliberations/scdl.mjs";

const DEPS_IDF = ["75", "77", "78", "91", "92", "93", "94", "95"];
export const MIN_DECOUVERTE = 20;

async function lireReseau(url, { octets = false } = {}) {
  const r = await fetch(url, { headers: { "User-Agent": "Repere (collecte des deliberations ; repere0@protonmail.com)" }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  if (octets) return Buffer.from(await r.arrayBuffer());
  if (/json/.test(r.headers.get("content-type") || "")) return r.json();
  return decoder(await r.arrayBuffer());
}
/* Un CSV d'Excel est souvent en Windows-1252 (Longjumeau, 26/12/2026) : lu en UTF-8, « Numéro » devient illisible et la colonne se perd. */
export function decoder(octets) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(octets); } catch { return new TextDecoder("windows-1252").decode(octets); }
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
     perdre leurs propres délibérations à Lisses, Bondoufle, Cesson et Nandy). Le portail lui-même d'abord ; un jeu FÉDÉRÉ
     (rediffusé) qu'il ne sait pas exporter se lit ensuite à l'origine, que le catalogue donne, ou chez le domaine parent. */
  const res = [], enErreur = [];
  for (const j of jeux) {
    const m = j.metas?.default || {}, lieux = [{ domaine, id: j.dataset_id }];
    const hote = String(m.source_domain_address || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(hote) && m.source_dataset) lieux.push({ domaine: hote, id: String(m.source_dataset) });
    if (m.federated && /^[a-z0-9-]+$/.test(String(m.parent_domain || ""))) lieux.push({ domaine: `${m.parent_domain}.opendatasoft.com`, id: j.dataset_id });
    let lu = null; const essais = [];
    for (const o of lieux) {
      const base = `https://${o.domaine}/api`, id = encodeURIComponent(o.id).replace(/%40/g, "@");
      /* Trois voies documentées de l'API ; la première qui répond est gardée. */
      const voies = [
        () => lire(`${base}/explore/v2.1/catalog/datasets/${id}/exports/json`),
        async () => { const out = []; for (let k = 0; k < 10000; k += 100) { const p = await lire(`${base}/explore/v2.1/catalog/datasets/${id}/records?limit=100&offset=${k}`); out.push(...(p.results || [])); if ((p.results || []).length < 100) break; } return out; },
        async () => { const p = await lire(`${base}/records/1.0/download/?dataset=${id}&format=json`); return Array.isArray(p) ? p.map(x => x.fields || x) : null; },
      ];
      for (const voie of voies) { try { lu = await voie(); if (Array.isArray(lu)) break; lu = null; } catch (e) { essais.push(String(e.message || e).slice(0, 120)); } }
      if (lu) { res.push({ lignes: lu, page: `https://${o.domaine}/explore/dataset/${o.id}/`, jeu: j.dataset_id, licence: m.license || null }); break; }
    }
    if (!lu) enErreur.push({ jeu: j.dataset_id, erreur: essais.join(" ; ") });
  }
  res.enErreur = enErreur;
  res.diagnostic = { jeux_du_catalogue: vus, non_scdl: candidats };
  return res;
}

async function lignesHub(id, lire) {
  const lignes = await lire(`https://${HUB}/api/explore/v2.1/catalog/datasets/${encodeURIComponent(id).replace(/%40/g, "@")}/exports/json`);
  /* La licence vit dans la fiche du jeu, pas dans l'export : sans la lire, Moissy-Cramayel (ODbL) et Grigny (domaine public) passaient pour muettes. */
  const fiche = await lire(`https://${HUB}/api/explore/v2.1/catalog/datasets/${encodeURIComponent(id).replace(/%40/g, "@")}`);
  return [{ lignes: Array.isArray(lignes) ? lignes : [], page: `https://${HUB}/explore/dataset/${id}/`, licence: fiche?.metas?.default?.license || null }];
}

const LICENCES_REFUSEES = new Set(["notspecified", "other-closed", ""]);
/* La licence que le producteur a déclarée, en clair ; null si la source n'en dit rien (invariant 4 : on ne la devine pas). Codes de data.gouv.fr. */
const LICENCES = { "fr-lo": "Licence Ouverte", lov1: "Licence Ouverte", lov2: "Licence Ouverte 2.0", "odc-by": "Open Data Commons Attribution", "odc-odbl": "ODbL", "cc-by": "Creative Commons Attribution", "cc-by-sa": "Creative Commons Attribution, partage à l'identique" };
const licenceDe = d => LICENCES[d.license] || (LICENCES_REFUSEES.has(String(d.license || "")) ? null : String(d.license));

async function lignesDatagouv(jeu, lire, s = {}) {
  const d = await lire(`https://www.data.gouv.fr/api/1/datasets/${jeu}/`);
  const res = [];
  /* 26/12/2026 : un classeur Excel n'est lu que si le registre dit ses colonnes, une à une (Les Lilas, Rambouillet). */
  if (s.colonnes) {
    for (const r of (d.resources || []).filter(r => /^xlsx$/i.test(r.format || ""))) {
      const lignes = lignesDuClasseur(await lire(r.url, { octets: true }), s.colonnes, { coll_nom: s.nom, coll_siret: s.siren });
      /* Une annexe sans ces colonnes est passée ; aucune ressource lisible est une erreur, jamais un vide silencieux. */
      if (lignes.length) res.push({ lignes, page: d.page || `https://www.data.gouv.fr/datasets/${jeu}/`, licence: licenceDe(d) });
    }
    if (!res.length) throw new Error("aucun classeur avec les colonnes attendues");
    return res;
  }
  for (const r of (d.resources || []).filter(r => /csv/i.test(r.format || "") && (!r.schema?.name || r.schema.name === "scdl/deliberations"))) {
    const lignes = lireCsv(await lire(r.url));
    if (lignes.length && colonnesScdl(Object.keys(lignes[0]))) res.push({ lignes, page: d.page || `https://www.data.gouv.fr/datasets/${jeu}/`, licence: licenceDe(d) });
  }
  return res;
}

/* La découverte sur data.gouv.fr : jeux au schéma SCDL dont une zone est une commune ou un département d'Île-de-France. */
/* 15/12/2026 (V8 1.5) : aussi les jeux SANS zone (beaucoup n'en déclarent pas), au plus `maxSansZone`, rattachés par
   SIREN seul. Un jeu dont la zone est hors d'Île-de-France n'est jamais lu. */
async function decouvrir(lire, epcisIdf, max = 20, maxSansZone = 200) {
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

/* 15/12/2026 (porteur : « chercher d'autres sources ») : recherche PLEIN TEXTE sur data.gouv.fr, sans filtre de schéma
   (des communes publient sans l'étiquette SCDL, ex. Les Lilas). Jamais un jeu sans licence déclarée (règle du porteur :
   aucune source sans licence vérifiée) ni un jeu dont la zone est hors d'Île-de-France ; les autres sont rattachés par
   SIREN seul ; au plus `max` jeux. Seules les ressources aux colonnes SCDL sont lues (lignesDatagouv). */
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
  const erreurs = [], licencesEpci = new Map(), licencesCommune = new Map(), sansLicence = new Set();
  if (decouvrirDatagouv) {
    try {
      for (const t of await decouvrir(lire, communes.epciDep, 20, maxDecouvertes)) if (!sources.some(s => s.jeu === t.jeu))
        sources.push({ type: "datagouv", jeu: t.jeu, insee: t.insee, epci: t.epci, decouvert: t.sansZone ? "sans-zone" : true });
    } catch (e) { erreurs.push({ source: "data.gouv.fr (découverte)", erreur: String(e.message || e) }); }
  }
  if (texte) {
    try { for (const t of await decouvrirTexte(lire, maxDecouvertes)) if (!sources.some(s => s.jeu === t.jeu)) sources.push({ type: "datagouv", jeu: t.jeu, decouvert: "texte", licence: t.licence }); }
    catch (e) { erreurs.push({ source: "data.gouv.fr (recherche plein texte)", erreur: String(e.message || e) }); }
  }
  if (hub) {
    try { for (const id of await decouvrirHub(lire, maxDecouvertes)) if (!sources.some(s => s.type === "hub" && s.id === id)) sources.push({ type: "hub", id, decouvert: "hub" }); }
    catch (e) { erreurs.push({ source: `${HUB} (découverte)`, erreur: String(e.message || e) }); }
  }
  const parDep = new Map(DEPS_IDF.map(d => [d, new Map()]));
  const parSource = [];
  for (const s of sources) {
    const nom = s.type === "opendatasoft" ? s.domaine : s.type === "hub" ? `${HUB}/${s.id}` : s.jeu;
    /* Découverte hors registre et hors zone francilienne : le nom ne rattache jamais, le SIREN seul. */
    const sirenSeul = s.siren_seul || s.decouvert === "sans-zone" || s.decouvert === "hub" || s.decouvert === "texte";
    try {
      const paquets = s.type === "opendatasoft" ? await lignesOpendatasoft(s.domaine, lire)
        : s.type === "hub" ? await lignesHub(s.id, lire)
        : await lignesDatagouv(s.jeu, lire, s);
      /* Chaque rejet est compté avec sa raison et un exemple : on corrige le rattachement sur pièce, sans deviner. */
      let gardees = 0; const communesSource = new Set(); const attente = new Map();
      const rejets = { non_rattachee: 0, incomplete: 0, doublon: 0 }, exemples = { non_rattachee: [], colonnes: null };
      const jeuxEpci = registre.jeux_epci || {};
      const ranger = ({ dep, deps, insee, epci }, d, licence) => { if (epci && s.licence) licencesEpci.set(epci, s.licence); for (const x of deps || [dep]) parDep.get(x).set(d.id, d); gardees++; if (insee) { communesSource.add(insee); if (licence) licencesCommune.set(insee, (licencesCommune.get(insee) || new Set()).add(licence)); } };
      for (const { lignes, page, jeu, licence: declaree } of paquets) for (const brute of lignes) {
        const licence = declaree || s.licence || null;
        const l = normaliserLigne(brute);
        if (!exemples.colonnes) exemples.colonnes = Object.keys(l).sort();
        const lieu = rattacher(l, communes, s.insee || null, { sirenSeul, epciDuJeu: (jeu && jeuxEpci[jeu]) || s.epci || null });
        if (!lieu) { rejets.non_rattachee++; const n = String(l.coll_nom ?? "(vide)"); if (exemples.non_rattachee.length < 3 && !exemples.non_rattachee.includes(n)) exemples.non_rattachee.push(n); continue; }
        /* SANS LICENCE DÉCLARÉE, RIEN N'EST PUBLIÉ (porteur, 26/12/2026), jeu par jeu et sans exception. La commune est notée : l'écran dit pourquoi. Le
           jour où elle déclare une licence, ses délibérations reviennent à la collecte suivante, sans rien changer ici. */
        if (!licence) { rejets.sans_licence = (rejets.sans_licence || 0) + 1; if (lieu.insee && !sirenSeul) sansLicence.add(lieu.insee); continue; }
        const d = versDecision(l, { insee: lieu.insee, epci: lieu.epci, source: page });
        if (!d) { rejets.incomplete++; if (!exemples.incomplete) exemples.incomplete = { delib_id: l.delib_id ?? null, delib_date: l.delib_date ?? null, objet: l.delib_objet ? "présent" : "absent" }; continue; }
        if (parDep.get(lieu.dep).has(d.id)) { rejets.doublon++; continue; }
        /* Source découverte : mise en attente par commune, retenue seulement au-dessus du seuil (voir plus bas). */
        if (sirenSeul) { const k = lieu.insee || "epci:" + lieu.epci; (attente.get(k) || attente.set(k, []).get(k)).push([lieu, d, licence]); continue; }
        ranger(lieu, d, licence);
      }
      /* 15/12/2026 : une source découverte (hors registre vérifié à la main) ne fait entrer une commune qu'avec au moins
         MIN_DECOUVERTE décisions. Mesuré dans la source : le jeu du GIP RECIA porte 7 lignes « VILLE DE PARIS » au SIRET de
         Paris, lignes de test et décisions d'autres communes ; nom et SIREN concordent, seul le volume les distingue. */
      for (const [, liste] of attente) {
        if (liste.length < MIN_DECOUVERTE) { rejets.trop_peu = (rejets.trop_peu || 0) + liste.length; continue; }
        for (const [lieu, d, licence] of liste) {
          if (parDep.get(lieu.dep).has(d.id)) { rejets.doublon++; continue; }
          ranger(lieu, d, licence);
        }
      }
      parSource.push({ source: nom, type: s.type, jeux: paquets.length, decisions: gardees, communes: [...communesSource].sort(), rejets, exemples, ...(paquets.diagnostic ? { catalogue: paquets.diagnostic } : {}), ...(paquets.enErreur?.length ? { jeux_en_erreur: paquets.enErreur } : {}), ...(s.decouvert ? { decouvert: s.decouvert } : {}), ...(s.licence ? { licence: s.licence } : {}) });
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
    /* Les intercommunalités de ce paquet : leur nom et leurs communes, pour l'écran d'une commune sans délibérations. */
    const epci = {};
    for (const x of decisions) if (x.epci && !epci[x.epci]) epci[x.epci] = { nom: communes.epciNom?.get(x.epci) || null, communes: communes.epciCommunes?.get(x.epci) || [], licence: licencesEpci.get(x.epci) || null };
    fs.writeFileSync(path.join(sortie, `${dep}.json`), JSON.stringify({ v: 1, maj: jour, source: SOURCE, decisions, epci, licences: Object.fromEntries([...licencesCommune].filter(([i]) => communes.parInsee.get(i)?.dep === dep).map(([i, l]) => [i, [...l].sort()])), sans_licence: [...sansLicence].filter(i => communes.parInsee.get(i)?.dep === dep).sort() }));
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
  const communes = communesIdf(JSON.parse(fs.readFileSync(process.argv[4] || path.join(ici, "decoupage-idf.json"), "utf8")),
    JSON.parse(fs.readFileSync(path.join(ici, "deliberations/siren-idf.json"), "utf8")));
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const b = await collecter({ registre, communes, sortie, jour, decouvrirHub: true, decouvrirTexte: true });
  for (const s of b.parSource) console.log(`${s.erreur ? "ECHEC" : "ok   "} ${s.source} : ${s.jeux} jeu(x), ${s.decisions} décision(s)${s.communes && s.communes.length ? " [" + s.communes.join(" ") + "]" : ""}${s.erreur ? " — " + s.erreur : ""}`
    + (s.rejets && (s.rejets.non_rattachee || s.rejets.incomplete) ? ` | rejets ${JSON.stringify(s.rejets)} exemples ${JSON.stringify(s.exemples)}` : "")
    + (s.catalogue && !s.jeux ? ` | catalogue ${JSON.stringify(s.catalogue)}` : "")
    + (s.jeux_en_erreur ? ` | jeux en erreur ${JSON.stringify(s.jeux_en_erreur)}` : ""));
  console.log(`délibérations : ${b.communes.length} commune(s) d'Île-de-France couverte(s) : ${b.communes.join(", ")}`);
  console.log(`intercommunalités : ${b.epci.length} (${b.epci.join(", ")})`);
  const min = Number(process.env.COMMUNES_MIN || 0);
  /* 15/12/2026 : le nombre est écrit sur la sortie d'erreur AVANT la sortie en échec (la dernière ligne de console.log
     était perdue quand le processus s'arrêtait : l'essai réel n'a pas pu dire combien de communes il couvrait). */
  if (b.communes.length < min) { console.error(`${b.communes.length} communes couvertes (${b.communes.join(", ")}), moins que le minimum de ${min}`); process.exitCode = 1; }
}
