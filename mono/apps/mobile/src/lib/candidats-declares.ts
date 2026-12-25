/* LES CANDIDATURES DÉCLARÉES (porteur, 25/12/2026, ADR 0038). Un relevé de presse fait à la main : un nom, une date, une étiquette, une source
 * datée. L'ordre se calcule ici, jamais dans le fichier : par date de déclaration, puis « date non établie » par ordre alphabétique. */
import RELEVE from "./candidats-declares.json";
import { joursAvant } from "./elections";

/* `autres` : quand LCP range la personne parmi les candidatures potentielles, deux autres médias au moins la disent déclarée (ADR 0038). */
export type SourceDatee = { nom: string; url: string; date: string };
export type Declaration = { prenom: string; nom: string; etiquette: string | null; date: string | null; condition: boolean; source: SourceDatee; autres?: SourceDatee[] };
export type Retrait = { prenom: string; nom: string; date: string; source: SourceDatee };
export const { relueLe: RELUE_LE, reference: REFERENCE, retraitsDepuis: RETRAITS_DEPUIS } = RELEVE;
/* Au-delà, la page dit en tête que la liste n'a pas été relue (invariant 9). */
export const RELECTURE_JOURS = 10;
export const enRetard = () => joursAvant(RELUE_LE) < -RELECTURE_JOURS;

const parNom = (a: { nom: string }, b: { nom: string }) => a.nom.localeCompare(b.nom, "fr");
const parDate = (a: { nom: string; date: string | null }, b: { nom: string; date: string | null }) => (a.date as string).localeCompare(b.date as string) || parNom(a, b);
const tous = RELEVE.declares as Declaration[];
export const DATEES = tous.filter(c => c.date).sort(parDate);
export const SANS_DATE = tous.filter(c => !c.date).sort(parNom);
export const RETRAITS = [...(RELEVE.retraits as Retrait[])].sort(parDate);
