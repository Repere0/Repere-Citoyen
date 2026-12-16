#!/usr/bin/env node
/* LES TRAVAUX DU SÉNAT, PAR CATÉGORIE (porteur, 16/12/2026, 15 h 48 ; décisions de 16 h 10).
 *
 * Usage : node scripts/collecte-senat-travaux.mjs <dossier de sortie>
 * Écrit <sortie>/senat/travaux.json. N'EST PAS ENCORE BRANCHÉ À LA COLLECTE QUOTIDIENNE : la première tranche passe
 * par un essai sur le runner (essai-senat.yml), dont les compteurs sont montrés au porteur avant toute publication.
 *
 * SOURCES (mesurées par la sonde du 16/12/2026, docs/senat/plan-chantier-senat.md) :
 *  - data.senat.fr, Licence Ouverte 2.0 : Dosleg (ppl.csv, rapports.csv), Questions (questions-depuis-un-an.csv),
 *    Sénateurs (ODSEN_GENERAL.csv, ODSEN_ELUSEN.csv, ODSEN_CUR_COMS.csv, ODSEN_CUR_OFFDEL.csv) ;
 *  - senat.fr, agenda iCalendar (séances publiques, commissions, auditions) : licence non précisée pour ce flux, écrite
 *    ainsi (comme calendrier-senat.mjs) ; seuls le titre, la date, la catégorie et le lien sont repris.
 *
 * DÉCISIONS DU PORTEUR (16/12/2026) :
 *  1. Auditions et travaux en commission : titre, date, lien. Aucun résumé, aucune recopie de compte rendu.
 *  2. Textes et rapports : un auteur n'est rattaché à un sénateur que si son nom complet correspond à UN SEUL sénateur
 *     en fonction. Sinon il reste écrit tel que publié, sans lien.
 *  3. Profondeur : le mandat en cours. La fenêtre commence au plus ancien début de mandat EN COURS parmi les sénateurs
 *     en fonction (date lue dans ODSEN_ELUSEN, jamais supposée).
 *
 * CE QUI N'EST JAMAIS REPRIS : adresse électronique, date de naissance, profession (ODSEN_GENERAL les porte), aucun
 * compteur par sénateur, aucune donnée de présence (invariants 3 et 8).
 *
 * REFUSER PLUTÔT QU'ÉCRASER : moins de 300 sénateurs en fonction, ou une catégorie de données ouvertes vide, et rien
 * n'est écrit. */
import fs from "node:fs";
import path from "node:path";

const UA = "Repere/1.0 (application civique ; donnees publiques)";
export const SOURCES = {
  ppl: "https://data.senat.fr/data/dosleg/ppl.csv",
  rapports: "https://data.senat.fr/data/dosleg/rapports.csv",
  questions: "https://data.senat.fr/data/questions/questions-depuis-un-an.csv",
  general: "https://data.senat.fr/data/senateurs/ODSEN_GENERAL.csv",
  elusen: "https://data.senat.fr/data/senateurs/ODSEN_ELUSEN.csv",
  coms: "https://data.senat.fr/data/senateurs/ODSEN_CUR_COMS.csv",
  offdel: "https://data.senat.fr/data/senateurs/ODSEN_CUR_OFFDEL.csv",
  agenda: "https://www.senat.fr/aglae/Global/ical.ics",
};
export const LICENCE_DATA = "Licence Ouverte 2.0";
export const SENATEURS_MIN = 300;

/* ---------------------------------------------------------------- lecture */
/* CSV (RFC 4180) : guillemets doublés, séparateur au choix. Les fichiers Sénateurs commencent par des lignes « % »
   (la requête SQL qui les a produits) : elles sont sautées. */
