/* EN QUOI ÇA ME CONCERNE (porteur, 23/12/2026) : ce qu'une carte de partage dit d'un rendez-vous, au-delà de son titre.
 * DEUX TABLES FERMÉES, écrites par Repère et relues par le porteur ; aucune machine, aucune phrase composée :
 *   - la réunion : ce qu'elle est, d'après la CATÉGORIE publiée ou le premier mot du titre officiel ;
 *   - le sujet : ce que couvre le thème trouvé par mots-clés (themes-calendrier.js), sans dire si c'est bien ou mal.
 * Rien ne correspond : rien n'est écrit (invariant 5). Jamais une prévision, un avis ni un effet supposé sur le lecteur. */
import { themesDuRendezVous } from "./themes-calendrier.js";

const plat = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/^["«\s]+/, "");

/* Premier motif trouvé, du plus précis au plus général. */
const REUNIONS = [
  [/^questions? au gouvernement|^questions? d'actualite/, "Les parlementaires interrogent les ministres, qui répondent en direct."],
  [/^table ronde/, "Des parlementaires écoutent plusieurs invités sur un même sujet."],
  [/^audition/, "Des parlementaires interrogent une personne sur un sujet précis."],
  [/commission d'enquete/, "Des parlementaires enquêtent sur un sujet pendant une durée limitée."],
  [/semaine de controle/, "Le Parlement vérifie ce que fait le Gouvernement."],
  [/^(suite (de la |du )?)?(discussion|examen|debat)|^(projet|proposition) de loi/, "Le texte est débattu : il peut encore changer."],
  [/^explications? de vote|vote solennel|^scrutin/, "Les parlementaires votent sur le texte."],
];
const PAR_CATEGORIE = [
  [/seance publique/, "Tous les membres de l'assemblée peuvent y participer. La séance est ouverte au public."],
  [/commission/, "Un groupe de parlementaires prépare le travail avant la séance."],
  [/delegation/, "Un groupe de parlementaires suit un sujet dans la durée."],
];
/** @param {{ titre?: string | null, categorie?: string | null }} ev @returns {string | null} */
export function cestQuoi(ev) {
  const t = plat(ev && ev.titre), c = plat(ev && ev.categorie);
  return (REUNIONS.find(([m]) => m.test(t)) || PAR_CATEGORIE.find(([m]) => m.test(c)) || [null, null])[1];
}

const SUJETS = {
  "Santé": "soins, hôpital, médicaments, assurance maladie",
  "Éducation": "école, collège, lycée, université",
  "Budget": "impôts et dépenses publiques",
  "Social": "travail, logement, retraite, allocations",
  "Écologie": "climat, énergie, déchets",
  "Sécurité": "police, justice, sécurité publique",
  "Institutions": "élections et règles de la vie publique",
};
/* Le premier thème seulement : une carte se lit en trois secondes. */
/** @param {{ titre?: string | null, description?: string | null }} ev @returns {{ theme: string, couvre: string } | null} */
export function sujetDe(ev) {
  const th = themesDuRendezVous(ev || {})[0];
  return th && SUJETS[th] ? { theme: th, couvre: SUJETS[th] } : null;
}
