/* LES TEXTES PUBLICS DE REPÈRE (25/12/2026) : manifeste, charte de refus. Un seul fichier, lu par l'écran et par la page écrite à la
 * construction (scripts/sans-js.mjs) : les deux disent la même chose. */
/* 28/12/2026 : ici, les trois textes d'engagement, qui se citent entre eux. Les cinq autres (textes/*.json) sont lus chacun par sa page seule : ils ne pèsent plus
 * sur le premier chargement (poids-web). scripts/textes.mjs les réunit pour les pages écrites à la construction. */
import TEXTES from "./textes-publics.json";

/* 27/12/2026 : une carte numérotée (ui/engagements.tsx). `resume` se lit sans déplier ; `cle` : un refus mis en avant ; `principe` : le numéro du Manifeste. */
export type CarteTexte = { titre: string; resume: string; detail?: string[]; concret?: string; pourquoi?: string; principe?: number; cle?: boolean; lien?: { texte: string; url: string } };
export type SectionTexte = { titre: string; genre?: "principe" | "refus"; cartes?: CarteTexte[]; dates?: boolean; paragraphes?: string[]; puces?: string[]; numeros?: string[]; liens?: { texte: string; url: string }[] };
export type TextePublic = { titre: string; etiquette: string; description: string; pied: string; maj: string; intro: string[]; sections: SectionTexte[]; phrase?: string; exergue?: string; suite?: { texte: string; url: string }[]; signaler?: string };
export type CleTexte = keyof typeof TEXTES;
export const textePublic = (cle: CleTexte) => TEXTES[cle] as TextePublic;
