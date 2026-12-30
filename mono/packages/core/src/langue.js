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

/* L'ACCORD D'UNE FONCTION D'ÉLU (porteur, 27/12/2026, ADR 0046). Les sources écrivent toute fonction au masculin (« Président du conseil régional »
 * pour Valérie Pécresse). `sexe` : « F » ou « M » (« Code sexe » du Répertoire, civilité de l'Assemblée) ; sinon la forme « Président(e) ». Jamais
 * deviné d'après un prénom. « Maire » et « Membre » ne changent pas. Les rangs s'écrivent « 2e », « 1er » ou « 1re ». */
const FORMES = [
  [/^Vice-président(?![\p{L}(])/iu, "Vice-président", "e", "(e)"], [/^Président(?![\p{L}(])/iu, "Président", "e", "(e)"],
  [/^Député(?![\p{L}(])/iu, "Député", "e", "(e)"], [/^adjoint(?![\p{L}(])/iu, "adjoint", "e", "(e)"],
];
const CONSEILLER = /^Conseiller (départemental|régional|municipal|communautaire|métropolitain|d'arrondissement|de Paris)(?![\p{L}(])/iu;
export function accorderFonction(fonction, sexe) {
  const brut = String(fonction ?? "").trim();
  if (!brut) return "";
  const f = sexe === "F", inconnu = sexe !== "F" && sexe !== "M";
  const m = /^(\d+)\s*(?:er|ère|ere|re|ème|eme|e)\s+(\S.*)$/iu.exec(brut);
  const rang = m ? (m[1] === "1" ? (f ? "1re " : "1er ") : `${m[1]}e `) : "";
  let reste = m ? m[2] : brut;
  for (const [re, mot, fem, deux] of FORMES) if (re.test(reste)) return rang + mot + (f ? fem : inconnu ? deux : "") + reste.replace(re, "").replace(/^ délégué(?![\p{L}(])/u, " délégué" + (f ? "e" : inconnu ? "(e)" : ""));
  const c = CONSEILLER.exec(reste);
  if (c) {
    const adj = c[1].toLowerCase().replace("paris", "Paris"), varie = /(al|ain)$/.test(adj);
    reste = `${f ? "Conseillère" : inconnu ? "Conseiller(ère)" : "Conseiller"} ${adj}${varie ? (f ? "e" : inconnu ? "(e)" : "") : ""}${reste.slice(c[0].length)}`;
  }
  return rang + reste;
}
/* La fonction d'un député, telle que deputes.json la porte ; un fichier d'avant l'accord ne la porte pas. */
/* LE RANG D'UNE FONCTION (30/12/2026) : le Répertoire écrit « 9ème Vice-président » ; l'usage français est « 9e vice-président »
   (abréviation des ordinaux, minuscule après le rang). Seul le rang change : ni la fonction, ni le genre (rien n'est deviné). */
export const rangFonction = f => String(f ?? "").replace(/^(\d+)\s*(?:ème|eme|ième)\s+(\p{Lu})/u, (_, n, l) => `${n}e ${l.toLowerCase()}`)
  .replace(/^1\s*er\s+(\p{Lu})/u, (_, l) => `1er ${l.toLowerCase()}`);
export const fonctionDepute = d => (d && d.fonction) || "Député(e)";
/* « Élue », « Élu » ou « Élu(e) », d'après la fonction accordée. */
export const accordElu = fonction => (/^(Députée|Sénatrice|Conseillère|Présidente)(?!\()/.test(fonction || "") ? "Élue" : /^(Député|Sénateur|Conseiller|Président)(?![\p{L}(])/u.test(fonction || "") ? "Élu" : "Élu(e)");
