/* DÉLIBÉRATIONS — le schéma SCDL « délibérations » et le modèle « Décision publique » de Repère (09/12/2026).
 * Schéma : https://schema.data.gouv.fr/scdl/deliberations/ (colonnes COLL_NOM, COLL_SIRET, DELIB_ID, DELIB_DATE,
 * DELIB_MATIERE_NOM, DELIB_OBJET, VOTE_POUR, VOTE_CONTRE, VOTE_ABSTENTION, DELIB_URL…). Opendatasoft les écrit en
 * minuscules ; on travaille en minuscules.
 * Gardé de chaque délibération : objet (200 caractères au plus), date, numéro, matière, voix, lien vers l'acte.
 * JAMAIS le texte entier (décision du porteur, 09/12/2026 : une délibération nomme des personnes, RGPD).
 * Montant : le schéma n'en a pas ; null, jamais deviné. */
import { createHash } from "node:crypto";

/* CSV : séparateur deviné sur l'en-tête (« ; » ou « , »), guillemets doublés, retours à la ligne dans les guillemets. */
export function lireCsv(texte) {
  const t = String(texte || "").replace(/^﻿/, "");
  const entete = t.split(/\r?\n/, 1)[0] || "";
  const sep = (entete.match(/;/g) || []).length > (entete.match(/,/g) || []).length ? ";" : ",";
  const lignes = []; let champ = "", ligne = [], dans = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dans) { if (c === '"' && t[i + 1] === '"') { champ += '"'; i++; } else if (c === '"') dans = false; else champ += c; }
    else if (c === '"') dans = true;
    else if (c === sep) { ligne.push(champ); champ = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; ligne.push(champ); champ = ""; if (ligne.some(x => x !== "")) lignes.push(ligne); ligne = []; }
    else champ += c;
  }
  if (champ !== "" || ligne.length) { ligne.push(champ); if (ligne.some(x => x !== "")) lignes.push(ligne); }
  const [tete, ...corps] = lignes;
  if (!tete) return [];
  const cles = tete.map(x => x.trim().toLowerCase());
  return corps.map(l => Object.fromEntries(cles.map((k, i) => [k, (l[i] ?? "").trim()])));
}

/* VARIANTES RÉELLES DES COLONNES (essai en réseau réel du 09/12/2026, portails de Grand Paris Sud et de Cachan) :
   versions anciennes du schéma (delib_num, vote_abst) et exports « libellés » d'Opendatasoft (collectivite, titre…).
   26/12/2026 : le conseil de territoire de Grand Paris Seine Ouest (identifiant, date deliberation, objet) et Longjumeau (en-têtes accentués).
   Table FERMÉE : une colonne n'y entre que vue dans une vraie source. La colonne SCDL officielle passe toujours avant. */
export const VARIANTES = {
  coll_nom: ["collectivite", "collectivité"], coll_siret: ["ndeg_siret", "siret"],
  delib_id: ["delib_num", "reference", "numero_de_registre", "identifiant", "numéro de délibération"], delib_date: ["date_seance", "jour", "date deliberation", "date du conseil municipal"],
  delib_objet: ["titre", "intitule_de_la_deliberation", "objet", "objet délibération"], vote_abstention: ["vote_abst"], delib_url: ["fichier", "fichier_pdf"],
};
export function normaliserLigne(l) {
  const n = { ...l };
  for (const [officielle, autres] of Object.entries(VARIANTES))
    if (n[officielle] === undefined || n[officielle] === null || n[officielle] === "") {
      const v = autres.map(k => l[k]).find(x => x !== undefined && x !== null && x !== "");
      if (v !== undefined) n[officielle] = v;
    }
  return n;
}
/* Un jeu est une liste de délibérations s'il a un numéro, une date et un objet (sous leur nom officiel ou une variante). */
export function colonnesScdl(noms) {
  const a = new Set(noms);
  return ["delib_id", "delib_date", "delib_objet"].every(k => a.has(k) || VARIANTES[k].some(v => a.has(v)));
}

const texte = v => (v === null || v === undefined ? "" : String(v).trim());
const entier = v => { const n = Number(texte(v)); return texte(v) !== "" && Number.isInteger(n) && n >= 0 ? n : null; };
/* LES FORMATS DE DATE PARTICULIERS, COMMUNE PAR COMMUNE (porteur, 23/12/2026 : « rien d'autre que Cachan »). « 12_05_24 » se
   lit 12 mai ici, mais serait 24 mai 2012 chez une commune qui écrit l'année d'abord : une autre commune ne s'ajoute
   qu'après avoir lu ses vraies données. 94016 : Cachan, essais réels du 11/12/2026. */