export function lireCsv(texte, sep) {
  const lignes = texte.replace(/^﻿/, "").split(/\r?\n/);
  const debut = lignes.findIndex(l => l && !l.startsWith("%"));
  const corps = lignes.slice(debut < 0 ? 0 : debut).join("\n");
  const s = sep || (corps.split("\n")[0].split(";").length > corps.split("\n")[0].split(",").length ? ";" : ",");
  const lignesCsv = []; let champ = "", ligne = [], dedans = false;
  for (let i = 0; i < corps.length; i++) {
    const c = corps[i];
    if (dedans) {
      if (c === '"') { if (corps[i + 1] === '"') { champ += '"'; i++; } else dedans = false; }
      else champ += c;
    } else if (c === '"') dedans = true;
    else if (c === s) { ligne.push(champ); champ = ""; }
    else if (c === "\n") { ligne.push(champ); lignesCsv.push(ligne); ligne = []; champ = ""; }
    else champ += c;
  }
  if (champ || ligne.length) { ligne.push(champ); lignesCsv.push(ligne); }
  const [tete, ...reste] = lignesCsv.filter(l => l.some(x => x.trim()));
  return reste.map(l => Object.fromEntries(tete.map((t, k) => [t.trim(), (l[k] ?? "").trim()])));
}
/* « 16/12/2026 », « 2026-12-16 00:00:00.0 », « 2026-12-16 » -> « 2026-12-16 », ou null. */
export function dateIso(v) {
  const t = String(v || "").trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{2})\/(\d{2})\/(\d{4})/); if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return null;
}
const sansAccent = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]+/g, " ").trim();
export const cleNom = (prenom, nom) => sansAccent(`${prenom} ${nom}`);

/* ---------------------------------------------------------------- les sénateurs en fonction */
export function senateursEnFonction(general, elusen) {
  const mandats = new Map();
  for (const m of elusen) {
    if (m["Date de fin de mandat"]) continue;              /* mandat terminé */
    const d = dateIso(m["Date de début de mandat"]);
    if (d) mandats.set(m.Matricule, d);
  }
  const sen = {};
  for (const g of general) {
    if (!/^ACTIF$/i.test(g["État"] || g["Etat"] || "")) continue;
    if (!mandats.has(g.Matricule)) continue;
    sen[g.Matricule] = { nom: g["Nom usuel"], prenom: g["Prénom usuel"], circonscription: g.Circonscription || null,
      groupe: g["Groupe politique"] || null, debut_mandat: mandats.get(g.Matricule) };
  }
  return sen;
}
/* Rattachement par nom (décision 2) : un nom complet -> le matricule d'UN SEUL sénateur en fonction, ou null. */
export function indexNoms(sen) {
  const par = new Map();
  for (const [mat, s] of Object.entries(sen)) {
    const k = cleNom(s.prenom, s.nom);
    par.set(k, par.has(k) ? null : mat);                    /* deux sénateurs du même nom : aucun rattachement */
  }
  return par;
}
/* « Olivier HENNO, Corinne IMBERT » -> [{ nom: "Olivier HENNO", matricule? }]. Une particule (« Charles de CUTTOLI »)
   reste dans le nom ; la clé ignore la casse et les accents. */
export function auteurs(texte, index) {
  return String(texte || "").split(/\s*,\s*/).map(x => x.trim()).filter(Boolean).map(nom => {
    const mat = index.get(sansAccent(nom));
    return mat ? { nom, matricule: mat } : { nom };
  });
}

