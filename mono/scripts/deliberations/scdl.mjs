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
   Table FERMÉE : une colonne n'y entre que vue dans une vraie source. La colonne SCDL officielle passe toujours avant. */
export const VARIANTES = {
  coll_nom: ["collectivite"], coll_siret: ["ndeg_siret"],
  delib_id: ["delib_num", "reference", "numero_de_registre"], delib_date: ["date_seance", "jour"],
  delib_objet: ["titre", "intitule_de_la_deliberation"], vote_abstention: ["vote_abst"], delib_url: ["fichier", "fichier_pdf"],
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
function dateIso(v) {
  const s = texte(v);
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

export function versDecision(l, { insee = null, epci = null, source = null } = {}) {
  /* Sans SIRET dans la ligne (jeux de Grand Paris Sud), la clé unique prend le SIREN de l'intercommunalité. */
  const numero = texte(l.delib_id), siret = texte(l.coll_siret).replace(/\s+/g, "") || (epci ? String(epci) : ""), date = dateIso(l.delib_date), sujet = texte(l.delib_objet);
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
export function communesIdf(decoupage) {
  const parNom = new Map(), doublons = new Set(), epci = new Map(), parInsee = new Map(), epciNom = new Map(), epciCommunes = new Map();
  for (const c of decoupage.communes || []) {
    parInsee.set(c.codeInsee, { insee: c.codeInsee, dep: c.departement, nom: c.nom });
    const k = cleNom(c.nom);
    if (parNom.has(k)) doublons.add(k); else parNom.set(k, { insee: c.codeInsee, dep: c.departement, nom: c.nom });
    if (c.epci?.code) {
      const e = epci.get(c.epci.code) || {}; e[c.departement] = (e[c.departement] || 0) + 1; epci.set(c.epci.code, e);
      epciNom.set(c.epci.code, c.epci.nom); epciCommunes.set(c.epci.code, [...(epciCommunes.get(c.epci.code) || []), c.codeInsee]);
    }
  }
  for (const k of doublons) parNom.delete(k);
  const epciDep = new Map([...epci].map(([code, deps]) => [code, Object.entries(deps).sort((a, b) => b[1] - a[1])[0][0]]));
  /* Une intercommunalité peut couvrir plusieurs départements (Grand Paris Sud : 77 et 91) : ses actes vont dans chacun. */
  const epciDeps = new Map([...epci].map(([code, deps]) => [code, Object.keys(deps).sort()]));
  return { parNom, epciDep, parInsee, epciNom, epciCommunes, epciDeps };
}

/* `insee` : la commune de la source quand la source n'en couvre qu'une (registre, ou zone du jeu sur data.gouv.fr),
   en dernier recours seulement : le nom écrit dans la ligne, puis l'intercommunalité, passent d'abord. */
export function rattacher(l, { parNom, epciDep, parInsee, epciDeps }, insee = null, epciDuJeu = null) {
  /* Un jeu déclaré d'une intercommunalité (registre « jeux_epci ») : rattaché à elle, jamais à la commune du portail
     qui le rediffuse (les portails communaux de Grand Paris Sud portent tous le jeu de l'agglomération). */
  if (epciDuJeu && epciDep.has(epciDuJeu)) return { insee: null, dep: epciDep.get(epciDuJeu), deps: epciDeps?.get(epciDuJeu) || [epciDep.get(epciDuJeu)], nom: texte(l.coll_nom), epci: epciDuJeu };
  const commune = parNom.get(cleNom(l.coll_nom));
  if (commune) return { ...commune };
  const siren = texte(l.coll_siret).replace(/\s+/g, "").slice(0, 9);
  if (epciDep.has(siren)) return { insee: null, dep: epciDep.get(siren), deps: epciDeps?.get(siren) || [epciDep.get(siren)], nom: texte(l.coll_nom), epci: siren };
  return insee && parInsee?.has(insee) ? { ...parInsee.get(insee) } : null;
}
