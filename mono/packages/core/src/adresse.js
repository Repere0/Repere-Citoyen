/* L'ADRESSE PARTAGEABLE : LA COMMUNE APRÈS LE « # » (12/11/2026, décision du porteur).
 *
 * « /finances#melun » : tout ce qui suit le « # » reste dans le navigateur, il n'est jamais envoyé au
 * serveur (ni à l'hébergeur, ni dans ses journaux, ni en « Referer » dans un lien sortant). L'invariant 2
 * (aucune adresse réseau ne porte une commune) est donc respecté. Ces fonctions sont pures : la lecture et
 * l'écriture du « # » vivent dans l'application (src/lib/adresse-web.tsx).
 *
 * Le nom se réduit à des lettres et des tirets sans accent. Quatre noms de la bêta existent dans deux
 * départements (Blandy, Marolles-en-Brie, Mondreville, Saint-Martin-des-Champs) : ceux-là, et seulement
 * ceux-là, prennent le département en suffixe (« blandy-77 », « blandy-91 »). */
import { departementDe } from "./recherche.js";
import { de } from "./phrases.js";
import { dateFr } from "./format.js";

export function slugNom(nom) {
  /* Sans « ^-+|-+$ » (CodeQL, 08/12/2026 : expression lente sur une longue suite de « - ») : après la première
     substitution, il ne peut rester qu'UN tiret à chaque bout. */
  const t = String(nom ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return t.slice(t.startsWith("-") ? 1 : 0, t.endsWith("-") ? -1 : undefined);
}

/* `communes` : { insee: nom }. Rend { parInsee: { insee: slug }, parSlug: { slug: insee } }. */
export function tableSlugs(communes) {
  const groupes = new Map();
  for (const [insee, nom] of Object.entries(communes || {})) {
    const s = slugNom(nom);
    if (!s) continue;
    if (!groupes.has(s)) groupes.set(s, []);
    groupes.get(s).push(insee);
  }
  const parInsee = {}, parSlug = {};
  for (const [s, liste] of groupes) {
    for (const insee of liste) {
      const slug = liste.length > 1 ? `${s}-${(departementDe(insee) || "").toLowerCase()}` : s;
      parInsee[insee] = slug; parSlug[slug] = insee;
    }
  }
  return { parInsee, parSlug };
}

/* Le « # » de l'adresse (« #melun », « melun ») vers un code INSEE de la table, ou null. Jamais de devinette :
   un nom inconnu ne choisit rien. */
export function inseeDepuisHash(hash, table) {
  const a = lireAncre(hash, table);
  return a ? a.insee : null;
}

/* LE LIEN PROFOND D'UN BLOC (V1.1, porteur, 28/11/2026, recodée le 08/12/2026) : « #melun-77/2025 » = la commune, son
   département (facultatif, mais vérifié s'il est écrit) et l'année des comptes (facultative). Les anciens « #melun »
   restent valides. Une année illisible est ignorée ; un département qui ne correspond pas : rien (jamais deviné). */
const a_ = (t, k) => t && Object.prototype.hasOwnProperty.call(t.parSlug, k);
export function lireAncre(hash, table) {
  /* Une ancre se tape à la main : bornée à 200 caractères avant toute expression régulière. */
  let h = String(hash ?? "").slice(0, 200).replace(/^#/, "");
  try { h = decodeURIComponent(h); } catch { return null; }
  const [partie, an = ""] = h.split("/");
  const annee = /^\d{4}$/.test(an) ? an : null;
  const s = slugNom(partie);
  if (!s || !table) return null;
  if (a_(table, s)) return { insee: table.parSlug[s], annee };
  const m = s.match(/^(.+)-(\d{2,3}|2a|2b)$/);
  if (m && a_(table, m[1]) && String(departementDe(table.parSlug[m[1]]) || "").toLowerCase() === m[2]) return { insee: table.parSlug[m[1]], annee };
  return null;
}

/* « melun-77/2025 » : l'ancre d'une commune (et d'une année) ; un homonyme porte déjà son département. */
/** @param {string} insee @param {{ parInsee: Record<string, string> } | null} table @param {string | null} [annee] @returns {string | null} */
export function ancreBloc(insee, table, annee = null) {
  const slug = table && table.parInsee ? table.parInsee[insee] : null;
  if (!slug) return null;
  const dep = String(departementDe(insee) || "").toLowerCase();
  const base = dep && !slug.endsWith("-" + dep) ? `${slug}-${dep}` : slug;
  return annee ? `${base}/${annee}` : base;
}

/* « Copier la citation » (mode presse, porteur, 28/11/2026) : la phrase telle qu'affichée, sa source et sa date,
   puis le lien Repère. Sans phrase ou sans source : rien (une citation sans source ne sort pas de Repère). */
/** @param {{ phrase?: string, producteur?: string, date?: string | null, lien?: string | null }} [o] @returns {string | null} */
export function citation({ phrase, producteur, date = null, lien = null } = {}) {
  const p = String(phrase ?? "").trim(), src = String(producteur ?? "").trim();
  if (!p || !src) return null;
  return `« ${p} » Source : ${src}${date ? `, données publiées le ${dateFr(date)}` : ""}.${lien ? ` Via Repère : ${lien}` : ""}`;
}

/* Le texte du bouton « Partager » (bench du 08/12/2026) : la citation (phrase, producteur, date, lien Repère), puis
   l'adresse de la donnée officielle. Sans producteur, la phrase et l'adresse seules : jamais une fausse citation. */
/** @param {{ phrase?: string, producteur?: string, date?: string | null, lien?: string | null, urlSource?: string | null }} [o] @returns {string} */
export function texteDePartage({ phrase, producteur, date = null, lien = null, urlSource = null } = {}) {
  const tete = citation({ phrase, producteur, date, lien }) ?? String(phrase ?? "").trim();
  return urlSource ? `${tete}\nSource officielle : ${urlSource}` : tete;
}

/* Le titre de l'onglet : « Finances de Melun - Repère ». Sans commune (ou pour un écran qui n'en dépend pas),
   le titre ne la nomme pas. */
const ECRANS = {
  "/chez-vous": nom => (nom ? `Aujourd'hui à ${nom}` : "Aujourd'hui"),
  "/qui-decide": nom => (nom ? `Qui décide à ${nom}` : "Qui décide"),
  "/finances": nom => (nom ? `Finances ${de(nom)}` : "Finances"),
  "/a-venir": nom => (nom ? `Calendrier, ${nom}` : "Calendrier"),
  "/argent": nom => (nom ? `Où va l'argent à ${nom}` : "Où va l'argent"),
  "/vote": () => "Votre député",
  "/scrutins": () => "Les votes de l'Assemblée",
  "/elus": () => "Élus",
  "/presidentielle-2027": () => "Présidentielle 2027",
  "/dictionnaire": () => "Dictionnaire citoyen",
  "/sources": () => "Sources",
  "/a-propos": () => "À propos",
  "/faq": () => "Questions fréquentes",
  "/confidentialite": () => "Confidentialité",
};
export function titreOnglet(chemin, nomCommune) {
  const brut = String(chemin || "/");
  let fin = brut.length;
  while (fin > 0 && brut[fin - 1] === "/") fin--;
  const c = brut.slice(0, fin) || "/";
  const f = ECRANS[c];
  return f ? `${f(nomCommune || "")} - Repère` : "Repère";
}
