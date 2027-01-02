/* LE PARCOURS PRÉSIDENTIELLE 2027 (porteur, 02/01/2027, ADR 0050). Les étapes et les points d'entrée vivent dans @repere/core (profil.js) : c'est la liste
 * de ce que l'appareil peut garder. Ici, l'ordre de lecture proposé pour chaque entrée. Toutes les étapes restent ouvertes : un ordre, pas un verrou. */
import { ETAPES_2027 } from "@repere/core";

export type Progression = { entree: string; vues: string[] };
export const ENTREES = [
  { cle: "decouvrir", texte: "Je n'y connais rien" },
  { cle: "voter", texte: "Je veux voter" },
  { cle: "comprendre", texte: "Je veux comprendre les enjeux" },
] as const;
const ORDRES: Record<string, string[]> = {
  voter: ["voter", "election", "campagne", "verifier", "institutions", "agir"],
  comprendre: ["agir", "institutions", "election", "verifier", "campagne", "voter"],
};
export const ordreDe = (p?: Progression | null): string[] => (p && ORDRES[p.entree]) || ETAPES_2027;
/* L'étape en cours se déduit, elle n'est pas gardée : la première qui n'est pas vue ; null quand toutes le sont. */
export const etapeEnCours = (p?: Progression | null): string | null => ordreDe(p).find(e => !p?.vues.includes(e)) ?? null;
