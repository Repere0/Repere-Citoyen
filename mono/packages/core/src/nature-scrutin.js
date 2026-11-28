/* NATURE D'UN SCRUTIN — 28/11/2026, retour du testeur William A. (« trier les votes par type »).
 *
 * La source (Assemblée nationale) ne publie que le TYPE de scrutin (typeVote : ordinaire, solennel, motion de
 * censure), pas ce qui est voté. La nature se lit dans le début du titre officiel, que l'Assemblée rédige toujours sur
 * le même modèle (« l'ensemble du projet de loi », « l'amendement n° », « la motion de »). Un titre hors modèle va dans
 * « Autres » : on ne devine jamais. Regrouper par nature ne range ni personne ni territoire (invariant 3). */
export const NATURES_SCRUTIN = Object.freeze([
  Object.freeze({ cle: "tous", libelle: "Tous" }),
  Object.freeze({ cle: "texte", libelle: "Textes de loi" }),
  Object.freeze({ cle: "article", libelle: "Articles" }),
  Object.freeze({ cle: "amendement", libelle: "Amendements" }),
  Object.freeze({ cle: "sous-amendement", libelle: "Sous-amendements" }),
  Object.freeze({ cle: "motion", libelle: "Motions" }),
  Object.freeze({ cle: "autre", libelle: "Autres" }),
]);

/* L'ordre compte : « sous-amendement » avant « amendement ». */
const MODELES = [
  ["sous-amendement", /^(le|les) sous-amendements?\b/],
  ["amendement", /^(l'|les )amendements?\b/],
  ["motion", /^la motion\b/],
  ["article", /^l'article\b/],
  ["texte", /^(l'ensemble (du|de la) |la premi[eè]re partie du |la seconde partie du |le |la )?(projet|proposition) de loi\b/],
];

export function natureDuScrutin(titre) {
  const t = String(titre || "").trim().toLocaleLowerCase("fr").replace(/’/g, "'");
  for (const m of MODELES) if (/** @type {RegExp} */ (m[1]).test(t)) return /** @type {string} */ (m[0]);
  return "autre";
}
