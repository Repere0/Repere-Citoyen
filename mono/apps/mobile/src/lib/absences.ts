/* LES ABSENCES DE L'APPLICATION, CHACUNE AVEC SA PHRASE (invariant 5).
 * Deux causes d'absence, deux phrases : « le fichier n'est pas arrive » (panne,
 * on peut reessayer) n'est jamais « la source ne porte rien ». Reprises des
 * cartes de #46 et, pour le calendrier, mot pour mot de Calendrier.jsx. */
import { DGCL_URL, dateFr } from "@repere/core";

export const PROJETS_PAS_ARRIVES = {
  titre: "Les projets financés par l'État sont momentanément indisponibles.",
  corps: "Réessayez plus tard. Ce n'est pas une absence de projet.",
};
/* Les exercices de la source, en clair (« 2024 et 2025 »), dans l'ordre croissant.
   Une liste vide ou absente ne produit aucune année : la phrase reste sans année. */
export const listerExercices = (exercices?: string[]): string => {
  const ex = [...new Set((exercices || []).filter(e => /^\d{4}$/.test(e)))].sort();
  if (ex.length === 0) return "";
  if (ex.length === 1) return ex[0];
  return `${ex.slice(0, -1).join(", ")} et ${ex[ex.length - 1]}`;
};
export const projetsAucun = (nom: string, exercices?: string[], publieLe?: string) => {
  const ex = listerExercices(exercices);
  return {
    titre: ex
      ? `Aucun projet financé par l'État n'est publié pour ${nom} sur les années budgétaires ${ex} couvertes par la source.`
      : `Aucun projet financé par l'État n'est publié pour ${nom} dans la source.`,
    corps: "La source ne couvre que les dotations d'investissement de l'État : une commune finance aussi des projets par elle-même. Les autres années budgétaires ne sont pas couvertes."
      + (publieLe ? ` Données publiées le ${dateFr(publieLe)}.` : ""),
    lien: { texte: "Projets financés par l'État — données publiques", url: DGCL_URL },
  };
};
export const AGENDA_PAS_ARRIVE = {
  titre: "Le calendrier du Parlement est momentanément indisponible.",
  corps: "Réessayez plus tard ou consultez les sites de l'Assemblée nationale et du Sénat. Ce n'est pas une absence de séance.",
};
export const AGENDA_VIDE = {
  titre: "Aucune séance n'est annoncée sur la période relevée, ni au Sénat ni à l'Assemblée.",
};
export const REGION_PAS_ARRIVEE = "La liste des élus de la région est momentanément indisponible. Réessayez plus tard.";
