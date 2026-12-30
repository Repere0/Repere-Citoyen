/* Le cadre commun des ecrans : defilement, marges sures, largeur de lecture,
 * et l'etat d'une commune qui n'est pas prete (chargement, panne, absence).
 * Chaque ecran de detail commence par UNE question, en grand. */
import { LARGEUR_TABLETTE, poserStylesBureau, useBureau } from "../lib/bureau";
import { useHauteurOnglets } from "../lib/onglets-flottants";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ETATS, PHRASES } from "../lib/donnees";
import { Bouton, Vide } from "../lib/composants";
import { useSelection } from "../lib/selection";
import { useCommuneChoisie, type EtatCommune } from "../lib/useCommune";
import { couleurs, feuille, PAS, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { Entree } from "./entree";
import { SquelettesListe } from "./squelette";
import { Etiquette } from "./resume";
import { BandeauFraicheur, DatePublication } from "./fraicheur";
import { BandeauDecouverte } from "./bandeau-decouverte";
import { niveauTitre } from "./titre";
import { ContextePied, type Signalement } from "../lib/pied";
import { PiedDePage } from "./pied-de-page";

/* LE BAS D'UN ÉCRAN QUI DÉFILE (12/11/2026, roadmap bêta) : la marge du bas s'ajoute à la zone protégée de l'iPhone
   (barre d'accueil, env(safe-area-inset-bottom)). Mesuré avec une marge de 34 px émulée : sans cela, le dernier
   bouton de « Élus » et de « Bienvenue » passait sous la barre d'accueil. Sans zone protégée : la marge d'avant. */
export function useBasSur(base: number = PAS * 4): number {
  /* Polish (25/11/2026) : sous une barre d'onglets flottante (web), on garde sa hauteur en marge. */
  const onglets = useHauteurOnglets();
  return useSafeAreaInsets().bottom + base + onglets;
}

/* « sansDate » : l'écran affiche déjà la date de publication dans son propre contenu
   (Aujourd'hui : « Publication Repère du … »). Sans ce drapeau, deux dates se suivraient. */
/* « colonnes » (03/12/2026) : faux pour un écran qui fait sa propre mise en page sur ordinateur (Parlement en deux panneaux). */
export function Page({ children, sansDate = false, colonnes = true }: { children: ReactNode; sansDate?: boolean; colonnes?: boolean }) {
  const marges = useSafeAreaInsets();
  const onglets = useHauteurOnglets();
  /* S'abonne au choix d'affichage : quand il change, cet ecran se redessine et
     couleurs.sol (lu ci-dessous) donne la couleur du mode courant. */
  useTheme();
  const [signalement, setSignalement] = useState<Signalement | null>(null);
  /* Bureau (porteur, 25/11/2026) : la colonne s'élargit et prend de l'air ; le texte garde une longueur de ligne lisible. */
  const { bureau, tablette } = useBureau();
  useEffect(() => { if (bureau) poserStylesBureau(); }, [bureau]);
  return (
    /* 01/12/2026 (UX-21) : le contenu de l'écran est le repère `main` (web : role="main", atteint par « Aller au contenu »). */
    <ScrollView {...MARQUE_DEFILEMENT} role="main" style={{ backgroundColor: couleurs.sol }} contentContainerStyle={[s.page, bureau && { maxWidth: 1600, paddingHorizontal: PAS * 12 }, tablette && { maxWidth: LARGEUR_TABLETTE, paddingHorizontal: PAS * 8 }, { paddingTop: sansDate ? PAS * 4 : PAS * 6, paddingBottom: marges.bottom + PAS * 6 + onglets }]}>
      {/* 30/12/2026 : la date suit la marge de la page (48 px ordinateur, 32 px tablette, 16 px téléphone), au bord du titre. */}
      {sansDate ? null : <DatePublication flottant marge={bureau ? PAS * 12 : tablette ? PAS * 8 : PAS * 4} />}
      <BandeauFraicheur />
      {/* 23/11/2026 (ADR 0012) : arrivé par un lien, sans prénom, le lecteur lit d'abord ; le bandeau propose la suite. */}
      <BandeauDecouverte />
      <ContextePied.Provider value={setSignalement}>
      <Entree style={{ gap: PAS * 4, width: "100%" }}>
        {/* Bureau : deux colonnes de lecture (lib/bureau.ts, poserStylesBureau). */}
        {bureau && colonnes ? <View style={{ gap: PAS * 4 }} {...({ dataSet: { bureauColonnes: "1" } } as object)}>{children}</View> : children}
      </Entree>
      </ContextePied.Provider>
      {/* 09/12/2026 (porteur, hotfix premium) : un vrai pied de page, filet fin au-dessus ; « Signaler une erreur » (déclaré
          par l'écran) et « Copier le lien » (web) sur une seule ligne. */}
      <PiedDePage signalement={signalement} />
    </ScrollView>
  );
}

/* Typographie francaise : une espace insecable avant « ? ! : ; », pour que le
   point d'interrogation ne tombe jamais seul a la ligne (vu sur capture). */
export const insecable = (t: string) => t.replace(/ ([?!:;])/g, "\u00a0$1");

/* `droite` (porteur, 23/12/2026) : un seul bouton discret sur la ligne du titre, par exemple la bulle de la source. */
export function Question({ etiquette, question, sous, droite }: { etiquette?: string; question: string; sous?: string; droite?: ReactNode }) {
  return (
    <View style={{ gap: PAS * 2, marginBottom: PAS * 1 }}>
      {etiquette ? <Etiquette texte={etiquette} /> : null}
      {droite ? (
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: PAS * 2 }}>
          <Text style={[TYPO.affiche, { flex: 1 }]} {...niveauTitre(1)}>{insecable(question)}</Text>
          {droite}
        </View>
      ) : <Text style={TYPO.affiche} {...niveauTitre(1)}>{insecable(question)}</Text>}
      {sous ? <Text style={TYPO.note}>{sous}</Text> : null}
    </View>
  );
}

