/* @repere/core — L'EXPLORATEUR (porteur, 09/12/2026, lot 3 de la V2) : une série de comptes et une recherche documentaire,
 * sans interface, pour le téléphone et le bureau.
 *
 * SÉRIE : les exercices PUBLIÉS d'une commune pour un agrégat, en euros par habitant (OFGL), et, pour les dépenses
 * totales seulement, la médiane des communes d'Île-de-France du même exercice (agregats-regionaux.json : c'est le seul
 * agrégat pré-calculé). Une année non publiée n'est pas inventée : elle n'est pas dans la série. Comparaison factuelle,
 * annoncée comme calcul (invariant 3 amendé, ADR 0002), jamais un rang.
 *
 * RECHERCHE DOCUMENTAIRE : des mots-clés, sans casse ni accents ; chaque mot tapé doit commencer un mot du texte, ou en
 * être à une faute de frappe près pour 5 lettres et plus (correspondFlou, la règle de la recherche des communes), dans les objets des délibérations de la commune et les titres des scrutins publics de l'Assemblée.
 * Aucune IA, aucun résumé : un extrait du texte publié, sa date, sa sorte. Ordre : la date, la plus récente d'abord. */
import { medianeDeStrate, population, valeur } from "./comptes.js";
import { THEMES_DELIBERATION, themesDeliberation } from "./deliberations.js";
import { correspondFlou, motsCible, motsRecherche, mots } from "./recherche.js";

export const AGREGAT_MEDIANE = 1; /* « Dépenses totales » : le seul agrégat dont la médiane régionale est pré-calculée. */

/** @param {{ comptes?: Record<string, unknown[]> } | null} fiche @param {number} agregat
 *  @param {{ exercices?: Record<string, { mediane: number, n: number }> } | null} [regionIdf]
 *  @param {string | null} [insee]
 *  @returns {{ an: string, commune: number, mediane: number | null, n: number | null, strate: { cle: string, libelle: string } | null }[]} */
/* V10.1 P1-4 (15/12/2026) : la médiane est celle de la STRATE de la commune pour l'exercice (sa population de cet
 * exercice), plus la médiane brute de la région. Sans médiane de strate : null, jamais un repli. */
export function serieBudget(fiche, agregat, regionIdf = null, insee = null) {
  if (!fiche || !fiche.comptes) return [];
  return Object.keys(fiche.comptes).filter(a => /^\d{4}$/.test(a)).sort().flatMap(an => {
    const v = valeur(fiche.comptes[an], agregat);
    if (!v || typeof v.hab !== "number") return [];
    const e = agregat === AGREGAT_MEDIANE && regionIdf && regionIdf.exercices ? regionIdf.exercices[an] : null;
    const m = medianeDeStrate(e, population(fiche.comptes[an]), insee);
    return [{ an, commune: v.hab, mediane: m ? m.mediane : null, n: m ? m.n : null, strate: m ? m.strate : null }];
  });
}

/* La phrase d'un point est celle de Finances (phrasesMoyenne, lib/moyenne.ts) : une seule règle, à 5 % près. */

const LONGUEUR_EXTRAIT = 180;
/* L'extrait : le texte publié, coupé autour du premier mot trouvé ; « … » dit qu'il est coupé. */
export function extrait(texte, saisie, longueur = LONGUEUR_EXTRAIT) {
  const t = String(texte || "").replace(/\s+/g, " ").trim();
  if (t.length <= longueur) return t;
  const cherches = motsRecherche(saisie);
  const nu = t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  let pos = 0;
  for (const m of cherches) { const re = new RegExp(`(^|[^a-z0-9])${m}`); const x = re.exec(nu); if (x) { pos = x.index; break; } }
  /* La normalisation NFD rallonge la chaîne : on la ramène à la chaîne affichée par proportion, au mot près. */
  const debut = Math.max(0, Math.min(t.length - longueur, Math.round(pos * t.length / nu.length) - 40));
  const coupe = t.slice(debut, debut + longueur);
  return `${debut > 0 ? "… " : ""}${coupe.trim()}${debut + longueur < t.length ? " …" : ""}`;
}

/* ÉQUIVALENCES ÉCRITES (porteur, 10/12/2026) : l'Assemblée n'écrit jamais « budget » dans l'intitulé d'un scrutin, mais
   « loi de finances » (mesuré sur les 10 381 scrutins publics de la législature : 0 « budget »). Une table fixe, courte,
   lue ici et dite à l'écran ; aucune machine ne devine un sens. */
export const EQUIVALENCES_RECHERCHE = { budget: ["finances"], budgets: ["finances"], budgetaire: ["finances"] };

export const THEMES_EXPLORATEUR = THEMES_DELIBERATION.map(t => ({ cle: t.cle, libelle: t.libelle }));

/** @param {{ saisie: string, theme?: string | null, annee?: string | null, deliberations?: {id: string, date: string, sujet: string, matiere?: string | null, lien_source?: string | null}[], scrutins?: {n: string, d: string, t: string}[], max?: number }} entree */
export function rechercheDocumentaire({ saisie, theme = null, annee = null, deliberations = [], scrutins = [], max = 50 }) {
  const cherches = motsRecherche(saisie);
  if (!cherches.length || mots(saisie).join("").length < 2) return { resultats: [], total: 0, equivalences: [] };
  const variantes = [cherches];
  const equivalences = [];
  cherches.forEach((m, i) => (EQUIVALENCES_RECHERCHE[m] || []).forEach(e => {
    variantes.push(cherches.map((x, j) => (j === i ? e : x)));
    equivalences.push([m, e]);
  }));
  const pour = [saisie, ...equivalences.map(e => e[1])].join(" ");
  const garde = (texte, date) => variantes.some(v => correspondFlou(v, motsCible(texte)))
    && (!annee || String(date).slice(0, 4) === String(annee))
    && (!theme || themesDeliberation({ sujet: texte }).includes(theme));
  const tous = [
    ...deliberations.filter(d => d && d.sujet && garde([d.sujet, d.matiere].filter(Boolean).join(" "), d.date))
      .map(d => ({ sorte: "deliberation", d: String(d.date).slice(0, 10), extrait: extrait(d.sujet, pour), cle: String(d.id), lien: d.lien_source || null })),
    ...scrutins.filter(s => s && s.t && garde(s.t, s.d))
      .map(s => ({ sorte: "vote", d: String(s.d).slice(0, 10), extrait: extrait(s.t, pour), cle: String(s.n), lien: null })),
  ].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0) || a.sorte.localeCompare(b.sorte) || a.cle.localeCompare(b.cle));
  return { resultats: tous.slice(0, max), total: tous.length, equivalences };
}
