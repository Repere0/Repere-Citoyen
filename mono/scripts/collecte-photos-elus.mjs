#!/usr/bin/env node
/* PHOTOS DES ÉLUS, SOUS LICENCE LIBRE — 30/10/2026 (D27, ADR 0004).
 *
 * Usage : node scripts/collecte-photos-elus.mjs ./data
 *
 * Ecrit data/photos-elus/{departement}.json :
 *   { v, genere_le, source, photos: { "PA722432": { data, auteur, licence, licence_url, page } ,
 *                                     "M77288":   { ... } } }
 * - deputes : cle = identifiant de l'Assemblee (deputes.json) ;
 * - maires d'Ile-de-France : cle = « M » + code INSEE de la commune.
 * `data` est une vignette JPEG de 160 px en data: URI. L'application ne demande JAMAIS
 * une image a Wikimedia : charger la photo d'un depute a l'affichage dirait a un tiers
 * quel elu le lecteur regarde, donc ou il habite (invariant 2). Le fichier est servi par
 * departement, comme les comptes et les votes.
 *
 * RAPPROCHEMENT SUR, OU PAS DE PHOTO. Une photo d'homonyme serait une fausse information.
 * - Depute : item Wikidata portant l'identifiant de l'Assemblee (propriete P4123), ET
 *   dont le libelle contient le nom de famille publie par l'Assemblee.
 * - Maire : chef de l'executif en cours (P6 sans date de fin) de la commune (P374 = code
 *   INSEE), ET dont le libelle contient le nom de famille du Repertoire national des elus.
 * Licence lue dans les metadonnees de Commons (extmetadata) : CC BY, CC BY-SA, CC0 ou
 * domaine public. Toute autre licence, ou une licence absente : pas de photo.
 *
 * CANDIDATS A LA PRESIDENTIELLE (12/11/2026, ADR 0008) : lus dans data/presidentielle-2027/candidats.json,
 * ecrits dans data/presidentielle-2027/photos.json ({ photos: { "<id>": { ..., wikidata } } }), un fichier
 * national comme candidats.json. Rapprochement : libelle francais EXACTEMENT « Prenom Nom », humain de
 * nationalite francaise, personnalite politique, et SEUL item a remplir ces conditions (voir
 * rapprocherCandidats). Retrait : cle « C:<id> » dans photos-retirees.json. Jamais de couleur de parti.
 *
 * NON VERIFIE DANS LA SESSION QUI L'A ECRIT : Wikidata et Commons etaient injoignables
 * (proxy). En particulier, la propriete P4123 n'a pas ete confirmee comme identifiant
 * de l'Assemblee : si elle ne l'est pas, aucun depute ne sera rapproche (la double
 * condition l'empeche de rapprocher n'importe qui), et le compte final le dira. */
import fs from "node:fs";
import path from "node:path";

const SORTIE = process.argv[2] || "./data";
const UA = "Repere/1.0 (application civique ; donnees publiques ; https://repereapp.netlify.app)";
const SPARQL = "https://query.wikidata.org/sparql";
const COMMONS = "https://commons.wikimedia.org/w/api.php";
const DEPS_IDF = ["75", "77", "78", "91", "92", "93", "94", "95"];
/* FAL (Licence Art Libre), proposee le 17/11/2026 (PR feat/licence-fal, decision du porteur) : copyleft comme
   CC BY-SA, reutilisation commerciale et modification permises si l'auteur est cite et la licence conservee.
   Seule la forme courte « FAL » est lue (c'est celle de Commons) ; aucune autre licence n'est ajoutee. */
