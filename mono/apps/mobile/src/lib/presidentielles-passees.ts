/* Les chiffres : presidentielles-passees.json, lus dans les 22 décisions du Conseil constitutionnel le 25/12/2026. Les calculs : @repere/core. */
import { faitsDuTour, parAnnee, participationAnnee } from "@repere/core";
import P from "./presidentielles-passees.json";

export type Tour = { annee: number; tour: number; decision: string; rendueLe: string; inscrits: number; votants: number; blancs: number | null; exprimes: number; url: string };
export { faitsDuTour, participationAnnee };
export const ANNEES = parAnnee(P.tours) as { annee: number; tours: Tour[] }[];
export const INTRO_PASSEES = P.intro, MODE_PASSEES = P.mode, METHODE_PASSEES = P.methode, TITRE_PASSEES = P.titre, RELEVE_PASSEES = P.releveLe as string;
