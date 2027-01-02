/* LES ÉCHÉANCES CIVIQUES (porteur, 25/12/2026) : des dates publiques, écrites avec leur source, dans le Calendrier.
 * Les dates du scrutin viennent de lib/elections.ts et ne sont pas recopiées ici. Une date que l'État n'a pas encore fixée reste nulle :
 * info.gouv.fr écrit « confirmée ultérieurement » pour la clôture des parrainages et pour la liste officielle (lu le 24/12/2026).
 * À RELIRE à la parution du décret de convocation, attendu fin janvier 2027 (BLOCAGES.md, section 28). */
import { ELECTIONS, ELECTIONS_SOURCE, INSCRIPTION, PROCURATION, SECOND_TOUR } from "./elections";

export type Echeance = { date: string | null; fait: string; source: { nom: string; url: string } };
export const MENTION_PROVISOIRE = "Dates provisoires, à confirmer après publication du décret de convocation (attendu fin janvier 2027).";
export const A_CONFIRMER = "À confirmer après le décret de convocation";

const SP = "Service-public.gouv.fr";
const INFO = { nom: "info.gouv.fr", url: "https://www.info.gouv.fr/grand-dossier/chacun-pour-tous/election-presidentielle-2027-comment-participer-au-vote" };
const presidentielle = ELECTIONS.find(e => e.type === "presidentielle")?.date ?? null;

export const ECHEANCES_ELECTION: Echeance[] = [
  { date: INSCRIPTION.limite, fait: "Dernier jour pour s'inscrire sur les listes électorales, sauf cas particuliers", source: { nom: SP, url: INSCRIPTION.url } },
  { date: INSCRIPTION.cas, fait: "Dernier jour pour s'inscrire dans les cas particuliers, par exemple après 18 ans ou une naturalisation", source: { nom: SP, url: INSCRIPTION.url } },
  { date: presidentielle, fait: "Élection présidentielle : premier tour", source: { nom: SP, url: ELECTIONS_SOURCE.url } },
  { date: SECOND_TOUR, fait: "Élection présidentielle : second tour", source: { nom: SP, url: ELECTIONS_SOURCE.url } },
  { date: null, fait: "Clôture des parrainages des candidats", source: INFO },
  { date: null, fait: "Publication de la liste officielle des candidats", source: INFO },
  /* En dernier : ui/engagements.tsx lit les six premières par leur rang ; l'affichage trie par date. */
  { date: PROCURATION.tour1, fait: "Dernier jour pour faire une procuration, premier tour (jusqu'à minuit)", source: { nom: SP, url: PROCURATION.url } },
  { date: PROCURATION.tour2, fait: "Dernier jour pour faire une procuration, second tour (jusqu'à minuit)", source: { nom: SP, url: PROCURATION.url } },
];

/* Une date fixée par la loi, sans lien avec le décret : elle n'est pas « provisoire ». */
export const ECHEANCES_BUDGET: Echeance[] = [
  { date: "2027-04-15", fait: "Date limite de vote du budget 2027 des communes",
    source: { nom: "collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/index.php/gerer-les-finances-publiques-locales/budget/le-cycle-budgetaire-annuel" } },
];

/* Ce qui reste à venir au jour donné (AAAA-MM-JJ, heure de Paris), par date ; ce qui n'a pas de date vient à la fin et disparaît avec le premier tour. */
export function aVenirAu(liste: Echeance[], jour: string): Echeance[] {
  const passe = !!presidentielle && jour > presidentielle;
  return [...liste.filter(e => e.date && e.date >= jour).sort((a, b) => (a.date as string).localeCompare(b.date as string)), ...liste.filter(e => !e.date && !passe)];
}