/* Rend `rendu(r)` quand la commune est prete ; sinon la phrase de l'etat. */
export function AvecDonnees({ rendu }: { rendu: (r: Extract<EtatCommune, { pret: true }>) => ReactNode }) {
  const { choix, restauration, relancer } = useSelection();
  const { r, reessayer } = useCommuneChoisie();
  /* AUDIT UI (16/11/2026) : une commune GARDEE dont on cherche encore le nom n'est pas « aucune
     commune ». Avant, l'ecran le disait 7 a 17 s sur un reseau lent, avec un bouton pour partir. */
  if (!choix && restauration === "en_cours") {
    return <View style={[s.page, { paddingTop: PAS * 6 }]}><SquelettesListe n={3} hauteur={88} /></View>;
  }
  if (!choix && restauration === "echec") {
    return (
      <View style={[s.page, { paddingTop: PAS * 6 }]}>
        <Vide principal panne icone="location-outline" titre="Repère n'a pas pu retrouver votre commune." corps="La liste des communes n'a pas pu être chargée. Vérifiez votre connexion, puis réessayez."
          action="Réessayer" onAction={relancer} />
        <Bouton texte="Choisir une autre commune" onPress={() => router.replace("/")} discret />
      </View>
    );
  }
  /* 29/12/2026 : sans commune (ou sans liste des communes), la page n'a pas d'autre titre ; « principal » en fait le titre de niveau 1
     (WCAG 1.3.1, 2.4.6 : un lecteur d'écran qui saute de titre en titre ne tombait sur rien). */
  if (!choix) {
    return (
      <View style={[s.page, { paddingTop: PAS * 6 }]}>
        <Vide principal icone="location-outline" titre="Aucune commune n'est choisie." corps="Revenez à l'accueil et tapez le nom de votre commune."
          action="Revenir à l'accueil" onAction={() => router.replace("/")} />
      </View>
    );
  }
  if (!r.pret) {
    const p = (PHRASES as Record<string, { titre: string; corps: string }>)[r.etat] || PHRASES[ETATS.ECHEC];
    /* Pendant le chargement, des blocs qui battent ; le texte d'attente reste lu. */
    if (r.etat === ETATS.EN_COURS) {
      return <View style={[s.page, { paddingTop: PAS * 6 }]}><SquelettesListe n={3} hauteur={88} /></View>;
    }
    return (
      <View style={[s.page, { paddingTop: PAS * 6 }]}>
        <Vide icone="location-outline" titre={p.titre} corps={p.corps}
          action="Réessayer" onAction={reessayer} />
        {/* Un échec ne laisse jamais seul : on peut aller voir d'où viennent les données. */}
        <Bouton texte="Voir les sources" onPress={() => router.push("/sources")} discret />
      </View>
    );
  }
  return <>{rendu(r)}</>;
}

const s = feuille(() => StyleSheet.create({
  page: { paddingHorizontal: PAS * 4, paddingTop: PAS * 1, gap: PAS * 3, maxWidth: 640, width: "100%", alignSelf: "center" },
}));
