/* LE BOUTON RETOUR, A 48 PX — partage par la coquille et les onglets.
 * La fleche native de la barre mesurait 30 px sur l'export web
 * (tests/parcours-web.mjs) : on la remplace par ce bouton, a la meme cible.
 * Le geste natif reste actif. */
import { Pressable, Text } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSelection } from "../lib/selection";
import { router, useRootNavigationState } from "expo-router";
import { LIBELLES } from "@repere/core";
import { couleurs, CIBLE, POLICE } from "../lib/theme";
import { enfonce } from "./mouvement";

/* AUDIT UI, VAGUE 2 (16/11/2026) : le libellé dit l'écran où l'on revient VRAIMENT. Avant, il était
   figé écran par écran (« ‹ Le calendrier » sur le dictionnaire, d'où qu'on vienne) alors que le bouton
   fait router.back() : sur 11 écrans, il pouvait mentir. Il est lu dans l'état de la pile ; un écran
   inconnu donne « Retour », jamais un nom deviné. Ouvert par un lien direct (rien derrière) : « Accueil ». */
const NOMS: Record<string, string> = {
  "+not-found": "Page introuvable", index: "Accueil", "chez-vous": LIBELLES.maCommune, "qui-decide": LIBELLES.qui, finances: LIBELLES.finances,
  "a-venir": LIBELLES.calendrierOnglet, elus: "Élus", elu: "Fiche", "annuaire-fiche": "Fiche", groupe: "Groupe",
  vote: "Dernier vote", scrutins: "Le Parlement", demarches: "Démarches de l'État", "aides-consultations": "Aides et consultations", elections: "Élections", manifeste: "Manifeste", correction: "Corrections", incidents: "Journal", accessibilite: "Accessibilité", "kit-media": "Kit média", gouvernance: "Gouvernance", convention: "Convention", "neutralite-2027": "Neutralité 2027", candidats: "Candidats", "presidentielles-passees": "Depuis 1965", "charte-de-refus": "Charte de refus", "avant-de-commencer": "Avant de commencer", dictionnaire: "Dictionnaire", procedure: "La procédure",
  "presidentielle-2027": "Présidentielle", "pour-vous": "Pour vous", sources: LIBELLES.sources, "donnees-etat": "Couverture des données",
  faq: "Questions", "a-propos": "À propos", recherche: "Recherche", "repere-du-jour": "Repère du jour",
  quiz: "Quiz", partager: "Partager", actus: "Parlement", soutenir: "Soutenir", confidentialite: "Confidentialité",
  "confort-lecture": "Confort de lecture",
  /* Audit V4 (4.2, 15/12/2026) : neuf écrans manquaient ; on entendait « Revenir à l'écran Retour ». Gardé par
     tests/retour-noms.test.mjs, qui relit le dossier des écrans. Chaque nom est le titre de l'écran. */
  argent: LIBELLES.finances, avis: "Donner mon avis", deliberations: "Délibérations", explorer: "Explorer",
  installer: "Installer Repère", "mentions-legales": "Mentions légales", reglages: "Réglages", semaine: "Cette semaine", "senat-travaux": "Travaux du Sénat", "rapports-publics": "Rapports publics", "budget-territoire": "Budget du département et de la région", senateur: "Sénateur",
  outils: LIBELLES.outils,
};
type Etat = { type?: string; index?: number; routes?: { name: string; state?: Etat }[] } | undefined;
/* Le nom de l'écran visible dans une route (un groupe d'onglets donne son onglet actif). */
const visible = (r: { name: string; state?: Etat }): string => {
  const e = r.state;
  return e?.routes?.length ? visible(e.routes[e.index ?? 0]) : r.name === "(onglets)" ? "chez-vous" : r.name;
};
/* La pile qui porte l'écran affiché : la plus profonde des piles (« stack ») sur le chemin actif.
   La racine d'expo-router enveloppe la pile de l'application ; les onglets sont de type « tab ». */
function pileActive(etat: Etat): Etat {
  let pile: Etat, e = etat;
  while (e?.routes?.length) {
    if (e.type === "stack") pile = e;
    e = e.routes[e.index ?? 0]?.state;
  }
  return pile ?? etat;
}
export function libelleRetour(racine: Etat): string | null {
  const etat = pileActive(racine);
  const i = etat?.index ?? 0, routes = etat?.routes ?? [];
  if (i < 1 || !routes[i - 1]) return null;
  return NOMS[visible(routes[i - 1])] ?? "Retour";
}

export function Retour({ texte, etiquette }: { texte?: string; etiquette?: string } = {}) {
  const etat = useRootNavigationState() as Etat;
  const precedent = texte ? null : libelleRetour(etat);
  const mot = texte ?? precedent ?? "Accueil";
  /* Un écran inconnu (ajouté sans nom) : « l'écran précédent », jamais « l'écran Retour ». */
  const nom = etiquette ?? (precedent === "Retour" ? "Revenir à l'écran précédent" : precedent ? `Revenir à l'écran ${mot}` : "Revenir à l'accueil");
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      accessibilityRole="button"
      accessibilityLabel={nom}
      style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 4, paddingRight: 8, ...enfonce(pressed) })}
    >
      {/* Step Up (25/11/2026) : une vraie flèche, à la place du caractère « ‹ », trop fin à l'écran. */}
      <Ionicons name="chevron-back" size={24} color={couleurs.lien} accessible={false} importantForAccessibility="no" />
      <Text numberOfLines={1} style={{ fontSize: 16, color: couleurs.lien, fontFamily: POLICE.texteMoyen }}>{mot}</Text>
    </Pressable>
  );
}

/* CHANGER DE COMMUNE, DEPUIS UN ONGLET. Ramene a l'accueil DEJA EMPILE (dismissTo) :
   un simple retour arriere ouvrirait l'onglet precedent (sur « Qui decide », c'etait
   « Aujourd'hui »), pas le choix de commune. Un router.replace("/") empilait un
   second accueil sous le premier : le retour arriere revenait a un ecran identique
   (parcours navigateur, 29/10/2026). */
export function ChangerCommune() {
  /* 23/11/2026 (audit M3) : « ‹ Communes » se lisait comme un retour sur un écran d'onglet, qui n'a rien derrière.
     Le bouton montre désormais la commune ouverte, avec un repère de lieu : on voit où l'on est, et qu'on peut en changer. */
  const { choix } = useSelection();
  const nom = choix?.nom || "Communes";
  return (
    <Pressable
      onPress={() => router.dismissTo("/")}
      accessibilityRole="button"
      /* 29/12/2026 (WCAG 2.5.3) : le nom accessible commence par le texte visible (« Melun »), pour la commande vocale. */
      accessibilityLabel={choix?.nom ? `${choix.nom} : changer de commune (revenir à l'accueil)` : "Changer de commune : revenir à l'accueil"}
      style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, maxWidth: 180, flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 4, paddingRight: 8, ...enfonce(pressed) })}
    >
      {/* Step Up (25/11/2026, porteur) : la flèche de retour est partout, onglets compris ; ici elle ramène à l'accueil,
         et le nom de la commune dit où l'on est (le nom accessible le dit aussi). */}
      <Ionicons name="chevron-back" size={24} color={couleurs.lien} accessible={false} importantForAccessibility="no" />
      <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 16, color: couleurs.lien, fontFamily: POLICE.texteMoyen }}>{nom}</Text>
    </Pressable>
  );
}
