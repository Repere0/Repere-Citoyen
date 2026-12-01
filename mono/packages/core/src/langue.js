/* UNE SEULE VOIX (01/12/2026, patch UX P0 et langue ; tests/langue.test.mjs).
 * Les règles de langue que tout écran doit suivre, en un seul endroit. L'élision « de / d' » vit déjà dans
 * phrases.js (de) : elle est réexportée, jamais recopiée. */
import { de } from "./phrases.js";

const VOYELLE = /^[aeiouyàâäéèêëîïôöûüAEIOUYÀÂÄÉÈÊËÎÏÔÖÛÜ]/;
/* « qu'Amponville », « que Melun ». Comme de() : le h n'est jamais élidé (on ne devine pas sa prononciation). */
export const que = nom => (VOYELLE.test(String(nom || "")) ? "qu'" + nom : "que " + nom);
export { de };

/* NOM PROPRE (décision du porteur du 01/12/2026, qui remplace « Repère ne réécrit pas un nom ») : le Répertoire
 * national des élus publie les noms de famille en capitales (« Kadir MEBAREK ») ; l'Assemblée, en casse d'usage
 * (« Arnaud Saint-Martin »). Seul un mot ENTIÈREMENT en capitales (deux lettres au moins) est converti ; un nom déjà
 * en casse d'usage n'est jamais touché. Particules : de, du, des, d' en minuscules ; le, la gardent leur capitale. */
const PARTICULES = new Set(["de", "du", "des"]);
const capitale = m => m.charAt(0).toLocaleUpperCase("fr") + m.slice(1).toLocaleLowerCase("fr");
function motPropre(mot) {
  if (!/\p{L}{2}/u.test(mot) || mot !== mot.toLocaleUpperCase("fr")) return mot;
  const bas = mot.toLocaleLowerCase("fr");
  if (PARTICULES.has(bas)) return bas;
  return mot.split(/([-'\u2019])/).map((p, i, t) => {
    if (p === "-" || p === "'" || p === "\u2019") return p;
    if (t[i + 1] === "'" && p.toLocaleLowerCase("fr") === "d") return "d";
    return capitale(p);
  }).join("");
}
export function nomPropre(nom) {
  if (nom === null || nom === undefined) return nom;
  return String(nom).split(/(\s+)/).map(m => (/^\s+$/.test(m) || m === "et" ? m : motPropre(m))).join("");
}

/* NOM D'UNE INTERCOMMUNALITÉ : le Répertoire écrit « Ca Melun Val De Seine », « Cc Plaines Et Monts De France ». */
const SIGLES = { ca: "Communauté d'agglomération", cc: "Communauté de communes", cu: "Communauté urbaine" };
const PETITS = new Set(["de", "du", "des", "et", "la", "le", "les", "en", "sur", "sous", "aux", "au"]);
export function typeInterco(nom) {
  const p = String(nom || "").trim().split(/\s+/)[0].toLowerCase();
  return SIGLES[p] ? p : null;
}
export function nomInterco(nom) {
  if (!nom) return nom ?? null;
  const mots = String(nom).trim().split(/\s+/);
  const sigle = SIGLES[mots[0].toLowerCase()];
  const reste = (sigle ? mots.slice(1) : mots).map((m, i) => {
    if (i > 0 && PETITS.has(m.toLowerCase())) return m.toLowerCase();
    if (m.toLowerCase() === "metropole") return "Métropole";
    return m;
  });
  return [sigle, ...reste].filter(Boolean).join(" ");
}

/* COMMENT SONT ÉLUS SES MEMBRES (01/12/2026, méga-bench UX, UX-02). Avant : « Vous ne l'élisez pas directement »,
 * faux dans les communes de 1 000 habitants et plus. Loi n° 2013-403 du 17 mai 2013 : les conseillers communautaires
 * y sont élus au suffrage universel direct, par fléchage sur le bulletin des municipales ; en dessous, ce sont les
 * membres du conseil municipal désignés dans l'ordre du tableau. Ne s'applique qu'aux communautés (CA, CC, CU) :
 * métropoles et établissements publics territoriaux ont des règles propres, sur lesquelles Repère ne dit rien.
 * La population est celle publiée avec les comptes (OFGL) : près du seuil, elle peut différer de la population
 * légale, et l'écran dit alors les deux règles plutôt que de classer la commune. */
export const SOURCE_FLECHAGE = {
  producteur: "Direction générale des collectivités locales",
  url: "https://www.collectivites-locales.gouv.fr/institutions/les-conseillers-communautaires",
  texte: "Source : collectivites-locales.gouv.fr, les conseillers communautaires",
};
const FLECHAGE = "Dans les communes de 1 000 habitants et plus, ses membres sont élus au suffrage universel direct, en même temps que le conseil municipal : sur le bulletin des municipales, les candidats au conseil communautaire sont fléchés.";
const TABLEAU = "Dans les communes de moins de 1 000 habitants, ce sont des conseillers municipaux qui y siègent, désignés dans l'ordre du tableau (le maire, puis les adjoints, puis les autres conseillers).";
export function modeElectionInterco({ interco, population }) {
  if (!typeInterco(interco) || !(Number(population) > 0)) return null;
  const p = Number(population);
  if (p >= 900 && p < 1100) return `${FLECHAGE} ${TABLEAU}`;
  return p >= 1000 ? FLECHAGE : TABLEAU;
}