const DATES_JOUR_D_ABORD = new Set(["94016"]);
function dateIso(v, jourDAbord = false) {
  const s = texte(v);
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  /* « 2019/06/24 » (Roissy-en-Brie, 26/12/2026) : l'année d'abord, une seule lecture possible. */
  m = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(s);
  if (m) return dateReelle(+m[1], +m[2], +m[3]) ? `${m[1]}-${m[2]}-${m[3]}` : null;
  m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  if (!jourDAbord) return null;
  /* JJ_MM_AA ou JJ_MM_AAAA, séparateur _ - . / (Cachan, essais réels du 11/12/2026 : « 12_12_24 », « 20_05_2020 »).
     Année à deux chiffres : siècle 2000 seulement,
     et jamais après l'année en cours (une délibération n'est pas datée du futur). */
  m = /^(\d{1,2})[_.\/-](\d{1,2})[_.\/-](\d{2}|\d{4})$/.exec(s);
  if (m) {
    const a = m[3].length === 4 ? +m[3] : 2000 + +m[3];
    return a <= new Date().getUTCFullYear() && dateReelle(a, +m[2], +m[1]) ? `${a}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
  }
  /* Forme compacte (Cachan, 11/12/2026 : delib_date = 21032026, en nombre, donc 1032026 pour le 1er mars).
     JJMMAAAA ou AAAAMMJJ : retenue seulement si UNE lecture donne une date réelle ; deux ou aucune : ignorée. */
  if (!/^\d{7,8}$/.test(s)) return null;
  const c = s.padStart(8, "0");
  const lectures = [[c.slice(4), c.slice(2, 4), c.slice(0, 2)], [c.slice(0, 4), c.slice(4, 6), c.slice(6)]]
    .filter(([a, mo, j]) => +a >= 1990 && +a <= new Date().getUTCFullYear() && dateReelle(+a, +mo, +j)).map(x => x.join("-"));
  return lectures.length === 1 ? lectures[0] : null;
}
function dateReelle(a, mo, j) {
  const d = new Date(Date.UTC(a, mo - 1, j));
  return d.getUTCFullYear() === a && d.getUTCMonth() === mo - 1 && d.getUTCDate() === j;
}

export function versDecision(l, { insee = null, epci = null, source = null } = {}) {
  /* Sans SIRET dans la ligne (jeu de Grand Paris Sud), la clé unique prend le SIREN de l'intercommunalité. */
  const numero = texte(l.delib_id), siret = texte(l.coll_siret).replace(/\s+/g, "") || (epci ? String(epci) : ""), date = dateIso(l.delib_date, DATES_JOUR_D_ABORD.has(insee)), sujet = texte(l.delib_objet);
  if (!numero || !date || !sujet) return null;
  const vote = [entier(l.vote_pour), entier(l.vote_contre), entier(l.vote_abstention)];
  const lien = /^https:\/\//.test(texte(l.delib_url)) ? texte(l.delib_url) : null;
  return {
    id: createHash("sha256").update(siret + "|" + numero).digest("hex").slice(0, 16),
    institution: texte(l.coll_nom) || null, siret: siret || null, insee, ...(epci ? { epci } : {}), date, numero,
    sujet: sujet.length > 200 ? sujet.slice(0, 199) + "…" : sujet, matiere: texte(l.delib_matiere_nom) || null,
    montant: null, statut: "voté",
    vote: vote.every(x => x === null) ? null : { pour: vote[0], contre: vote[1], abstention: vote[2] },
    lien_source: lien, jeu: source,
  };
}

/* « Ville de Lisses », « COMMUNE DE LISSES », « Mairie d'Issy… » : le nom officiel, sans accent ni casse. */
const cleNom = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
  .replace(/^(ville|commune|mairie|conseil municipal) (de la |de l |du |des |d |de )?/, "");
/* Les communes d'Île-de-France (data/decoupage-idf.json) : par nom sans accent (homonymes écartés), et les SIREN
   d'intercommunalité avec leur département le plus représenté. */
/* `sirens` (15/12/2026) : { communes: { SIREN: code Insee } } (deliberations/siren-idf.json, paquet officiel). */
export function communesIdf(decoupage, sirens = null) {
  const parNom = new Map(), doublons = new Set(), epci = new Map(), parInsee = new Map(), parSiren = new Map(), epciNom = new Map(), epciCommunes = new Map();
  for (const c of decoupage.communes || []) {
    parInsee.set(c.codeInsee, { insee: c.codeInsee, dep: c.departement, nom: c.nom });
    const k = cleNom(c.nom);
    if (parNom.has(k)) doublons.add(k); else parNom.set(k, { insee: c.codeInsee, dep: c.departement, nom: c.nom });
    if (c.epci?.code) {
      const e = epci.get(c.epci.code) || {}; e[c.departement] = (e[c.departement] || 0) + 1; epci.set(c.epci.code, e);
      epciNom.set(c.epci.code, c.epci.nom); epciCommunes.set(c.epci.code, [...(epciCommunes.get(c.epci.code) || []), c.codeInsee]);
    }
    /* 26/12/2026 : dans la Métropole, c'est l'établissement public territorial (Grand Paris Seine Ouest…) qui délibère au plus près. */
    if (c.ept?.code) {
      const e = epci.get(c.ept.code) || {}; e[c.departement] = (e[c.departement] || 0) + 1; epci.set(c.ept.code, e);
      epciNom.set(c.ept.code, c.ept.nom); epciCommunes.set(c.ept.code, [...(epciCommunes.get(c.ept.code) || []), c.codeInsee]);
    }
  }
  for (const k of doublons) parNom.delete(k);
  const epciDep = new Map([...epci].map(([code, deps]) => [code, Object.entries(deps).sort((a, b) => b[1] - a[1])[0][0]]));
  for (const [siren, insee] of Object.entries(sirens?.communes || {})) if (parInsee.has(insee)) parSiren.set(siren, parInsee.get(insee));
  /* Une intercommunalité peut couvrir plusieurs départements (Grand Paris Sud : 77 et 91) : ses actes vont dans chacun. */
  const epciDeps = new Map([...epci].map(([code, deps]) => [code, Object.keys(deps).sort()]));
  return { parNom, epciDep, parInsee, parSiren, epciNom, epciCommunes, epciDeps };
}

/* `insee` : la commune de la source quand la source n'en couvre qu'une (registre, ou zone du jeu sur data.gouv.fr),
   en dernier recours seulement : le nom écrit dans la ligne, puis l'intercommunalité, passent d'abord. */
/* 15/12/2026 (V8 1.5) : le SIREN de la commune (coll_siret) passe d'abord : exact, sans homonyme. `sirenSeul` (sources
   découvertes hors du registre et hors zone francilienne) : le nom ne rattache JAMAIS (Saint-Denis de La Réunion). */
/* `epciDuJeu` : un jeu DÉCLARÉ d'une intercommunalité (registre « jeux_epci », ou sa zone) lui est rattaché, jamais à la commune
   du portail qui le rediffuse. Découvert hors registre, le SIREN d'une intercommunalité ne suffit pas : le nom doit
   concorder aussi, comme pour une commune (24/12/2026). */
const nomEpci = s => cleNom(s).replace(/^(ca|cc|cu|metropole|communaute (d agglomeration|de communes|urbaine))\b ?(de la |de l |du |des |d |de )?/, "");
const memeEpci = (ecrit, nom) => { const a = nomEpci(ecrit), b = nomEpci(nom); return a.length >= 8 && b.length >= 8 && (a.startsWith(b) || b.startsWith(a)); };
export function rattacher(l, { parNom, epciDep, parInsee, parSiren, epciNom, epciDeps }, insee = null, { sirenSeul = false, epciDuJeu = null } = {}) {
  const chezEpci = code => ({ insee: null, dep: epciDep.get(code), deps: epciDeps?.get(code) || [epciDep.get(code)], nom: texte(l.coll_nom), epci: code });
  if (epciDuJeu && epciDep.has(epciDuJeu)) return chezEpci(epciDuJeu);
  const siren = texte(l.coll_siret).replace(/\s+/g, "").slice(0, 9);
  if (parSiren?.has(siren)) {
    const c = parSiren.get(siren);
    /* Découverte hors registre (15/12/2026) : le SIREN ET le nom doivent désigner la même commune. Le jeu du GIP RECIA
       (Centre-Val de Loire) rattachait 7 décisions à Paris par un SIRET faux. Le nom écrit commence par celui de la
       commune (« Rosny sous Bois », « Paris »), après les mots « Ville de », « Mairie de »… retirés par cleNom. */
    if (sirenSeul && !cleNom(l.coll_nom).startsWith(cleNom(c.nom))) return null;
    return { ...c };
  }
  if (epciDep.has(siren)) return sirenSeul && !memeEpci(l.coll_nom, epciNom?.get(siren)) ? null : chezEpci(siren);
  if (sirenSeul) return null;
  const commune = parNom.get(cleNom(l.coll_nom));
  if (commune) return { ...commune };
  return insee && parInsee?.has(insee) ? { ...parInsee.get(insee) } : null;
}