/* ---------------------------------------------------------------- les entrées, par catégorie */
const themes = t => String(t || "").split(/\s*,\s*/).map(x => x.trim()).filter(Boolean);
const url = u => String(u || "").trim().replace(/^http:\/\//, "https://") || null;

export function textes(ppl, index, depuis) {
  return ppl.map(p => ({ cat: "textes", date: dateIso(p["Date de dépôt"]), titre: p.Titre, type: p["Type de dossier"],
    etat: p["État du dossier"] || null, numero: p["Numéro de texte"] || null, themes: themes(p["Thèmes"]), url: url(p["URL du dossier"]),
    auteurs: auteurs(p.Auteurs, index) }))
    .filter(e => e.date && e.date >= depuis && e.titre && e.url);
}
export function rapports(rap, index, depuis) {
  return rap.map(r => {
    const type = r["Type de rapport"] || "";
    return { cat: /enqu[êe]te/i.test(type) ? "enquetes" : "rapports", date: dateIso(r["Date de dépôt"]),
      titre: r["Titre court"] || r["Titre long"], titre_long: r["Titre long"] || null, type, numero: r["Numéro"] || null,
      organisme: r.Organismes || null, resume: r["Résumé"] || null, themes: themes(r["Thèmes"]), url: url(r.URL),
      auteurs: auteurs(r.Auteurs, index) };
  }).filter(e => e.date && e.date >= depuis && e.titre && e.url);
}
/* Questions : rattachées seulement si nom, prénom ET circonscription sont ceux d'un sénateur en fonction. */
export function questions(qs, sen, depuis) {
  const par = new Map(Object.entries(sen).map(([m, s]) => [`${cleNom(s.prenom, s.nom)}|${sansAccent(s.circonscription)}`, m]));
  return qs.map(q => {
    const mat = par.get(`${cleNom(q["Prénom"], q.Nom)}|${sansAccent(q.Circonscription)}`);
    return { cat: "questions", date: dateIso(q["Date de publication JO"]), titre: q.Titre, nature: q.Nature || null,
      sort: q.Sort || null, ministere: q["Ministère de dépôt"] || null, reponse_le: dateIso(q["Date de réponse JO"]),
      themes: themes(q["Thème(s)"]), url: url(q["URL Question"]),
      auteurs: [{ nom: `${q["Prénom"]} ${q.Nom}`.trim(), ...(mat ? { matricule: mat } : {}) }] };
  }).filter(e => e.date && e.date >= depuis && e.titre && e.url);
}
/* Agenda iCalendar -> séances publiques, auditions, travaux en commission (titre, date, lien ; décision 1). */
export function agenda(ics) {
  const ev = String(ics || "").replace(/\r\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1);
  const champ = (e, k) => { const m = e.match(new RegExp(`\\n${k}(?:;[^:\\n]*)?:([^\\r\\n]*)`)); return m ? m[1].replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\n/g, " ").trim() : ""; };
  return ev.map(e => {
    const cat = champ("\n" + e, "CATEGORIES"), titre = champ("\n" + e, "SUMMARY"), debut = champ("\n" + e, "DTSTART");
    const m = debut.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
    if (!m || !titre) return null;
    const categorie = /s[ée]ance publique/i.test(cat) ? "seances" : /commission/i.test(cat) ? (/^audition/i.test(titre) ? "auditions" : "commissions") : "ordre";
    return { cat: categorie, date: `${m[1]}-${m[2]}-${m[3]}`, heure: m[4] ? `${m[4]}:${m[5]}` : null, titre, categorie_agenda: cat || null,
      lieu: champ("\n" + e, "LOCATION") || null, url: "https://www.senat.fr/agenda.html" };
  }).filter(Boolean);
}
/* Appartenances en cours (commissions, délégations, commissions d'enquête), par matricule. */
export function appartenances(coms, offdel, sen) {
  const par = {};
  for (const a of [...coms, ...offdel]) {
    if (!sen[a.Matricule] || a["Fin d'appartenance"]) continue;
    (par[a.Matricule] ||= []).push({ organisme: a["Nom commission"] || a["Nom organisme"], type: a["Type commission"] || null,
      depuis: dateIso(a["Début d'appartenance"]), fonction: a.Fonction || null });
  }
  return par;
}

/* ---------------------------------------------------------------- découpage (porteur, 16/12/2026, 16 h 34, condition 5) */
/* Rien n'est publié d'un seul tenant (4,3 Mo mesurés) : un fichier par catégorie, chargé à l'ouverture de la
   catégorie ; les questions aussi par année ; un fichier par sénateur, chargé à l'ouverture de sa fiche. L'index est
   léger : catégories, fichiers, sources (producteur, licence, date de mise à jour, adresse) ; aucun compteur par
   sénateur. */
export const CATEGORIES = [
  ["seances", "Séances publiques", "agenda"], ["textes", "Textes et propositions de loi", "ppl"],
  ["rapports", "Rapports", "rapports"], ["auditions", "Auditions", "agenda"],
  ["enquetes", "Commissions d'enquête", "rapports"], ["questions", "Questions", "questions"],
  ["ordre", "Ordre du jour", "agenda"], ["commissions", "Travaux en commission", "agenda"],
];
/* FORME PUBLIÉE D'UN AUTEUR (mesure du 16/12/2026 : 1,2 Mo pour les seuls textes, à cause des cosignataires). Un
   auteur rattaché s'écrit par son matricule (le nom est dans `noms` de l'index) ; un auteur non rattaché garde son nom
   tel que publié, dans un objet. Aucune information n'est perdue, rien n'est deviné. */
const compacter = e => {
  const c = { ...e };
  if (c.titre_long && c.titre_long === c.titre) delete c.titre_long;
  for (const k of Object.keys(c)) if (c[k] === null || (Array.isArray(c[k]) && !c[k].length)) delete c[k];
  if (e.auteurs) c.auteurs = e.auteurs.map(a => (a.matricule ? a.matricule : { nom: a.nom }));
  return c;
};
/* Dans la fiche d'un sénateur, la liste des cosignataires n'est pas répétée : on dit seulement s'il est premier
   signataire (le premier nom publié) ou cosignataire. C'est un fait sur le texte, pas un compteur. */
