/* Les sources de chaque bloc, dans la forme que la pastille et la feuille
 * attendent. Les methodes et les usages sont ecrits ici, une fois, en francais
 * courant : la feuille les montre sous « Comment Repère l'utilise »
 * (invariant 4 : un calcul se dit calcul). */
import { dateFr, lienScrutin } from "@repere/core";
import type { InfoSource } from "../ui/source";
import type { Ouvert } from "./useCommune";

export const METHODE_COMPTES = "Repère part des six montants du budget principal de la commune, publiés pour une année, et fait une division. Exemple : la part des salaires, c'est la ligne « frais de personnel » divisée par le total des dépenses. Aucun autre territoire n'entre dans le calcul. Les montants par habitant, eux, sont publiés tels quels par l'Observatoire.";
export const METHODE_FINANCEMENT = "La part de l'État, c'est l'aide de l'État divisée par le coût annoncé du projet. Les deux montants sont publiés par la Direction générale des collectivités locales.";
export const USAGE_PAR_HABITANT = "Les montants par habitant sont publiés tels quels par l'Observatoire des finances et de la gestion publique locales (OFGL) ; Repère ne les recalcule pas.";

export const srcProjets = (d: Ouvert, calcul = false): InfoSource | null => d.srcProjets ? {
  producteur: d.srcProjets.producteur, licence: d.srcProjets.licence, maj: d.srcProjets.mis_a_jour_le,
  url: d.srcProjets.url, methode: calcul ? METHODE_FINANCEMENT : undefined,
  usage: "Chaque projet est affiché avec l'année et les montants que la source publie.",
} : null;
export const srcComptes = (d: Ouvert): InfoSource | null => d.srcComptes ? {
  producteur: d.srcComptes.producteur, licence: d.srcComptes.licence, maj: d.srcComptes.maj,
  url: d.srcComptes.url, methode: METHODE_COMPTES,
} : null;
export const srcComptesPublies = (d: Ouvert): InfoSource | null => d.srcComptes ? {
  producteur: d.srcComptes.producteur, licence: d.srcComptes.licence, maj: d.srcComptes.maj,
  url: d.srcComptes.url, usage: USAGE_PAR_HABITANT,
} : null;
export const srcScrutins = (d: Ouvert): InfoSource | null => d.srcScrutins ? {
  producteur: d.srcScrutins.producteur, licence: d.srcScrutins.licence, url: d.srcScrutins.url, releve: d.srcScrutins.releve_le,
  usage: "Repère affiche la position du député et le décompte tels que l'Assemblée les publie pour ce vote.",
} : null;
/* Le vote precis : la donnee originale est la page du scrutin. */
export const srcVote = (d: Ouvert, sc: { n: string }): InfoSource | null => {
  const base = srcScrutins(d);
  if (!base) return null;
  const l = d.base ? lienScrutin(d.base, sc) : null;
  return l ? { ...base, url: l.url, lienTexte: l.texte } : base;
};
/* 02/12/2026 (audit de fraîcheur) : les MAIRES et le nombre d'adjoints sont relevés chaque jour à la source (outils/rne.py ;
   l'index porte maires_maj et maires_releves_le). Les autres élus viennent encore du bloc daté `maj`. La date du bloc
   seule disait les maires plus anciens qu'ils ne le sont : chaque date est écrite pour ce qu'elle couvre (invariant 4). */
/* 02/12/2026 (RNE, étape 2) : les intercommunalités, conseils départementaux et régionaux sont relevés chaque nuit
   (outils/rne_elus.py ; l'index porte `locaux`). Une section non relevée, ou un département dont le relevé n'a pas pu
   être rapproché canton par canton, garde la version figée, et la phrase le dit pour lui seul. */
const SECTIONS_LOCAUX: [string, string][] = [["intercos_maj", "Intercommunalités"], ["departements_maj", "conseils départementaux"], ["regions_maj", "conseils régionaux"]];
const enListe = (l: string[]) => l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}`;
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
function texteAutresElus(s: Ouvert): string {
  const L = s.locaux;
  if (!L) return ` Autres élus : version du ${dateFr(s.maj)}.`;
  const releves = SECTIONS_LOCAUX.filter(([k]) => L[k]), figees = SECTIONS_LOCAUX.filter(([k]) => !L[k]);
  let t = "";
  /* Les sections relevées, groupées par date de publication : une date, une phrase. */
  const parDate = new Map<string, string[]>();
  for (const [k, nom] of releves) parDate.set(L[k], [...(parDate.get(L[k]) || []), nom]);
  for (const [maj, noms] of parDate) t += ` ${majuscule(enListe(noms.map(n => n.toLowerCase())))} : table publiée le ${dateFr(maj)}${L.releve_le ? `, relevée par Repère le ${dateFr(L.releve_le)}` : ""}.`;
  if (figees.length) t += ` ${majuscule(enListe(figees.map(([, n]) => n.toLowerCase())))} : version du ${dateFr(s.maj)}.`;
  for (const [code, g] of Object.entries(L.departements_gardes || {}) as [string, { nom?: string | null }][]) {
    t += ` Conseil départemental ${g && g.nom ? `de ${g.nom} (${code})` : `du département ${code}`} : version du ${dateFr(s.maj)}, son relevé n'a pas pu être rapproché canton par canton.`;
  }
  for (const code of Object.keys(L.regions_gardees || {})) t += ` Conseil régional de la région ${code} : version du ${dateFr(s.maj)}.`;
  return t;
}
export const srcElus = (s: Ouvert): InfoSource | null => s ? {
  producteur: s.producteur, licence: s.licence, maj: s.maj, url: s.url,
  usage: "Les noms et les fonctions sont écrits comme le Répertoire national des élus les publie." + (s.maires_maj
    ? ` Maires et adjoints : table publiée le ${dateFr(s.maires_maj)}${s.maires_releves_le ? `, relevée par Repère le ${dateFr(s.maires_releves_le)}` : ""}.`
    : "") + (s.maires_maj || s.locaux ? texteAutresElus(s) : ""),
} : null;
export const srcAgenda = (s: Ouvert): InfoSource | null => s ? {
  producteur: s.producteur_affiche || s.producteur, licence: s.licence, url: s.url, releve: s.releve_le,
  usage: "Repère recopie l'agenda publié ; il est relevé chaque jour et peut changer après.",
} : null;
