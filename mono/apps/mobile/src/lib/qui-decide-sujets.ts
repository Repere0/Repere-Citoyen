/* « QUI S'OCCUPE DE… ? » (09/11/2026 ; un sujet par question concrète le 25/12/2026, porteur : « Qui décide pour mon collège ? »
 * doit trouver sa réponse en moins de 30 secondes). Chaque réponse tient en une ou deux phrases et porte SA source : le tableau
 * de répartition des compétences de la DGCL (actualisation de juillet 2025, relu le 25/12/2026) et l'article du code qu'il cite.
 * `vers` : la donnée de Repère sur le même sujet, seulement quand elle existe. */
import { SOURCE_EPT, SOURCE_TRANSPORTS_IDF } from "@repere/core";
import type { Echelon } from "./theme";

type Source = { producteur: string; url: string };
export type Vers = "budget" | "deliberations" | "votes";
export type Sujet = { cle: string; texte: string; icone: string; echelon: Echelon; reponse: (mgp: boolean, dep: string) => string; source: (mgp: boolean, dep: string) => Source; vers?: Vers };
const DGCL = "https://www.collectivites-locales.gouv.fr/files/Comp%C3%A9tences/1.%20les%20comp%C3%A9tences/Tableau%20r%C3%A9paratition%20des%20comp%C3%A9tences_actualisation%20au%20220825.pdf";
const dgcl = (article?: string) => () => ({ producteur: `DGCL, tableau de répartition des compétences (juillet 2025)${article ? ` ; ${article}` : ""}`, url: DGCL });
/* Paris est à la fois une commune et un département : la Ville exerce les compétences des deux. */
const PARIS = " À Paris, la Ville exerce aussi les compétences d'un département.";
const paris = (dep: string) => (dep === "75" ? PARIS : "");

export const SUJETS: Sujet[] = [
  { cle: "ecole", texte: "École", icone: "school-outline", echelon: "ville", vers: "budget",
    reponse: () => "L'école maternelle et l'école élémentaire : la commune, qui construit et entretient les bâtiments. Les diplômes et les objectifs de l'enseignement : l'État.",
    source: dgcl("code de l'éducation, article L. 212-4") },
  { cle: "college", texte: "Collège", icone: "school-outline", echelon: "dept",
    reponse: (_, dep) => `Le collège : le département, qui construit et entretient les bâtiments. Les diplômes et les objectifs de l'enseignement : l'État.${paris(dep)}`,
    source: dgcl("code de l'éducation, article L. 213-2") },
  { cle: "lycee", texte: "Lycée", icone: "school-outline", echelon: "region",
    reponse: () => "Le lycée : la région, qui construit et entretient les bâtiments. Les diplômes et les objectifs de l'enseignement : l'État.",
    source: dgcl("code de l'éducation, article L. 214-6") },
  { cle: "dechets", texte: "Déchets", icone: "trash-outline", echelon: "agglo",
    reponse: (mgp, dep) => mgp && dep !== "75"
      ? "Les déchets ménagers : l'établissement public territorial dont fait partie votre commune (Repère n'a pas encore son nom)."
      : mgp ? "Les déchets ménagers : à Paris, la Ville. Paris ne fait partie d'aucun établissement public territorial."
      : "Les déchets ménagers : l'intercommunalité.",
    source: (mgp, dep) => (mgp && dep !== "75" ? SOURCE_EPT : dgcl("CGCT, article L. 2224-13")()) },
  { cle: "transports", texte: "Transports", icone: "bus-outline", echelon: "region",
    reponse: () => "En Île-de-France, bus, métros, tramways et trains du quotidien sont organisés par Île-de-France Mobilités, un établissement public.",
    source: () => SOURCE_TRANSPORTS_IDF },
  { cle: "aides", texte: "Aides sociales", icone: "heart-outline", echelon: "dept",
    /* Seine-Saint-Denis : l'État finance le RSA à titre d'expérimentation depuis 2022 (loi de finances pour 2022, article 43 ; prolongée jusqu'en 2031
       par la loi de finances pour 2026). La phrase générale y serait fausse. */
    reponse: (_, dep) => dep === "93" ? "L'aide aux personnes âgées dépendantes et la protection de l'enfance : le département. En Seine-Saint-Denis, l'État finance le revenu de solidarité active, à titre d'expérimentation."
      : `Le revenu de solidarité active, l'aide aux personnes âgées dépendantes et la protection de l'enfance : le département.${paris(dep)}`,
    source: (_, dep) => dep === "93" ? { producteur: "Sénat, rapport d'information n° 771 (2023-2024)", url: "https://www.senat.fr/rap/r23-771/r23-7711.pdf" } : dgcl()() },
  { cle: "permis", texte: "Permis de construire", icone: "hammer-outline", echelon: "ville", vers: "deliberations",
    reponse: () => "Les permis : la commune, ou l'intercommunalité quand la commune lui a confié cette tâche. Sans plan local d'urbanisme ni carte communale : l'État.",
    source: dgcl("code de l'urbanisme, articles L. 422-1 et L. 153-1") },
  { cle: "police", texte: "Police", icone: "shield-outline", echelon: "ville",
    reponse: (_, dep) => dep === "75" ? "La police nationale : l'État. À Paris, elle dépend du préfet de police. La police municipale : la Ville." : "La police municipale : le maire. La police nationale et la gendarmerie : l'État.",
    source: dgcl() },
  { cle: "lois", texte: "Lois", icone: "document-text-outline", echelon: "france", vers: "votes",
    reponse: () => "Les lois et le budget de l'État : le Parlement, l'Assemblée nationale avec le Sénat. Votre député en est membre.",
    source: () => ({ producteur: "Constitution, articles 24 et 34", url: "https://www.legifrance.gouv.fr/loda/id/LEGITEXT000006071194" }) },
];
export const trouverSujet = (cle?: string | null) => SUJETS.find(s => s.cle === cle) || null;
