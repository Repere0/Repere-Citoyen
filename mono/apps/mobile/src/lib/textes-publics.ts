/* LES TEXTES PUBLICS DE REPÈRE (25/12/2026) : manifeste, charte de refus. Un seul fichier, lu par l'écran et par la page écrite à la
 * construction (scripts/sans-js.mjs) : les deux disent la même chose. */
import TEXTES from "./textes-publics.json";

export type SectionTexte = { titre: string; paragraphes?: string[]; puces?: string[]; numeros?: string[]; liens?: { texte: string; url: string }[] };
export type TextePublic = { titre: string; etiquette: string; description: string; pied: string; maj: string; intro: string[]; sections: SectionTexte[] };
export type CleTexte = keyof typeof TEXTES;
export const textePublic = (cle: CleTexte) => TEXTES[cle] as TextePublic;
