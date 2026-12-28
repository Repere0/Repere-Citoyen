/* LES RAPPORTS PUBLICS, CÔTÉ LECTEUR (28/12/2026). Le catalogue de vie-publique.fr tel que publié : du plus récent au plus ancien, jamais trié par
 * importance, aucun rapport mis en avant. Attribution demandée par la DILA : producteur, licence, nom et date du fichier, adresse longue. */
import { dateFr } from "@repere/core";

/* t titre, d date (r : date de remise, la date de diffusion publiée étant impossible), e éditeur, o auteurs institutionnels, k type, h thèmes, p pages,
   f origines (rangement de Repère), u fin de l'adresse de la notice. */
export type Rapport = { t: string; d: string; r?: 1; e?: string; o?: string[]; k?: string[]; h?: string[]; p?: number; f: string[]; u: string };
export type IndexRapports = {
  v: number; genere_le: string; premiere: number; deja_senat: number; sans_date?: number; annees: number[];
  source: { producteur: string; licence: string; url: string; fichier: string; maj: string };
};
/* Ordre fixe, celui des institutions ; il ne dit rien du nombre de rapports. */
export const ORIGINES: [string, string][] = [["gouv", "Gouvernement"], ["an", "Assemblée nationale"], ["senat", "Sénat"], ["cdc", "Cour des comptes"], ["inspection", "Corps d'inspection"], ["autres", "Autres organismes"]];
const TYPES: Record<string, string> = { rapport_officiel: "Rapport officiel", rapport_parlementaire: "Rapport parlementaire", rapport_inspection: "Rapport d'inspection", rapport_activite: "Rapport d'activité",
  rapport_etude: "Étude", rapport_interne: "Rapport interne", avis: "Avis", bilan: "Bilan" };
/* Un type que la DILA ajouterait s'affiche tel que publié. */
export const typeLisible = (k?: string) => (k ? TYPES[k] || k.replace(/_/g, " ") : null);
export const auteurPrincipal = (x: Rapport) => x.e || x.o?.[0] || "Éditeur non indiqué par la source";
export const dateRapport = (x: Rapport) => (x.r ? `remis le ${dateFr(x.d)}` : dateFr(x.d));
export const noticeDe = (x: Rapport) => `https://www.vie-publique.fr/rapport/${x.u}`;
export const libelleAnnee = (an: number, premiere: number) => (an === premiere ? `${an} et avant` : String(an));

/* Sans accent ni majuscule ; l'apostrophe courbe que tape un iPhone vaut l'apostrophe droite des données. */
const plat = (t: string) => String(t || "").replace(/[\u2018\u2019]/g, "'").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export type FiltreRapports = { q?: string; origine?: string | null; type?: string | null; editeur?: string | null };
export function filtrerRapports(es: Rapport[], f: FiltreRapports): Rapport[] {
  const q = plat((f.q || "").trim());
  return es.filter(x => (!q || plat(`${x.t} ${x.e || ""} ${(x.o || []).join(" ")} ${(x.h || []).join(" ")}`).includes(q))
    && (!f.origine || x.f.includes(f.origine)) && (!f.type || x.k?.includes(f.type)) && (!f.editeur || plat(x.e || "") === plat(f.editeur)));
}
/* Les valeurs présentes dans l'année, par ordre alphabétique : jamais par nombre. */
export const typesDe = (es: Rapport[]) => [...new Set(es.flatMap(x => x.k ?? []))].sort((a, b) => typeLisible(a)!.localeCompare(typeLisible(b)!, "fr"));
export const editeursPour = (es: Rapport[], q: string) => (plat(q.trim()).length < 2 ? []
  /* « Cour des Comptes » et « Cour des comptes » sont un seul éditeur : une puce, tous ses rapports. */
  : [...new Map((es.map(x => x.e).filter(Boolean) as string[]).map(e => [plat(e), e])).values()].filter(e => plat(e).includes(plat(q.trim()))).sort((a, b) => a.localeCompare(b, "fr")).slice(0, 6));
export const ligneAttribution = (s: IndexRapports["source"]) => `Source : ${s.producteur} — ${s.licence} · fichier ${s.fichier} du ${dateFr(s.maj)} · ${s.url}`;
