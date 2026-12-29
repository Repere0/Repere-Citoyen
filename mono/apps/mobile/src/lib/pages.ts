/* LES PAGES QUE LA RECHERCHE GLOBALE SAIT OUVRIR (porteur, 10/12/2026, piste C : « Ctrl K mène à toutes les pages »).
 * Une liste fixe, écrite ici ; la correspondance est la règle de recherche de @repere/core (mots, sans accents, début de
 * mot). Les mots-clés disent ce que la page contient, pour qu'« budget » trouve « Ma commune » et « Explorer ». */
import { correspond, motsCible, motsRecherche } from "@repere/core";
import type Ionicons from "@expo/vector-icons/Ionicons";

export type Page = { chemin: string; titre: string; detail: string; cles: string; icone: keyof typeof Ionicons.glyphMap };
export const PAGES: Page[] = [
  { chemin: "/", titre: "Accueil", detail: "Le tableau de bord", cles: "accueil debut tableau", icone: "home-outline" },
  { chemin: "/chez-vous", titre: "Ma commune", detail: "Budget, élus et décisions de votre commune", cles: "commune budget maire mairie", icone: "location-outline" },
  { chemin: "/explorer", titre: "Explorer les données", detail: "Comptes par exercice, recherche dans les décisions", cles: "explorer donnees comparer budget comptes deliberations votes graphique", icone: "analytics-outline" },
  { chemin: "/qui-decide", titre: "Qui décide", detail: "Commune, intercommunalité, département, région", cles: "qui decide competences echelons departement region intercommunalite ecole college lycee dechets poubelles transports permis construire police aides sociales rsa", icone: "business-outline" },
  { chemin: "/scrutins", titre: "Le Parlement", detail: "Les votes de l'Assemblée nationale", cles: "parlement assemblee scrutins votes deputes", icone: "megaphone-outline" },
  { chemin: "/a-venir", titre: "Calendrier", detail: "Les séances annoncées", cles: "calendrier agenda seances semaine", icone: "calendar-outline" },
  { chemin: "/semaine", titre: "Cette semaine", detail: "Ce qui a été publié ces 7 derniers jours", cles: "semaine briefing publications", icone: "newspaper-outline" },
  { chemin: "/presidentielle-2027", titre: "Présidentielle 2027", detail: "Comprendre, voter, vérifier", cles: "presidentielle election 2027 president voter institutions", icone: "flag-outline" },
  { chemin: "/candidats", titre: "Candidats déclarés", detail: "Liste non officielle, avec ses sources", cles: "candidats declares parrainages liste officielle conseil constitutionnel 2027", icone: "people-outline" },
  { chemin: "/presidentielles-passees", titre: "Présidentielles depuis 1965", detail: "La participation à chaque tour", cles: "presidentielle histoire participation abstention blancs 1965 2002 2017 2022", icone: "time-outline" },
  { chemin: "/neutralite-2027", titre: "Neutralité 2027", detail: "Nos règles pendant l'élection", cles: "neutralite engagement campagne presidentielle 2027", icone: "shield-checkmark-outline" },
  { chemin: "/elections", titre: "Élections", detail: "Les dates, l'inscription, la procuration", cles: "elections voter vote inscription liste electorale procuration bureau carte electorale date", icone: "calendar-outline" },
  { chemin: "/dictionnaire", titre: "Dictionnaire citoyen", detail: "Les mots de la vie publique", cles: "dictionnaire definition mots lexique", icone: "book-outline" },
  { chemin: "/quiz", titre: "Quiz", detail: "Culture civique", cles: "quiz culture civique", icone: "school-outline" },
  { chemin: "/outils", titre: "Démarches", detail: "Les services publics officiels", cles: "outils services publics demarches", icone: "apps-outline" },
  { chemin: "/budget-territoire", titre: "Budget du département et de la région", detail: "Dépenses, investissement et dette par habitant", cles: "budget departement region conseil departemental regional depenses dette college lycee", icone: "wallet-outline" },
  { chemin: "/rapports-publics", titre: "Rapports publics", detail: "Gouvernement, Parlement, Cour des comptes, autres organismes", cles: "rapport public etude avis inspection cour des comptes igas igf mission ministere", icone: "reader-outline" },
  { chemin: "/aides-consultations", titre: "Aides et consultations", detail: "Aides de la Région, projets de l'État à commenter", cles: "aides region bourse vehicule propre alarme bus formation consultation publique enquete avis", icone: "chatbox-ellipses-outline" },
  { chemin: "/demarches", titre: "Démarches de l'État", detail: "La liste de la DINUM, avec les adresses officielles", cles: "demarches passeport permis carte bourse formulaire administratif etat en ligne", icone: "document-text-outline" },
  { chemin: "/sources", titre: "Sources", detail: "D'où viennent les données", cles: "sources donnees licences", icone: "link-outline" },
  { chemin: "/donnees-etat", titre: "Couverture des données", detail: "Ce que Repère a pour chaque commune", cles: "couverture etat sante donnees communes departement manque partielle", icone: "grid-outline" },
  { chemin: "/reglages", titre: "Réglages", detail: "Lecture, thème, alertes", cles: "reglages parametres theme sombre clair texte", icone: "settings-outline" },
  { chemin: "/manifeste", titre: "Manifeste", detail: "Les huit principes de Repère", cles: "manifeste principes neutralite gratuit valeurs", icone: "reader-outline" },
  { chemin: "/correction", titre: "Corriger une erreur", detail: "Réponse sous 48 heures, même règle pour tous", cles: "correction erreur signaler faux", icone: "create-outline" },
  { chemin: "/incidents", titre: "Le journal des corrections", detail: "Ce qui était faux, et ce qui a changé", cles: "incidents journal erreurs corrections transparence", icone: "list-outline" },
  { chemin: "/accessibilite", titre: "Accessibilité", detail: "Vérifié, non vérifié, prévu", cles: "accessibilite handicap rgaa lecteur ecran", icone: "accessibility-outline" },
  { chemin: "/gouvernance", titre: "Qui décide dans Repère", detail: "Qui tranche, comment contester, les règles écrites", cles: "gouvernance decision recours contester regles tiers", icone: "git-branch-outline" },
  { chemin: "/convention", titre: "Si quelqu'un finance Repère", detail: "Aucun droit de regard sur le contenu", cles: "convention subvention financement bailleur argent independance", icone: "document-lock-outline" },
  { chemin: "/kit-media", titre: "Kit média", detail: "Chiffres, méthode et limites, pour en parler", cles: "kit media presse journaliste chiffres citer contact", icone: "megaphone-outline" },
  { chemin: "/charte-de-refus", titre: "Ce que Repère refuse", detail: "La charte de refus", cles: "refus charte neutralite traceur", icone: "hand-left-outline" },
  { chemin: "/soutenir", titre: "Soutenir", detail: "Aider le projet", cles: "soutenir don aider", icone: "heart-outline" },
];

export function pagesPour(saisie: string): Page[] {
  const m = motsRecherche(saisie);
  if (!m.length) return [];
  return PAGES.filter(p => correspond(m, motsCible(`${p.titre} ${p.cles}`)));
}