const pourFiche = (e, mat) => {
  const c = compacter(e);
  if (e.cat === "textes") { c.role = e.auteurs[0] && e.auteurs[0].matricule === mat ? "premier signataire" : "cosignataire"; delete c.auteurs; }
  return c;
};
export function decouper(f) {
  const fichiers = {};
  const categories = CATEGORIES.map(([cat, libelle, src]) => {
    const es = f.entrees.filter(e => e.cat === cat);
    const noms = [];
    if (cat === "questions") {
      /* Par MOIS (mesure du 16/12/2026 : 2,1 Mo pour la seule année 2026 ; « par année » ne suffisait pas). */
      for (const mois of [...new Set(es.map(e => e.date.slice(0, 7)))].sort().reverse()) {
        const nom = `senat/travaux/questions-${mois}.json`; noms.push(nom);
        fichiers[nom] = { v: 1, cat, mois, entrees: es.filter(e => e.date.startsWith(mois)).map(compacter) };
      }
    } else if (cat === "textes" || cat === "rapports") {
      /* Par ANNÉE (mesure du 16/12/2026 : 542 et 641 Ko d'un seul tenant, résumés publiés compris). */
      for (const an of [...new Set(es.map(e => e.date.slice(0, 4)))].sort().reverse()) {
        const nom = `senat/travaux/${cat}-${an}.json`; noms.push(nom);
        fichiers[nom] = { v: 1, cat, annee: an, entrees: es.filter(e => e.date.startsWith(an)).map(compacter) };
      }
    } else {
      const nom = `senat/travaux/${cat}.json`; noms.push(nom);
      fichiers[nom] = { v: 1, cat, entrees: es.map(compacter) };
    }
    const dates = es.map(e => e.date).sort();
    /* Condition 7 : les catégories de l'agenda disent leur fenêtre (« agenda des prochaines semaines »), jamais un
       historique complet. */
    return { cat, libelle, fichiers: noms, entrees: es.length, source: src,
      ...(src === "agenda" ? { fenetre: "agenda", du: dates[0] || null, au: dates[dates.length - 1] || null } : {}) };
  });
  const parSen = {};
  for (const e of f.entrees) for (const a of e.auteurs || []) if (a.matricule) (parSen[a.matricule] ||= []).push(e);
  for (const [mat, s] of Object.entries(f.senateurs)) {
    fichiers[`senat/senateurs/${mat}.json`] = { v: 1, matricule: mat, senateur: s, entrees: (parSen[mat] || []).map(e => pourFiche(e, mat)) };
  }
  fichiers["senat/travaux/index.json"] = { v: 1, genere_le: f.genere_le, depuis: f.depuis, sources: f.sources, categories,
    senateurs: Object.keys(f.senateurs).sort(),
    noms: Object.fromEntries(Object.entries(f.senateurs).map(([m, s]) => [m, `${s.prenom} ${s.nom}`])) };
  return fichiers;
}