export const LICENCE_OK = /^(cc[ -]by(-sa)?[ -]\d(\.\d)?( [a-z]{2,})?|cc0( 1\.0)?|public domain|domaine public|pd[ -].*|fal( 1\.[0-3])?)$/i;
const SITE = (process.env.REPERE_SITE || "https://repere-enq.pages.dev/data").replace(/\/$/, "");
const pause = ms => new Promise(r => setTimeout(r, ms));
export const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]+/g, " ").trim();
/* Le libelle contient-il le nom de famille, mot pour mot (« Breton » dans « Xavier Breton ») ? */
export const concorde = (libelle, famille) => { const f = norm(famille); return !!f && (" " + norm(libelle) + " ").includes(" " + f + " "); };
/* Nom de famille d'un maire du RNE : les mots en capitales (« Kadir MEBAREK » -> « MEBAREK »). */
export const familleRNE = nom => String(nom || "").split(/\s+/).filter(m => m.length > 1 && m === m.toUpperCase() && /[A-Z]/.test(m)).join(" ");
const sansHtml = s => String(s || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

/* ROBUSTESSE (12/11/2026) : Wikidata et Commons repondent parfois 429 (trop de requetes), 5xx, ou pas du tout.
   Chaque appel a un delai maximal et jusqu'a trois reprises espacees (2 s, 8 s, ou l'en-tete Retry-After).
   Une erreur 4xx autre que 408 et 429 n'est pas rejouee : la requete est fausse, la rejouer ne change rien. */
export async function appeler(url, options = {}, { essais = 3, attente = n => 2000 * 4 ** n, delaiMs = 45000, fetchFn = fetch, dormir = pause, lire = r => r } = {}) {
  let derniere = null;
  for (let n = 0; n < essais; n++) {
    try {
      const r = await fetchFn(url, { ...options, signal: AbortSignal.timeout(delaiMs) });
      if (r.ok) return await lire(r);   /* `lire` : le corps aussi peut etre coupe (« terminated », 29/12/2026) ; sa lecture se retente avec l'appel */
      derniere = new Error("HTTP " + r.status);
      if (r.status < 500 && r.status !== 429 && r.status !== 408) throw Object.assign(derniere, { definitive: true });
      const apres = Number(r.headers && r.headers.get && r.headers.get("retry-after"));
      if (n < essais - 1) await dormir(apres > 0 && apres <= 60 ? apres * 1000 : attente(n));
    } catch (e) {
      if (e.definitive) throw e;
      derniere = e;
      if (n < essais - 1) await dormir(attente(n));
    }
  }
  throw derniere;
}
async function sparql(q) {
  const j = await appeler(SPARQL + "?format=json&query=" + encodeURIComponent(q), { headers: { "user-agent": UA, accept: "application/sparql-results+json" } }, { lire: x => x.json() });
  if (!j || !j.results || !Array.isArray(j.results.bindings)) throw new Error("SPARQL : reponse sans resultats");
  return j.results.bindings;
}
/* REPRISE DE LA PUBLICATION PRECEDENTE (candidats) : si Wikidata ne repond pas, on garde les photos deja publiees
   plutot que de faire disparaitre tous les visages un matin. Seulement pour des candidats toujours dans la liste,
   jamais une photo retiree, et chaque entree repasse le controle (vignette, auteur, licence libre). */
export function photosReprises(precedent, liste, retirees) {
  const ids = new Set(liste.map(c => c.id));
  const out = {};
  for (const [id, x] of Object.entries((precedent && precedent.photos) || {})) {
    if (!ids.has(id) || retirees.has("C:" + id)) continue;
    if (!x || !/^data:image\//.test(x.data || "") || !x.auteur || !LICENCE_OK.test(x.licence || "")) continue;
    out[id] = x;
  }
  return out;
}
/* RAPPROCHEMENT D'UN CANDIDAT (ADR 0008) : une candidature declaree n'a aucun identifiant officiel.
   `lignes` = reponses SPARQL { p, label, img? } deja filtrees (humain, francais, personnalite politique).
   Un candidat n'est retenu que si UN SEUL item porte exactement son nom ; deux homonymes = aucune photo.
   17/11/2026 (12 photos sur 25) : trois leviers, sans rien deviner.
   - `c.wikidata` (Q…), s'il est ecrit dans candidats.json par le porteur : l'item est celui-la, sans
     rapprochement par le nom. C'est le seul moyen sur pour un nom porte par plusieurs personnes.
   - `larges` : memes regles (humain, nationalite francaise, nom exact, un seul item), SANS exiger
     l'occupation « personnalite politique ». Plusieurs candidats sont d'abord sportive, journaliste,
     avocat ou syndicaliste sur Wikidata. N'est consulte que si la requete stricte ne trouve AUCUN item :
     des homonymes dans la stricte restent des homonymes.
   - `raisons` : pour chaque candidat sans photo, pourquoi (affiche dans le journal de la collecte). */
export function rapprocherCandidats(candidats, lignes, larges = [], parId = []) {
  const indexer = ls => {
    const items = new Map();   /* libelle normalise -> Map(item -> premiere image) */
    for (const l of ls) {
      const k = norm(l.label);
      if (!items.has(k)) items.set(k, new Map());
      const m = items.get(k);
      const q = String(l.p).split("/").pop();   /* l'URI complete ou le seul Q… : le meme item */
      if (!m.get(q)) m.set(q, l.img || null);
    }
    return items;
  };
  const strict = indexer(lignes), large = indexer(larges);
  const images = new Map(parId.map(l => [String(l.p).split("/").pop(), l.img || null]));
  const retenus = [], raisons = {};
  for (const c of candidats) {
    let p, img;
    if (c.wikidata && /^Q\d+$/.test(c.wikidata)) {
      p = c.wikidata; img = images.get(p) || null;
      if (!img) { raisons[c.id] = `${p} : aucune image (P18) sur Wikidata`; continue; }
    } else {
      const cle = norm(`${c.prenom} ${c.nom}`);
      const m = strict.get(cle) || large.get(cle);
      if (!m) { raisons[c.id] = "aucun item Wikidata a ce nom exact (humain, nationalite francaise)"; continue; }
      if (m.size !== 1) { raisons[c.id] = `${m.size} items au meme nom : homonymes, aucune photo (ajouter « wikidata » dans candidats.json)`; continue; }
      [[p, img]] = [...m];
      if (!img) { raisons[c.id] = `${p} : aucune image (P18) sur Wikidata`; continue; }
    }
    retenus.push({ cle: "C:" + c.id, id: c.id, dep: "presidentielle", famille: c.nom, image: img, wikidata: p });
  }
  Object.defineProperty(retenus, "raisons", { value: raisons, enumerable: false });
  return retenus;
}
/* SÉNATEURS (16/12/2026, chantier Sénat, D27) : propriété Wikidata P1808 « identifiant Sénat (France) », vérifiée
   sur le runner (essai-senat.yml) : ses valeurs ont la forme « senateur/iacovelli_xavier19591f », le matricule du
   Sénat en minuscules à la fin. Double condition, comme pour les députés : le matricule ET le nom de famille publié
   par le Sénat dans le libellé français de l'item. Deux items pour un même matricule : aucune photo. Jamais le
   portrait de senat.fr (droit d'auteur, mentions légales du Sénat). */
/* Les fichiers des photos des sénateurs : un par matricule, et l'index qui les déclare. Une clé qui n'est pas un
   matricule du Sénat n'est pas écrite. */
export function fichiersPhotosSenat(photos, jour, source) {
  const out = {}, mats = [];
  for (const [cle, photo] of Object.entries(photos || {})) {
    const m = /^S:(\d{5}[A-Z])$/.exec(cle);
    if (!m) continue;
    mats.push(m[1]);
    out[m[1] + ".json"] = { v: 1, genere_le: jour, source, photo };
  }
  out["index.json"] = { v: 1, genere_le: jour, source, matricules: mats.sort() };
  return out;
}

export function rapprocherSenateurs(senateurs, lignes) {
  const parMat = new Map();
  for (const l of lignes) {
    const m = /^senateur\/[a-z0-9_-]*?(\d{5}[a-z])$/i.exec(String(l.v || ""));
    if (!m) continue;
    const mat = m[1].toUpperCase();
    if (!parMat.has(mat)) parMat.set(mat, new Map());
    const items = parMat.get(mat), q = String(l.p).split("/").pop();
    if (!items.has(q)) items.set(q, { img: l.img || null, label: l.label || "" });
  }
  const retenus = [];
  for (const s of senateurs) {
    const items = parMat.get(String(s.id || "").toUpperCase());
    if (!items || items.size !== 1) continue;
    const [[, it]] = [...items];
    if (!it.img || !concorde(it.label, s.nom)) continue;
    retenus.push({ cle: "S:" + s.id, dep: "senat", famille: s.nom, image: it.img, libelle: it.label });
  }
  return retenus;
}

/* VIGNETTE TROP LOURDE (17/11/2026) : au-dessus de 25 Ko, on redemande une vignette plus etroite au lieu
   de refuser la photo. Commons sert « …/NNNpx-Nom.jpg » ; la meme image existe en « …/120px-… ».
   Lu sur le runner le 17/11/2026 (collecte d'essai 152) : a une demande de 160 px, Commons repond desormais
   par une vignette de 250 px (tailles normalisees). La largeur est donc lue dans l'adresse, quelle qu'elle soit. */
export const vignettePlusPetite = url => {
  const u = String(url), m = /\/(\d+)px-/.exec(u);
  return m && Number(m[1]) > 120 ? u.replace(m[0], "/120px-") : null;
};
const echapper = s => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const fichier = url => decodeURIComponent(String(url).split("/").pop()).replace(/_/g, " ");

/* Le tri D27 v2. Un nom de fichier Commons se compare sans ses « _ » et sans la casse de sa première lettre. */
export function photosRelues(candidats, { retenues = [], remplacees = {}, ecartees = {} }) {
  const cle = t => { const x = String(t).normalize("NFC").replace(/_/g, " ").trim(); return x.charAt(0).toUpperCase() + x.slice(1); };
  const oui = new Set([...retenues, ...Object.values(remplacees)].map(cle)), non = new Set(Object.keys(ecartees).map(cle)), r = { gardes: [], aRelire: [], remplacees: 0, ecartees: 0 };
  for (const c of candidats) {
    /* Le remplacement ne vaut que si l'image proposée est encore l'écartée : une photo nouvelle et relue passe devant. */
    const f = cle(fichier(c.image));
    if (oui.has(f)) r.gardes.push(c);
    else if (remplacees[c.cle]) { r.gardes.push({ ...c, image: "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(remplacees[c.cle]) }); r.remplacees++; }
    else if (non.has(f)) r.ecartees++;
    else r.aRelire.push(c);
  }
  return r;
}

async function main() {
  const deputes = JSON.parse(fs.readFileSync(path.join(SORTIE, "deputes.json"), "utf8")).deputes || {};
  const candidats = [];   /* { cle, dep, famille, image, libelle } */
  /* RETRAIT SUR DEMANDE (V18) : une cle listee ici n'est jamais reprise, collecte apres
     collecte. Supprimer l'entree des donnees ne suffirait pas : la chaine la recreerait. */
  const retirees = new Set(JSON.parse(fs.readFileSync(new URL("./photos-retirees.json", import.meta.url), "utf8")).retirees || []);

  /* 1. Deputes : identifiant de l'Assemblee -> image. */
  const parRef = new Map(Object.entries(deputes).map(([k, d]) => [String(d.acteurRef || "").replace(/^PA/, ""), { k, d }]));
  const rd = await sparql(`SELECT ?id ?img ?label WHERE { ?p wdt:P4123 ?id ; wdt:P18 ?img . OPTIONAL { ?p rdfs:label ?label FILTER(LANG(?label) = "fr") } }`);
  for (const b of rd) {
    const id = String(b.id.value).replace(/^PA/, "");
    const m = parRef.get(id);
    if (!m || !b.label || !concorde(b.label.value, m.d.nom)) continue;
    candidats.push({ cle: m.d.acteurRef, dep: m.k.split("-")[0], famille: m.d.nom, image: b.img.value, libelle: b.label.value });
  }
  await pause(1000);

  /* 2. Maires d'Ile-de-France : commune (INSEE) -> chef de l'executif en cours -> image. */
  const filtre = DEPS_IDF.map(d => `STRSTARTS(?insee, "${d}")`).join(" || ");
  const rm = await sparql(`SELECT ?insee ?img ?label WHERE { ?c wdt:P374 ?insee . FILTER(${filtre}) ?c p:P6 ?st . ?st ps:P6 ?m . FILTER NOT EXISTS { ?st pq:P582 ?fin } ?m wdt:P18 ?img . OPTIONAL { ?m rdfs:label ?label FILTER(LANG(?label) = "fr") } }`);
  for (const dep of DEPS_IDF) {
    const f = path.join(SORTIE, "departments", dep + ".json");
    if (!fs.existsSync(f)) continue;
    const communes = JSON.parse(fs.readFileSync(f, "utf8")).communes || {};
    for (const b of rm) {
      const insee = b.insee.value;
      const c = communes[insee];
      if (!c || !c.maire || !b.label) continue;
      const famille = familleRNE(c.maire.nom);
      if (!concorde(b.label.value, famille)) continue;
      candidats.push({ cle: "M" + insee, dep, famille, image: b.img.value, libelle: b.label.value });
    }
  }

  /* 2 ter. Senateurs (16/12/2026, D27). Une erreur ici ne prive ni les deputes ni les maires de leurs photos. */
  let nbSenateurs = 0, nbSenRapproches = 0;
  try {
    const fs2 = path.join(SORTIE, "senateurs.json");
    const liste = fs.existsSync(fs2) ? (JSON.parse(fs.readFileSync(fs2, "utf8")).senateurs || []) : [];
    nbSenateurs = liste.length;
    if (liste.length) {
      await pause(1000);
      const rs = await sparql(`SELECT ?p ?v ?img ?label WHERE { ?p wdt:P1808 ?v ; wdt:P18 ?img . FILTER(STRSTARTS(STR(?v), "senateur/")) OPTIONAL { ?p rdfs:label ?label FILTER(LANG(?label) = "fr") } }`);
      const retenus = rapprocherSenateurs(liste, rs.map(b => ({ p: b.p.value, v: b.v.value, img: b.img ? b.img.value : null, label: b.label ? b.label.value : "" })));
      nbSenRapproches = retenus.length;
      candidats.push(...retenus);
    }
  } catch (e) { console.log("::warning::photos-senateurs : rapprochement impossible (" + e.message + ")"); }

  /* 2 bis. Candidats a la presidentielle (ADR 0008). Une erreur ici ne prive pas les elus de leurs photos. */
  let nbCandidats = 0, nbCandidatsRapproches = 0, candidatsRepris = 0;
  try {
    const fc = path.join(SORTIE, "presidentielle-2027", "candidats.json");
    const liste = fs.existsSync(fc) ? (JSON.parse(fs.readFileSync(fc, "utf8")).candidats || []) : [];
    nbCandidats = liste.length;
    if (liste.length) {
      await pause(1000);
      const valeurs = liste.map(c => `"${echapper(`${c.prenom} ${c.nom}`)}"@fr`).join(" ");
      const enLignes = r => r.map(b => ({ p: b.p.value, label: b.label ? b.label.value : "", img: b.img ? b.img.value : null }));
      const rc = await sparql(`SELECT ?p ?label ?img WHERE { VALUES ?label { ${valeurs} } ?p rdfs:label ?label ; wdt:P31 wd:Q5 ; wdt:P27 wd:Q142 ; wdt:P106 wd:Q82955 . OPTIONAL { ?p wdt:P18 ?img } }`);
      await pause(1000);
      const rl = await sparql(`SELECT ?p ?label ?img WHERE { VALUES ?label { ${valeurs} } ?p rdfs:label ?label ; wdt:P31 wd:Q5 ; wdt:P27 wd:Q142 . OPTIONAL { ?p wdt:P18 ?img } }`);
      const qids = liste.map(c => c.wikidata).filter(q => /^Q\d+$/.test(q || ""));
      const rq = qids.length ? (await pause(1000), await sparql(`SELECT ?p ?img ?label WHERE { VALUES ?p { ${qids.map(q => "wd:" + q).join(" ")} } OPTIONAL { ?p wdt:P18 ?img } OPTIONAL { ?p rdfs:label ?label FILTER(lang(?label) = "fr") } }`)) : [];
      /* VERIFIER LE QID ECRIT A LA MAIN (17/11/2026) : le journal dit quel item il designe, pour qu'une faute de
         frappe dans candidats.json se voie avant d'afficher la photo d'une autre personne. */
      for (const l of enLignes(rq)) console.log(`::notice title=photos-candidats::${String(l.p).split("/").pop()} = « ${l.label || "(sans libelle francais)"} »`);
      const retenus = rapprocherCandidats(liste, enLignes(rc), enLignes(rl), enLignes(rq));
      for (const [id, r] of Object.entries(retenus.raisons)) console.log(`::notice title=photos-candidats::${id} : pas de photo — ${r}`);
      nbCandidatsRapproches = retenus.length;
      candidats.push(...retenus);
    }
  } catch (e) {
    /* Wikidata injoignable apres reprises : la publication precedente, si elle existe (REPERE_SITE, sinon la production). */
    console.log("::warning::photos-candidats : rapprochement impossible (" + e.message + ")");
    /* Meme canal que « avertir » de outils/pipeline.sh : deux jours de suite, outils/alerte_collecte.mjs ouvre une issue. */
    try { if (process.env.REPERE_AVERTISSEMENTS) fs.appendFileSync(process.env.REPERE_AVERTISSEMENTS, "photos des candidats : Wikidata injoignable, rapprochement impossible\n"); } catch { /* le journal d'alerte ne bloque rien */ }
    try {
      const fc = path.join(SORTIE, "presidentielle-2027", "candidats.json");
      const liste = fs.existsSync(fc) ? (JSON.parse(fs.readFileSync(fc, "utf8")).candidats || []) : [];
      const prec = await (await appeler(SITE + "/presidentielle-2027/photos.json", { headers: { "user-agent": UA } }, { essais: 2 })).json();
      const reprises = photosReprises(prec, liste, retirees);
      if (Object.keys(reprises).length) {
        fs.writeFileSync(path.join(SORTIE, "presidentielle-2027", "photos.json"), JSON.stringify({ ...prec, photos: reprises }));
        candidatsRepris = Object.keys(reprises).length;
      }
      console.log(`photos-candidats : ${candidatsRepris} photo(s) reprise(s) de la publication du ${prec.genere_le || "date inconnue"}`);
    } catch (e2) { console.log("photos-candidats : publication precedente illisible (" + e2.message + ") - initiales affichees"); }
  }

  /* 3. Licence et vignette, par lots de 40 fichiers Commons. */
  const parDep = {};
  let refusees = 0, lotsEchoues = 0;
  /* D27 v2 (ADR 0039, porteur, 25/12/2026) : seule une photo relue est publiée ; une photo écartée cède la place à celle qui la remplace. */
  const relues = JSON.parse(fs.readFileSync(new URL("./photos-relues.json", import.meta.url), "utf8")), tri = photosRelues(candidats, relues);
  candidats.splice(0, candidats.length, ...tri.gardes);
  console.log(`photos-elus : ${tri.remplacees} remplacee(s), ${tri.ecartees} ecartee(s) (D27 v2), ${tri.aRelire.length} a relire`);
  for (const c of tri.aRelire) console.log(`::notice title=photo a relire::${c.cle} ${c.famille} : ${fichier(c.image)}`);
  const avantRetrait = candidats.length;
  for (let i = candidats.length - 1; i >= 0; i--) if (retirees.has(candidats[i].cle)) candidats.splice(i, 1);
  if (avantRetrait !== candidats.length) console.log(`photos-elus : ${avantRetrait - candidats.length} photo(s) retiree(s) sur demande, non reprises`);
  for (let i = 0; i < candidats.length; i += 40) {
    const lot = candidats.slice(i, i + 40);
    const titres = lot.map(c => "File:" + fichier(c.image)).join("|");
    /* Un lot de Commons en echec (apres reprises) ne fait plus tomber toute la collecte : ses photos manquent
       ce jour-la, et le compte final le dit. */
    let pages;
    try {
      const r = await appeler(`${COMMONS}?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=160&titles=${encodeURIComponent(titres)}`, { headers: { "user-agent": UA } }, { lire: x => x.json() });
      pages = Object.values(r.query?.pages || {});
    } catch (e) { lotsEchoues++; refusees += lot.length; console.log(`photos-elus : lot Commons ${i / 40 + 1} en echec (${e.message})`); await pause(1000); continue; }
    for (const c of lot) {
      const pg = pages.find(p => norm(p.title) === norm("File:" + fichier(c.image)));
      const ii = pg && pg.imageinfo && pg.imageinfo[0];
      const md = ii && ii.extmetadata;
      const licence = md && md.LicenseShortName ? sansHtml(md.LicenseShortName.value) : "";
      const auteur = md && md.Artist ? sansHtml(md.Artist.value) : "";
      if (!ii || !ii.thumburl || !LICENCE_OK.test(licence) || !auteur) {
        refusees++;
        if (c.id) console.log(`::notice title=photos-candidats::${c.id} : photo refusee — ${!ii || !ii.thumburl ? "fichier introuvable sur Commons" : !auteur ? "auteur absent" : `licence « ${licence} » non libre`}`);
        continue;
      }
      let img;
      try { img = await appeler(ii.thumburl, { headers: { "user-agent": UA } }, { essais: 2 }); } catch { refusees++; continue; }
      let octets = Buffer.from(await img.arrayBuffer());
      const etroite = octets.length > 25000 ? vignettePlusPetite(ii.thumburl) : null;
      let essai120 = octets.length > 25000 ? (etroite ? "" : `pas d'adresse 120 px tiree de ${ii.thumburl}`) : "";
      if (etroite) {
        try {
          const img2 = await appeler(etroite, { headers: { "user-agent": UA } }, { essais: 2 });
          const o2 = Buffer.from(await img2.arrayBuffer());
          essai120 = `120 px : ${o2.length} octets`;
          if (o2.length < octets.length) { img = img2; octets = o2; }
        } catch (e) { essai120 = `120 px en echec (${e.message})`; }   /* la vignette de 160 reste trop lourde : refusee ci-dessous */
      }
      if (octets.length > 25000) { refusees++; if (c.id) console.log(`::notice title=photos-candidats::${c.id} : vignette trop lourde (${octets.length} octets ; ${essai120})`); continue; }   /* une vignette, pas une photo pleine taille */
      const type = img.headers.get("content-type") || "image/jpeg";
      (parDep[c.dep] ||= {})[c.id || c.cle] = {
        data: `data:${type};base64,${octets.toString("base64")}`,
        auteur: auteur.slice(0, 120), licence, licence_url: md.LicenseUrl ? sansHtml(md.LicenseUrl.value) : null,
        page: ii.descriptionurl || null,
        ...(c.wikidata ? { wikidata: c.wikidata } : {}),
      };
      await pause(200);
    }
    await pause(1000);
  }

  const dir = path.join(SORTIE, "photos-elus");
  fs.mkdirSync(dir, { recursive: true });
  const jour = new Date().toISOString().slice(0, 10);
  let total = 0;
  const SOURCE_PHOTOS = { producteur: "Wikimedia Commons (images) et Wikidata (rapprochement)", licence: "licence propre a chaque image (voir chaque entree)", releve_le: jour, url: "https://commons.wikimedia.org" };
  for (const [dep, photos] of Object.entries(parDep)) {
    total += Object.keys(photos).length;
    /* LES SÉNATEURS : UN FICHIER PAR SÉNATEUR (16/12/2026, condition 5 du porteur). Un fichier national ferait lire
       toutes les vignettes (jusqu'à 25 Ko chacune, environ 200 photos) pour ouvrir une seule fiche. Un index léger dit
       lesquelles existent ; la fiche ne demande que la sienne. */
    if (dep === "senat") {
      const rep = path.join(SORTIE, "senat", "photos");
      fs.mkdirSync(rep, { recursive: true });
      for (const [nom, contenu] of Object.entries(fichiersPhotosSenat(photos, jour, SOURCE_PHOTOS))) fs.writeFileSync(path.join(rep, nom), JSON.stringify(contenu));
      continue;
    }
    const cible = dep === "presidentielle" ? path.join(SORTIE, "presidentielle-2027", "photos.json")
      : path.join(dir, dep + ".json");
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    fs.writeFileSync(cible, JSON.stringify({
      v: 1, genere_le: jour,
      source: SOURCE_PHOTOS,
      photos,
    }));
  }
  const nbDeputes = Object.keys(deputes).length;
  const nbDep = candidats.filter(c => c.cle.startsWith("PA")).length;
  const nbC = candidats.filter(c => c.cle.startsWith("C:")).length;
  const nbS = candidats.filter(c => c.cle.startsWith("S:")).length;
  console.log(`photos-senateurs : rapproches ${nbSenRapproches}/${nbSenateurs} (apres retraits : ${nbS}) ; photos retenues ${Object.keys(parDep.senat || {}).length}`);
  console.log(`photos-elus : ${total} photos retenues (${refusees} refusees : licence, auteur, taille) ; deputes rapproches ${nbDep}/${nbDeputes} ; maires rapproches ${candidats.length - nbDep - nbC - nbS} ; candidats rapproches ${nbCandidatsRapproches}/${nbCandidats}` + (candidatsRepris ? ` (Wikidata en echec : ${candidatsRepris} photos reprises de la veille)` : "") + (lotsEchoues ? ` ; ${lotsEchoues} lot(s) Commons en echec` : ""));
  /* Tout Commons en echec : la collecte n'a rien produit, l'etape doit avertir (et alerter au bout de deux jours). */
  if (candidats.length && total === 0) throw new Error("aucune photo retenue sur " + candidats.length + " rapprochements (Commons injoignable ?)");
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error("photos-elus : " + e.message); process.exit(2); });