/* ---------------------------------------------------------------- collecte */
/* Trois essais espacés : senat.fr n'a pas répondu dans le délai sur le runner le 16/12/2026 (ETIMEDOUT sur l'agenda). */
async function lire(u, encodage) {
  let derniere;
  for (let essai = 1; essai <= 3; essai++) {
    try {
      const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(180000) });
      if (!r.ok) throw new Error(`${u} : HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      return { texte: new TextDecoder(encodage).decode(buf), modifie: r.headers.get("last-modified") };
    } catch (e) { derniere = e; if (essai < 3) await new Promise(ok => setTimeout(ok, 5000 * essai)); }
  }
  throw new Error(`${u} : ${derniere && (derniere.cause?.code || derniere.message)}`);
}

export async function collecter(sortie) {
  const enc = "windows-1252";                                /* data.senat.fr sert ses CSV en latin-1 (mesuré) */
  const [ppl, rap, qs, gen, elu, coms, offdel] = await Promise.all([
    lire(SOURCES.ppl, enc), lire(SOURCES.rapports, enc), lire(SOURCES.questions, enc), lire(SOURCES.general, enc),
    lire(SOURCES.elusen, enc), lire(SOURCES.coms, enc), lire(SOURCES.offdel, enc)]);
  /* L'agenda (senat.fr) n'est pas bloquant : injoignable, ses quatre catégories sont vides ET l'index le dit
     (`indisponible`), pour que l'écran écrive une phrase vraie au lieu d'une liste vide (invariant 5). */
  const ics = await lire(SOURCES.agenda, "utf-8").catch(e => { console.log(`::warning::agenda du Sénat injoignable (${e.message}) : catégories de l'agenda vides, dites comme telles`); return { texte: "", modifie: null, indisponible: true }; });
  const sen = senateursEnFonction(lireCsv(gen.texte, ","), lireCsv(elu.texte, ","));
  const n = Object.keys(sen).length;
  if (n < SENATEURS_MIN) throw new Error(`travaux du Sénat : ${n} sénateurs en fonction lus, moins de ${SENATEURS_MIN} ; rien n'est écrit`);
  const depuis = Object.values(sen).map(s => s.debut_mandat).sort()[0];
  const index = indexNoms(sen);
  const entrees = [
    ...textes(lireCsv(ppl.texte, ";"), index, depuis),
    ...rapports(lireCsv(rap.texte, ";"), index, depuis),
    ...questions(lireCsv(qs.texte, ";"), sen, depuis),
    ...agenda(ics.texte),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  for (const c of ["textes", "rapports", "questions"]) if (!entrees.some(e => e.cat === c)) throw new Error(`travaux du Sénat : catégorie « ${c} » vide ; rien n'est écrit`);
  const fichier = {
    v: 1, genere_le: new Date().toISOString().slice(0, 10), depuis,
    sources: Object.fromEntries(Object.entries(SOURCES).map(([k, u]) => [k, { producteur: "Sénat", url: u,
      licence: k === "agenda" ? "non précisée par le Sénat pour ce flux" : LICENCE_DATA,
      ...(k === "agenda" && ics.indisponible ? { indisponible: true } : {}),
      modifie: { ppl, rapports: rap, questions: qs, general: gen, elusen: elu, coms, offdel, agenda: ics }[k].modifie || null }])),
    senateurs: Object.fromEntries(Object.entries(sen).map(([m, s]) => [m, { ...s, appartenances: appartenances(lireCsv(coms.texte, ","), lireCsv(offdel.texte, ","), sen)[m] || [] }])),
    entrees,
  };
  if (sortie) {
    for (const [nom, contenu] of Object.entries(decouper(fichier))) {
      fs.mkdirSync(path.dirname(path.join(sortie, nom)), { recursive: true });
      fs.writeFileSync(path.join(sortie, nom), JSON.stringify(contenu));
    }
  }
  return fichier;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const f = await collecter(process.argv[2] || "./data");
  const par = {}; for (const e of f.entrees) par[e.cat] = (par[e.cat] || 0) + 1;
  const ratt = c => { const es = f.entrees.filter(e => e.cat === c); const a = es.flatMap(e => e.auteurs || []); return `${a.filter(x => x.matricule).length}/${a.length}`; };
  console.log(`sénateurs en fonction : ${Object.keys(f.senateurs).length} ; fenêtre depuis ${f.depuis}`);
  console.log(`entrées par catégorie : ${JSON.stringify(par)}`);
  console.log(`auteurs rattachés : textes ${ratt("textes")}, rapports ${ratt("rapports")}, enquêtes ${ratt("enquetes")}, questions ${ratt("questions")}`);
  const types = {}; for (const s of Object.values(f.senateurs)) for (const a of s.appartenances) types[a.type] = (types[a.type] || 0) + 1;
  console.log(`types d'appartenances : ${JSON.stringify(types)}`);
  console.log(`taille d'un seul tenant (jamais publiée) : ${Math.round(JSON.stringify(f).length / 1024)} Ko`);
  const morceaux = Object.entries(decouper(f)).map(([n, c]) => [n, JSON.stringify(c).length]);
  const ko = n => Math.round(n / 1024);
  const sen = morceaux.filter(([n]) => n.startsWith("senat/senateurs/")).map(([, t]) => t).sort((a, b) => a - b);
  console.log(`découpage : ${morceaux.filter(([n]) => n.startsWith("senat/travaux/")).map(([n, t]) => `${n.replace("senat/travaux/", "")} ${ko(t)} Ko`).join(", ")}`);
  console.log(`fiches sénateur : ${sen.length} fichiers, médiane ${ko(sen[Math.floor(sen.length / 2)])} Ko, plus lourde ${ko(sen[sen.length - 1])} Ko`);
  const ex = c => JSON.stringify(f.entrees.find(e => e.cat === c) || null).slice(0, 600);
  for (const c of Object.keys(par)) console.log(`exemple ${c} : ${ex(c)}`);
}
